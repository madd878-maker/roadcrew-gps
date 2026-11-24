const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../radarSync.js'), 'utf8');
function compile(input) {
  return babel.transformSync(input, {
    configFile: false,
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  }).code;
}

test('placeholder sources use cached radars without network requests', async () => {
  const updates = [];
  const logs = [];
  let localOnly = 0;
  const exports = {};
  vm.runInNewContext(compile(source), {
    exports,
    require(name) {
      if (name === '@react-native-async-storage/async-storage') {
        return { getItem: async () => JSON.stringify([{ id: 'cached' }]) };
      }
      if (name === '@react-native-community/netinfo') {
        return { fetch: async () => { throw new Error('Unexpected network check'); } };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
    fetch: async () => { throw new Error('Unexpected remote fetch'); },
    console: {
      log: (...args) => logs.push(args),
      warn: (...args) => { throw new Error(`Unexpected warning: ${args}`); },
    },
  });

  await exports.sincronitzarRadarsAutomaticament(
    (radars) => updates.push(radars),
    { forceUpdate: true, onLocalOnly: () => { localOnly += 1; } },
  );
  assert.equal(JSON.stringify(updates), JSON.stringify([[{ id: 'cached' }]]));
  assert.equal(localOnly, 1);
  assert.ok(logs.some(([message]) => message.includes('sense URL remota configurada')));
});

test('configured remote source still downloads and caches radars', async () => {
  const remoteSource = source.replace(
    'https://api.gps-motero.example.com/radars.json',
    'https://radars.test/radars.json',
  );
  const writes = [];
  const updates = [];
  const exports = {};
  let completed;
  vm.runInNewContext(compile(remoteSource), {
    exports,
    require(name) {
      if (name === '@react-native-async-storage/async-storage') {
        return {
          getItem: async () => null,
          setItem: async (key, value) => writes.push([key, value]),
        };
      }
      if (name === '@react-native-community/netinfo') {
        return { fetch: async () => ({ isConnected: true }) };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
    fetch: async (url) => {
      assert.equal(url, 'https://radars.test/radars.json');
      return { ok: true, json: async () => [{ id: 'remote' }] };
    },
    console: { log: () => {}, warn: (...args) => { throw new Error(`Unexpected warning: ${args}`); } },
  });

  await exports.sincronitzarRadarsAutomaticament(
    (radars) => updates.push(radars),
    { onSyncComplete: (info) => { completed = info; } },
  );
  assert.equal(JSON.stringify(updates), JSON.stringify([[{ id: 'remote' }]]));
  assert.equal(writes.length, 2);
  assert.equal(completed.count, 1);
});

test('failed remote sync keeps cached radars and reports a warning and callback', async () => {
  const cachedRadars = [{ id: 'cached' }];
  const warnings = [];
  const errors = [];
  const updates = [];
  let syncError;
  const exports = {};
  const remoteSource = source.replace(
    'https://api.gps-motero.example.com/radars.json',
    'https://radars.test/radars.json',
  );
  const fetchedUrls = [];
  vm.runInNewContext(compile(remoteSource), {
    exports,
    require(name) {
      if (name === '@react-native-async-storage/async-storage') {
        return {
          getItem: async (key) => key.endsWith('database-v1') ? JSON.stringify(cachedRadars) : null,
          setItem: async () => { throw new Error('Unexpected cache write'); },
        };
      }
      if (name === '@react-native-community/netinfo') {
        return { fetch: async () => ({ isConnected: true }) };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
    fetch: async (url) => {
      fetchedUrls.push(url);
      throw new Error('network unavailable');
    },
    console: {
      log: () => {},
      warn: (...args) => warnings.push(args),
      error: (...args) => errors.push(args),
    },
  });

  await exports.sincronitzarRadarsAutomaticament(
    (radars) => updates.push(radars),
    { onSyncError: (error) => { syncError = error; } },
  );

  assert.equal(JSON.stringify(updates), JSON.stringify([cachedRadars]));
  assert.deepEqual(fetchedUrls, ['https://radars.test/radars.json']);
  assert.match(syncError.message, /network unavailable/);
  assert.match(warnings.at(-1)[0], /Sincronització de radars omesa/);
  assert.equal(warnings.at(-1)[1], syncError.message);
  assert.deepEqual(errors, []);
});
