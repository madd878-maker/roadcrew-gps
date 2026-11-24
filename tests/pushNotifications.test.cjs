const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../pushNotifications.js'), 'utf8');
const compiled = babel.transformSync(source, {
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;

function setup(constants, options = {}) {
  const calls = [];
  const warnings = [];
  const errors = [];
  const notifications = {
    AndroidImportance: { MAX: 'max' },
    setNotificationChannelAsync: async () => calls.push('channel'),
    getPermissionsAsync: async () => {
      calls.push('permissions');
      if (options.error) throw options.error;
      return { status: options.permission || 'granted' };
    },
    requestPermissionsAsync: async () => ({ status: options.permission }),
    getExpoPushTokenAsync: async ({ projectId }) => {
      calls.push(projectId);
      return { data: 'token' };
    },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === 'expo-constants') return constants;
      if (name === 'expo-notifications') return notifications;
      if (name === 'react-native') return {
        Platform: { OS: 'android' },
        Alert: { alert: () => calls.push('alert') },
      };
      throw new Error(`Unexpected import: ${name}`);
    },
    console: {
      warn: (...args) => warnings.push(args),
      error: (...args) => errors.push(args),
    },
  });
  return { api: exports, calls, warnings, errors };
}

test('missing EAS project ID warns and skips registration', async () => {
  const { api, calls, warnings, errors } = setup({});
  await api.inicialitzarNotificacions();
  assert.deepEqual(calls, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0][0], /projectId/);
  assert.deepEqual(errors, []);
  await assert.rejects(api.registrarNotificacionsPushAsync(), /projectId/);
});

test('registers with app config or EAS build project ID', async () => {
  for (const constants of [
    { expoConfig: { extra: { eas: { projectId: 'app-id' } } }, easConfig: { projectId: 'build-id' } },
    { easConfig: { projectId: 'build-id' } },
  ]) {
    const { api, calls, warnings, errors } = setup(constants);
    await api.inicialitzarNotificacions();
    assert.deepEqual(calls, ['channel', 'permissions', constants.expoConfig?.extra.eas.projectId ?? 'build-id']);
    assert.deepEqual(warnings, []);
    assert.deepEqual(errors, []);
  }
});

test('reports registration failures and preserves denied permission handling', async () => {
  const failure = new Error('registration failed');
  const failed = setup({ easConfig: { projectId: 'build-id' } }, { error: failure });
  await failed.api.inicialitzarNotificacions();
  assert.equal(failed.errors.length, 1);
  assert.equal(failed.errors[0][1], failure);
  const denied = setup({ easConfig: { projectId: 'build-id' } }, { permission: 'denied' });
  await denied.api.inicialitzarNotificacions();
  assert.deepEqual(denied.calls, ['channel', 'permissions', 'alert']);
});
