import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';

const ANDROID_NOTIFICATION_CHANNEL_ID = 'roadcrew_alerts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function getProjectId() {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function dispararNotificacioLocal({ title, body, data = {} }) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: title || 'RoadCrew',
        body: body || '',
        sound: 'default',
        data,
        ...(Platform.OS === 'android' ? { channelId: ANDROID_NOTIFICATION_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
  } catch {}
}

export async function inicialitzarNotificacions() {
  try {
    const token = await registrarNotificacionsPushAsync();
    if (token) {
      const user = await ensureFirebaseUser();
      const db = getFirestore(initializeFirebase());
      await setDoc(doc(db, 'users', user.uid), { expoPushToken: token }, { merge: true });
    }
    return token;
  } catch (error) {
    console.warn('Avís notificacions push de RoadCrew:', error);
    return null;
  }
}

export async function registrarNotificacionsPushAsync() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNEL_ID, {
      name: 'Alertes RoadCrew',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#00E676',
      sound: 'default',
    });
  }

  const { status: estatExistent } = await Notifications.getPermissionsAsync();
  let estatFinal = estatExistent;

  if (estatExistent !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    estatFinal = status;
  }

  if (estatFinal !== 'granted') return null;

  const projectId = getProjectId();
  if (!projectId) return null;

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    return token;
  } catch {
    return null;
  }
}

export async function enviarPushRemota(targetUids = [], { title, body, data = {} }) {
  try {
    const me = await ensureFirebaseUser();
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
      title: title || 'RoadCrew',
      body: body || '',
      data,
      channelId: ANDROID_NOTIFICATION_CHANNEL_ID,
    }));
    await fetch('https://exp.host', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    }).catch(() => {});
  } catch {}
}
