const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../firebaseConfig.js'), 'utf8');
const compiled = babel.transformSync(source, {
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;

function setup(env, apps = []) {
  const exports = {};
  const created = [];
  vm.runInNewContext(compiled, {
    exports,
    process: { env },
    require(name) {
      if (name === 'firebase/app') return {
        getApps: () => apps,
        initializeApp: (config) => { created.push(config); return { name: '[DEFAULT]', options: config }; },
      };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return { api: exports, created };
}

const env = {
  EXPO_PUBLIC_FIREBASE_API_KEY: 'test-key',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'test-project',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'test-bucket',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123',
  EXPO_PUBLIC_FIREBASE_APP_ID: 'test-app',
};

test('initializes configured Firebase without analytics', () => {
  const { api, created } = setup(env);
  const app = api.initializeFirebase();
  assert.equal(app.options.projectId, 'test-project');
  assert.equal(created.length, 1);
});

test('rejects missing configuration and mismatched existing Firebase apps', () => {
  assert.throws(() => setup({}).api.initializeFirebase(), /configuration missing/);
  const existing = { name: '[DEFAULT]', options: { projectId: 'other', appId: 'other' } };
  assert.throws(() => setup(env, [existing]).api.initializeFirebase(), /different project/);
  const matching = { name: '[DEFAULT]', options: { projectId: 'test-project', appId: 'test-app' } };
  assert.equal(setup(env, [matching]).api.initializeFirebase(), matching);
});
