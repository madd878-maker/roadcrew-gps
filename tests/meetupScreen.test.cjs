const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const babel = require('@babel/core');

function compile(file, jsx = false) {
  return babel.transformSync(fs.readFileSync(require.resolve(`../${file}`), 'utf8'), {
    configFile: false,
    plugins: [
      ...(jsx ? [require.resolve('@babel/plugin-transform-react-jsx')] : []),
      require.resolve('@babel/plugin-transform-modules-commonjs'),
    ],
  }).code;
}

test('creates and restores a ride, preserves pending requests, and reports write failures', async () => {
  let stored = null;
  let failRead = false;
  let failWrite = false;
  const storage = {
    getItem: async () => {
      if (failRead) throw new Error('read failed');
      return stored;
    },
    setItem: async (_key, value) => {
      if (failWrite) throw new Error('disk full');
      stored = value;
    },
  };
  const storageExports = {};
  vm.runInNewContext(compile('meetupStorage.js'), {
    exports: storageExports,
    require: () => storage,
  });

  const components = new Map();
  let current;
  let hook;
  let effects = [];
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState(initial) {
      const state = current;
      const position = hook++;
      if (!(position in state)) state[position] = typeof initial === 'function' ? initial() : initial;
      return [state[position], (next) => {
        state[position] = typeof next === 'function' ? next(state[position]) : next;
      }];
    },
    useRef(initial) {
      const position = hook++;
      if (!(position in current)) current[position] = { current: initial };
      return current[position];
    },
    useMemo(callback, dependencies) {
      const position = hook++;
      const old = current[position];
      if (!old || dependencies.some((value, i) => value !== old.dependencies[i])) {
        current[position] = { dependencies, value: callback() };
      }
      return current[position].value;
    },
    useEffect(callback, dependencies) {
      const state = current;
      const position = hook++;
      const old = state[position];
      if (!old || dependencies.some((value, i) => value !== old.dependencies[i])) {
        effects.push(() => {
          if (old?.cleanup) old.cleanup();
          state[position] = { dependencies, cleanup: callback() };
        });
      }
    },
  };
  const alerts = [];
  const shareCalls = [];
  let pendingLapShare = null;
  let pickerResult = { canceled: true };
  let pickerError = false;
  let cameraGranted = true;
  let cameraCalls = 0;
  const imagePicker = {
    requestCameraPermissionsAsync: async () => ({ granted: cameraGranted }),
    launchCameraAsync: async () => {
      cameraCalls += 1;
      if (pickerError) throw new Error('camera failed');
      return pickerResult;
    },
    launchImageLibraryAsync: async () => {
      if (pickerError) throw new Error('picker failed');
      return pickerResult;
    },
  };
  const permissionStatuses = ['denied', 'granted'];
  let requestedContactFields = [];
  const contacts = {
    Contact: {
      getAllDetails: async (fields) => {
        requestedContactFields = fields;
        return [
          { id: 'contact-4', fullName: 'zoe', phones: [{ number: '600 000 004' }] },
          { id: 'contact-2', givenName: 'Laia', familyName: 'Serra', phones: [{ number: '600 000 002' }] },
          { id: 'contact-1', fullName: 'Joana', phones: [{ number: '600 000 001' }] },
          { id: 'contact-5', fullName: 'Àlex', phones: [{ number: '600 000 005' }] },
          { id: 'contact-3', fullName: 'No telèfon' },
        ];
      },
    },
    ContactField: {
      FULL_NAME: 'fullName',
      GIVEN_NAME: 'givenName',
      FAMILY_NAME: 'familyName',
      PHONES: 'phones',
    },
    requestPermissionsAsync: async () => ({ status: permissionStatuses.shift() }),
  };
  const rn = new Proxy({
    Platform: { OS: 'android' },
    StyleSheet: { create: (styles) => styles },
    Alert: { alert: (...args) => alerts.push(args) },
    Vibration: { vibrate() {} },
    Share: {
      share: async (...args) => {
        shareCalls.push(args);
        return { action: 'sharedAction' };
      },
    },
  }, { get: (target, key) => target[key] || key });
  const screenExports = {};
  const wallPosts = [{ id: 'demo', authorId: 'other', authorName: 'Joan_Monster', vehicleName: 'Kawasaki Ninja 650', text: 'Bona sortida avui per la collada de Toses. Asfalt net i pneumàtics calents! 🏍️🔥' }];
  const wallComments = {};
  let failWallPost = false;
  let waitForWallPost = null;
  let wallPostCalls = 0;
  const listeners = new Map();
  const emit = (path) => listeners.get(path)?.(path === 'wall_posts' ? [...wallPosts] : [...(wallComments[path] ?? [])]);
  const social = {
    subscribeCollection: async (path, onData) => {
      const key = path.join('/');
      listeners.set(key, onData);
      emit(key);
      return () => listeners.delete(key);
    },
    createWallPost: async (post) => {
      wallPostCalls += 1;
      if (failWallPost) throw Object.assign(new Error('upload failed'), { code: 'storage/unauthorized' });
      if (waitForWallPost) await waitForWallPost;
      if (post.multimedia) post = { ...post, multimedia: { type: post.multimedia.type, uri: 'https://storage.example/media' } };
      wallPosts.unshift({ ...post, id: `post-${wallPosts.length}`, authorId: 'user' });
      emit('wall_posts');
    },
    createComment: async (_parent, id, text, authorName) => {
      const path = `wall_posts/${id}/comments`;
      wallComments[path] = [...(wallComments[path] ?? []), { id: 'comment', text: text.trim(), authorName, authorId: 'user' }];
      emit(path);
    },
    deleteWallPost: async (id) => {
      wallPosts.splice(wallPosts.findIndex((post) => post.id === id), 1);
      emit('wall_posts');
    },
    setWallLike: async (id, liked) => {
      wallPosts.find((post) => post.id === id).likedBy = liked ? ['user'] : [];
      emit('wall_posts');
    },
  };
  vm.runInNewContext(compile('ModulSocialRoadCrew.js', true), {
    exports: screenExports,
    require(name) {
      if (name === 'react') return React;
      if (name === 'react-native') return rn;
      if (name === 'expo-contacts') return contacts;
      if (name === 'expo-image-picker') return imagePicker;
      if (name === 'expo-video') return { VideoView: 'VideoView', useVideoPlayer: () => ({ addListener: () => ({ remove() {} }) }) };
      if (name === '@expo/vector-icons') return { Ionicons: 'Ionicons', FontAwesome5: 'FontAwesome5' };
      if (name === './meetupStorage') return storageExports;
      if (name === './firestoreSocial') return social;
      if (name === './firebaseAuth') return { ensureFirebaseUser: async () => ({ uid: 'user' }) };
      throw new Error(`Unexpected dependency: ${name}`);
    },
    console: { error() {}, warn() {} },
  });

  function expand(node) {
    if (node == null || typeof node === 'boolean') return null;
    if (Array.isArray(node)) return node.map(expand).filter((child) => child !== null);
    if (typeof node !== 'object') return node;
    if (typeof node.type === 'function') {
      if (!components.has(node.type)) components.set(node.type, []);
      current = components.get(node.type);
      hook = 0;
      return expand(node.type(node.props));
    }
    const children = [...node.props.children];
    if (node.type === 'FlatList') children.push(...node.props.data.map((item) => node.props.renderItem({ item })));
    return { ...node, props: { ...node.props, children: expand(children) } };
  }
  function render() {
    effects = [];
    const tree = expand(React.createElement(screenExports.default, {
      idioma: 'es', driverName: 'Alex', vehicleName: 'Honda',
      officialCircuits: [{ name: 'Circuit de Barcelona-Catalunya 🇪🇸' }, { name: 'Circuit de Calafat 🇪🇸' }],
      savedCircuits: [{
        id: 7,
        name: 'Circuit de prova',
        topLaps: [{
          id: 'lap-1',
          timeMs: 83450,
          driverName: 'Alex',
          vehicle: 'Honda',
          createdAt: '2026-11-11T08:00:00.000Z',
        }],
      }],
      pendingLapShare,
      onLapShareHandled: () => { pendingLapShare = null; },
    }));
    effects.forEach((effect) => effect());
    return tree;
  }
  function nodes(node, predicate) {
    if (!node || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap((child) => nodes(child, predicate));
    return [...(predicate(node) ? [node] : []), ...nodes(node.props.children, predicate)];
  }
  function label(tree, value) {
    const result = nodes(tree, (node) => node.props.accessibilityLabel === value)[0];
    assert.ok(result, `Missing ${value}`);
    return result;
  }
  function press(tree, value) { return label(tree, value).props.onPress(); }
  function pressVisibleModal(tree, value) {
    const modal = nodes(tree, (node) => node.type === 'Modal' && node.props.visible)[0];
    const target = nodes(modal, (node) => node.props.accessibilityLabel === value)[0];
    assert.ok(target, `Missing ${value} in visible modal`);
    return target.props.onPress();
  }
  function buttonWithText(tree, value) {
    return nodes(tree, (node) => node.type === 'TouchableOpacity' &&
      nodes(node.props.children, (child) => child.type === 'Text' && child.props.children.join('').includes(value)).length)[0];
  }
  function unmount() {
    for (const state of components.values()) {
      state.forEach((entry) => entry?.cleanup?.());
    }
    components.clear();
  }
  const flush = () => new Promise((resolve) => setImmediate(resolve));

  render();
  await flush();
  let tree = render();
  pendingLapShare = {
    circuitName: 'Circuit de prova',
    timeMs: 83450,
    driverName: 'Alex',
    vehicle: 'Honda',
  };
  tree = render();
  tree = render();
  press(tree, 'Publicar en el muro');
  tree = render();
  assert.ok(label(tree, 'PUBLICAR EN EL MURO'));
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Tiempo de circuito: Circuit de prova · 01:23.45')).length);
  await press(tree, 'PUBLICAR EN EL MURO');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Tiempo de circuito: Circuit de prova')).length);
  pendingLapShare = {
    circuitName: 'Circuit de prova',
    timeMs: 83450,
    driverName: 'Alex',
    vehicle: 'Honda',
  };
  tree = render();
  tree = render();
  press(tree, 'Enviar a un chat');
  tree = render();
  press(tree, 'Chat de demostración · Tiempo de circuito');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Tiempo de circuito: Circuit de prova')).length);
  press(tree, 'Mur de contactes');
  tree = render();
  press(tree, '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Los tiempos guardados se pueden compartir')).length);
  assert.equal(label(tree, 'Texto de la publicación').props.maxLength, 280);
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === '280 caracteres restantes').length);
  press(tree, 'Opciones de la publicación de Joan_Monster');
  tree = render();
  assert.ok(label(tree, 'Compartir'));
  assert.ok(label(tree, 'Reenviar a un chat'));
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Eliminar publicación').length, 0);
  await label(tree, 'Compartir').props.onPress();
  await flush();
  assert.ok(shareCalls[0][0].message.includes('Bona sortida avui'));
  press(tree, 'Opciones de la publicación de Joan_Monster');
  tree = render();
  press(tree, 'Reenviar a un chat');
  tree = render();
  press(tree, 'Chat de demostración · Reenviar a un chat');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Publicación reenviada').length);
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Bona sortida avui per la collada de Toses. Asfalt net i pneumàtics calents! 🏍️🔥').length);
  press(tree, 'Mur de contactes');
  tree = render();
  label(tree, 'Texto de la publicación').props.onChangeText('a'.repeat(280));
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === '0 caracteres restantes').length);
  label(tree, 'Texto de la publicación').props.onChangeText('   ');
  tree = render();
  await press(tree, 'PUBLICAR EN EL MURO');
  assert.ok(alerts.some((alert) => alert[1].includes('Añade texto')));
  label(tree, 'Texto de la publicación').props.onChangeText('  Mi ruta  ');
  tree = render();
  press(tree, 'Adjuntar circuito oficial');
  tree = render();
  press(tree, 'Volver');
  tree = render();
  assert.equal(label(tree, 'Texto de la publicación').props.value, '  Mi ruta  ');
  press(tree, 'Adjuntar circuito oficial');
  tree = render();
  press(tree, 'Circuit de Barcelona-Catalunya 🇪🇸');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Circuito adjuntado: Circuit de Barcelona-Catalunya')).length);
  press(tree, 'Quitar el circuito');
  tree = render();
  assert.ok(label(tree, 'Adjuntar circuito oficial'));
  press(tree, 'Adjuntar circuito oficial');
  tree = render();
  press(tree, 'Circuit de Calafat 🇪🇸');
  tree = render();
  await press(tree, 'PUBLICAR EN EL MURO');
  tree = render();
  const posts = nodes(tree, (node) => node.type === 'Text' && ['Mi ruta', 'Alex', 'Honda'].includes(node.props.children.join('')));
  assert.ok(posts.length >= 3);
  assert.equal(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Mi ruta')[0].props.children[0], 'Mi ruta');
  assert.equal(label(tree, 'Texto de la publicación').props.value, '');
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Circuito oficial: Circuit de Calafat')).length);
  press(tree, '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?');
  tree = render();
  press(tree, 'Adjuntar un tiempo de circuito');
  tree = render();
  press(tree, 'Circuit de prova, 01:23.45');
  tree = render();
  press(tree, 'PUBLICAR EN EL MURO');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Tiempo de circuito: Circuit de prova')).length);
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === '01:23.45').length);
  press(tree, 'Comentar Alex');
  tree = render();
  await flush();
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Todavía no hay comentarios.').length);
  assert.equal(label(tree, 'Enviar comentario').props.disabled, true);
  label(tree, 'Escribe un comentario...').props.onChangeText('  ¡Buen tiempo!  ');
  tree = render();
  await press(tree, 'Enviar comentario');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === '¡Buen tiempo!').length);
  assert.ok(label(tree, 'Comentar Alex'));
  press(tree, 'Opciones de la publicación de Alex');
  tree = render();
  assert.ok(label(tree, 'Eliminar publicación'));
  press(tree, 'Eliminar publicación');
  const deleteConfirmation = alerts.at(-1);
  assert.equal(deleteConfirmation[0], 'Eliminar publicación');
  await deleteConfirmation[2].find((option) => option.text === 'Eliminar publicación').onPress();
  tree = render();
  assert.equal(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Tiempo de circuito: Circuit de prova')).length, 1);
  press(tree, 'Xats de grup');
  tree = render();
  press(tree, 'CREAR NUEVO GRUPO');
  tree = render();
  await press(tree, 'Permitir acceso a los contactos');
  tree = render();
  assert.ok(alerts.some((alert) => alert[1] === 'No hay permiso para acceder a los contactos. Puedes volver a intentarlo aquí.'));
  await press(tree, 'Permitir acceso a los contactos');
  tree = render();
  assert.equal(Array.from(requestedContactFields).join(','), 'fullName,givenName,familyName,phones');
  assert.ok(label(tree, 'Añadir participante: Laia Serra'));
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Añadir participante: No telèfon').length, 0);
  const selectorList = nodes(tree, (node) => node.type === 'FlatList'
    && node.props.data.some((item) => item.name === 'Joana'))[0];
  assert.deepEqual(Array.from(selectorList.props.data, (item) => item.name), ['Àlex', 'Joana', 'Laia Serra', 'zoe']);
  press(tree, 'Añadir participante: Laia Serra');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Nombre del chat').length, 0);
  press(tree, 'Añadir participante: Joana');
  tree = render();
  assert.ok(label(tree, 'Nombre del chat'));
  label(tree, 'Nombre del chat').props.onChangeText('Grupo de prueba');
  tree = render();
  assert.ok(label(tree, 'Quitar participante: Joana'));
  press(tree, 'CREAR CHAT');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Grupo de prueba').length);
  press(tree, 'Abrir chat: Grupo de prueba');
  tree = render();
  press(tree, 'Participantes del grupo (2)');
  tree = render();
  assert.ok(label(tree, 'Quitar participante: Joana'));
  const participantsModal = nodes(tree, (node) => node.type === 'Modal' && node.props.visible)[0];
  assert.ok(nodes(participantsModal, (node) => node.type === 'Text' && node.props.children.join('') === 'Joana').length);
  assert.ok(nodes(participantsModal, (node) => node.type === 'Text' && node.props.children.join('') === 'Laia Serra').length);
  const participantList = nodes(participantsModal, (node) => node.type === 'ScrollView'
    && node.props.style?.maxHeight === 150)[0];
  assert.deepEqual(
    nodes(participantList, (node) => node.type === 'Text' && ['Joana', 'Laia Serra'].includes(node.props.children.join('')))
      .map((node) => node.props.children.join('')),
    ['Joana', 'Laia Serra'],
  );
  press(tree, 'Quitar participante: Joana');
  tree = render();
  pressVisibleModal(tree, 'Añadir participante: Joana');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Modal' && node.props.visible)
    .some((modal) => nodes(modal, (node) => node.props.accessibilityLabel === 'Quitar participante: Joana').length));
  nodes(tree, (node) => node.type === 'Modal' && node.props.visible)[0].props.onRequestClose();
  tree = render();
  assert.ok(label(tree, 'Participantes del grupo (2)'));
  label(tree, 'Escribir mensaje').props.onChangeText('Ens veiem dissabte!');
  tree = render();
  press(tree, 'Enviar mensaje');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Ens veiem dissabte!').length);
  press(tree, 'Volver a las conversaciones');
  tree = render();
  assert.ok(label(tree, 'Abrir chat: Grupo de prueba'));
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Ens veiem dissabte!').length);
  label(tree, 'Abrir chat: Grupo de prueba').props.onLongPress();
  assert.equal(alerts.at(-1)[0], 'Eliminar chat');
  assert.equal(alerts.at(-1)[2].find((option) => option.text === 'CANCELAR').style, 'cancel');
  tree = render();
  assert.ok(label(tree, 'Abrir chat: Grupo de prueba'));
  press(tree, 'Abrir chat: Grupo de prueba');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Ens veiem dissabte!').length);
  press(tree, 'Salir del grupo');
  const leaveConfirmation = alerts.at(-1);
  assert.equal(leaveConfirmation[0], 'Salir del grupo');
  leaveConfirmation[2].find((option) => option.text === 'Salir del grupo').onPress();
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Abrir chat: Grupo de prueba').length, 0);
  press(tree, 'CREAR NUEVO GRUPO');
  tree = render();
  label(tree, 'Nombre del chat').props.onChangeText('Grupo para eliminar');
  tree = render();
  press(tree, 'CREAR CHAT');
  tree = render();
  label(tree, 'Abrir chat: Grupo para eliminar').props.onLongPress();
  alerts.at(-1)[2].find((option) => option.text === 'Eliminar chat').onPress();
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Abrir chat: Grupo para eliminar').length, 0);
  press(tree, 'CREAR NUEVO GRUPO');
  tree = render();
  press(tree, 'Añadir participante: Joana');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Nombre del chat').length, 0);
  press(tree, 'CREAR CHAT');
  tree = render();
  assert.ok(label(tree, 'Abrir chat: Joana'));
  press(tree, 'Abrir chat: Joana');
  tree = render();
  label(tree, 'Escribir mensaje').props.onChangeText('Missatge previ');
  tree = render();
  press(tree, 'Enviar mensaje');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Missatge previ').length);
  press(tree, 'Volver a las conversaciones');
  tree = render();
  press(tree, 'Amigos');
  tree = render();
  const friendsList = nodes(tree, (node) => node.type === 'FlatList'
    && node.props.data.some((item) => item.name === 'Joana'))[0];
  assert.deepEqual(Array.from(friendsList.props.data, (item) => item.name), ['Àlex', 'Joana', 'Laia Serra', 'zoe']);
  press(tree, 'Abrir chat con: Joana');
  tree = render();
  assert.ok(label(tree, 'Escribir mensaje'));
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Missatge previ').length);
  label(tree, 'Escribir mensaje').props.onChangeText('Hola Joana');
  tree = render();
  press(tree, 'Enviar mensaje');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Hola Joana').length);
  press(tree, 'Volver a las conversaciones');
  tree = render();
  assert.ok(label(tree, 'Abrir chat: Joana'));
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Abrir chat: Joana').length, 1);
  press(tree, 'Abrir chat: Joana');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Hola Joana').length);
  press(tree, 'Volver a las conversaciones');
  tree = render();
  const directChat = label(tree, 'Abrir chat: Joana');
  directChat.props.onAccessibilityAction({ nativeEvent: { actionName: 'delete' } });
  assert.equal(alerts.at(-1)[0], 'Eliminar chat');
  alerts.at(-1)[2].find((option) => option.text === 'Eliminar chat').onPress();
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Abrir chat: Joana').length, 0);
  press(tree, 'Amigos');
  tree = render();
  press(tree, 'Abrir chat con: Joana');
  tree = render();
  assert.equal(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('') === 'Hola Joana').length, 0);
  press(tree, 'Volver a las conversaciones');
  tree = render();
  label(tree, 'Abrir chat: Joana').props.onLongPress();
  alerts.at(-1)[2].find((option) => option.text === 'Eliminar chat').onPress();
  tree = render();
  label(tree, 'Abrir chat: Chat de demostración').props.onLongPress();
  alerts.at(-1)[2].find((option) => option.text === 'Eliminar chat').onPress();
  tree = render();
  const chatList = nodes(tree, (node) => node.type === 'FlatList' && node.props.ListEmptyComponent?.props.children[0] === 'Todavía no hay conversaciones.')[0];
  assert.ok(chatList);
  assert.equal(chatList.props.data.length, 0);
  press(tree, 'Mur de contactes');
  tree = render();
  press(tree, '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Quitar el circuito').length, 0);
  pickerResult = { canceled: false, assets: [{ uri: 'file:///photo.jpg', type: 'image' }] };
  await press(tree, 'Añadir foto o vídeo');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Image' && node.props.source.uri === 'file:///photo.jpg').length);
  failWallPost = true;
  await press(tree, 'PUBLICAR EN EL MURO');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Image' && node.props.source.uri === 'file:///photo.jpg').length);
  assert.ok(alerts.some((alert) => alert[0] === 'No se pudo conectar o guardar en el muro.'));
  assert.ok(alerts.some((alert) => alert[1]?.includes('storage/unauthorized') && alert[1]?.includes('upload failed')));
  failWallPost = false;
  let finishUpload;
  waitForWallPost = new Promise((resolve) => { finishUpload = resolve; });
  const publish = press(tree, 'PUBLICAR EN EL MURO');
  const count = wallPostCalls;
  await press(tree, 'PUBLICAR EN EL MURO');
  assert.equal(wallPostCalls, count);
  tree = render();
  assert.equal(label(tree, 'PUBLICAR EN EL MURO').props.disabled, true);
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Publicando...')).length);
  finishUpload();
  await publish;
  waitForWallPost = null;
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Image' && node.props.source.uri === 'https://storage.example/media').length);
  press(tree, '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Quitar archivo').length, 0);
  cameraGranted = false;
  await press(tree, 'Cámara');
  assert.equal(cameraCalls, 0);
  assert.ok(alerts.some((alert) => alert[1]?.includes('permiso de cámara')));
  cameraGranted = true;
  pickerResult = { canceled: false, assets: [{ uri: 'file:///captured.jpg', type: 'image' }] };
  await press(tree, 'Cámara');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Image' && node.props.source.uri === 'file:///captured.jpg').length);
  pickerResult = { canceled: true };
  await press(tree, 'Cámara');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Image' && node.props.source.uri === 'file:///captured.jpg').length);
  press(tree, 'Quitar archivo');
  tree = render();
  pickerResult = { canceled: false, assets: [{ uri: 'file:///video.mp4', type: 'video' }] };
  await press(tree, 'Cámara');
  tree = render();
  assert.ok(label(tree, 'Reproducir vídeo'));
  press(tree, 'Quitar archivo');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Quitar archivo').length, 0);
  pickerResult = { canceled: true };
  await press(tree, 'Añadir foto o vídeo');
  tree = render();
  assert.equal(nodes(tree, (node) => node.props.accessibilityLabel === 'Quitar archivo').length, 0);
  pickerError = true;
  await press(tree, 'Añadir foto o vídeo');
  assert.ok(alerts.some((alert) => alert[1]?.includes('No se pudo abrir')));
  pickerError = false;
  pickerResult = { canceled: false, assets: [{ uri: 'file:///video.mp4', type: 'video' }] };
  await press(tree, 'Añadir foto o vídeo');
  tree = render();
  await press(tree, 'PUBLICAR EN EL MURO');
  tree = render();
  assert.ok(label(tree, 'Reproducir vídeo'));
  assert.equal(wallPosts[0].multimedia.uri, 'https://storage.example/media');
  assert.equal(wallPosts[0].multimedia.type, 'video');
  await press(tree, 'Donar like');
  tree = render();
  assert.ok(label(tree, 'Treure like'));
  press(tree, 'Quedadas');
  tree = render();
  await press(tree, 'SOLICITAR INSCRIPCIÓN');
  assert.equal(JSON.parse(stored).find((ride) => ride.id === 'demo-2').estatUsuari, 'pendent');
  tree = render();
  press(tree, 'ORGANIZAR NUEVA SALIDA');
  tree = render();
  label(tree, 'Zona o ruta').props.onChangeText('Ruta nueva');
  label(tree, 'Punto de encuentro exacto').props.onChangeText('Gasolinera');
  label(tree, 'Hora y fecha').props.onChangeText('Domingo');
  tree = render();
  failWrite = true;
  await buttonWithText(tree, 'CREAR QUEDADA').props.onPress();
  assert.ok(alerts.some((alert) => alert[1]?.includes('No se pudieron guardar')));
  assert.ok(!JSON.parse(stored).some((ride) => ride.zona === 'Ruta nueva'));
  failWrite = false;
  tree = render();
  await buttonWithText(tree, 'CREAR QUEDADA').props.onPress();
  assert.ok(JSON.parse(stored).some((ride) => ride.zona === 'Ruta nueva'));
  unmount();
  render();
  await flush();
  tree = render();
  press(tree, 'Quedadas');
  tree = render();
  assert.ok(buttonWithText(tree, 'SOLICITUD PENDIENTE'));
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Ruta nueva')).length);
  unmount();
  const saved = stored;
  failRead = true;
  render();
  await flush();
  tree = render();
  assert.ok(buttonWithText(tree, 'Volver a intentar'));
  assert.equal(stored, saved);
  failRead = false;
  buttonWithText(tree, 'Volver a intentar').props.onPress();
  render();
  await flush();
  tree = render();
  press(tree, 'Quedadas');
  tree = render();
  assert.ok(nodes(tree, (node) => node.type === 'Text' && node.props.children.join('').includes('Ruta nueva')).length);
  unmount();
});
