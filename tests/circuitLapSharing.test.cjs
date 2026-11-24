const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const compiled = babel.transformSync(fs.readFileSync(require.resolve('../ModulSocialRoadCrew.js'), 'utf8'), {
  configFile: false,
  plugins: [
    require.resolve('@babel/plugin-transform-react-jsx'),
    require.resolve('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;

const compiledExports = {};
vm.runInNewContext(compiled, {
  exports: compiledExports,
  require(name) {
    if (name === 'react') return { useEffect() {}, useRef() {}, useState() {} };
    if (name === 'react-native') return { StyleSheet: { create: (styles) => styles } };
    if (name === 'expo-contacts' || name === 'expo-image-picker') return {};
    if (name === 'expo-video') return {};
    if (name === '@expo/vector-icons') return {};
    if (name === './meetupStorage' || name === './firestoreSocial' || name === './firebaseAuth') return {};
    throw new Error(`Unexpected import: ${name}`);
  },
});

test('returns valid saved circuit laps sorted by time with circuit details', () => {
  const laps = compiledExports.getShareableCircuitLaps([
    {
      id: 12,
      name: 'Circuit B',
      topLaps: [
        { id: 'slow', timeMs: 90234, driverName: 'Rider B', vehicle: 'Bike B', createdAt: '2026-11-11T09:00:00.000Z' },
        { id: 'invalid', timeMs: 0, driverName: 'Rider B', vehicle: 'Bike B' },
      ],
    },
    {
      id: 3,
      name: 'Circuit A',
      topLaps: [{ id: 'fast', timeMs: 81234, driverName: 'Rider A', vehicle: 'Bike A', createdAt: '2026-11-11T08:00:00.000Z' }],
    },
  ]);

  assert.deepEqual(JSON.parse(JSON.stringify(laps)), [
    {
      id: '3-fast',
      circuitName: 'Circuit A',
      timeMs: 81234,
      driverName: 'Rider A',
      vehicle: 'Bike A',
      createdAt: '2026-11-11T08:00:00.000Z',
    },
    {
      id: '12-slow',
      circuitName: 'Circuit B',
      timeMs: 90234,
      driverName: 'Rider B',
      vehicle: 'Bike B',
      createdAt: '2026-11-11T09:00:00.000Z',
    },
  ]);
});
