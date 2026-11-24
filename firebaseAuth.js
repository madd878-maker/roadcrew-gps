import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getAuth, getReactNativePersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { initializeFirebase } from './firebaseConfig';

let authInstance;
let signInPromise;

export function getFirebaseAuth() {
  if (authInstance) return authInstance;
  const app = initializeFirebase();
  if (Platform.OS === 'web') {
    authInstance = getAuth(app);
  } else {
    try {
      authInstance = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } catch (error) {
      if (error?.code !== 'auth/already-initialized') throw error;
      authInstance = getAuth(app);
    }
  }
  return authInstance;
}

export function ensureFirebaseUser() {
  if (!signInPromise) {
    signInPromise = (async () => {
      const auth = getFirebaseAuth();
      await auth.authStateReady();
      if (auth.currentUser) return auth.currentUser;
      const credential = await signInAnonymously(auth);
      return credential.user;
    })().finally(() => {
      signInPromise = undefined;
    });
  }
  return signInPromise;
}
