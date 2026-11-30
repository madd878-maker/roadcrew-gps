import { AppRegistry } from 'react-native';
import AndroidAutoRoot from './AndroidAutoRoot';
import { registerRootComponent } from 'expo';

import App from './App';
import { ensureFirebaseUser } from './firebaseAuth';

ensureFirebaseUser().catch((error) => {
  console.warn('Firebase authentication failed:', error);
});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

AppRegistry.registerComponent('AutoPlayRoot', () => AndroidAutoRoot);
