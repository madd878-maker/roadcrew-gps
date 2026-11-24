const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

const compiled = babel.transformSync(fs.readFileSync(require.resolve('../IntercomScreen.js'), 'utf8'), {
  configFile: false,
  plugins: [
    require.resolve('@babel/plugin-transform-react-jsx'),
    require.resolve('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;

function createScreen({ live = true, platform = 'android' } = {}) {
  let slots = [];
  let index = 0;
  let effects = [];
  let appStateChange;
  let serviceOptions;
  const enabled = [];
  const speaking = [];
  const audioOpen = [];
  const states = [];
  const routeSelections = [];
  const animations = [];
  let routeCallback;
  let routeStatus = { bluetoothAvailable: true, selected: 'BLUETOOTH' };
  const ref = { current: null };
  const audio = {
    attach() {},
    updateMembers() {},
    signal: async () => {},
    setEnabled: (value) => enabled.push(value),
    audioLevel: async () => null,
    refreshAudioRoute: async () => { routeCallback(routeStatus); return routeStatus; },
    selectAudioRoute: async (target) => {
      routeSelections.push(target);
      routeStatus = { ...routeStatus, selected: target };
      routeCallback(routeStatus);
    },
    close() {},
  };
  const session = {
    roomCode: 'ABCD',
    setSpeaking: async (value) => speaking.push(value),
    setAudioOpen: async (value) => audioOpen.push(value),
    leave: async () => {},
  };
  const same = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState(initial) {
      const position = index++;
      if (!(position in slots)) slots[position] = typeof initial === 'function' ? initial() : initial;
      return [slots[position], (value) => {
        slots[position] = typeof value === 'function' ? value(slots[position]) : value;
      }];
    },
    useRef(initial) {
      const position = index++;
      if (!(position in slots)) slots[position] = { current: initial };
      return slots[position];
    },
    useCallback(callback, deps) {
      const position = index++;
      if (!slots[position] || !same(slots[position].deps, deps)) slots[position] = { callback, deps };
      return slots[position].callback;
    },
    useEffect(callback, deps) {
      const position = index++;
      if (!slots[position] || !same(slots[position].deps, deps)) {
        const previous = slots[position];
        slots[position] = { deps };
        effects.push(() => {
          previous?.cleanup?.();
          slots[position].cleanup = callback();
        });
      }
    },
    useImperativeHandle(target, create) { index += 1; target.current = create(); },
  };
  const exports = {};
  vm.runInNewContext(compiled, {
    exports, console,
    setInterval: () => 1,
    clearInterval: () => {},
    require(name) {
      if (name === 'react') return React;
      if (name === 'react-native') return {
        Platform: { OS: platform },
        Animated: {
          Value: class { constructor(value) { this.value = value; } setValue(value) { this.value = value; } },
          View: 'Animated.View',
          timing: (_value, config) => config,
          sequence: (items) => items,
          loop: (items) => ({ start: () => animations.push(items), stop: () => animations.push('stopped') }),
        },
        AppState: { addEventListener: (_event, callback) => {
          appStateChange = callback;
          return { remove() {} };
        } },
        ScrollView: 'ScrollView', Text: 'Text', TextInput: 'TextInput',
        TouchableOpacity: 'TouchableOpacity', View: 'View', StyleSheet: { create: (styles) => styles },
      };
      if (name === './intercomService') return { connectIntercom: async (options) => { serviceOptions = options; return session; } };
      if (name === './intercomAudio') return { intercomNativeAvailable: () => live, createIntercomAudio: async (_error, onRoute) => { routeCallback = onRoute; return audio; } };
      throw new Error(`Unexpected dependency ${name}`);
    },
  });
  const props = { ref, language: 'en', driverName: 'Rider', onClose() {}, onControlChange: (value) => states.push(value) };
  function render() {
    index = 0;
    effects = [];
    const tree = exports.default(props);
    effects.forEach((effect) => effect());
    return tree;
  }
  function button(tree, label) {
    const visit = (node) => {
      if (!node || typeof node !== 'object') return null;
      if (Array.isArray(node)) return node.map(visit).find(Boolean);
      if (node.type === 'TouchableOpacity' && node.children.some((child) =>
        child?.type === 'Text' && child.children.includes(label))) return node;
      return node.children?.map(visit).find(Boolean);
    };
    const found = visit(tree);
    assert.ok(found, `Button not found: ${label}`);
    return found;
  }
  function renderPilot(tree) {
    const visit = (node) => {
      if (!node || typeof node !== 'object') return null;
      if (Array.isArray(node)) return node.map(visit).find(Boolean);
      if (typeof node.type === 'function' && node.props.person) return node;
      return node.children?.map(visit).find(Boolean);
    };
    const node = visit(tree);
    assert.ok(node);
    slots = [];
    index = 0;
    effects = [];
    const row = node.type(node.props);
    effects.forEach((effect) => effect());
    return row;
  }
  return { render, button, ref, enabled, speaking, audioOpen, states, routeSelections,
    setRoute: (value) => { routeStatus = value; routeCallback(value); },
    participants: (value) => serviceOptions.onParticipants(value), renderPilot, animations,
    appState: (value) => appStateChange(value), error: (error) => serviceOptions.onError(error) };
}

test('map control and intercom share mute state, preserving push-to-talk and fail-safe behavior', async () => {
  const screen = createScreen();
  let tree = screen.render();
  assert.equal(screen.states.at(-1).available, false);
  screen.ref.current.toggleMute();
  assert.deepEqual(screen.enabled, []);
  await screen.button(tree, 'Create room').props.onPress();
  tree = screen.render();
  assert.equal(screen.states.at(-1).available, true);
  assert.equal(screen.states.at(-1).muted, true);

  screen.ref.current.toggleMute();
  tree = screen.render();
  assert.equal(screen.states.at(-1).muted, false);
  assert.equal(screen.enabled.at(-1), false);
  screen.button(tree, 'Hold to talk').props.onPressIn();
  assert.equal(screen.enabled.at(-1), true);
  assert.equal(screen.audioOpen.at(-1), true);
  screen.button(tree, 'Hold to talk').props.onPressOut();
  assert.equal(screen.enabled.at(-1), false);
  assert.equal(screen.audioOpen.at(-1), false);

  screen.button(tree, 'HANDS FREE').props.onPress();
  tree = screen.render();
  assert.equal(screen.enabled.at(-1), true);
  screen.ref.current.toggleMute();
  tree = screen.render();
  assert.equal(screen.enabled.at(-1), false);
  assert.equal(screen.states.at(-1).muted, true);
  screen.button(tree, 'Enable microphone').props.onPress();
  tree = screen.render();
  assert.equal(screen.states.at(-1).muted, false);
  assert.equal(screen.enabled.at(-1), true);

  screen.appState('background');
  assert.equal(screen.enabled.at(-1), false);
  screen.appState('active');
  assert.equal(screen.enabled.at(-1), true);
  screen.error(new Error('connection failed'));
  tree = screen.render();
  assert.equal(screen.enabled.at(-1), false);
  assert.equal(screen.states.at(-1).muted, true);
  await screen.button(tree, 'Leave room').props.onPress();
  screen.render();
  assert.equal(screen.states.at(-1).available, false);
  assert.equal(screen.states.at(-1).muted, true);
});

test('compact route controls select actual Android routes and request Bluetooth on resync', async () => {
  const screen = createScreen();
  let tree = screen.render();
  assert.equal(screen.button(tree, 'HANDS FREE').props.disabled, true);
  assert.equal(screen.button(tree, '🎧 HEADSET').props.disabled, true);
  assert.equal(screen.button(tree, 'HANDS FREE').props.style[0].height, 48);
  assert.equal(screen.button(tree, '🎧 HEADSET').props.style[0].height, 48);
  await screen.button(tree, 'Create room').props.onPress();
  tree = screen.render();
  await screen.button(tree, '🔊 SPEAKER').props.onPress();
  assert.equal(screen.routeSelections.at(-1), 'SPEAKER_PHONE');
  tree = screen.render();
  await screen.button(tree, '🔄').props.onPress();
  assert.equal(screen.routeSelections.at(-1), 'BLUETOOTH');
  screen.setRoute({ bluetoothAvailable: false, selected: 'SPEAKER_PHONE' });
  tree = screen.render();
  await screen.button(tree, '🎧 HEADSET').props.onPress();
  assert.equal(screen.routeSelections.length, 2);
  tree = screen.render();
  assert.ok(JSON.stringify(tree).includes('NO BT'));
});

test('preview rooms cannot enable audio from map control', async () => {
  const screen = createScreen({ live: false });
  const tree = screen.render();
  await screen.button(tree, 'Create room').props.onPress();
  screen.render();
  assert.equal(screen.states.at(-1).available, false);
  screen.ref.current.toggleMute();
  assert.deepEqual(screen.enabled, []);
});

test('pilot row shows open audio and animates orange while speaking', async () => {
  const screen = createScreen();
  const tree = screen.render();
  await screen.button(tree, 'Create room').props.onPress();
  screen.participants({ a: { name: 'Rider A', live: true, isAudioOpen: true, isSpeaking: true } });
  const row = screen.renderPilot(screen.render());
  assert.match(row.props.accessibilityLabel, /Rider A, Audio open, Speaking/);
  assert.equal(row.children[0].type, 'Animated.View');
  assert.equal(row.children[0].props.style[0].backgroundColor, '#FF6600');
  assert.equal(row.children[1].props.style[1].backgroundColor, '#38c96b');
  assert.equal(screen.animations.length, 1);
});

test('iOS shows Bluetooth as unavailable rather than a fabricated status', async () => {
  const screen = createScreen({ platform: 'ios' });
  const tree = screen.render();
  await screen.button(tree, 'Create room').props.onPress();
  const joined = screen.render();
  assert.equal(screen.button(joined, '🎧 HEADSET').props.disabled, true);
  assert.ok(JSON.stringify(joined).includes('BT UNAVAILABLE'));
});

test('map button invokes the intercom control or opens the intercom when unavailable', () => {
  const parser = require('@babel/parser');
  const traverse = require('@babel/traverse').default;
  const generate = require('@babel/generator').default;
  const source = fs.readFileSync(require.resolve('../App.js'), 'utf8');
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });
  let handler;
  let intercomProps;
  traverse(ast, {
    JSXOpeningElement(path) {
      const { name, attributes } = path.node;
      if (name.name === 'IntercomScreen') intercomProps = attributes;
      if (name.name !== 'TouchableOpacity') return;
      const label = attributes.find((attribute) => attribute.name?.name === 'accessibilityLabel');
      if (!label || !generate(label).code.includes('intercomControl.available')) return;
      handler = attributes.find((attribute) => attribute.name?.name === 'onPress').value.expression;
    },
  });
  assert.ok(handler);
  assert.ok(intercomProps.some((attribute) => attribute.name?.name === 'ref' && attribute.value.expression.name === 'intercomRef'));
  assert.ok(intercomProps.some((attribute) => attribute.name?.name === 'onControlChange' && attribute.value.expression.name === 'setIntercomControl'));
  let toggled = 0;
  let opened = 0;
  const context = {
    intercomControl: { available: true },
    intercomRef: { current: { toggleMute: () => { toggled += 1; } } },
    openIntercom: () => { opened += 1; },
  };
  const press = vm.runInNewContext(`(${generate(handler).code})`, context);
  press();
  assert.equal(toggled, 1);
  assert.equal(opened, 0);
  context.intercomControl.available = false;
  press();
  assert.equal(toggled, 1);
  assert.equal(opened, 1);
});
