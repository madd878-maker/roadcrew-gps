const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const compiled = babel.transformSync(fs.readFileSync(require.resolve('../SplashScreen.js'), 'utf8'), {
  configFile: false,
  plugins: [
    require.resolve('@babel/plugin-transform-react-jsx'),
    require.resolve('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;

test('shows splash for two seconds, then displays the app and clears the timer', () => {
  let visible = true;
  let timeout;
  let delay;
  let cleared;
  let cleanup;
  const timer = {};
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: () => [visible, (value) => { visible = value; }],
    useEffect: (effect) => { if (!cleanup) cleanup = effect(); },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === 'react') return React;
      if (name === 'react-native') return {
        Image: 'Image', Text: 'Text', View: 'View', StyleSheet: { create: (styles) => styles },
      };
      if (name === 'expo-status-bar') return { StatusBar: 'StatusBar' };
      if (name === './assets/logo.png') return 'logo';
      throw new Error(`Unexpected import: ${name}`);
    },
    setTimeout: (callback, milliseconds) => {
      timeout = callback;
      delay = milliseconds;
      return timer;
    },
    clearTimeout: (handle) => { cleared = handle; },
  });

  const child = { type: 'RoadCrewApp' };
  const firstRender = exports.default({ children: child });
  assert.equal(firstRender.type, 'View');
  assert.equal(firstRender.props.style.backgroundColor, '#505050');
  const title = firstRender.children.find((element) => element.type === 'Text' && element.children[0] === 'ROADCREW');
  const subtitle = firstRender.children.find((element) => element.type === 'Text' && element.children[0] === 'SOCIALCREW & TRACKS');
  assert.equal(title.props.style.color, '#FF6600');
  assert.ok(subtitle);
  assert.equal(delay, 2000);
  timeout();
  assert.equal(exports.default({ children: child }), child);
  cleanup();
  assert.equal(cleared, timer);
});
