const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

function setup() {
  const calls = [];
  let user = 'user';
  let owner = 'other';
  let snapshotCallback;
  let errorCallback;
  let failure;
  let nextId = 0;
  const blob = { type: 'video/mp4', close: () => calls.push(['close']) };
  class XMLHttpRequest {
    open(method, uri, async) {
      calls.push(['open', method, uri, async]);
    }
    send() {
      calls.push(['send', this.responseType]);
      if (failure === 'network') return this.onerror();
      if (failure === 'abort') return this.onabort();
      this.status = failure === 'read' ? 404 : failure === 'local' ? 0 : 200;
      this.response = failure === 'empty' ? null : blob;
      this.onload();
    }
  }
  const firestore = {
    getFirestore: () => 'db',
    collection: (_db, ...path) => path.join('/'),
    doc: (_db, ...path) => path.length ? path.join('/') : { id: `id${++nextId}` },
    serverTimestamp: () => 'timestamp',
    addDoc: async (path, data) => { if (failure === 'add') throw new Error('write failed'); calls.push(['add', path, data]); },
    setDoc: async (path, data) => { calls.push(['set', path, data]); },
    updateDoc: async (path, data) => { calls.push(['update', path, data]); },
    deleteDoc: async (path) => { calls.push(['delete', path]); },
    getDoc: async () => ({ exists: () => true, data: () => ({ authorId: owner }) }),
    getDocs: async () => ({ docs: [{ ref: 'comment-ref' }] }),
    writeBatch: () => ({ delete: (ref) => calls.push(['batch-delete', ref]), commit: async () => calls.push(['commit']) }),
    arrayUnion: (uid) => ['add', uid],
    arrayRemove: (uid) => ['remove', uid],
    onSnapshot: (path, callback, error) => {
      calls.push(['listen', path]);
      snapshotCallback = callback;
      errorCallback = error;
      return () => calls.push(['unsubscribe']);
    },
  };
  const storage = {
    getStorage: () => 'storage',
    ref: (_storage, path) => path,
    uploadBytes: async (path, data, metadata) => {
      calls.push(['upload', path, data, metadata]);
      if (failure === 'upload') throw new Error('upload failed');
    },
    getDownloadURL: async () => {
      if (failure === 'url') throw new Error('url failed');
      return 'https://storage.example/media';
    },
    deleteObject: async (path) => { calls.push(['cleanup', path]); },
  };
  const exports = {};
  const compiled = babel.transformSync(fs.readFileSync(require.resolve('../firestoreSocial.js'), 'utf8'), {
    configFile: false, plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  }).code;
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === 'firebase/firestore') return firestore;
      if (name === 'firebase/storage') return storage;
      if (name === './firebaseAuth') return { ensureFirebaseUser: async () => ({ uid: user }) };
      if (name === './firebaseConfig') return { initializeFirebase: () => 'app' };
      if (name === './communityRoutes') return { validRoute: (route) => !!route.coordinates };
      throw new Error(name);
    },
    XMLHttpRequest,
    console,
  });
  return { api: exports, calls, setUser: (value) => { user = value; }, setOwner: (value) => { owner = value; },
    fail: (value) => { failure = value; },
    snapshot: (value) => snapshotCallback(value), error: (value) => errorCallback(value) };
}

test('subscriptions map document IDs, propagate errors and unsubscribe', async () => {
  const env = setup();
  let received;
  let failure;
  const stop = await env.api.subscribeCollection(['wall_posts'], (value) => { received = value; }, (value) => { failure = value; });
  env.snapshot({ docs: [{ id: 'real-id', data: () => ({ id: 'fake-id', text: 'Hello' }) }] });
  assert.equal(received[0].id, 'real-id');
  const error = new Error('denied');
  env.error(error);
  assert.equal(failure, error);
  stop();
  assert.equal(env.calls.at(-1)[0], 'unsubscribe');
});

test('uploads image and video before storing only the remote media URL', async () => {
  const env = setup();
  for (const [type, mimeType] of [['image', 'image/jpeg'], ['video', 'video/mp4']]) {
    await env.api.createWallPost({ text: '', authorName: 'Rider', vehicleName: 'Bike',
      multimedia: { uri: `file:///${type}`, type, mimeType } });
  }
  const uploads = env.calls.filter((call) => call[0] === 'upload');
  const posts = env.calls.filter((call) => call[0] === 'add');
  assert.equal(uploads.length, 2);
  assert.match(uploads[0][1], /^wall_media\/user\/\d+-id1$/);
  assert.notEqual(uploads[0][1], uploads[1][1]);
  assert.equal(uploads[0][3].contentType, 'image/jpeg');
  assert.equal(uploads[1][3].contentType, 'video/mp4');
  assert.equal(posts[0][2].multimedia.uri, 'https://storage.example/media');
  assert.equal(posts[1][2].multimedia.type, 'video');
  assert.equal(env.calls.filter((call) => call[0] === 'close').length, 2);
  assert.ok(env.calls.filter((call) => call[0] === 'send').every((call) => call[1] === 'blob'));
});

test('reports media errors and removes uploaded files when publication fails', async () => {
  for (const phase of ['read', 'network', 'abort', 'empty', 'upload', 'url', 'add']) {
    const env = setup();
    env.fail(phase);
    await assert.rejects(env.api.createWallPost({ text: '', authorName: 'Rider', vehicleName: 'Bike',
      multimedia: { uri: 'file:///video', type: 'video' } }));
    assert.equal(env.calls.some((call) => call[0] === 'add'), false);
    assert.equal(env.calls.some((call) => call[0] === 'cleanup'), phase === 'url' || phase === 'add');
    assert.equal(env.calls.filter((call) => call[0] === 'close').length,
      ['read', 'upload', 'url', 'add'].includes(phase) ? 1 : 0);
  }
});

test('accepts a local blob response with status zero and rejects remote status zero', async () => {
  const env = setup();
  env.fail('local');
  await env.api.createWallPost({ text: '', authorName: 'Rider', vehicleName: 'Bike',
    multimedia: { uri: 'file:///video', type: 'video' } });
  await assert.rejects(env.api.createWallPost({ text: '', authorName: 'Rider', vehicleName: 'Bike',
    multimedia: { uri: 'https://example.test/video', type: 'video' } }), /status 0/);
  assert.equal(env.calls.filter((call) => call[0] === 'close').length, 2);
});

test('writes posts, likes, comments and deletes a post and its comments', async () => {
  const { api, calls } = setup();
  await api.createWallPost({ text: ' hello ', authorName: 'Rider', vehicleName: 'Bike', circuitLap: { timeMs: 42, createdAt: undefined } });
  assert.equal(calls[0][1], 'wall_posts');
  assert.equal(calls[0][2].text, 'hello');
  assert.equal(calls[0][2].authorId, 'user');
  assert.equal('createdAt' in calls[0][2].circuitLap, false);
  await api.createComment('wall_posts', 'post', ' test ', 'Rider');
  assert.equal(calls[1][1], 'wall_posts/post/comments');
  await api.setWallLike('post', true);
  assert.equal(calls[2][1], 'wall_posts/post');
  await assert.rejects(api.deleteWallPost('post', 'other'), /author/);
  await api.deleteWallPost('post', 'user');
  assert.deepEqual(calls.slice(-3).map((call) => call[0]), ['batch-delete', 'commit', 'delete']);
});

test('publishes geometry and enforces a single per-UID rating and comment ownership', async () => {
  const env = setup();
  const route = { id: 4, name: 'Route', coordinates: [{ latitude: 1, longitude: 2 }, { latitude: 3, longitude: 4 }],
    zone: 'Girona', distanceKm: 30, durationMinutes: 45, places: [{ latitude: 1, longitude: 2, name: 'Girona' }] };
  await env.api.publishOnlineRoute(route);
  assert.equal(env.calls[0][1], 'community_routes');
  assert.equal(env.calls[0][2].sourceId, '4');
  assert.equal(env.calls[0][2].coordinates.length, 2);
  assert.equal(env.calls[0][2].distanceKm, 30);
  assert.equal(env.calls[0][2].durationMinutes, 45);
  assert.equal(env.calls[0][2].places[0].name, 'Girona');
  await env.api.rateOnlineRoute('route', 4);
  await env.api.rateOnlineRoute('route', 5);
  assert.equal(env.calls[1][1], 'community_routes/route/ratings/user');
  assert.equal(env.calls[2][1], env.calls[1][1]);
  assert.equal(env.calls[2][2].value, 5);
  await assert.rejects(env.api.rateOnlineRoute('route', 6), /rating/);
  env.setOwner('user');
  await assert.rejects(env.api.rateOnlineRoute('route', 3), /own route/);
  await assert.rejects(env.api.deleteComment('community_routes', 'route', 'comment', 'other'), /author/);
  await env.api.deleteComment('community_routes', 'route', 'comment', 'user');
  assert.equal(env.calls.at(-1)[1], 'community_routes/route/comments/comment');
});
