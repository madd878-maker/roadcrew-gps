const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

function compile(file, dependencies, extras = {}) {
  const exports = {};
  const code = babel.transformSync(fs.readFileSync(require.resolve(`../${file}`), 'utf8'), {
    configFile: false, plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  }).code;
  vm.runInNewContext(code, { exports, require: (name) => {
    if (!(name in dependencies)) throw new Error(`Unexpected dependency ${name}`);
    return dependencies[name];
  }, console, ...extras });
  return exports;
}

function firestoreHarness() {
  const docs = new Map();
  const listeners = new Map();
  let nextId = 0;
  const clone = (value) => structuredClone(value);
  const emit = (path) => {
    for (const listener of listeners.get(path) || []) listener({ exists: () => docs.has(path), data: () => clone(docs.get(path)) });
  };
  const firestore = {
    getFirestore: () => 'db',
    collection: (...args) => args.slice(1).join('/'),
    doc: (base, ...parts) => parts.length ? [base === 'db' ? '' : base, ...parts].filter(Boolean).join('/') : { id: `session${++nextId}` },
    runTransaction: async (_db, operation) => {
      const writes = [];
      const transaction = {
        get: async (ref) => ({ exists: () => docs.has(ref), data: () => clone(docs.get(ref)) }),
        set: (ref, value) => writes.push([ref, value]),
        update: (ref, value) => writes.push([ref, value]),
      };
      const result = await operation(transaction);
      writes.forEach(([ref, value]) => { docs.set(ref, clone(value)); emit(ref); });
      return result;
    },
    onSnapshot: (ref, callback) => {
      if (typeof ref !== 'string') return () => {};
      if (!listeners.has(ref)) listeners.set(ref, new Set());
      listeners.get(ref).add(callback);
      callback({ exists: () => docs.has(ref), data: () => clone(docs.get(ref)) });
      return () => listeners.get(ref).delete(callback);
    },
    query: (...args) => args,
    where: (...args) => args,
    addDoc: async (...args) => { docs.set('last-signal', args[1]); },
    deleteDoc: async () => {},
    serverTimestamp: () => 'server-time',
  };
  const intervalCallbacks = new Set();
  const api = compile('intercomService.js', {
    'firebase/firestore': firestore,
    './firebaseAuth': { ensureFirebaseUser: async () => ({ uid: 'user' }) },
    './firebaseConfig': { initializeFirebase: () => 'app' },
  }, { setInterval: (fn) => { intervalCallbacks.add(fn); return fn; }, clearInterval: (fn) => intervalCallbacks.delete(fn) });
  return { api, docs, intervalCallbacks };
}

test('creates and joins rooms, limits capacity, updates speaking and removes presence', async () => {
  const { api, docs, intervalCallbacks } = firestoreHarness();
  const updates = [];
  const options = { name: 'Rider', live: false, onParticipants: (value) => updates.push(value), onSignal: async () => {}, onError: (error) => { throw error; } };
  const first = await api.connectIntercom({ ...options, create: true });
  assert.match(first.roomCode, /^[A-Z2-9]{4}$/);
  const sessions = [first];
  for (let i = 0; i < 7; i += 1) sessions.push(await api.connectIntercom({ ...options, code: first.roomCode, create: false }));
  await assert.rejects(api.connectIntercom({ ...options, code: first.roomCode, create: false }), /full/);
  await first.setSpeaking(true);
  assert.equal(docs.get(`intercom_rooms/${first.roomCode}`).participants[first.sessionId].isSpeaking, true);
  await first.setAudioOpen(true);
  assert.equal(docs.get(`intercom_rooms/${first.roomCode}`).participants[first.sessionId].isAudioOpen, true);
  await first.setAudioOpen(false);
  assert.equal(docs.get(`intercom_rooms/${first.roomCode}`).participants[first.sessionId].isAudioOpen, false);
  await first.send(sessions[1].sessionId, 'offer', { sdp: 'test' });
  assert.equal(docs.get('last-signal').to, sessions[1].sessionId);
  await first.leave();
  assert.equal(Object.keys(updates.at(-1)).length, 7);
  for (const session of sessions.slice(1)) await session.leave();
  assert.equal(intervalCallbacks.size, 0);
  await assert.rejects(api.connectIntercom({ ...options, code: '!!!!', create: false }), /Invalid/);
  await assert.rejects(api.connectIntercom({ ...options, code: 'ZZZZ', create: false }), /not found/);
});

test('audio is disabled in Expo Go and starts muted in development builds', async () => {
  const track = { enabled: true, stopped: false, stop() { this.stopped = true; } };
  const stream = { getAudioTracks: () => [track], getTracks: () => [track] };
  const calls = [];
  class Peer {
    constructor(config) { calls.push(['peer', config]); this.connectionState = 'new'; this.remoteDescription = null; }
    addTrack() {}
    addEventListener() {}
    close() { calls.push(['close']); }
    async createOffer() { return { type: 'offer', sdp: 'offer' }; }
    async setLocalDescription() {}
    async setRemoteDescription(description) { this.remoteDescription = description; calls.push(['remote', description.type]); }
    async addIceCandidate(candidate) { calls.push(['ice', candidate.candidate]); }
    async createAnswer() { return { type: 'answer', sdp: 'answer' }; }
    async getStats() { return new Map(); }
  }
  let routeListener;
  const rn = { Platform: { OS: 'android', Version: 30 }, NativeModules: {}, PermissionsAndroid: {},
    DeviceEventEmitter: { addListener: (_name, listener) => { routeListener = listener; return { remove: () => calls.push(['unsubscribe']) }; } } };
  let selected = 'BLUETOOTH';
  const audio = compile('intercomAudio.js', {
    'react-native': rn,
    'react-native-webrtc': { mediaDevices: { getUserMedia: async () => stream }, RTCPeerConnection: Peer },
    'react-native-incall-manager': { default: {
      start: () => calls.push(['start']), stop: () => calls.push(['stop']),
      chooseAudioRoute: async (route) => {
        if (route) selected = route;
        return { availableAudioDeviceList: '["BLUETOOTH","SPEAKER_PHONE"]', selectedAudioDevice: selected };
      },
    } },
  });
  assert.equal(audio.intercomNativeAvailable(), false);
  await assert.rejects(audio.createIntercomAudio(() => {}), /Development Build/);
  rn.NativeModules.WebRTCModule = {};
  rn.NativeModules.InCallManager = {};
  const routes = [];
  const engine = await audio.createIntercomAudio((error) => { throw error; }, (value) => routes.push(value));
  assert.equal(track.enabled, false);
  await engine.refreshAudioRoute();
  assert.equal(routes.at(-1).bluetoothAvailable, true);
  await engine.selectAudioRoute('SPEAKER_PHONE');
  assert.equal(routes.at(-1).selected, 'SPEAKER_PHONE');
  routeListener({ availableAudioDeviceList: '["SPEAKER_PHONE"]', selectedAudioDevice: 'SPEAKER_PHONE' });
  assert.equal(routes.at(-1).bluetoothAvailable, false);
  await assert.rejects(engine.selectAudioRoute('invalid'), /Invalid audio route/);
  const sent = [];
  engine.attach({ sessionId: 'a', send: async (...args) => sent.push(args) });
  engine.updateMembers({ a: { live: true }, b: { live: true }, c: { live: false } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(sent[0][0], 'b');
  assert.equal(sent[0][1], 'offer');
  assert.equal(calls.find((item) => item[0] === 'peer')[1].iceServers[0].urls, 'stun:stun.l.google.com:19302');
  await engine.signal({ from: 'b', type: 'ice', data: { candidate: 'early' } });
  assert.equal(calls.some((item) => item[0] === 'ice'), false);
  await engine.signal({ from: 'b', type: 'answer', data: { type: 'answer', sdp: 'answer' } });
  assert.deepEqual(calls.filter((item) => ['remote', 'ice'].includes(item[0])).map((item) => item[0]), ['remote', 'ice']);
  engine.setEnabled(true);
  assert.equal(track.enabled, true);
  engine.close();
  assert.equal(track.stopped, true);
  assert.ok(calls.some((item) => item[0] === 'stop'));
  assert.ok(calls.some((item) => item[0] === 'unsubscribe'));
});
