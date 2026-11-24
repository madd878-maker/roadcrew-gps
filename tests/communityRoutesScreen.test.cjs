const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const compiled = babel.transformSync(fs.readFileSync(require.resolve('../CommunityRoutesScreen.js'), 'utf8'), {
  configFile: false,
  plugins: [
    require.resolve('@babel/plugin-transform-react-jsx'),
    require.resolve('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;

test('screen displays a remote route, disables own rating and loads its unchanged geometry', () => {
  const route = { id: '1', authorId: 'user', name: 'Ride', coordinates: [{ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 1 }] };
  const states = ['', [route], 'ready', false, 0, false, { 1: [] }, { 1: [] }, 'user', false, '1', '', false];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: () => [states.shift(), () => {}],
    useEffect: () => {},
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === 'react') return React;
      if (name === 'react-native') return {
        Alert: {}, ScrollView: 'ScrollView', Text: 'Text', TextInput: 'TextInput',
        TouchableOpacity: 'TouchableOpacity', View: 'View', StyleSheet: { create: (styles) => styles },
      };
      if (name === '@expo/vector-icons') return { Ionicons: 'Ionicons' };
      if (name === './communityRoutes') return {
        matchesRoute: () => true,
        validRoute: () => true,
        summarizeRoute: () => ({ circular: true, itinerary: 'A ➔ B ➔ A', distanceKm: 12, durationMinutes: 45 }),
      };
      if (name === './firestoreSocial' || name === './firebaseAuth') return {};
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  let loaded;
  const screen = exports.default({ language: 'ca', savedRoutes: [route], historyStatus: 'ready', onLoadRoute: (value) => { loaded = value; } });
  assert.equal(screen.children[0].props.style.height, 48);
  const scroll = screen.children[1];
  const catalog = scroll.children[2].children;
  const card = catalog[1][0];
  assert.equal(card.children[2].children[0], 'A ➔ B ➔ A');
  const panel = card.children[6];
  const stars = panel.children[1].children[0];
  assert.equal(stars.length, 5);
  assert.equal(stars[0].props.style[0].width, 48);
  assert.equal(stars[0].props.style[0].height, 48);
  assert.equal(stars[0].props.disabled, true);
  assert.equal(card.children[7].props.style.minHeight, 48);
  card.children[7].props.onPress();
  assert.equal(loaded, route);
});
