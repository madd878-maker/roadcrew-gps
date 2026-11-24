const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../meetupStorage.js'), 'utf8');
const compiled = babel.transformSync(source, {
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;

function createStorage() {
  let value = null;
  const storage = {
    getItem: async () => value,
    setItem: async (_key, next) => { value = next; },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require: (name) => {
      assert.equal(name, '@react-native-async-storage/async-storage');
      return storage;
    },
  });
  return { storage, api: exports, readRaw: () => value, setRaw: (next) => { value = next; } };
}

function sample(overrides = {}) {
  return {
    id: 'local-1',
    zona: 'Montseny',
    llocSortida: 'Gasolinera',
    hora: 'Diumenge',
    tipusVehicle: 'moto',
    isPublic: false,
    organizerKey: 'self',
    limitAssistents: 5,
    assistents: 1,
    requereixAprovacio: true,
    estatUsuari: 'acceptat',
    isSample: false,
    ...overrides,
  };
}

test('persists and restores rides and registration state', async () => {
  const { api, readRaw } = createStorage();
  assert.equal(await api.loadMeetups(), null);
  const rides = [sample(), sample({ id: 'demo-1', organizerKey: 'sampleFriend', isSample: true, estatUsuari: 'pendent', assistents: 4 })];
  await api.saveMeetups(rides);
  assert.deepEqual(JSON.parse(JSON.stringify(await api.loadMeetups())), rides);
  assert.deepEqual(JSON.parse(readRaw()), rides);
  await api.saveMeetups([]);
  assert.equal((await api.loadMeetups()).length, 0);
});

test('rejects malformed or invalid stored data without overwriting it', async () => {
  const { api, readRaw, setRaw } = createStorage();
  for (const raw of ['{', '{}', JSON.stringify([sample({ limitAssistents: 0 })]), JSON.stringify([sample(), sample()])]) {
    setRaw(raw);
    await assert.rejects(api.loadMeetups());
    assert.equal(readRaw(), raw);
  }
  assert.throws(() => api.saveMeetups([sample({ estatUsuari: 'unknown' })]));
});

test('reports read and write failures and allows a later retry', async () => {
  const { api, storage } = createStorage();
  const getItem = storage.getItem;
  const setItem = storage.setItem;
  storage.getItem = async () => { throw new Error('read failed'); };
  await assert.rejects(api.loadMeetups(), /read failed/);
  storage.getItem = getItem;
  storage.setItem = async () => { throw new Error('write failed'); };
  await assert.rejects(api.saveMeetups([sample()]), /write failed/);
  assert.equal(await api.loadMeetups(), null);
  storage.setItem = setItem;
  await api.saveMeetups([sample()]);
  assert.equal((await api.loadMeetups())[0].id, 'local-1');
});

test('serializes writes and subsequent reads across screen remounts', async () => {
  const { api, storage } = createStorage();
  const setItem = storage.setItem;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  storage.setItem = async (...args) => { await gate; await setItem(...args); };
  const write = api.saveMeetups([sample()]);
  const read = api.loadMeetups();
  release();
  await write;
  assert.equal((await read)[0].id, 'local-1');
});
