const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../firebaseAuth.js'), 'utf8');
const compiled = babel.transformSync(source, {
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;

function setup({ platform = 'android', user = null, signInFailure = null } = {}) {
  const exports = {};
  const calls = [];
  const auth = { currentUser: user, authStateReady: async () => { calls.push('ready'); } };
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === '@react-native-async-storage/async-storage') return { storage: true };
      if (name === 'react-native') return { Platform: { OS: platform } };
      if (name === './firebaseConfig') return { initializeFirebase: () => ({}) };
      if (name === 'firebase/auth') return {
        getAuth: () => { calls.push('getAuth'); return auth; },
        initializeAuth: (_, options) => { calls.push(options.persistence); return auth; },
        getReactNativePersistence: () => 'native-persistence',
        signInAnonymously: async () => {
          calls.push('signIn');
          if (signInFailure) throw signInFailure;
          auth.currentUser = { uid: 'anonymous' };
          return { user: auth.currentUser };
        },
      };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return { api: exports, calls };
}

test('restores an existing user before attempting anonymous sign-in', async () => {
  const user = { uid: 'existing' };
  const { api, calls } = setup({ user });
  assert.equal(await api.ensureFirebaseUser(), user);
  assert.deepEqual(calls, ['native-persistence', 'ready']);
});

test('signs in once for concurrent requests and reuses the user', async () => {
  const { api, calls } = setup({ platform: 'web' });
  const [first, second] = await Promise.all([api.ensureFirebaseUser(), api.ensureFirebaseUser()]);
  assert.equal(first.uid, 'anonymous');
  assert.equal(second, first);
  await api.ensureFirebaseUser();
  assert.deepEqual(calls, ['getAuth', 'ready', 'signIn', 'ready']);
});

test('surfaces sign-in errors and allows retry', async () => {
  const failure = new Error('anonymous auth disabled');
  const { api, calls } = setup({ signInFailure: failure });
  await assert.rejects(api.ensureFirebaseUser(), failure);
  await assert.rejects(api.ensureFirebaseUser(), failure);
  assert.equal(calls.filter((call) => call === 'signIn').length, 2);
});
