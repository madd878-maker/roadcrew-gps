import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Alert, Platform } from 'react-native';

const ANDROID_NOTIFICATION_CHANNEL_ID = 'roadcrew_alerts';

function getProjectId() {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

export async function inicialitzarNotificacions() {
  try {
    if (!getProjectId()) {
      console.warn('Falta el projectId d’EAS. Les notificacions push estan desactivades.');
      return;
    }

    await registrarNotificacionsPushAsync();
  } catch (error) {
    console.error('Error registrant notificacions push de RoadCrew:', error);
  }
}

export async function registrarNotificacionsPushAsync() {
  const projectId = getProjectId();

  if (!projectId) {
    throw new Error(
      'Falta el projectId d’EAS. Configura expo.extra.eas.projectId abans de registrar notificacions push.'
    );
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_NOTIFICATION_CHANNEL_ID, {
      name: 'Alertes RoadCrew',
      importance: AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6600',
      sound: 'default',
    });
  }

  const { status: estatExistent } = await Notifications.getPermissionsAsync();
  let estatFinal = estatExistent;

  if (estatExistent !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    estatFinal = status;
  }

  if (estatFinal !== 'granted') {
    Alert.alert(
      'Avís de la Crew',
      'Si desactives les notificacions, no rebràs els avisos en temps real dels xats ni de les quedades de ruta.'
    );
    return null;
  }

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    return token;
  } catch (error) {
    console.error('No s’ha pogut obtenir el token push de RoadCrew:', error);
    throw error;
  }
}
