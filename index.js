import { AppRegistry } from 'react-native';
import { registerRootComponent } from 'expo';

import { Text, TextInput } from 'react-native';
import App from './App';
import { carService } from './carService';
carService.start();
Text.defaultProps = Text.defaultProps || {};
Text.defaultProps.maxFontSizeMultiplier = 1.1;
TextInput.defaultProps = TextInput.defaultProps || {};
TextInput.defaultProps.maxFontSizeMultiplier = 1.1;
import { ensureFirebaseUser } from './firebaseAuth';

ensureFirebaseUser().catch((error) => {
  console.warn('Firebase authentication failed:', error);
});

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

