const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const source = fs.readFileSync(require.resolve('../communityRoutes.js'), 'utf8');
const compiled = babel.transformSync(source, {
  configFile: false,
  plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;

function setup(initial = null) {
  const values = { '@roadcrew/community-routes-local-v1': initial };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === '@react-native-async-storage/async-storage') return {
        getItem: async (key) => values[key] ?? null,
        setItem: async (key, value) => { values[key] = value; },
      };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return { api: exports, stored: () => values['@roadcrew/community-routes-local-v1'] };
}

const start = { latitude: 0, longitude: 0 };
const farthest = { latitude: 0, longitude: 0.1 };
const route = {
  id: 'one', name: 'Volta', zone: 'Osona', coordinates: [start, farthest, start],
  places: [{ ...start, name: 'Girona' }, { ...farthest, name: 'Berga' }],
  durationMinutes: 45,
};

test('circular threshold is strictly below 1.5km and finds the farthest point', () => {
  const { api } = setup();
  const circular = api.summarizeRoute(route);
  assert.equal(circular.circular, true);
  assert.equal(circular.itinerary, 'Girona ➔ Berga ➔ Girona');
  assert.ok(circular.distanceKm > 22);
  assert.equal(circular.durationMinutes, 45);
  const nearby = { ...route, coordinates: [start, farthest, { latitude: 0, longitude: 0.0134 }] };
  const distant = { ...route, coordinates: [start, farthest, { latitude: 0, longitude: 0.0136 }] };
  assert.equal(api.summarizeRoute(nearby).circular, true);
  assert.equal(api.summarizeRoute(distant).circular, false);
  assert.match(api.summarizeRoute(distant).itinerary, /^Girona ➔ 0\.00000, 0\.01360$/);
  assert.equal(api.summarizeRoute({ ...route, durationMinutes: undefined }).durationMinutes, null);
});

test('recorded circular routes preserve every point and reverse geocode start, farthest and end', async () => {
  const { api } = setup();
  const end = { latitude: 0, longitude: 0.001 };
  const points = [start, farthest, { latitude: 0, longitude: 0.04 }, end];
  const lookups = [];
  const result = await api.buildRecordedRoute({ id: 'recorded', name: 'GPS',
    coordinates: points, startedAt: 1000, endedAt: 121000 }, async (point) => {
    lookups.push(point);
    return [{ city: point.longitude === 0 ? 'Girona' : point.longitude === 0.1 ? 'Berga' : 'Salt' }];
  });
  assert.equal(JSON.stringify(result.route.coordinates), JSON.stringify(points));
  assert.equal(result.route.durationMinutes, 2);
  assert.equal(result.route.places.length, 3);
  assert.deepEqual(lookups.map((point) => point.longitude), [0, 0.1, 0.001]);
  assert.equal(api.summarizeRoute(result.route).itinerary, 'Girona ➔ Berga ➔ Girona');
  assert.equal(result.errors.length, 0);
});

test('recorded linear routes keep geometry and report unavailable geocoding', async () => {
  const { api } = setup();
  const result = await api.buildRecordedRoute({ id: 'recorded', name: 'GPS',
    coordinates: [start, farthest], startedAt: 0, endedAt: 60000 }, async (point) => {
    if (point.longitude === 0.1) throw new Error('offline');
    return [{ city: 'Girona' }];
  });
  assert.equal(result.route.durationMinutes, 1);
  assert.equal(result.route.places.length, 1);
  assert.equal(result.errors[0].message, 'offline');
  assert.ok(result.route.distanceKm > 11);
  assert.equal(api.summarizeRoute(result.route).circular, false);
  await assert.rejects(api.buildRecordedRoute({ id: 'bad', name: 'GPS', coordinates: [start],
    startedAt: 0, endedAt: 1 }, async () => []), /Invalid recorded route/);
});

test('local catalogue persists real geometry, searches names and replaces duplicate ids', async () => {
  const { api, stored } = setup();
  assert.equal(api.matchesRoute(route, 'osòna'), true);
  assert.equal(api.matchesRoute(route, 'berga'), true);
  assert.equal(api.matchesRoute(route, 'london'), false);
  await api.publishCommunityRoute(route);
  const restored = await api.readCommunityRoutes();
  assert.equal(JSON.stringify(restored[0].coordinates), JSON.stringify(route.coordinates));
  await api.publishCommunityRoute({ ...route, name: 'Updated' });
  assert.equal(JSON.parse(stored()).length, 1);
  assert.equal(JSON.parse(stored())[0].name, 'Updated');
  await assert.rejects(api.publishCommunityRoute({ id: 2, name: 'Legacy', latitude: 1, longitude: 2 }), /geometry/);
});

test('invalid saved catalogue is reported and never overwritten', async () => {
  const { api, stored } = setup('{"unexpected":true}');
  await assert.rejects(api.readCommunityRoutes(), /Invalid local community routes/);
  await assert.rejects(api.publishCommunityRoute(route), /Invalid local community routes/);
  assert.equal(stored(), '{"unexpected":true}');
});

test('comments persist per route, are serialized and can be deleted only from their route', async () => {
  const { api } = setup();
  await api.publishCommunityRoute(route);
  const second = { ...route, id: 'two' };
  await api.publishCommunityRoute(second);
  await Promise.all([api.addLocalComment('one', 'Good road'), api.addLocalComment('two', 'Views')]);
  const comments = await api.readLocalComments();
  assert.equal(comments.length, 2);
  assert.equal(comments[0].routeId, 'one');
  assert.equal(comments[1].routeId, 'two');
  await assert.rejects(api.deleteLocalComment('two', comments[0].id), /not found/);
  await api.deleteLocalComment('one', comments[0].id);
  assert.equal((await api.readLocalComments()).length, 1);
  await assert.rejects(api.addLocalComment('missing', 'Text'), /not found/);
  await assert.rejects(api.addLocalComment('two', '  '), /Invalid/);
  await assert.rejects(api.addLocalComment('two', 'x'.repeat(1001)), /Invalid/);
});
