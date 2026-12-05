import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';

Notifications.setNotificationHandler({
  handleNotification: async () => {
    const isForeground = AppState.currentState === 'active';
    return {
      shouldShowAlert: !isForeground,
      shouldShowBanner: !isForeground,
      shouldShowList: !isForeground,
      shouldPlaySound: !isForeground,
      shouldSetBadge: true,
    };
  },
});

function getProjectId() {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function dispararNotificacioLocal({ title, body, data = {} }) {
  try {
    if (AppState.currentState === 'active') return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'RoadCrew',
        body: body || '',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data,
      },
      trigger: null,
    });
  } catch {}
}

export async function registrarNotificacionsPushAsync() {
  try {
    const { status: estatExistent } = await Notifications.getPermissionsAsync();
    let estatFinal = estatExistent;
    if (estatExistent !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      estatFinal = status;
    }
    if (estatFinal !== 'granted') return null;

    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Alertes RoadCrew',
          // eslint-disable-next-line import/namespace
          importance: Notifications.AndroidImportance?.MAX || 4,
          vibrationPattern: [0, 250, 150, 250],
          // eslint-disable-next-line import/namespace
          lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC || 1,
          sound: 'default',
        });
      } catch {}
    }

    const projectId = getProjectId();
    if (!projectId) return null;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    return token;
  } catch {
    return null;
  }
}

export async function inicialitzarNotificacions() {
  try {
    const token = await registrarNotificacionsPushAsync();
    if (token) {
      const user = await ensureFirebaseUser();
      if (!user?.uid) return null;
      const db = getFirestore(initializeFirebase());
      await setDoc(doc(db, 'users', user.uid), { expoPushToken: token }, { merge: true });
    }
    return token;
  } catch {
    return null;
  }
}

export async function enviarPushRemota(targetUids = [], { title, body, data = {} }) {
  try {
    const me = await ensureFirebaseUser();
    if (!me?.uid) return;
    const cleanUids = Array.from(new Set((targetUids || []).filter((uid) => uid && uid !== me.uid)));
    if (!cleanUids.length) return;
    const db = getFirestore(initializeFirebase());
    const snaps = await Promise.all(cleanUids.map((uid) => getDoc(doc(db, 'users', uid)).catch(() => null)));
    const tokens = snaps
      .map((s) => (s && s.exists() ? s.data()?.expoPushToken : null))
      .filter((t) => typeof t === 'string' && t.startsWith('ExponentPushToken'));
    if (!tokens.length) return;
    const messages = tokens.map((to) => ({
      to,
      sound: 'default',
      priority: 'high',
      channelId: 'default',
      title: title || 'RoadCrew',
      body: body || '',
      data,
    }));
    const expoPushUrl = ['https:/', 'exp.host', '--', 'api', 'v2', 'push', 'send'].join('/');
    await fetch(expoPushUrl, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    }).catch((err) => {
      console.warn('Failed to send push notification:', err);
    });
  } catch (err) {
    console.error('Push notification service error:', err);
  }
}
