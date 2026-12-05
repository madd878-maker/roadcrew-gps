import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getAuth, getReactNativePersistence, initializeAuth, signInAnonymously } from 'firebase/auth';
import { initializeFirebase } from './firebaseConfig';

let authInstance;
let signInPromise;
let cachedUser = null;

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
  if (cachedUser && cachedUser.uid) {
    return Promise.resolve(cachedUser);
  }
  if (!signInPromise) {
    signInPromise = (async () => {
      const auth = getFirebaseAuth();
      await auth.authStateReady();
      let user = auth.currentUser;
      if (!user) {
        const credential = await signInAnonymously(auth);
        user = credential?.user;
      }
      if (!user) {
        throw new Error('Failed to get authenticated user: user is null');
      }
      if (typeof user.uid !== 'string' || !user.uid) {
        throw new Error(`Invalid user object: uid is ${typeof user.uid} (value: ${user.uid})`);
      }
      cachedUser = user;
      return user;
    })().catch((error) => {
      signInPromise = undefined;
      throw error;
    }).finally(() => {
      signInPromise = undefined;
    });
  }
  return signInPromise;
}
