import * as Updates from 'expo-updates';
/* eslint-disable no-undef, react-hooks/exhaustive-deps, react-hooks/immutability */
import Svg, { Line, Rect, G, Path, Circle as SvgCircle, Defs, ClipPath } from 'react-native-svg';
import { SPAIN_RADARS } from './radarsDatabase';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import * as NavigationBar from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  Switch,
  Text,
  TextInput,
  Vibration,
  View,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { useLocales } from 'expo-localization';
import * as Linking from 'expo-linking';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { sincronitzarRadarsAutomaticament, hasDownloadedZoneNear, downloadAndMergeZoneRadars } from './radarSync';
import SocialCrew from './ModulSocialRoadCrew';
import CommunityRoutesScreen, { getCommunityRouteTexts } from './CommunityRoutesScreen';
import IntercomScreen from './IntercomScreen';
import { buildRecordedRoute, validCoordinate, validRoute as validCommunityRoute, matchesRoute } from './communityRoutes';
import { clearRouteEmergencyAlert, createWallPost, ensureAuthenticatedUid, inviteFriendsToActiveRoute, leaveActiveRouteGroup, publishCircuitLapRecord, publishCommunityCircuit, uploadUserAvatar, uploadVehiclePhoto, syncUserGarageToCloud, publishOnlineRoute, publishRouteHazard, setRouteEmergencyAlert, setRouteFuelStop, subscribeCollection, subscribeLiveRiders, updateLiveRiderLocation, syncRouteNavigationStart, syncRouteNavigationStop, syncRoutePauseState, syncNextStepIndex, syncRouteReroute, subscribeRouteNavigationState, createGroupIntercomRoom, getGroupIntercomCode, subscribeToGroupIntercomCode, updateGroupMemberIntercomStatus, subscribeToGroupMembersIntercomStatus, backupSavedRoutesToCloud, restoreSavedRoutesFromCloud, subscribeToSavedRoutesSync } from './firestoreSocial';
import { inicialitzarNotificacions, dispararNotificacioLocal } from './pushNotifications';
import { carService, updateAutoState } from './carService';
import { CatPointerView, MouseDestinationView, DogPointerView, ParkDestinationView, ComicMissileView, CrosshairDestinationView, HudManeuverPointerView, MotoRiderPointerView, RallyDriftPointerView, UfoPointerView, PacRiderPointerView } from './AnimatedPointers';
import { fetchOsrmRoute } from './osrm';
import { findNearestGasStation } from './fuelService';
import FoodStopModal from './FoodStopModal';
import MotorAgendaModal from './MotorAgendaModal';
import TrackSetupModal from './TrackSetupModal';
import { ObdConfigModal } from './ObdLivePanel';
import { pickAndParseGpxFile } from './gpxTools';
import RouteSummaryModal from './RouteSummaryModal';
import ErrorBoundary from './ErrorBoundary';
import PocketModeOverlay, { PocketLockShield } from './PocketModeOverlay';
import TelemetrySensorsPanel from './TelemetrySensorsPanel';
import CircuitLapTimerScreen from './CircuitLapTimerScreen';
import { loadLocalBikerSpots, subscribeGlobalBikerSpots, searchNearbyRestaurantsOSM, saveOrRateBikerSpot } from './restaurantService';
import { subscribeMotorPois, subscribeMotorEvents, createMotorEvent, createMotorPoi, autoSyncUpcomingMotorEventsIfNeeded } from './motorPoiService';

import { geocodePlace, searchPlaces } from './geocoding';
import * as Speech from 'expo-speech';
import * as ImagePicker from 'expo-image-picker';
import {routeRecordingTexts, translations } from './translations';
import { styles } from './AppStyles';
import RanquingsCircuitsComponent, { CIRCUIT_COUNTRIES, matchCircuitKey } from './RanquingsCircuitsComponent';
import {
   describeStep,
   describeStepVoice,
   formatDistanceMeters,
  formatDuration,
  getNavigationTexts,
  getStepIcon,

} from './navigation';
import SplashScreen from './SplashScreen';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const APP_LINK_SCHEME = 'roadcrew';
const SHARED_SEGMENT_LINK_PATH = 'tram';
const DRIVER_PROFILE_STORAGE_KEY = '@roadcrew/driver-profile-v1';
const CIRCUIT_HISTORY_STORAGE_KEY = '@roadcrew/circuit-history-v1';
export const ROUTES_HISTORY_STORAGE_KEY = '@roadcrew/routes-history-v1';
const TIMED_SEGMENTS_STORAGE_KEY = '@roadcrew/timed-segments-v1';
const LEGAL_ACCEPTANCE_STORAGE_KEY = '@roadcrew/legal-accepted-v1';
const LEGACY_STORAGE_KEYS = {
  [DRIVER_PROFILE_STORAGE_KEY]: '@gps-motero/driver-profile-v1',
  [CIRCUIT_HISTORY_STORAGE_KEY]: '@gps-motero/circuit-history-v1',
  [ROUTES_HISTORY_STORAGE_KEY]: '@gps-motero/routes-history-v1',
  [TIMED_SEGMENTS_STORAGE_KEY]: '@gps-motero/timed-segments-v1',
};
const CIRCUIT_START_RADIUS_METERS = 35;
const MIN_CIRCUIT_DURATION_MS = 15000;
const TIMED_SEGMENT_RADIUS_METERS = 45;
const MIN_TIMED_SEGMENT_DURATION_MS = 5000;
const CIRCUIT_SPLIT_COUNT = 4;

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#202124' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#c4c7c9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#202124' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#555b61' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#858078' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#292b2d' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#111820' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#272c29' }] },
];
async function getMigratedStorageItem(key) {
  const value = await AsyncStorage.getItem(key);
  if (value !== null) return value;

  const legacyKey = LEGACY_STORAGE_KEYS[key];
  if (!legacyKey) return null;

  const legacyValue = await AsyncStorage.getItem(legacyKey);
  if (legacyValue !== null) {
    await AsyncStorage.setItem(key, legacyValue);
  }
  return legacyValue;
}

async function readRouteHistory() {
  const stored = await getMigratedStorageItem(ROUTES_HISTORY_STORAGE_KEY);
  if (stored === null) return [];
  let routes;
  try {
    routes = JSON.parse(stored);
  } catch {
    return [];
  }
  if (!Array.isArray(routes)) return [];
  const ids = new Set();
  const validList = [];
  for (const raw of routes) {
    if (!raw || !['string', 'number'].includes(typeof raw.id)) continue;
    const idStr = String(raw.id).trim();
    if (!idStr || ids.has(idStr)) continue;
    if (typeof raw.name !== 'string' || !raw.name.trim()) continue;
    if (!validCommunityRoute(raw) && !validCoordinate(raw)) continue;
    ids.add(idStr);
    validList.push({
      ...raw,
      description: typeof raw.description === 'string' ? raw.description : '',
    });
  }
  return validList;
}



const officialCircuitCountries = [
  {
    country: 'spain',
    circuits: [
      { name: 'Circuit de Barcelona-Catalunya 🇪🇸', latitude: 41.570, longitude: 2.261 },
      { name: 'MotorLand Aragón 🇪🇸', latitude: 41.078, longitude: -0.202 },
      { name: 'Circuit de Calafat 🇪🇸', latitude: 40.934, longitude: 0.841 },
      { name: 'Parcmotor Castellolí 🇪🇸', latitude: 41.597, longitude: 1.674 },
      { name: 'Circuito del Jarama 🇪🇸', latitude: 40.617, longitude: -3.585 },
      { name: 'Circuit d’Alcarràs 🇪🇸', latitude: 41.602, longitude: 0.455 },
      { name: 'Circuito de Jerez-Ángel Nieto 🇪🇸', latitude: 36.708, longitude: -6.034 },
      { name: 'Circuit Ricardo Tormo 🇪🇸', latitude: 39.486, longitude: -0.628 },
    ],
  },
  {
    country: 'germany',
    circuits: [{ name: 'Nürburgring Nordschleife 🇩🇪', latitude: 50.334, longitude: 6.942 }],
  },
  {
    country: 'italy',
    circuits: [{ name: 'Autodromo Nazionale Monza 🇮🇹', latitude: 45.618, longitude: 9.281 }],
  },
  {
    country: 'unitedKingdom',
    circuits: [{ name: 'Silverstone Circuit 🇬🇧', latitude: 52.078, longitude: -1.016 }],
  },
  {
    country: 'france',
    circuits: [{ name: 'Circuit de la Sarthe (Le Mans) 🇫🇷', latitude: 47.938, longitude: 0.222 }],
  },
  {
    country: 'portugal',
    circuits: [{ name: 'Autódromo Internacional do Algarve 🇵🇹', latitude: 37.231, longitude: -8.628 }],
  },
];

const initialLocation = { latitude: 41.385, longitude: 2.173 };

function buildSimulatedRoadLeg(origin, destination, useCurves) {
  const meanLatitude = ((origin.latitude + destination.latitude) / 2) * (Math.PI / 180);
  const longitudeScale = Math.max(Math.abs(Math.cos(meanLatitude)), 0.01);
  const deltaX = (destination.longitude - origin.longitude) * longitudeScale;
  const deltaY = destination.latitude - origin.latitude;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance === 0) return [origin, destination];

  return Array.from({ length: 11 }, (_, index) => {
    const progress = index / 10;
    const curve =
      distance *
      (useCurves ? 0.13 : 0.004) *
      Math.sin(progress * Math.PI) *
      Math.sin(progress * Math.PI * 3);

    return {
      latitude: origin.latitude + deltaY * progress + (deltaX / distance) * curve,
      longitude:
        origin.longitude + (deltaX * progress - (deltaY / distance) * curve) / longitudeScale,
    };
  });
}

// Dades d'exemple amb coordenades fictícies: substitueix-les per radars reals verificats.
const SECTION_RADARS = [
  {
    id: 'tram_c17_nord',
    limit: 100,
    road: 'C-17',
    start: { latitude: 41.6521, longitude: 2.2543 },
    end: { latitude: 41.6894, longitude: 2.2612 },
  },
];
const SECTION_RADAR_MAX_DURATION_MS = 30 * 60 * 1000;

function getDistanceKm(origin, destination) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(destination.latitude - origin.latitude);
  const longitudeDifference = radians(destination.longitude - origin.longitude);
  const originLatitude = radians(origin.latitude);
  const destinationLatitude = radians(destination.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function formatTime(milliseconds) {
  const safeTime = Math.max(0, milliseconds);
  const minutes = Math.floor(safeTime / 60000);
  const seconds = Math.floor((safeTime % 60000) / 1000);
  const centiseconds = Math.floor((safeTime % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

function isValidCoordinate(point) {
  return (
    Number.isFinite(point?.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}

function formatWeatherCompact(weatherCode, temperatureC) {
  const tempText = Number.isFinite(temperatureC) ? ` ${Math.round(temperatureC)}°C` : '';
  if (!Number.isFinite(weatherCode)) return Number.isFinite(temperatureC) ? `🌡️${tempText}` : '🌤️ --°C';
  if (weatherCode === 0) return `☀️${tempText}`;
  if (weatherCode >= 1 && weatherCode <= 2) return `⛅${tempText}`;
  if (weatherCode === 3) return `☁️${tempText}`;
  if (weatherCode >= 45 && weatherCode <= 48) return `🌫️${tempText}`;
  if (weatherCode >= 51 && weatherCode <= 57) return `🌦️${tempText}`;
  if ((weatherCode >= 61 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)) return `🌧️${tempText}`;
  if ((weatherCode >= 71 && weatherCode <= 77) || (weatherCode >= 85 && weatherCode <= 86)) return `❄️${tempText}`;
  if (weatherCode >= 95 && weatherCode <= 99) return `⛈️${tempText}`;
  return `🌤️${tempText}`;
}

function formatWeatherSummary(weatherCode, temperatureC, lang, t) {
  const isEs = lang === 'es';
  const tempText = Number.isFinite(temperatureC) ? ` · ${Math.round(temperatureC)}°C` : '';
  if (!Number.isFinite(weatherCode)) {
    return Number.isFinite(temperatureC) ? `🌡️ ${Math.round(temperatureC)}°C` : (t?.noDataWeather || 'No data');
  }
  if (weatherCode === 0) return `☀️ ${t?.sunWeather || 'Sun'}${tempText}`;
  if (weatherCode >= 1 && weatherCode <= 2) return `⛅ ${t?.partlyCloudyWeather || 'Partly cloudy'}${tempText}`;
  if (weatherCode === 3) return `☁️ ${t?.cloudyWeather || 'Cloudy'}${tempText}`;
  if (weatherCode >= 45 && weatherCode <= 48) return `🌫️ ${t?.fogWeather || 'Foggy'}${tempText}`;
  if (weatherCode >= 51 && weatherCode <= 57) return `🌦️ ${t?.drizzleWeather || 'Drizzle'}${tempText}`;
  if ((weatherCode >= 61 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)) return `🌧️ ${t?.rainWeather || 'Rain'}${tempText}`;
  if ((weatherCode >= 71 && weatherCode <= 77) || (weatherCode >= 85 && weatherCode <= 86)) return `❄️ ${t?.snowWeather || 'Snow'}${tempText}`;
  if (weatherCode >= 95 && weatherCode <= 99) return `⛈️ ${t?.stormWeather || 'Stormy'}${tempText}`;
  return `🌤️${tempText || ' --'}`;
}

async function fetchCurrentWeatherSnapshot(coords) {
  if (!coords || !Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return null;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code&current_weather=true`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const cur = data?.current || data?.current_weather;
    if (!cur) return null;
    const temp = typeof cur.temperature_2m === 'number' ? cur.temperature_2m : cur.temperature;
    const code = typeof cur.weather_code === 'number' ? cur.weather_code : cur.weathercode;
    console.log('🌤️ Meteo carregada:', temp, code);
    return {
      temperatureC: typeof temp === 'number' ? temp : null,
      weatherCode: typeof code === 'number' ? code : null,
    };
  } catch (e) {
    console.warn('⚠️ Error meteo:', e);
    return null;
  }
}

function createTimedSegmentShareUrl(segment) {
  const data = JSON.stringify({
    v: 1,
    n: segment.name,
    a: [segment.startPoint.latitude, segment.startPoint.longitude],
    b: [segment.endPoint.latitude, segment.endPoint.longitude],
  });
  return Linking.createURL(SHARED_SEGMENT_LINK_PATH, {
    scheme: APP_LINK_SCHEME,
    queryParams: { data },
  });
}

// Returns null for unrelated links and { invalid: true } for malformed segment links.
function parseSharedTimedSegmentUrl(url) {
  let parsed;
  try {
    parsed = Linking.parse(url);
  } catch {
    return null;
  }
  if (parsed.hostname !== SHARED_SEGMENT_LINK_PATH && parsed.path !== SHARED_SEGMENT_LINK_PATH) {
    return null;
  }
  try {
    const shared = JSON.parse(String(parsed.queryParams?.data));
    const name = typeof shared?.n === 'string' ? shared.n.trim() : '';
    const startPoint = { latitude: shared?.a?.[0], longitude: shared?.a?.[1] };
    const endPoint = { latitude: shared?.b?.[0], longitude: shared?.b?.[1] };
    const distanceKm = getDistanceKm(startPoint, endPoint);
    if (
      shared.v !== 1 ||
      !name ||
      name.length > 60 ||
      !isValidCoordinate(startPoint) ||
      !isValidCoordinate(endPoint) ||
      distanceKm < 0.02 ||
      distanceKm > 500
    ) {
      return { invalid: true };
    }
    return { name, startPoint, endPoint, distanceKm };
  } catch {
    return { invalid: true };
  }
}

function parseGroupInvitationId(value) {
  const input = value.trim();
  if (/^[a-z0-9-]{1,80}$/i.test(input)) return input;

  const url = input.match(/[a-z][a-z0-9+.-]*:\/\/[^\s]+/i)?.[0];
  if (!url) return null;

  let parsed;
  try {
    parsed = Linking.parse(url);
  } catch {
    return null;
  }
  const path = parsed.path?.replace(/^\/+/, '');
  const groupId = parsed.queryParams?.id;
  return (parsed.hostname === 'group' || path === 'group') &&
    typeof groupId === 'string' &&
    /^[a-z0-9-]{1,80}$/i.test(groupId)
    ? groupId
    : null;
}

function createTimedSegmentId(existingIds) {
  return Math.max(Date.now(), ...existingIds);
}

function getClosestPathProgress(point, path) {
  const meanLatitude = (point.latitude * Math.PI) / 180;
  const metersPerLongitudeDegree = 111320 * Math.max(Math.cos(meanLatitude), 0.01);
  const metersPerLatitudeDegree = 110540;
  let totalDistance = 0;
  const distances = path.slice(1).map((coordinate, index) => {
    const previous = path[index];
    const deltaX = (coordinate.longitude - previous.longitude) * metersPerLongitudeDegree;
    const deltaY = (coordinate.latitude - previous.latitude) * metersPerLatitudeDegree;
    const length = Math.hypot(deltaX, deltaY);
    totalDistance += length;
    return length;
  });
  if (totalDistance === 0) return null;

  let traversedDistance = 0;
  let closestDistance = Infinity;
  let closestProgress = null;
  let traveledMetersAtClosest = 0;
  path.slice(1).forEach((coordinate, index) => {
    const previous = path[index];
    const startX = (previous.longitude - point.longitude) * metersPerLongitudeDegree;
    const startY = (previous.latitude - point.latitude) * metersPerLatitudeDegree;
    const deltaX = (coordinate.longitude - previous.longitude) * metersPerLongitudeDegree;
    const deltaY = (coordinate.latitude - previous.latitude) * metersPerLatitudeDegree;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    const fraction = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, -(startX * deltaX + startY * deltaY) / lengthSquared));
    const distance = Math.hypot(startX + fraction * deltaX, startY + fraction * deltaY);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestProgress = (traversedDistance + distances[index] * fraction) / totalDistance;
      traveledMetersAtClosest = traversedDistance + distances[index] * fraction;
    }
    traversedDistance += distances[index];
  });

  return { distanceMeters: closestDistance, progress: closestProgress, traveledMeters: traveledMetersAtClosest, totalLengthMeters: totalDistance };
}

function normalizeSearchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const POINTER_OPTIONS = [
  { id: 'arrow', img: require('./assets/pointers/arrow.png'), l: { ca: 'Fletxa', es: 'Flecha', en: 'Arrow', fr: 'Flèche', de: 'Pfeil' } },
  { id: 'arrow_yellow', img: require('./assets/pointers/arrow_yellow.png'), l: { ca: 'Fletxa Groga', es: 'Flecha Amarilla', en: 'Yellow Arrow', fr: 'Flèche Jaune', de: 'Gelber Pfeil' } },
  { id: 'arrow_red', img: require('./assets/pointers/arrow_red.png'), l: { ca: 'Fletxa Vermella', es: 'Flecha Roja', en: 'Red Arrow', fr: 'Flèche Rouge', de: 'Roter Pfeil' } },
  { id: 'arrow_blue', img: require('./assets/pointers/arrow_blue.png'), l: { ca: 'Fletxa Blava', es: 'Flecha Azul', en: 'Blue Arrow', fr: 'Flèche Bleue', de: 'Blauer Pfeil' } },
  { id: 'arrow3d_orange', img: require('./assets/pointers/arrow3d_orange.png'), l: { ca: 'Delta Taronja', es: 'Delta Naranja', en: 'Orange Delta', fr: 'Delta Orange', de: 'Oranges Delta' } },
  { id: 'arrow3d_green', img: require('./assets/pointers/arrow3d_green.png'), l: { ca: 'Delta Verd', es: 'Delta Verde', en: 'Green Delta', fr: 'Delta Vert', de: 'Grünes Delta' } },
  { id: 'arrow3d_blue', img: require('./assets/pointers/arrow3d_blue.png'), l: { ca: 'Delta Blau', es: 'Delta Azul', en: 'Blue Delta', fr: 'Delta Bleu', de: 'Blaues Delta' } },
  { id: 'arrow3d_red', img: require('./assets/pointers/arrow3d_red.png'), l: { ca: 'Delta Vermell', es: 'Delta Rojo', en: 'Red Delta', fr: 'Delta Rouge', de: 'Rotes Delta' } },
  { id: 'moto_yellow', img: require('./assets/pointers/moto_yellow.png'), l: { ca: 'Moto Groga', es: 'Moto Amarilla', en: 'Yellow Moto', fr: 'Moto Jaune', de: 'Gelbes Bike' } },
  { id: 'moto_orange', img: require('./assets/pointers/moto_orange.png'), l: { ca: 'Moto Taronja', es: 'Moto Naranja', en: 'Orange Moto', fr: 'Moto Orange', de: 'Oranges Bike' } },
  { id: 'moto_blue', img: require('./assets/pointers/moto_blue.png'), l: { ca: 'Moto Blava', es: 'Moto Azul', en: 'Blue Moto', fr: 'Moto Bleue', de: 'Blaues Bike' } },
  { id: 'moto_red', img: require('./assets/pointers/moto_red.png'), l: { ca: 'Moto Vermella', es: 'Moto Roja', en: 'Red Moto', fr: 'Moto Rouge', de: 'Rotes Bike' } },
  { id: 'car_orange', img: require('./assets/pointers/car_orange.png'), l: { ca: 'Cotxe Taronja', es: 'Coche Naranja', en: 'Orange Car', fr: 'Auto Orange', de: 'Auto Orange' } },
  { id: 'car_yellow', img: require('./assets/pointers/car_yellow.png'), l: { ca: 'Cotxe Groc', es: 'Coche Amarillo', en: 'Yellow Car', fr: 'Auto Jaune', de: 'Auto Gelb' } },
  { id: 'car_blue', img: require('./assets/pointers/car_blue.png'), l: { ca: 'Cotxe Blau', es: 'Coche Azul', en: 'Blue Car', fr: 'Auto Bleu', de: 'Auto Blau' } },
  { id: 'car_red', img: require('./assets/pointers/car_red.png'), l: { ca: 'Cotxe Vermell', es: 'Coche Rojo', en: 'Red Car', fr: 'Auto Rouge', de: 'Auto Rot' } },
  { id: 'missile', custom: 'missile', l: { ca: 'Coet 3D', es: 'Cohete 3D', en: '3D Rocket', fr: 'Fusée 3D', de: '3D-Rakete' } },
  { id: 'cat_mouse', custom: 'cat', l: { ca: 'Gat & Ratolí', es: 'Gato & Ratón', en: 'Cat & Mouse', fr: 'Chat & Souris', de: 'Katze & Maus' } },
  { id: 'dog_walk', custom: 'dog', l: { ca: 'Gos de Passeig', es: 'Perro de Paseo', en: 'Walking Dog', fr: 'Chien en Balade', de: 'Gassi-Hund' } },
  { id: 'hud_neon', custom: 'hud_neon', l: { ca: 'Fletxa HUD Neó', es: 'Flecha HUD Neón', en: 'Neon HUD Arrow', fr: 'Flèche HUD Néon', de: 'Neon-HUD-Pfeil' } },
  { id: 'hud_road', custom: 'hud_road', l: { ca: 'HUD Senyal Ral·li', es: 'HUD Señal Rally', en: 'Rally HUD Sign', fr: 'HUD Panneau Rallye', de: 'Rallye-HUD-Schild' } },
  { id: 'moto_rider', custom: 'moto_rider', l: { ca: 'Pilotaire Moto', es: 'Piloto Moto', en: 'Moto Rider', fr: 'Pilote Moto', de: 'Moto-Fahrer' } },
  { id: 'rally_drift', custom: 'rally_drift', l: { ca: 'Cotxe Ral·li Drift', es: 'Coche Rally Drift', en: 'Rally Drift Car', fr: 'Voiture Rallye Drift', de: 'Rallye-Drift-Auto' } },
  { id: 'ufo_beam', custom: 'ufo_beam', l: { ca: 'OVNI Galàctic', es: 'OVNI Galáctico', en: 'Galactic UFO', fr: 'OVNI Galactique', de: 'Galaktisches UFO' } },
  { id: 'pac_rider', custom: 'pac_rider', l: { ca: 'Pac-Rider Arcade', es: 'Pac-Rider Arcade', en: 'Pac-Rider Arcade', fr: 'Pac-Rider Arcade', de: 'Pac-Rider Arcade' } },
];

export default function App() {
  useKeepAwake();
  return (
    <SplashScreen>
      <ErrorBoundary><RoadCrewApp /></ErrorBoundary>
    </SplashScreen>
  );
}

function RoadCrewApp() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const mapRef = useRef(null);
  const [followUser, setFollowUser] = useState(true);
  const followUserRef = useRef(true);

  useEffect(() => {
    if (__DEV__) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await Updates.checkForUpdateAsync();
        if (!res?.isAvailable || cancelled) return;
        await Updates.fetchUpdateAsync();
        if (cancelled || navigationRouteRef.current !== null) return;
        Alert.alert(
          'Nova actualització disponible',
          'S’ha descarregat una millora de RoadCrew. Vols aplicar-la ara?',
          [
            { text: 'Més tard', style: 'cancel' },
            { text: 'Aplicar ara', onPress: () => { Updates.reloadAsync().catch(() => {}); } },
          ]
        );
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);
  const navigationRouteRef = useRef(null);
  useEffect(() => {
    followUserRef.current = followUser;
  }, [followUser]);
  const [liveRiders, setLiveRiders] = useState([]);
  const [selectedRiderLabel, setSelectedRiderLabel] = useState(null);
  const [shareLocationInGroup, setShareLocationInGroup] = useState(true);
  const riderLabelTimeoutRef = useRef(null);
  const lastLivePublishAtRef = useRef(0);
  const currentUserUidRef = useRef(null);
  const activeRouteGroupIdRef = useRef(null);
  const shareLocationInGroupRef = useRef(true);

  useEffect(() => {
    let stopCC = () => {};
    let stopLR = () => {};
    let stopCR = () => {};
    let stopFr = () => {};
    let stopArg = () => {};

    AsyncStorage.getItem(LEGAL_ACCEPTANCE_STORAGE_KEY).then((val) => { setLegalAccepted(Boolean(val)); }).catch(() => { setLegalAccepted(false); });
    ensureAuthenticatedUid().then((uid) => {
      currentUserUidRef.current = uid;
    });
    subscribeCollection(['community_circuits'], (items) => setCommunityCircuits(items || [])).then((s) => { stopCC = s; }).catch((err) => {
      console.warn('Failed to subscribe to community circuits:', err);
    });
    subscribeCollection(['circuit_lap_records'], (items) => setGlobalLapRecords(items || [])).then((s) => { stopLR = s; }).catch((err) => {
      console.warn('Failed to subscribe to lap records:', err);
    });
    subscribeCollection(['circuit_reviews'], (items) => setCircuitReviews(items || [])).then((s) => { stopCR = s; }).catch((err) => {
      console.warn('Failed to subscribe to circuit reviews:', err);
    });
    ensureAuthenticatedUid().then((uid) => {
      if (!uid) return;
      subscribeCollection(['users', uid, 'friends'], (items) => setMyOnlineFriends(items || [])).then((s) => { stopFr = s; }).catch((err) => {
        console.warn('Failed to subscribe to friends:', err);
      });
      subscribeCollection(['active_route_groups'], (items) => {
        const inv = (items || []).find((g) => g.active && g.hostId !== uid && Array.isArray(g.invitedUids) && g.invitedUids.includes(uid));
        setIncomingRouteInvite(inv || null);
      }).then((s) => { stopArg = s; }).catch((err) => {
        console.warn('Failed to subscribe to active route groups:', err);
      });
    });
    return () => {
      if (riderLabelTimeoutRef.current) clearTimeout(riderLabelTimeoutRef.current);
      stopCC(); stopLR(); stopCR(); stopFr(); stopArg();
    };
  }, []);

  const handlePressLiveRider = (rider) => {
    setSelectedRiderLabel(rider);
    if (riderLabelTimeoutRef.current) clearTimeout(riderLabelTimeoutRef.current);
    riderLabelTimeoutRef.current = setTimeout(() => {
      setSelectedRiderLabel(null);
      riderLabelTimeoutRef.current = null;
    }, 2000);
  };

  const searchInputRef = useRef(null);
  const timerStartedAtRef = useRef(0);
  const gasCriticalTimeoutRef = useRef(null);
  const emergencyAlarmIntervalRef = useRef(null);
  const emergencyAlarmTimeoutRef = useRef(null);
  const emergencyAlarmSessionRef = useRef(0);
  const profileSaveQueueRef = useRef(Promise.resolve());
  const circuitTrackerRef = useRef({
    phase: 'idle',
    startPoint: null,
    hasLeftStart: false,
    track: [],
    startedAt: 0,
  });
  const activeCircuitTimerRef = useRef({
    circuit: null,
    phase: 'idle',
    hasLeftStart: false,
    startedAt: 0,
    nextCheckpoint: 0,
    splitStartedAt: 0,
    splitTimes: [],
  });
  const timedSegmentTrackerRef = useRef({
    phase: 'idle',
    segmentId: null,
    startPoint: null,
    endPoint: null,
    hasLeftStart: false,
    startedAt: 0,
  });
  const timedSegmentsRef = useRef([]);
  const pendingMenuHubRef = useRef(null);
  const demoLapStartedAtRef = useRef(0);
  const savedCircuitsRef = useRef([]);
  const circuitHistorySaveQueueRef = useRef(Promise.resolve());
  const timedSegmentSaveQueueRef = useRef(Promise.resolve());
  const fuelAlertPlayer = useAudioPlayer(require('./assets/fuel-alert.wav'));
  const navKeepAlivePlayer = useAudioPlayer(require('./assets/keepalive-silence.wav'));
  const locales = useLocales();
  const languageCode =
    locales
      ?.map((locale) => locale.languageCode?.toLowerCase())
      .find((code) => code && Object.hasOwn(translations, code)) ?? 'en';
  const t = translations[languageCode];
  const recordingText = routeRecordingTexts[languageCode] ?? routeRecordingTexts.en;

  const [menuVisible, setMenuVisible] = useState(false);
  const [pointerIcon, setPointerIcon] = useState('arrow');
  const [missileExploding, setMissileExploding] = useState(false);
  const [catCatching, setCatCatching] = useState(false);
  const [dogArriving, setDogArriving] = useState(false);
  const [funArriving, setFunArriving] = useState(false);
  const [pointerPickerOpen, setPointerPickerOpen] = useState(false);
  const missileBoomPlayer = useAudioPlayer(require('./assets/sounds/missile_boom.wav'));
  const [defaultStartScreen, setDefaultStartScreen] = useState('mapa');

  useEffect(() => {
    AsyncStorage.multiGet(['roadcrew_pointer_icon', 'roadcrew_start_screen']).then((pairs) => {
      if (pairs[0]?.[1]) setPointerIcon(pairs[0][1]);
      if (pairs[1]?.[1]) {
        setDefaultStartScreen(pairs[1][1]);
        if (pairs[1][1] === 'menu') { setSubSeccio('principal'); setMenuVisible(true); }
        else if (pairs[1][1] === 'mur') { setSocialInitialTab('mur'); setSubSeccio('mural'); setMenuVisible(true); }
      }
    }).catch((err) => {
      console.warn('Failed to load default start screen:', err);
    });
  }, []);
  const [legalAccepted, setLegalAccepted] = useState(true);
  const [legalCheckChecked, setLegalCheckChecked] = useState(false);
  const [intercomStarted, setIntercomStarted] = useState(false);
  const [intercomVisible, setIntercomVisible] = useState(false);
  const [intercomControl, setIntercomControl] = useState({ muted: true, available: false });
  const [groupIntercomCode, setGroupIntercomCode] = useState(null);
  const [groupMembersIntercomStatus, setGroupMembersIntercomStatus] = useState({});
  const [groupIntercomAutoJoined, setGroupIntercomAutoJoined] = useState(false);
  const intercomRef = useRef(null);
  const [subSeccio, setSubSeccio] = useState('principal');
  const [groupCode, setGroupCode] = useState('');
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [routeNameDialog, setRouteNameDialog] = useState(null);
  const [routeHistoryStatus, setRouteHistoryStatus] = useState('loading');
  const [routesSyncStatus, setRoutesSyncStatus] = useState('idle'); // 'idle', 'syncing', 'synced'
  const [routeSearchText, setRouteSearchText] = useState('');
  const recordingRef = useRef(null);
  const recordingSaveLockRef = useRef(Promise.resolve());
  const routeHistoryVersion = useRef(0);
  const publishingRouteLock = useRef(false);
  const routesSyncUnsubscribeRef = useRef(null);
  const [gpsReady, setGpsReady] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState('idle');
  const [recordedRoute, setRecordedRoute] = useState(null);
  const [publishingRoute, setPublishingRoute] = useState(false);
  const [circuitHubVisible, setCircuitHubVisible] = useState(false);
  const [timedSegmentHubVisible, setTimedSegmentHubVisible] = useState(false);
  const [timedSegmentDetail, setTimedSegmentDetail] = useState(null);
  const [expandedLapId, setExpandedLapId] = useState(null);
  const [mapWeather, setMapWeather] = useState(null);
  const [expandedSegmentRecordId, setExpandedSegmentRecordId] = useState(null);
  const latestSpeedKmhRef = useRef(0);
  const [timedSegments, setTimedSegments] = useState([]);
  const [timedSegmentsReady, setTimedSegmentsReady] = useState(false);
  const [timedSegmentStatus, setTimedSegmentStatus] = useState('idle');
  const [pendingNewSegment, setPendingNewSegment] = useState(null);
  const [newSegmentName, setNewSegmentName] = useState('');
  const [timedSegmentRunning, setTimedSegmentRunning] = useState(false);
  const [timedSegmentTimeMs, setTimedSegmentTimeMs] = useState(0);
  const [activeTimedSegmentId, setActiveTimedSegmentId] = useState(null);
  const [showPublicCircuits, setShowPublicCircuits] = useState(true);
  const [showPublicSegments, setShowPublicSegments] = useState(true);
  const [telemetrySensorsEnabled, setTelemetrySensorsEnabled] = useState(true);
  useEffect(() => { AsyncStorage.getItem('roadcrew_sensors_enabled').then((v) => { if (v === 'false') setTelemetrySensorsEnabled(false); }).catch(() => {}); }, []);
  const handleToggleTelemetrySensors = (val) => { setTelemetrySensorsEnabled(val); AsyncStorage.setItem('roadcrew_sensors_enabled', String(val)).catch(() => {}); };
  const [obdPanelEnabled, setObdPanelEnabled] = useState(true);
  useEffect(() => { AsyncStorage.getItem('roadcrew_obd_panel_enabled').then((v) => { if (v === 'false') setObdPanelEnabled(false); }).catch(() => {}); }, []);
  const handleToggleObdPanel = (val) => { setObdPanelEnabled(val); AsyncStorage.setItem('roadcrew_obd_panel_enabled', String(val)).catch(() => {}); };
  const [obdConfigVisible, setObdConfigVisible] = useState(false);
  const [obdSelectedMetrics, setObdSelectedMetrics] = useState(['oilT', 'coolT', 'oilP', 'boost', 'rpm']);
  const [obdUnits, setObdUnits] = useState({ speed: 'kmh', pressure: 'bar', temp: 'C', fuel: 'l100' });
  useEffect(() => { AsyncStorage.getItem('roadcrew_obd_units').then((r) => { if (r) { try { setObdUnits((prev) => ({ ...prev, ...JSON.parse(r) })); } catch {} } }).catch(() => {}); }, []);
  useEffect(() => { AsyncStorage.getItem('roadcrew_obd_metrics').then((raw) => { if (raw) { try { setObdSelectedMetrics(JSON.parse(raw)); } catch {} } }).catch(() => {}); }, []);
  const [driverName, setDriverName] = useState('');
  const [driverAvatarUrl, setDriverAvatarUrl] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [vehicleFormModal, setVehicleFormModal] = useState(null);
  const [garageUploading, setGarageUploading] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [modeCorbes, setModeCorbes] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);
  const [mapMode, setMapMode] = useState('route');
  const [searchQuery, setSearchQuery] = useState('');
  const [placeCandidates, setPlaceCandidates] = useState([]);
  const [location, setLocation] = useState(initialLocation);
  const [userLocation, setUserLocation] = useState(null);
  const [smoothUserLocation, setSmoothUserLocation] = useState(null);
  const latestGpsSampleRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      const sample = latestGpsSampleRef.current;
      if (!sample) return;
      const elapsedSec = Math.min(1.05, Math.max(0, (Date.now() - sample.ts) / 1000));
      let targetLat = sample.latitude;
      let targetLon = sample.longitude;
      if (sample.speedMps > 1.2 && Number.isFinite(sample.heading)) {
        const distM = sample.speedMps * elapsedSec;
        const rad = (sample.heading * Math.PI) / 180;
        const dLat = (distM * Math.cos(rad)) / 111320;
        const dLon = (distM * Math.sin(rad)) / (111320 * Math.max(0.2, Math.cos((sample.latitude * Math.PI) / 180)));
        targetLat += dLat;
        targetLon += dLon;
      }
      setSmoothUserLocation((prev) => {
        if (!prev) return { latitude: targetLat, longitude: targetLon };
        const gapM = getDistanceKm(prev, { latitude: targetLat, longitude: targetLon }) * 1000;
        if (gapM > 120 || gapM < 0.05) return { latitude: targetLat, longitude: targetLon };
        const alpha = 0.35;
        return {
          latitude: prev.latitude + (targetLat - prev.latitude) * alpha,
          longitude: prev.longitude + (targetLon - prev.longitude) * alpha,
        };
      });
    }, 50);
    return () => clearInterval(timer);
  }, []);
  const [headingUp, setHeadingUp] = useState(true);
  const headingUpRef = useRef(true);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [sectionRadarStatus, setSectionRadarStatus] = useState(null);
  const [incomingChatBanner, setIncomingChatBanner] = useState(null);
  const [pendingOpenChatId, setPendingOpenChatId] = useState(null);
  const [mapLatDelta, setMapLatDelta] = useState(0.05);
  const [mapViewportCenter, setMapViewportCenter] = useState(null);
  const [radarsSincronitzats, setRadarsSincronitzats] = useState(SPAIN_RADARS);
  const [radarsSyncEstat, setRadarsSyncEstat] = useState('idle');
  const [sectionRadarPaths, setSectionRadarPaths] = useState({});
  const requestedRadarPathsRef = useRef(new Set());
  const sectionRadarPathsRef = useRef({});
  const sectionRadarCooldownRef = useRef({});
  const [motorPois, setMotorPois] = useState([]);
  const [motorEvents, setMotorEvents] = useState([]);
  const [showMotorPoisOnMap, setShowMotorPoisOnMap] = useState(true);
  const [motorAgendaVisible, setMotorAgendaVisible] = useState(false);
  const [socialInitialTab, setSocialInitialTab] = useState('mur');
  const [addMotorPoiVisible, setAddMotorPoiVisible] = useState(false);
  const [newPoiName, setNewPoiName] = useState('');
  const [newPoiType, setNewPoiType] = useState(languageCode === 'es' ? 'Puerto histórico' : languageCode === 'en' ? t.historicPortPoi : 'Port històric');
  const [newPoiDesc, setNewPoiDesc] = useState('');
  const [savingPoi, setSavingPoi] = useState(false);
  const [bikerSpots, setBikerSpots] = useState([]);
  const [showRadarsOnMap, setShowRadarsOnMap] = useState(true);
  const [showBikerSpotsOnMap, setShowBikerSpotsOnMap] = useState(true);
  const [routePaused, setRoutePaused] = useState(false);
  const [foodModalVisible, setFoodModalVisible] = useState(false);
  const [foodTab, setFoodTab] = useState("search");
  const [foodSearchQuery, setFoodSearchQuery] = useState("");
  const [foodOsmResults, setFoodOsmResults] = useState([]);
  const [foodLoading, setFoodLoading] = useState(false);
  const [selectedFoodSpot, setSelectedFoodSpot] = useState(null);
  const [newSpotName, setNewSpotName] = useState("");
  const [newSpotRating, setNewSpotRating] = useState(5);
  const [newSpotComment, setNewSpotComment] = useState("");
  const [newSpotPhotoUri, setNewSpotPhotoUri] = useState("");
  const [shareSpotToWall, setShareSpotToWall] = useState(true);
  const [savingFoodSpot, setSavingFoodSpot] = useState(false);

  const [radarLegalMode, setRadarLegalMode] = useState('exact');
  const lastCountryCheckLocRef = useRef(null); // 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  const sectionRadarRef = useRef(null);
  const alertedFixedRadarsRef = useRef(new Set());
  const [destination, setDestination] = useState(null);
  const [destinationLabel, setDestinationLabel] = useState('');
  const [routeNodes, setRouteNodes] = useState([]);
  const [routeMenuVisible, setRouteMenuVisible] = useState(false);
  const [addStopModalVisible, setAddStopModalVisible] = useState(false);
  const [stopSearchQuery, setStopSearchQuery] = useState('');
  const [stopSearchLoading, setStopSearchLoading] = useState(false);
  const [pendingRouteShare, setPendingRouteShare] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [activeRouteGroupId, setActiveRouteGroupId] = useState(null);
  const [myOnlineFriends, setMyOnlineFriends] = useState([]);
  const [selectedInviteFriendUids, setSelectedInviteFriendUids] = useState([]);
  const [inviteFriendsPickerOpen, setInviteFriendsPickerOpen] = useState(false);
  const [shareRoutePickerOpen, setShareRoutePickerOpen] = useState(false);
  const [incomingRouteInvite, setIncomingRouteInvite] = useState(null);
  const [dismissedInviteGroupIds, setDismissedInviteGroupIds] = useState([]);
  useEffect(() => {
    activeRouteGroupIdRef.current = activeRouteGroupId;
    if (!activeRouteGroupId) {
      setLiveRiders([]);
      return;
    }
    const unsub = subscribeLiveRiders(
      (riders) => {
        setLiveRiders(riders.filter((r) => (r.uid || r.id) !== currentUserUidRef.current));
      },
      { groupId: activeRouteGroupId },
    );
    return () => unsub();
  }, [activeRouteGroupId]);

  // Auto-create/join group intercom room when group route is active
  useEffect(() => {
    if (!activeRouteGroupId) {
      setGroupIntercomCode(null);
      setGroupIntercomAutoJoined(false);
      return;
    }

    let isMounted = true;
    let codeUnsub = null;
    let statusUnsub = null;

    (async () => {
      try {
        // Try to get existing intercom code
        let code = await getGroupIntercomCode(activeRouteGroupId);
        
        // If no code exists, create one
        if (!code) {
          code = await createGroupIntercomRoom({
            groupId: activeRouteGroupId,
            creatorName: driverName.trim() || t.defaultRiderName,
          });
        }
        
        if (isMounted) {
          setGroupIntercomCode(code);
          setGroupIntercomAutoJoined(true);
        }
      } catch (error) {
        console.warn('Error setting up group intercom:', error.message);
      }
    })();

    // Subscribe to code changes in case another member creates/changes the room
    codeUnsub = subscribeToGroupIntercomCode(activeRouteGroupId, (code) => {
      if (isMounted) {
        setGroupIntercomCode(code);
        if (code && !groupIntercomAutoJoined) {
          setGroupIntercomAutoJoined(true);
        }
      }
    });

    // Subscribe to members' intercom status
    statusUnsub = subscribeToGroupMembersIntercomStatus(activeRouteGroupId, (members) => {
      if (isMounted) {
        setGroupMembersIntercomStatus(members);
      }
    });

    return () => {
      isMounted = false;
      codeUnsub?.();
      statusUnsub?.();
    };
  }, [activeRouteGroupId, driverName]);

  useEffect(() => {
    shareLocationInGroupRef.current = shareLocationInGroup;
  }, [shareLocationInGroup]);

  // Sync intercom control status to group when it changes
  useEffect(() => {
    if (!activeRouteGroupId) return;
    
    updateGroupMemberIntercomStatus({
      groupId: activeRouteGroupId,
      intercomJoined: groupIntercomAutoJoined,
      intercomMuted: intercomControl.muted,
    }).catch((err) => console.warn('Error syncing intercom status:', err.message));
  }, [activeRouteGroupId, groupIntercomAutoJoined, intercomControl.muted]);

  // Sync saved routes with cloud
  useEffect(() => {
    if (!currentUserUidRef.current) return;
    
    let isMounted = true;
    
    // Try to restore routes from cloud on first load
    if (routeHistoryStatus === 'loading' && savedRoutes.length === 0) {
      restoreSavedRoutesFromCloud()
        .then((cloudRoutes) => {
          if (!isMounted) return;
          if (cloudRoutes && cloudRoutes.length > 0) {
            // Merge cloud routes with local (local takes priority)
            const existing = savedRoutes;
            const existing_ids = new Set(existing.map((r) => String(r.id)));
            const merged = [
              ...existing,
              ...cloudRoutes.filter((r) => !existing_ids.has(String(r.id))),
            ];
            setSavedRoutes(merged);
            routeHistoryVersion.current += 1;
          }
        })
        .catch((err) => console.warn('Route cloud restore failed:', err));
    }
    
    // Subscribe to real-time changes from cloud
    const unsubscribe = subscribeToSavedRoutesSync(
      (cloudRoutes) => {
        if (!isMounted) return;
        // Update local if cloud has new routes
        const existing = savedRoutes;
        const existing_ids = new Set(existing.map((r) => String(r.id)));
        const hasNew = cloudRoutes.some((r) => !existing_ids.has(String(r.id)));
        if (hasNew) {
          const merged = [
            ...existing,
            ...cloudRoutes.filter((r) => !existing_ids.has(String(r.id))),
          ];
          setSavedRoutes(merged);
          setRoutesSyncStatus('synced');
        }
      },
      (err) => {
        console.warn('Route sync error:', err);
        setRoutesSyncStatus('idle');
      }
    );
    
    routesSyncUnsubscribeRef.current = unsubscribe;
    
    return () => {
      isMounted = false;
      if (typeof unsubscribe === 'function') unsubscribe(); else Promise.resolve(unsubscribe).then((fn) => typeof fn === 'function' && fn()).catch(() => {});
    };
  }, [currentUserUidRef.current]);

  const [routeEmergencies, setRouteEmergencies] = useState([]);
  const [dismissedEmergencyIds, setDismissedEmergencyIds] = useState([]);
  const [myEmergencyUid, setMyEmergencyUid] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [navigationRoute, setNavigationRoute] = useState(null);
  const [nextStepIndex, setNextStepIndex] = useState(0);
  const lastRerouteAtRef = useRef(0);
  const guidancePositionRef = useRef(null);
  const headingRef = useRef(0);
  const [userHeading, setUserHeading] = useState(0);
  const prevGpsFixRef = useRef(null);
  const [puntA, setPuntA] = useState(null);
  const [puntB, setPuntB] = useState(null);
  const [customCircuitMeta, setCustomCircuitMeta] = useState(null);
  const [customRoutePoints, setCustomRoutePoints] = useState([]);
  const [circuitStatus, setCircuitStatus] = useState('idle');
  const [circuitTrack, setCircuitTrack] = useState([]);
  const [circuitIsDemo, setCircuitIsDemo] = useState(false);
  const [circuitSaveVisible, setCircuitSaveVisible] = useState(false);
  const [circuitSaveName, setCircuitSaveName] = useState('');
  const [circuitSaving, setCircuitSaving] = useState(false);
  const [circuitVisibility, setCircuitVisibility] = useState('public');
  const [circuitCountryCode, setCircuitCountryCode] = useState('ES');
  const [communityCircuits, setCommunityCircuits] = useState([]);
  const [globalLapRecords, setGlobalLapRecords] = useState([]);
  const [circuitReviews, setCircuitReviews] = useState([]);
  const [selectedPublicCircuit, setSelectedPublicCircuit] = useState(null);
  const [savedCircuits, setSavedCircuits] = useState([]);
  const [pendingCircuitLapShare, setPendingCircuitLapShare] = useState(null);
  const [circuitHistoryReady, setCircuitHistoryReady] = useState(false);
  const [activeCircuit, setActiveCircuit] = useState(null);
  const [circuitDetail, setCircuitDetail] = useState(null);
  const [circuitDetailVisible, setCircuitDetailVisible] = useState(false);
  const [circuitScreenVisible, setCircuitScreenVisible] = useState(false);
  const [pendingSetupCircuit, setPendingSetupCircuit] = useState(null);
  const [postRouteSummary, setPostRouteSummary] = useState(null);
  const [mapPocketSelector, setMapPocketSelector] = useState(false);
  const [mapPocketMode, setMapPocketMode] = useState(null);
  const [pocketOnRouteStart, setPocketOnRouteStart] = useState(null);
  const activeSessionSetupRef = useRef(null);
  const [gpsHz, setGpsHz] = useState(1);
  const lastGpsTickRef = useRef(0);
  const sensorStatsRef = useRef(null);
  const [lapSensorResetKey, setLapSensorResetKey] = useState(0);
  const [lapListTab, setLapListTab] = useState('all');
  const launchCircuitLapTimer = (c, setupData = null) => {
    activeSessionSetupRef.current = setupData;
    const full = c?.coordinates?.length >= 2 ? c : { id: c.localId || Date.now(), name: c.rawName || c.nom, distanceKm: c.distanceKm || 0, coordinates: c.coordinates || [{ latitude: c.latitude, longitude: c.longitude }, { latitude: c.latitude, longitude: c.longitude }], topLaps: c.topLaps || [], bestLapMs: c.bestLapMs || null, lastLapMs: c.lastLapMs || null, bestSplitsMs: [], lastSplitsMs: [] };
    setPendingSetupCircuit(null); setMenuVisible(false); setCircuitHubVisible(false); setCircuitDetailVisible(false); setActiveCircuit(full); setCircuitScreenVisible(true); setCircuitLapRunning(false); setCurrentCircuitLapMs(0); setCurrentCircuitSplits([]); setActiveSplitIndex(0);
    activeCircuitTimerRef.current = { circuit: full, phase: 'waiting', hasLeftStart: false, startedAt: 0, nextCheckpoint: 0, splitStartedAt: 0, splitTimes: [] };
  };
  const [circuitLapRunning, setCircuitLapRunning] = useState(false);
  const [circuitLapCount, setCircuitLapCount] = useState(0);
  const [adjustingFinishLine, setAdjustingFinishLine] = useState(false);
  const [demoLapRunning, setDemoLapRunning] = useState(false);
  const [currentCircuitLapMs, setCurrentCircuitLapMs] = useState(0);
  const [currentCircuitSplits, setCurrentCircuitSplits] = useState([]);
  const [activeSplitIndex, setActiveSplitIndex] = useState(0);
  const [cronoRunning, setCronoRunning] = useState(false);
  const [cronoTime, setCronoTime] = useState(0);
  const [lapTimes, setLapTimes] = useState([]);
  const [sectorTimes, setSectorTimes] = useState({ s1: 0, s2: 0, s3: 0 });
  const [alertaActiva, setAlertaActiva] = useState(false);
  const [dangerMarkers, setDangerMarkers] = useState([]);
  const [publishRouteModal, setPublishRouteModal] = useState(null);
  const [availableRiders, setAvailableRiders] = useState([]);
  const [dismissedHazardIds, setDismissedHazardIds] = useState([]);
  const [nearbyHazardBanner, setNearbyHazardBanner] = useState(null);
  const alertedHazardIdsRef = useRef(new Set());
  const routeSessionStartedAtRef = useRef(Date.now());
  const [gasMarker, setGasMarker] = useState(null);
  const [gasBannerFix, setGasBannerFix] = useState(false);
  const [gasCriticalBanner, setGasCriticalBanner] = useState(false);
  const [stormAlertActive, setStormAlertActive] = useState(false);
  const [alertesPlujaActives, setAlertesPlujaActives] = useState(true);
  const [showWeatherBadge, setShowWeatherBadge] = useState(true);
  const [showSpeedometer, setShowSpeedometer] = useState(true);
  const [mostrarBannerTempesta, setMostrarBannerTempesta] = useState(false); // true per provar-ho
   const [stormLocation, setStormLocation] = useState(null);
  const [audioSettingsVisible, setAudioSettingsVisible] = useState(false);
  const [showAllVoices, setShowAllVoices] = useState(false);
  const [groupVolume, setGroupVolume] = useState(70);
  const [voiceChannel, setVoiceChannel] = useState('group');
  const [emergencyFlash, setEmergencyFlash] = useState(false);
  const normalizedSearch = normalizeSearchText(searchQuery.trim());
  const searchResults = normalizedSearch
    ? officialCircuitCountries
        .flatMap(({ country, circuits }) =>
          circuits
            .filter(
              (circuit) =>
                normalizeSearchText(circuit.name).includes(normalizedSearch) ||
                normalizeSearchText(t[country]).includes(normalizedSearch),
            )
            .map((circuit) => ({ ...circuit, country })),
        )
        .slice(0, 5)
    : [];
  const generalLapRanking = savedCircuits
    .flatMap((circuit) =>
      (circuit.topLaps ?? []).map((lap) => ({ ...lap, circuitId: circuit.id, circuitName: circuit.name })),
    )
    .sort((a, b) => a.timeMs - b.timeMs)
    .slice(0, 10);
  const rankedTimedSegmentRecords = [...(timedSegmentDetail?.records ?? [])].sort(
    (a, b) => a.timeMs - b.timeMs,
  );
  const bestLocalTimedSegmentPosition =
    rankedTimedSegmentRecords.findIndex((record) => record.isLocal) + 1;

  useEffect(() => {
    let active = true;
    let unsub;
    const seenKeys = new Set();
    let initialized = false;
    ensureAuthenticatedUid().then((myUid) => {
      console.log("👤 MY UID LISTENER XAT:", myUid);
      if (!active || !myUid) return;
      subscribeCollection(["chats"], (items) => {
        if (!active) return;
        const mine = items.filter((c) => (Array.isArray(c.memberIds) && c.memberIds.includes(myUid)) || String(c.id || "").includes(myUid));
        mine.forEach((c) => {
          const ms = c.updatedAt?.toMillis?.() ?? 0;
          const key = `${c.id}_${c.lastMessage || ""}_${ms}`;
          const isFromMe = c.lastSenderId === myUid;
          if (!initialized) {
            seenKeys.add(key);
            return;
          }
          if (c.lastMessage && !isFromMe && !seenKeys.has(key)) {
            Vibration.vibrate([0, 250, 120, 250]);
            try { playShortSafetyAlert?.(c.lastMessage); } catch {}
            seenKeys.add(key);
            const title = `💬 ${c.name || "Xat RoadCrew"}`;
            void dispararNotificacioLocal({ title, body: c.lastMessage, data: { type: "chat", chatId: c.id } });
            setIncomingChatBanner({ chatId: c.id, title, body: c.lastMessage, at: Date.now() });
          }
        });
        initialized = true;
      }).then((stop) => { if (active) unsub = stop; else stop(); });
    });
    return () => { active = false; unsub?.(); };
  }, []);

  useEffect(() => {
    inicialitzarNotificacions();

    const subscriptionReceived = Notifications.addNotificationReceivedListener((notification) => {
      playShortSafetyAlert?.(notification.request.content.title || 'Missatge');
    });
    const handleNotifPayload = (payload) => {
      const chatId = payload?.chatId;
      if (chatId) {
        setPendingOpenChatId(String(chatId));
        setSocialInitialTab('xats');
        setSubSeccio('mural');
        setMenuVisible(true);
      } else if (payload?.type === 'friend_request' || payload?.type === 'friend') {
        setSocialInitialTab('amics');
        setSubSeccio('mural');
        setMenuVisible(true);
      }
    };
    Notifications.getLastNotificationResponseAsync().then((resp) => {
      if (resp?.notification?.request?.content?.data) handleNotifPayload(resp.notification.request.content.data);
    }).catch((err) => {
      console.warn('Failed to get last notification response:', err);
    });
    const subscriptionResponse = Notifications.addNotificationResponseReceivedListener((resp) => {
      handleNotifPayload(resp?.notification?.request?.content?.data);
    });

    return () => {
      subscriptionReceived.remove();
      subscriptionResponse.remove();
    };
  }, []);

  useEffect(() => {
    if (!menuVisible || (subSeccio !== 'rutes' && subSeccio !== 'communityRoutes')) return;
    let active = true;
    const version = routeHistoryVersion.current;

    const loadRouteHistory = async () => {
      try {
        const routes = await readRouteHistory();
        if (active && version === routeHistoryVersion.current) {
          setSavedRoutes(routes);
          setRouteHistoryStatus('ready');
        }
      } catch (error) {
        if (active && version === routeHistoryVersion.current) {
          setRouteHistoryStatus('error');
          Alert.alert(t.routeHistoryError, error instanceof Error ? error.message : String(error));
        }
      }
    };

    loadRouteHistory();
    return () => {
      active = false;
    };
  }, [menuVisible, subSeccio, t.routeHistoryError]);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const storedProfile = await getMigratedStorageItem(DRIVER_PROFILE_STORAGE_KEY);
        if (!active) return;

        if (storedProfile) {
          const parsedProfile = JSON.parse(storedProfile);
          if (
            !parsedProfile ||
            typeof parsedProfile !== 'object' ||
            !Array.isArray(parsedProfile.vehicles)
          ) {
            throw new Error('Invalid saved driver profile.');
          }

          const loadedVehicles = parsedProfile.vehicles.slice(0, 5).map((item) => {
            if (
              !item ||
              !Number.isInteger(item.id) ||
              typeof item.name !== 'string' ||
              !['moto', 'cotxe'].includes(item.type)
            ) {
              throw new Error('Invalid saved vehicle.');
            }
            return { id: item.id, name: item.name, type: item.type };
          });
          setDriverName(typeof parsedProfile.driverName === 'string' ? parsedProfile.driverName : '');
          setDriverAvatarUrl(typeof parsedProfile.driverAvatarUrl === 'string' ? parsedProfile.driverAvatarUrl : '');
          setVehicles(loadedVehicles);
          setSelectedVehicleId(
            loadedVehicles.some((item) => item.id === parsedProfile.selectedVehicleId)
              ? parsedProfile.selectedVehicleId
              : null,
          );
        }
        setProfileReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.profileStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [t.profileStorageError]);

  const handlePickProfileAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: Array.of(1, 1),
        quality: 0.7,
      });
      if (result.canceled || !result.assets || !result.assets.at(0)?.uri) return;
      const localUri = result.assets.at(0).uri;
      setDriverAvatarUrl(localUri);
      setAvatarUploading(true);
      const remoteUrl = await uploadUserAvatar(localUri);
      if (remoteUrl) setDriverAvatarUrl(remoteUrl);
    } catch (err) {
      Alert.alert(t.gpsError, err instanceof Error ? err.message : String(err));
    } finally {
      setAvatarUploading(false);
    }
  };

  const persistProfileNow = () => {
    if (!profileReady) return;
    const serializedProfile = JSON.stringify({ driverName, driverAvatarUrl, vehicles, selectedVehicleId });
    profileSaveQueueRef.current = profileSaveQueueRef.current.then(async () => {
      try {
        await AsyncStorage.setItem(DRIVER_PROFILE_STORAGE_KEY, serializedProfile);
        const activeV = vehicles.find((item) => item.id === selectedVehicleId);
        void syncUserGarageToCloud({
          name: driverName,
          vehicle: activeV?.name || '',
          vehicles,
          selectedVehicleId,
        }).catch(() => {});
      } catch (error) {
        Alert.alert(
          t.profileStorageError,
          error instanceof Error ? error.message : String(error),
        );
      }
    });
  };

  useEffect(() => {
    if (!profileReady) return;
    const timer = setTimeout(() => {
      persistProfileNow();
    }, 600);
    return () => clearTimeout(timer);
  }, [driverName, driverAvatarUrl, vehicles, selectedVehicleId, profileReady]);

  useEffect(() => {
    let active = true;

    const loadCircuitHistory = async () => {
      try {
        const storedHistory = await getMigratedStorageItem(CIRCUIT_HISTORY_STORAGE_KEY);
        if (!active) return;
        if (storedHistory) {
          const parsedHistory = JSON.parse(storedHistory);
          if (!Array.isArray(parsedHistory)) throw new Error('Invalid saved circuit history.');
          const loadedCircuits = parsedHistory.map((circuit) => {
            if (
              !circuit ||
              !Number.isInteger(circuit.id) ||
              typeof circuit.name !== 'string' ||
              typeof circuit.createdAt !== 'string' ||
              !Number.isFinite(Date.parse(circuit.createdAt)) ||
              !Number.isFinite(circuit.distanceKm) ||
              !Array.isArray(circuit.coordinates) ||
              circuit.coordinates.length < 2 ||
              !circuit.coordinates.every(
                (point) =>
                  Number.isFinite(point?.latitude) && Number.isFinite(point?.longitude),
              )
            ) {
              throw new Error('Invalid saved circuit.');
            }
            return {
              ...circuit,
              bestLapMs: Number.isFinite(circuit.bestLapMs) ? circuit.bestLapMs : null,
              lastLapMs: Number.isFinite(circuit.lastLapMs) ? circuit.lastLapMs : null,
              bestSplitsMs:
                Array.isArray(circuit.bestSplitsMs) &&
                circuit.bestSplitsMs.length === CIRCUIT_SPLIT_COUNT
                  ? circuit.bestSplitsMs
                  : Array(CIRCUIT_SPLIT_COUNT).fill(null),
              lastSplitsMs:
                Array.isArray(circuit.lastSplitsMs) &&
                circuit.lastSplitsMs.length === CIRCUIT_SPLIT_COUNT
                  ? circuit.lastSplitsMs
                  : [],
              visibility: circuit.visibility === 'public' ? 'public' : 'private',
              topLaps: Array.isArray(circuit.topLaps)
                ? circuit.topLaps
                    .filter(
                      (lap) =>
                        lap &&
                        Number.isFinite(lap.timeMs) &&
                        typeof lap.driverName === 'string' &&
                        typeof lap.vehicle === 'string' &&
                        typeof lap.createdAt === 'string',
                    )
                    .sort((a, b) => a.timeMs - b.timeMs)
                    .slice(0, 10)
                : [],
            };
          });
          savedCircuitsRef.current = loadedCircuits;
          setSavedCircuits(loadedCircuits);
        }
        setCircuitHistoryReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.circuitHistoryStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadCircuitHistory();
    return () => {
      active = false;
    };
  }, [t.circuitHistoryStorageError]);

  useEffect(() => {
    let active = true;

    const loadTimedSegments = async () => {
      try {
        const storedSegments = await getMigratedStorageItem(TIMED_SEGMENTS_STORAGE_KEY);
        if (!active) return;
        if (storedSegments) {
          const parsedSegments = JSON.parse(storedSegments);
          if (!Array.isArray(parsedSegments)) {
            throw new Error('Invalid saved timed segments.');
          }
          const loadedSegments = parsedSegments.map((segment) => {
            if (
              !segment ||
              !Number.isInteger(segment.id) ||
              typeof segment.name !== 'string' ||
              typeof segment.createdAt !== 'string' ||
              !Number.isFinite(Date.parse(segment.createdAt)) ||
              !Number.isFinite(segment.distanceKm) ||
              !Number.isFinite(segment.startPoint?.latitude) ||
              !Number.isFinite(segment.startPoint?.longitude) ||
              !Number.isFinite(segment.endPoint?.latitude) ||
              !Number.isFinite(segment.endPoint?.longitude) ||
              !Array.isArray(segment.records)
            ) {
              throw new Error('Invalid saved timed segment.');
            }
            return {
              ...segment,
              visibility: segment.visibility === 'private' ? 'private' : 'public',
              records: segment.records.filter(
                (record) =>
                  record &&
                  typeof record.id === 'string' &&
                  Number.isFinite(record.timeMs) &&
                  typeof record.vehicle === 'string' &&
                  typeof record.createdAt === 'string' &&
                  record.isLocal === true,
              ),
            };
          });
          timedSegmentsRef.current = loadedSegments;
          setTimedSegments(loadedSegments);
        }
        setTimedSegmentsReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.timedSegmentStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadTimedSegments();
    return () => {
      active = false;
    };
  }, [t.timedSegmentStorageError]);

  const handledSharedLinkRef = useRef(null);
  const linkingUrl = Linking.useLinkingURL();

  useEffect(() => {
    const missing = timedSegments.filter((seg) => seg.startPoint && seg.endPoint && (!Array.isArray(seg.coordinates) || seg.coordinates.length < 3));
    if (missing.length === 0) return;
    let cancelled = false;
    (async () => {
      let changed = false;
      const updated = await Promise.all(timedSegments.map(async (seg) => {
        if (!seg.startPoint || !seg.endPoint || (Array.isArray(seg.coordinates) && seg.coordinates.length >= 3)) return seg;
        const res = await fetchOsrmRoute([seg.startPoint, seg.endPoint], { avoidHighways }).catch(() => null);
        if (res?.coordinates?.length >= 3) {
          changed = true;
          return { ...seg, coordinates: res.coordinates, distanceKm: typeof res.distanceMeters === "number" ? res.distanceMeters / 1000 : seg.distanceKm };
        }
        return seg;
      }));
      if (!cancelled && changed) saveTimedSegments(updated);
    })();
    return () => { cancelled = true; };
  }, [timedSegmentsReady, showPublicSegments, timedSegmentDetail?.id]);

  const saveTimedSegments = useCallback(
    (nextSegments) => {
      timedSegmentsRef.current = nextSegments;
      setTimedSegments(nextSegments);
      timedSegmentSaveQueueRef.current = timedSegmentSaveQueueRef.current
        .then(() =>
          AsyncStorage.setItem(TIMED_SEGMENTS_STORAGE_KEY, JSON.stringify(nextSegments)),
        )
        .catch((error) => {
          Alert.alert(
            t.timedSegmentStorageError,
            error instanceof Error ? error.message : String(error),
          );
        });
    },
    [t.timedSegmentStorageError],
  );

   const handleDeleteSavedRoute = useCallback(
    (routeId, routeName) => {
      Vibration.vibrate(60);
      Alert.alert(
        t.deletePost || 'Eliminar ruta',
        `${routeName || ''}?`,
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.deleteTimedSegmentAction || 'Eliminar',
            style: 'destructive',
            onPress: async () => {
              const nextRoutes = savedRoutes.filter((r) => String(r.id) !== String(routeId));
              routeHistoryVersion.current += 1;
              await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(nextRoutes));
              setSavedRoutes(nextRoutes);
            },
          },
        ],
        { cancelable: true },
      );
    },
    [savedRoutes, t],
  );


  useEffect(() => {
    const coords = location || userLocation || { latitude: 41.3851, longitude: 2.1734 };
    let cancelled = false;
    const refreshMapWeather = () => {
      fetchCurrentWeatherSnapshot(coords).then((w) => {
        if (!cancelled && w) setMapWeather(w);
      });
    };
    refreshMapWeather();
    const interval = setInterval(refreshMapWeather, 600000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [
    (location || userLocation)?.latitude ? Math.round((location || userLocation).latitude * 20) : 0,
    (location || userLocation)?.longitude ? Math.round((location || userLocation).longitude * 20) : 0,
  ]);

  const handleRecenterMap = useCallback(() => {
    const target = location || userLocation;
    if (!target || !mapRef.current) return;
    Vibration.vibrate(30);
    setFollowUser(true);
    followUserRef.current = true;
    const isNavigating = navigationRouteRef.current !== null;
    mapRef.current.animateCamera(
      {
        center: target,
        heading: headingUpRef.current && headingRef.current !== null ? headingRef.current : 0,
        pitch: headingUpRef.current ? (isNavigating ? 45 : 35) : 0,
        zoom: isNavigating ? 17 : 15,
      },
      { duration: 600 },
    );
  }, [location, userLocation]);

  const handleDeleteSavedCircuit = useCallback(
    (circuitId, circuitName) => {
      Vibration.vibrate(60);
      Alert.alert(
        t.deletePost || 'Eliminar circuit',
        `${circuitName || ''}?`,
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.deleteTimedSegmentAction || 'Eliminar',
            style: 'destructive',
            onPress: async () => {
              const nextCircuits = savedCircuitsRef.current.filter((c) => c.id !== circuitId);
              savedCircuitsRef.current = nextCircuits;
              setSavedCircuits(nextCircuits);
              await AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(nextCircuits));
            },
          },
        ],
        { cancelable: true },
      );
    },
    [t],
  );

  const handleLongPressTimedSegment = useCallback(
    (segmentId, segmentName) => {
      Vibration.vibrate(60);
      Alert.alert(
        t.deleteTimedSegmentTitle || 'Eliminar tram cronometrat',
        `${segmentName || ''}?`,
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.deleteTimedSegmentAction || 'Eliminar',
            style: 'destructive',
            onPress: () => {
              const nextSegments = timedSegmentsRef.current.filter((item) => item.id !== segmentId);
              saveTimedSegments(nextSegments);
              if (timedSegmentDetail?.id === segmentId) {
                setTimedSegmentDetail(null);
              }
            },
          },
        ],
        { cancelable: true },
      );
    },
    [saveTimedSegments, t, timedSegmentDetail],
  );

  useEffect(() => {
    if (!linkingUrl || handledSharedLinkRef.current === linkingUrl) return;

    const parsedUrl = Linking.parse(linkingUrl);
    const linkPath = parsedUrl.path?.replace(/^\/+/, '');
    if ((parsedUrl.hostname === 'route' || linkPath === 'route') && parsedUrl.queryParams?.data) {
      handledSharedLinkRef.current = linkingUrl;
      try {
        const parsedRoute = JSON.parse(String(parsedUrl.queryParams.data));
        if (parsedRoute?.destination) {
          handleLoadSharedRouteFromSocial(parsedRoute);
        }
      } catch (e) {
        console.warn('Failed to parse shared route URL:', e);
      }
      return;
    }

    if (parsedUrl.hostname === 'group' || linkPath === 'group') {
      handledSharedLinkRef.current = linkingUrl;
      const groupId = parseGroupInvitationId(linkingUrl);
      if (!groupId) {
        Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
        return;
      }

      const navigationTimeout = setTimeout(() => {
        setGroupCode(groupId);
        setSubSeccio('compartir');
        setMenuVisible(true);
        Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
      }, 0);
      return () => clearTimeout(navigationTimeout);
    }

    if (!timedSegmentsReady) return;
    const shared = parseSharedTimedSegmentUrl(linkingUrl);
    if (!shared) return;
    handledSharedLinkRef.current = linkingUrl;

    if (shared.invalid) {
      Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentInvalid);
      return;
    }
    const isSaved = () =>
      timedSegmentsRef.current.some(
        (segment) =>
          getDistanceKm(segment.startPoint, shared.startPoint) < 0.005 &&
          getDistanceKm(segment.endPoint, shared.endPoint) < 0.005,
      );
    if (isSaved()) {
      Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentDuplicate);
      return;
    }
    Alert.alert(
      t.importTimedSegmentTitle,
      t.importTimedSegmentPrompt.replace('{name}', shared.name),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.importTimedSegmentAction,
          onPress: () => {
            if (isSaved()) return;
            saveTimedSegments([
              ...timedSegmentsRef.current,
              {
                id: createTimedSegmentId(timedSegmentsRef.current.map((item) => item.id + 1)),
                name: shared.name,
                createdAt: new Date().toISOString(),
                distanceKm: shared.distanceKm,
                startPoint: shared.startPoint,
                endPoint: shared.endPoint,
                visibility: 'public',
                records: [],
              },
            ]);
            Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentDone);
          },
        },
      ],
    );
  }, [
    linkingUrl,
    timedSegmentsReady,
    saveTimedSegments,
    t.groupRoutes,
    t.groupRoutesUnavailable,
    t.cancel,
    t.importTimedSegmentAction,
    t.importTimedSegmentDone,
    t.importTimedSegmentDuplicate,
    t.importTimedSegmentInvalid,
    t.importTimedSegmentPrompt,
    t.importTimedSegmentTitle,
  ]);

  const handleShareTimedSegment = async (segment) => {
    try {
      await Share.share({
        message: `${t.shareTimedSegmentMessage.replace('{name}', segment.name)}\n${createTimedSegmentShareUrl(segment)}`,
      });
    } catch (error) {
      Alert.alert(t.shareTimedSegment, error instanceof Error ? error.message : String(error));
    }
  };

  const recordTimedSegment = useCallback(
    (segmentId, timeMs, telemetry = {}) => {
      const selectedVehicle = vehicles.find((item) => item.id === selectedVehicleId);
      const vehicleLabel = selectedVehicle
        ? [selectedVehicle.name, selectedVehicle.type === 'moto' ? t.motorcycle : t.car]
            .filter(Boolean)
            .join(' · ')
        : t.noVehicleSelected;
      const targetSegment = timedSegmentsRef.current.find((segment) => segment.id === segmentId);
      const distKm = Number(targetSegment?.distanceKm);
      const computedAvg = Number.isFinite(telemetry.avgSpeedKmh) && telemetry.avgSpeedKmh > 0
        ? Math.round(telemetry.avgSpeedKmh)
        : Number.isFinite(distKm) && distKm > 0 && timeMs > 0
          ? Math.round(distKm / (timeMs / 3600000))
          : 0;
      const computedMax = Number.isFinite(telemetry.maxSpeedKmh) && telemetry.maxSpeedKmh > 0
        ? Math.round(Math.max(telemetry.maxSpeedKmh, computedAvg))
        : computedAvg;
      const recordId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const record = {
        id: recordId,
        timeMs,
        vehicle: vehicleLabel,
        createdAt: new Date().toISOString(),
        isLocal: true,
        maxSpeedKmh: computedMax,
        avgSpeedKmh: computedAvg,
      };
      const nextSegments = timedSegmentsRef.current.map((segment) =>
        segment.id === segmentId
          ? { ...segment, records: [...segment.records, record].sort((a, b) => a.timeMs - b.timeMs) }
          : segment,
      );
      saveTimedSegments(nextSegments);
      const weatherCoords = targetSegment?.endPoint || targetSegment?.startPoint || location;
      fetchCurrentWeatherSnapshot(weatherCoords).then((weather) => {
        if (!weather) return;
        const enrichedSegments = timedSegmentsRef.current.map((seg) =>
          seg.id === segmentId
            ? { ...seg, records: seg.records.map((r) => (r.id === recordId ? { ...r, ...weather } : r)) }
            : seg,
        );
        saveTimedSegments(enrichedSegments);
        setTimedSegmentDetail((prev) =>
          prev?.id === segmentId ? enrichedSegments.find((seg) => seg.id === segmentId) ?? prev : prev,
        );
      });
      return nextSegments.find((segment) => segment.id === segmentId) ?? null;
    },
    [saveTimedSegments, selectedVehicleId, t.car, t.motorcycle, t.noVehicleSelected, vehicles],
  );

  const recordCircuitLap = useCallback(
    (circuit, lapTime, completedSplits, telemetry = {}) => {
      const selectedVehicle = vehicles.find((item) => item.id === selectedVehicleId);
      const vehicleLabel = selectedVehicle
        ? [selectedVehicle.name, selectedVehicle.type === 'moto' ? t.motorcycle : t.car]
            .filter(Boolean)
            .join(' · ')
        : t.noVehicleSelected;
      const lapId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const avgSpeed = Number.isFinite(telemetry.avgSpeedKmh) ? Math.round(telemetry.avgSpeedKmh) : 0;
      const maxSpeed = Number.isFinite(telemetry.maxSpeedKmh) ? Math.round(Math.max(telemetry.maxSpeedKmh, avgSpeed)) : avgSpeed;
      const lapRecord = {
        id: lapId,
        timeMs: lapTime,
        driverName: driverName.trim() || t.driver,
        vehicle: vehicleLabel,
        createdAt: new Date().toISOString(),
        splitsMs: completedSplits,
        maxSpeedKmh: maxSpeed,
        avgSpeedKmh: avgSpeed,
        weatherCode: mapWeather?.weatherCode ?? null,
        temperatureC: mapWeather?.temperatureC ?? null,
        setup: activeSessionSetupRef.current || null,
        sensors: sensorStatsRef.current || null,
      };
      setLapSensorResetKey((k) => k + 1);
      if (!circuit.isDemo) { publishCircuitLapRecord({ circuitKey: matchCircuitKey(circuit.name), circuitName: circuit.name, timeMs: lapTime, driverName: lapRecord.driverName, vehicle: vehicleLabel }).catch((err) => {
        console.warn('Failed to publish circuit lap record:', err);
      }); }
      const allLaps = [lapRecord, ...(circuit.allLaps ?? circuit.topLaps ?? [])];
      const topLaps = [...allLaps]
        .sort((a, b) => a.timeMs - b.timeMs)
        .slice(0, 10);
      const latestCircuit = {
        ...circuit,
        lastLapMs: lapTime,
        bestLapMs: Number.isFinite(circuit.bestLapMs)
          ? Math.min(circuit.bestLapMs, lapTime)
          : lapTime,
        lastSplitsMs: completedSplits,
        bestSplitsMs: completedSplits.map((splitTime, index) => {
          const previousBest = circuit.bestSplitsMs?.[index];
          return Number.isFinite(previousBest) ? Math.min(previousBest, splitTime) : splitTime;
        }),
        topLaps,
      };
      setActiveCircuit(latestCircuit);
      const nextCircuits = savedCircuitsRef.current.map((item) =>
        item.id === latestCircuit.id ? latestCircuit : item,
      );
      savedCircuitsRef.current = nextCircuits;
      setSavedCircuits(nextCircuits);
      circuitHistorySaveQueueRef.current = circuitHistorySaveQueueRef.current
        .then(() =>
          AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(nextCircuits)),
        )
        .catch((error) => {
          Alert.alert(
            t.circuitHistoryStorageError,
            error instanceof Error ? error.message : String(error),
          );
        });
      const circuitCoords = circuit?.startFinish || circuit?.checkpoints?.[0] || location;
      fetchCurrentWeatherSnapshot(circuitCoords).then((weather) => {
        if (!weather) return;
        const enrichedCircuits = savedCircuitsRef.current.map((item) =>
          item.id === latestCircuit.id
            ? { ...item, topLaps: (item.topLaps ?? []).map((l) => (l.id === lapId ? { ...l, ...weather } : l)) }
            : item,
        );
        savedCircuitsRef.current = enrichedCircuits;
        setSavedCircuits(enrichedCircuits);
        setCircuitDetail((prev) =>
          prev?.id === latestCircuit.id ? enrichedCircuits.find((c) => c.id === latestCircuit.id) ?? prev : prev,
        );
        AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(enrichedCircuits)).catch((err) => {
          console.warn('Failed to save circuit history:', err);
        });
      });
      return latestCircuit;
    },
    [
      driverName,
      selectedVehicleId,
      t.car,
      t.circuitHistoryStorageError,
      t.driver,
      t.motorcycle,
      t.noVehicleSelected,
      vehicles,
    ],
  );

  useEffect(() => {
    if (!cronoRunning) return undefined;
    const interval = setInterval(() => {
      setCronoTime(Date.now() - timerStartedAtRef.current);
    }, 50);
    return () => clearInterval(interval);
  }, [cronoRunning]);

  useEffect(() => {
    if (!timedSegmentRunning) return undefined;
    const interval = setInterval(() => {
      const { startedAt } = timedSegmentTrackerRef.current;
      if (startedAt) setTimedSegmentTimeMs(Date.now() - startedAt);
    }, 50);
    return () => clearInterval(interval);
  }, [timedSegmentRunning]);

  useEffect(() => {
    if (!circuitLapRunning) return undefined;
    const interval = setInterval(() => {
      if (activeCircuitTimerRef.current.phase === 'demo') {
        const elapsed = Math.min(Date.now() - demoLapStartedAtRef.current, 12000);
        const completedSplitCount = Math.min(
          CIRCUIT_SPLIT_COUNT - 1,
          Math.floor(elapsed / 3000),
        );
        setCurrentCircuitLapMs(elapsed);
        setCurrentCircuitSplits(Array.from({ length: completedSplitCount }, () => 3000));
        setActiveSplitIndex(completedSplitCount);
        if (elapsed >= 12000) {
          const lapTimer = activeCircuitTimerRef.current;
          const lapTime = 12000;
          const splitTimes = Array(CIRCUIT_SPLIT_COUNT).fill(3000);
          const latestCircuit = recordCircuitLap(lapTimer.circuit, lapTime, splitTimes);
          lapTimer.circuit = latestCircuit;
          lapTimer.phase = 'idle';
          setDemoLapRunning(false);
          setCircuitLapRunning(false);
          setCurrentCircuitLapMs(0);
          setCurrentCircuitSplits([]);
          setActiveSplitIndex(0);
        }
        return;
      }
      const { startedAt } = activeCircuitTimerRef.current;
      if (startedAt) setCurrentCircuitLapMs(Date.now() - startedAt);
    }, 50);
    return () => clearInterval(interval);
  }, [circuitLapRunning, recordCircuitLap]);

  useEffect(() => {
    if (!alertaActiva) return undefined;

    const interval = setInterval(() => setEmergencyFlash((current) => !current), 500);
    return () => clearInterval(interval);
  }, [alertaActiva]);

  const handleTimedSegmentLocationUpdate = useCallback(
    (coordinates, accuracy) => {
      const tracker = timedSegmentTrackerRef.current;
      if (!['waiting', 'running'].includes(tracker.phase)) return;
      if (Number.isFinite(accuracy) && accuracy > 50) return;

      const distanceFromStart = getDistanceKm(tracker.startPoint, coordinates) * 1000;
      if (tracker.phase === 'waiting') {
        if (
          !tracker.approachingAlerted &&
          distanceFromStart <= 250 &&
          distanceFromStart > TIMED_SEGMENT_RADIUS_METERS
        ) {
          tracker.approachingAlerted = true;
          const isEs = languageCode === 'es';
          const segLabel = tracker.segmentName ? ` "${tracker.segmentName}"` : '';
          const alertMsg = isEs
            ? `Estás a punto de iniciar el tramo cronometrado${segLabel}`
            : `Ets a punt d'iniciar el tram cronometrat${segLabel}`;
          Vibration.vibrate([0, 200, 100, 200]);
          enqueueSpeech(alertMsg, { interrupt: false });
          setNearbyHazardBanner({
            id: `segment-approach-${tracker.segmentId || Date.now()}`,
            type: 'timed_segment',
            label: alertMsg,
            title: alertMsg,
            distanceMeters: Math.round(distanceFromStart),
          });
        }
        if (distanceFromStart > TIMED_SEGMENT_RADIUS_METERS) {
          tracker.hasLeftStart = true;
        } else if (tracker.hasLeftStart) {
          tracker.phase = 'running';
          tracker.startedAt = Date.now();
          tracker.maxSpeedKmh = latestSpeedKmhRef.current || 0;
          tracker.speedSum = latestSpeedKmhRef.current || 0;
          tracker.speedSamples = latestSpeedKmhRef.current > 0 ? 1 : 0;
          setTimedSegmentStatus('running');
          setTimedSegmentRunning(true);
          setTimedSegmentTimeMs(0);
          Vibration.vibrate(300);
        }
        return;
      }
      const curSpd = latestSpeedKmhRef.current || 0;
      if (curSpd > (tracker.maxSpeedKmh || 0)) tracker.maxSpeedKmh = curSpd;
      if (curSpd > 0) {
        tracker.speedSum = (tracker.speedSum || 0) + curSpd;
        tracker.speedSamples = (tracker.speedSamples || 0) + 1;
      }
      const elapsed = Date.now() - tracker.startedAt;
      const distanceFromEnd = getDistanceKm(tracker.endPoint, coordinates) * 1000;
      if (
        elapsed < MIN_TIMED_SEGMENT_DURATION_MS ||
        distanceFromEnd > TIMED_SEGMENT_RADIUS_METERS
      ) {
        return;
      }

      tracker.phase = 'completed';
      setTimedSegmentRunning(false);
      setTimedSegmentStatus('completed');
      setTimedSegmentTimeMs(elapsed);
      const avgSpd = tracker.speedSamples > 0 ? tracker.speedSum / tracker.speedSamples : 0;
      const completedSegment = recordTimedSegment(tracker.segmentId, elapsed, { maxSpeedKmh: tracker.maxSpeedKmh || 0, avgSpeedKmh: avgSpd });
      if (completedSegment) setTimedSegmentDetail(completedSegment);
      Vibration.vibrate([0, 300, 100, 300]);
    },
    [recordTimedSegment],
  );

  const askedRadarZonesRef = useRef(new Set());
  const maybePromptZoneRadarDownload = useCallback(async (targetCoord) => {
    if (!targetCoord || !Number.isFinite(targetCoord.latitude) || !Number.isFinite(targetCoord.longitude)) return;
    const zoneKey = `${targetCoord.latitude.toFixed(1)}_${targetCoord.longitude.toFixed(1)}`;
    if (askedRadarZonesRef.current.has(zoneKey)) return;
    const isInSpain = targetCoord.latitude >= 35.8 && targetCoord.latitude <= 43.9 && targetCoord.longitude >= -9.5 && targetCoord.longitude <= 4.5;
    if (isInSpain) return;
    const already = await hasDownloadedZoneNear(targetCoord, 55);
    if (already) return;
    askedRadarZonesRef.current.add(zoneKey);
    setConfirmDialog({
      title: t.radarZoneTitle,
      message: t.radarZonePrompt,
      cancelText: t.radarZoneLater,
      confirmText: t.radarZoneDownload,
      onConfirm: async () => {
        const res = await downloadAndMergeZoneRadars(targetCoord, setRadarsSincronitzats);
        if (res.ok) {
          Alert.alert(
            t.radarZoneSaved,
            t.radarZoneSavedMsg.replace('{count}', res.count)
          );
        }
      },
    });
  }, [languageCode]);

  useEffect(() => {
    if (!location) return;
    const prev = lastCountryCheckLocRef.current;
    if (prev && getDistanceKm(prev, location) < 5) return;
    lastCountryCheckLocRef.current = location;
    fetch(`https://openstreetmap.org{location.latitude}&lon=${location.longitude}&zoom=3`, { headers: { "User-Agent": "RoadCrewApp/1.0" } })
      .then((r) => r.json())
      .then((res) => {
        const iso = String(res?.address?.country_code || "").toUpperCase();
      if (!iso) return;
      if (["CH", "DE", "AT"].includes(iso)) setRadarLegalMode("disabled");
      else if (iso === "FR") setRadarLegalMode("danger_zone");
      else setRadarLegalMode("exact");
    }).catch(() => {});
  }, [location]);

  useEffect(() => {
    if (!location || radarLegalMode !== "exact") return;
    const nearSections = [...radarsSincronitzats, ...SECTION_RADARS]
      .filter((r) => r?.start && r?.end && getDistanceKm(location, r.start) <= 45 && !requestedRadarPathsRef.current.has(r.id))
      .sort((a, b) => getDistanceKm(location, a.start) - getDistanceKm(location, b.start))
      .slice(0, 12);
    nearSections.forEach((r) => {
      requestedRadarPathsRef.current.add(r.id);
      fetchOsrmRoute([r.start, r.end], { avoidHighways: false }).then((res) => {
        if (Array.isArray(res?.coordinates) && res.coordinates.length >= 2) {
          sectionRadarPathsRef.current[r.id] = res.coordinates;
          setSectionRadarPaths((prev) => ({ ...prev, [r.id]: res.coordinates }));
        } else {
          requestedRadarPathsRef.current.delete(r.id);
        }
      }).catch(() => { requestedRadarPathsRef.current.delete(r.id); });
    });
  }, [location, radarsSincronitzats, radarLegalMode]);

  const getSectionRadarProjection = useCallback((pt, start, end) => {
    if (!pt || !start || !end) return null;
    const cosLat = Math.cos((start.latitude * Math.PI) / 180);
    const ax = 0, ay = 0;
    const bx = (end.longitude - start.longitude) * 111.32 * cosLat;
    const by = (end.latitude - start.latitude) * 110.574;
    const px = (pt.longitude - start.longitude) * 111.32 * cosLat;
    const py = (pt.latitude - start.latitude) * 110.574;
    const ab2 = bx * bx + by * by;
    if (ab2 < 0.0001) return null;
    const t = ((px - ax) * bx + (py - ay) * by) / ab2;
    const clampedT = Math.max(0, Math.min(1, t));
    const cx = ax + clampedT * bx;
    const cy = ay + clampedT * by;
    const perpKm = Math.hypot(px - cx, py - cy);
    const totalKm = Math.sqrt(ab2);
    return { t, perpKm, totalKm, remainingKm: Math.max(0, (1 - clampedT) * totalKm) };
  }, []);

  useEffect(() => {
    let active = true;
    let localList = [];
    loadLocalBikerSpots().then((items) => { if (active) { localList = items; setBikerSpots(items); } });
    const unsub = subscribeGlobalBikerSpots((remote) => {
      if (!active) return;
      const byKey = new Map();
      [...localList, ...remote].forEach((s) => byKey.set(s.id, s));
      setBikerSpots(Array.from(byKey.values()));
    });
    const u1 = subscribeMotorPois(setMotorPois);
    autoSyncUpcomingMotorEventsIfNeeded((items) => setMotorEvents((prev) => [...items, ...prev.filter((p) => !items.some((i) => i.id === p.id))]));
    const u2 = subscribeMotorEvents(setMotorEvents);
    return () => { active = false; unsub?.(); u1?.(); u2?.(); };
  }, []);

  const handleOpenFoodModal = async () => {
    setFoodModalVisible(true);
    setFoodTab("search");
    const refPt = userLocation || location;
    if (refPt) {
      setFoodLoading(true);
      const osm = await searchNearbyRestaurantsOSM(refPt, foodSearchQuery);
      setFoodOsmResults(osm);
      setFoodLoading(false);
    }
  };

  const handleRouteToRestaurant = async (spot) => {
    if (!spot?.latitude || !spot?.longitude) return;
    setRoutePaused(false);
    setFoodModalVisible(false);
    const coord = { latitude: Number(spot.latitude), longitude: Number(spot.longitude) };
    if (!destination) {
      setDestination(coord);
      setDestinationLabel(spot.name || "Restaurant");
      await recalculateRouteNodes(coord, []);
      return;
    }
    const viaStop = { id: `food-${Date.now()}`, name: spot.name || "Restaurant", latitude: coord.latitude, longitude: coord.longitude, type: "stop", isTransientFuel: true };
    const nextNodes = [viaStop, ...routeNodes.filter((n) => !n.isTransientFuel)];
    setRouteNodes(nextNodes);
    await recalculateRouteNodes(destination, nextNodes);
  };

  const handleSaveAndRateSpot = async () => {
    const refPt = selectedFoodSpot || userLocation || location;
    const finalName = (selectedFoodSpot?.name || newSpotName).trim();
    if (!finalName || !refPt) return;
    setSavingFoodSpot(true);
    try {
      let uploadedUrl = "";
      if (newSpotPhotoUri) uploadedUrl = await uploadUserAvatar(newSpotPhotoUri).catch(() => "");
      await saveOrRateBikerSpot({ existingSpotId: selectedFoodSpot?.id, name: finalName, latitude: refPt.latitude, longitude: refPt.longitude, rating: newSpotRating, comment: newSpotComment, authorName: driverName.trim() || "Rider", photoUrl: uploadedUrl });
      if (shareSpotToWall) {
        const stars = "★".repeat(newSpotRating) + "☆".repeat(5 - newSpotRating);
        await createWallPost({ text: `🍽️ ${finalName} (${stars})${newSpotComment.trim() ? `\n${newSpotComment.trim()}` : ""}`, authorName: driverName.trim() || "Rider", vehicleName: (vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.name || "", multimedia: uploadedUrl ? { uri: uploadedUrl, type: "image" } : null }).catch((err) => {
          console.warn('Failed to publish food spot to wall:', err);
        });
      }
      setNewSpotName(""); setNewSpotComment(""); setNewSpotPhotoUri(""); setSelectedFoodSpot(null); setFoodModalVisible(false);
    } finally { setSavingFoodSpot(false); }
  };

  const computeSegmentBearing = (p1, p2) => {
    if (!p1 || !p2) return null;
    const dLon = ((p2.longitude - p1.longitude) * Math.PI) / 180;
    const lat1 = (p1.latitude * Math.PI) / 180;
    const lat2 = (p2.latitude * Math.PI) / 180;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };

  const angleDiffDeg = (a1, a2) => {
    if (a1 === null || a2 === null || !Number.isFinite(a1) || !Number.isFinite(a2)) return 0;
    const d = Math.abs(a1 - a2) % 360;
    return d > 180 ? 360 - d : d;
  };

  const handleSectionRadarUpdate = useCallback((coordinates) => {
    if (radarLegalMode === "disabled") { setSectionRadarStatus(null); sectionRadarRef.current = null; return; }
    const now = Date.now(), active = sectionRadarRef.current, myHeading = headingRef.current;
    if (!active) {
      const allRadars = radarsSincronitzats.length > 0 ? [...radarsSincronitzats, ...SECTION_RADARS] : SECTION_RADARS;
      const triggerDist = radarLegalMode === "danger_zone" ? 1.5 : 0.35;
      const fixedNear = allRadars.find((item) => item?.kind === "fixed" && item?.start && getDistanceKm(coordinates, item.start) <= triggerDist && !alertedFixedRadarsRef.current.has(item.id));
      if (fixedNear) {
        alertedFixedRadarsRef.current.add(fixedNear.id);
        const limTxt = fixedNear.limit ? (languageCode === "es" ? `, límite ${fixedNear.limit}` : languageCode === "en" ? `, limit ${fixedNear.limit}` : `, límit ${fixedNear.limit}`) : "";
        enqueueSpeech(radarLegalMode === "danger_zone" ? t.dangerZoneWarning : `${t.fixedRadarWarning}`.replace('{limit}', limTxt), { interrupt: true });
      }
      for (const item of allRadars) {
        if (!item?.start || !item?.end || (sectionRadarCooldownRef.current[item.id] || 0) > now) continue;
        const roadPath = sectionRadarPathsRef.current[item.id] || [item.start, item.end];
        const prog = getClosestPathProgress(coordinates, roadPath);
        if (!prog || prog.progress < -0.02 || prog.progress > 1.02 || prog.distanceMeters > 30) continue;
        const segIdx = Math.max(0, Math.min(roadPath.length - 2, Math.floor(prog.progress * (roadPath.length - 1))));
        const roadBearing = computeSegmentBearing(roadPath[segIdx], roadPath[segIdx + 1]);
        if (myHeading !== null && roadBearing !== null) {
          const diff = angleDiffDeg(myHeading, roadBearing);
          if (diff > 35 && diff < 145) continue;
        }
        const totalKm = Math.max(0.1, prog.totalLengthMeters / 1000);
        const isReverse = myHeading !== null && roadBearing !== null && angleDiffDeg(myHeading, roadBearing) >= 145;
        sectionRadarRef.current = { radar: item, roadPath, totalKm, isReverse, isMidJoin: isReverse ? prog.progress < 0.92 : prog.progress > 0.08, confirmed: false, startedAt: now, lastPoint: coordinates, traveledKm: 0, lastWarningAt: 0 };
        break;
      }
      return;
    }
    active.traveledKm += getDistanceKm(active.lastPoint, coordinates);
    active.lastPoint = coordinates;
    const roadPath = sectionRadarPathsRef.current[active.radar.id] || active.roadPath || [active.radar.start, active.radar.end];
    const progNow = getClosestPathProgress(coordinates, roadPath);
    if (!progNow || progNow.distanceMeters > 50) { sectionRadarRef.current = null; setSectionRadarStatus(null); return; }
    if (!active.confirmed) {
      if (active.traveledKm < 0.12) return;
      active.confirmed = true;
      const rLbl = active.radar.road ? (active.isMidJoin ? ` en ${active.radar.road}` : ` a ${active.radar.road}`) : "";
      enqueueSpeech(t[active.isMidJoin ? 'radarSectionWarning' : 'radarSectionStartWarning'].replace('{road}', rLbl).replace('{limit}', active.radar.limit), { interrupt: true });
    }
    const distToEndKm = getDistanceKm(coordinates, active.isReverse ? active.radar.start : active.radar.end);
    const remainingKm = Math.max(0, (active.isReverse ? progNow.progress : (1 - progNow.progress)) * progNow.totalLengthMeters / 1000);
    const elapsedHours = (now - active.startedAt) / 3600000;
    const averageKmh = elapsedHours > 0 ? active.traveledKm / elapsedHours : 0;
    if (distToEndKm <= 0.065 || (active.isReverse ? progNow.progress <= 0.05 : progNow.progress >= 0.95) || now - active.startedAt > SECTION_RADAR_MAX_DURATION_MS) {
      sectionRadarCooldownRef.current[active.radar.id] = now + 60000;
      const avg = Math.round(averageKmh);
      enqueueSpeech(languageCode === "es" ? `Fin radar de tramo. Media: ${avg}` : languageCode === "en" ? `Average speed zone ended. Average: ${avg}` : `Fi radar de tram. Mitjana: ${avg}`, { interrupt: true });
      sectionRadarRef.current = null; setSectionRadarStatus(null); return;
    }
    const overLimit = averageKmh > active.radar.limit;
    if (overLimit && now - active.lastWarningAt > 10000) {
      active.lastWarningAt = now;
      Vibration.vibrate([0, 300, 150, 300]);
    }
    setSectionRadarStatus({
      road: active.radar.road,
      limit: active.radar.limit,
      averageKmh: Math.round(averageKmh),
      remainingKm,
      overLimit,
    });
  }, [radarsSincronitzats, languageCode, enqueueSpeech, radarLegalMode, getClosestPathProgress]);

  // 🔄 RADAR SYNCHRONIZATION: Automatic background sync with fallback to local cache
  useEffect(() => {
    const initializeRadarSync = async () => {
      try {
        setRadarsSyncEstat('syncing');
        await sincronitzarRadarsAutomaticament(setRadarsSincronitzats, {
          forceUpdate: false,
          onSyncStart: () => {
            console.log('📡 Starting radar database sync...');
          },
          onSyncComplete: async (info) => {
            console.log(`✅ Radar sync complete: ${info.count} radars cached`);
            setRadarsSyncEstat('synced');
          },
          onLocalOnly: () => {
            setRadarsSyncEstat('offline');
          },
          onSyncError: (error) => {
            console.warn('⚠️ Radar sync en segon pla:', error.message);
            setRadarsSyncEstat('offline');
          },
        });
      } catch (error) {
        console.error('Error initializing radar sync:', error);
        setRadarsSyncEstat('error');
      }
    };

    // Trigger sync on app load
    initializeRadarSync();

    // Optional: Setup periodic sync (e.g., every 24 hours when app is active)
    const syncInterval = setInterval(() => {
      initializeRadarSync();
    }, 24 * 60 * 60 * 1000); // 24 hours

    return () => clearInterval(syncInterval);
  }, []);

  const handleCircuitLocationUpdate = useCallback((coordinates, accuracy) => {
    const lapTimer = activeCircuitTimerRef.current;
    if (lapTimer.circuit && ['waiting', 'running', 'paused'].includes(lapTimer.phase)) {
      if (Number.isFinite(accuracy) && accuracy > 50) return;
      const c0 = lapTimer.circuit.coordinates[0];
      const c1 = lapTimer.circuit.coordinates[1] || c0;
      const startDistanceMeters = getDistanceKm(c0, coordinates) * 1000;
      const prevPt = lapTimer.prevCoord;
      lapTimer.prevCoord = coordinates;
      const crossedFinishLine = (() => {
        if (startDistanceMeters <= CIRCUIT_START_RADIUS_METERS) return true;
        if (!prevPt || startDistanceMeters > 110) return false;
        const dLat = (c1.latitude - c0.latitude) || 0.0001;
        const dLon = (c1.longitude - c0.longitude) || 0.0001;
        const len = Math.hypot(dLat, dLon) || 1;
        const span = 0.00018;
        const pA = { latitude: c0.latitude - (dLon / len) * span, longitude: c0.longitude + (dLat / len) * span };
        const pB = { latitude: c0.latitude + (dLon / len) * span, longitude: c0.longitude - (dLat / len) * span };
        return segmentsIntersect(prevPt, coordinates, pA, pB);
      })();

      if (lapTimer.phase === 'waiting' || lapTimer.phase === 'paused') {
        if (startDistanceMeters > CIRCUIT_START_RADIUS_METERS) {
          lapTimer.hasLeftStart = true;
        } else if (lapTimer.hasLeftStart && crossedFinishLine) {
          const now = Date.now();
          lapTimer.phase = 'running';
          lapTimer.isOutLap = false;
          lapTimer.pausedElapsedMs = 0;
          lapTimer.hasLeftStart = false;
          lapTimer.startedAt = now;
          lapTimer.splitStartedAt = now;
          lapTimer.nextCheckpoint = 0;
          lapTimer.splitTimes = [];
          setCircuitLapCount((c) => Math.max(1, c));
          setCircuitLapRunning(true);
          setCurrentCircuitLapMs(0);
          setCurrentCircuitSplits([]);
          setActiveSplitIndex(0);
          Vibration.vibrate([0, 350]);
        }
        return;
      }

      const coordsList = Array.isArray(lapTimer.circuit.coordinates) ? lapTimer.circuit.coordinates : [];
      if (coordsList.length >= 4) {
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < coordsList.length; i += 1) {
          const d = getDistanceKm(coordsList[i], coordinates);
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        }
        const ratio = bestIdx / Math.max(1, coordsList.length - 1);
        const targetSplit = Math.min(CIRCUIT_SPLIT_COUNT - 1, Math.floor(ratio * CIRCUIT_SPLIT_COUNT));
        if (targetSplit > lapTimer.nextCheckpoint && bestDist * 1000 <= 85) {
          const now = Date.now();
          while (lapTimer.nextCheckpoint < targetSplit) {
            lapTimer.splitTimes.push(now - lapTimer.splitStartedAt);
            lapTimer.splitStartedAt = now;
            lapTimer.nextCheckpoint += 1;
          }
          setCurrentCircuitSplits([...lapTimer.splitTimes]);
          setActiveSplitIndex(lapTimer.nextCheckpoint);
        }
      }

      if (startDistanceMeters > CIRCUIT_START_RADIUS_METERS) lapTimer.hasLeftStart = true;
      const curCircSpd = latestSpeedKmhRef.current || 0;
      if (curCircSpd > (lapTimer.maxSpeedKmh || 0)) lapTimer.maxSpeedKmh = curCircSpd;
      if (curCircSpd > 0) { lapTimer.speedSum = (lapTimer.speedSum || 0) + curCircSpd; lapTimer.speedSamples = (lapTimer.speedSamples || 0) + 1; }
      const lapTime = Date.now() - lapTimer.startedAt;
      if (
        lapTimer.hasLeftStart &&
        crossedFinishLine &&
        lapTime >= MIN_CIRCUIT_DURATION_MS
      ) {
        const now = Date.now();
        while (lapTimer.splitTimes.length < CIRCUIT_SPLIT_COUNT - 1) {
          lapTimer.splitTimes.push(0);
        }
        const completedSplits = [...lapTimer.splitTimes, now - lapTimer.splitStartedAt];
        const circAvg = lapTimer.speedSamples > 0 ? lapTimer.speedSum / lapTimer.speedSamples : 0;
        if (!lapTimer.isOutLap) {
          const latestCircuit = recordCircuitLap(lapTimer.circuit, lapTime, completedSplits, { maxSpeedKmh: lapTimer.maxSpeedKmh || 0, avgSpeedKmh: circAvg });
          lapTimer.circuit = latestCircuit;
          setCircuitLapCount((c) => c + 1);
        }
        lapTimer.isOutLap = false;
        lapTimer.maxSpeedKmh = 0; lapTimer.speedSum = 0; lapTimer.speedSamples = 0;
        lapTimer.phase = 'running';
        lapTimer.hasLeftStart = false;
        lapTimer.startedAt = now;
        lapTimer.splitStartedAt = now;
        lapTimer.nextCheckpoint = 0;
        lapTimer.splitTimes = [];
        setCircuitLapCount((c) => c + 1);
        setCircuitLapRunning(true);
        setCurrentCircuitLapMs(0);
        setCurrentCircuitSplits([]);
        setActiveSplitIndex(0);
        Vibration.vibrate([0, 250, 100, 250]);
      }
    }

    const tracker = circuitTrackerRef.current;
    if (!tracker.startPoint || !['waiting', 'recording'].includes(tracker.phase)) return;
    if (Number.isFinite(accuracy) && accuracy > 50) return;

    const distanceToStartMeters = getDistanceKm(tracker.startPoint, coordinates) * 1000;
    if (tracker.phase === 'waiting') {
      if (distanceToStartMeters > CIRCUIT_START_RADIUS_METERS) {
        tracker.hasLeftStart = true;
      } else if (tracker.hasLeftStart) {
        tracker.phase = 'recording';
        tracker.startedAt = Date.now();
        tracker.hasLeftStart = false;
        tracker.track = [coordinates];
        setCircuitTrack(tracker.track);
        setCustomRoutePoints(tracker.track);
        setCircuitStatus('recording');
      }
      return;
    }

    const lastPoint = tracker.track[tracker.track.length - 1];
    let updatedTrack = tracker.track;
    if (!lastPoint || getDistanceKm(lastPoint, coordinates) * 1000 >= 5) {
      updatedTrack = [...tracker.track, coordinates];
      tracker.track = updatedTrack;
      setCircuitTrack(updatedTrack);
      setCustomRoutePoints(updatedTrack);
    }
    if (distanceToStartMeters > CIRCUIT_START_RADIUS_METERS) {
      tracker.hasLeftStart = true;
    }

    if (
      tracker.hasLeftStart &&
      distanceToStartMeters <= CIRCUIT_START_RADIUS_METERS &&
      Date.now() - tracker.startedAt >= MIN_CIRCUIT_DURATION_MS &&
      updatedTrack.length >= 3
    ) {
      const completedTrack =
        getDistanceKm(updatedTrack[updatedTrack.length - 1], tracker.startPoint) * 1000 > 3
          ? [...updatedTrack, tracker.startPoint]
          : updatedTrack;
      tracker.phase = 'completed';
      tracker.track = completedTrack;
      setCircuitTrack(completedTrack);
      setCustomRoutePoints(completedTrack);
      setCircuitStatus('completed');
      setMapMode('route');
      setCircuitSaveName('');
      setCircuitVisibility('private');
      setCircuitSaveVisible(true);
    }
  }, [recordCircuitLap]);

  useEffect(
    () => () => {
      if (gasCriticalTimeoutRef.current) clearTimeout(gasCriticalTimeoutRef.current);
      if (emergencyAlarmIntervalRef.current) clearInterval(emergencyAlarmIntervalRef.current);
      if (emergencyAlarmTimeoutRef.current) clearTimeout(emergencyAlarmTimeoutRef.current);
      emergencyAlarmSessionRef.current += 1;
      fuelAlertPlayer.pause();
      Vibration.cancel();
    },
    [fuelAlertPlayer],
  );

  useEffect(() => {
    let active = true;
    let locationSubscription;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (active) Alert.alert(t.gpsError, t.circuitGpsAccuracyWarning);
          return;
        }

        const currentPosition = await Location.getCurrentPositionAsync({});
        if (!active) return;

        const nextLocation = {
          latitude: currentPosition.coords.latitude,
          longitude: currentPosition.coords.longitude,
        };
        setLocation(nextLocation);
        guidancePositionRef.current?.(nextLocation);
        setUserLocation(nextLocation);
        mapRef.current?.animateToRegion(
          { ...nextLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 },
          500,
        );
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 200,
            distanceInterval: 1,
          },
          (position) => {
            if (!active) return;
            const nowTick = Date.now();
            if (lastGpsTickRef.current > 0) { const dt = nowTick - lastGpsTickRef.current; if (dt > 20 && dt < 2500) setGpsHz(Math.min(25, Math.max(1, Math.round(1000 / dt)))); }
            lastGpsTickRef.current = nowTick;
            const updatedLocation = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            const recording = recordingRef.current;
            if (recording?.active && validCoordinate(updatedLocation)) {
              const previous = recording.coordinates[recording.coordinates.length - 1];
              if (!previous || previous.latitude !== updatedLocation.latitude || previous.longitude !== updatedLocation.longitude) {
                recording.coordinates.push(updatedLocation);
              }
            }
            const { heading, speed } = position.coords;
            const prevFix = prevGpsFixRef.current;
            let nextCourse = null;
            if (typeof speed === 'number' && speed > 1.0 && typeof heading === 'number' && heading >= 0) {
              nextCourse = heading;
            } else if (prevFix && getDistanceKm(prevFix, updatedLocation) * 1000 >= 3) {
              const dLon = ((updatedLocation.longitude - prevFix.longitude) * Math.PI) / 180;
              const lat1 = (prevFix.latitude * Math.PI) / 180;
              const lat2 = (updatedLocation.latitude * Math.PI) / 180;
              const y = Math.sin(dLon) * Math.cos(lat2);
              const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
              nextCourse = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
            }
            if (!prevFix || getDistanceKm(prevFix, updatedLocation) * 1000 >= 3) {
              prevGpsFixRef.current = updatedLocation;
            }
            if (nextCourse !== null && Number.isFinite(nextCourse)) {
              headingRef.current = nextCourse;
              setUserHeading(Math.round(nextCourse));
            }
                  setLocation(updatedLocation);
            setUserLocation(updatedLocation);
            latestGpsSampleRef.current = {
              latitude: updatedLocation.latitude,
              longitude: updatedLocation.longitude,
              speedMps: typeof speed === 'number' && speed > 0 ? speed : 0,
              heading: headingRef.current,
              ts: nowTick,
            };

            if (followUserRef.current && mapRef.current) {
              const isNavigating = navigationRouteRef.current !== null;
              mapRef.current.animateCamera(
                {
                  center: updatedLocation,
                  heading: headingUpRef.current && headingRef.current !== null ? headingRef.current : 0,
                  pitch: headingUpRef.current ? (isNavigating ? 45 : 35) : 0,
                  zoom: isNavigating ? 17 : 15,
                },
                { duration: 950 },
              );
            }

            if (navigationRouteRef.current && navigationRouteRef.current.length > 1) {
              const currentPoly = navigationRouteRef.current;
              let closestIdx = 0;
              let minDist = Infinity;
              for (let i = 0; i < currentPoly.length; i += 1) {
                const d = getDistanceKm(updatedLocation, currentPoly[i]);
                if (d < minDist) {
                  minDist = d;
                  closestIdx = i;
                }
              }
              const trimmed = [updatedLocation, ...currentPoly.slice(Math.max(1, closestIdx + 1))];
              if (trimmed.length >= 2) {
                setRouteCoordinates(trimmed);
              }
            }

            if (Date.now() - lastLivePublishAtRef.current > 4000) {
              lastLivePublishAtRef.current = Date.now();
              updateLiveRiderLocation({
                latitude: updatedLocation.latitude,
                longitude: updatedLocation.longitude,
                name: driverName.trim() || 'Rider',
                groupId: activeRouteGroupIdRef.current,
                visibleInGroup: Boolean(activeRouteGroupIdRef.current && shareLocationInGroupRef.current),
              }).catch(() => {});
            }

            guidancePositionRef.current?.(updatedLocation);
            const speedMs = position.coords.speed;
            const currentKmh = typeof speedMs === 'number' && speedMs > 0 ? Math.round(speedMs * 3.6) : 0;
            latestSpeedKmhRef.current = currentKmh;
            setSpeedKmh(currentKmh);
            handleSectionRadarUpdate(updatedLocation);
            handleCircuitLocationUpdate(updatedLocation, position.coords.accuracy);
            handleTimedSegmentLocationUpdate(updatedLocation, position.coords.accuracy);
          },
          (reason) => {
            if (active) {
              setGpsReady(false);
              Alert.alert(t.gpsError, reason);
            }
          },
        );
        if (!active) locationSubscription.remove();
        else setGpsReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(t.gpsError, error instanceof Error ? error.message : String(error));
        }
      }
    })();

    return () => {
      active = false;
      setGpsReady(false);
      locationSubscription?.remove();
    };
  }, [
    handleSectionRadarUpdate,
    handleCircuitLocationUpdate,
    handleTimedSegmentLocationUpdate,
    t.circuitGpsAccuracyWarning,
    t.gpsError,
  ]);

  const handleStartTimedSegmentMode = () => {
    setMenuVisible(false);
    setTimedSegmentHubVisible(false);
    setTimedSegmentDetail(null);
    setSearchQuery('');
    searchInputRef.current?.blur();
    setMapMode('segment');
    routeSessionStartedAtRef.current = Date.now();
    alertedHazardIdsRef.current.clear();
    setDangerMarkers([]);
    setDestination(null); setNearbyHazardBanner(null); setDismissedHazardIds([]);
    setDestinationLabel('');
    setRouteNodes([]);
    setActiveRouteGroupId(null);
    setRouteMenuVisible(false);
    setRouteCoordinates([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setPuntA(null);
    setPuntB(null);
    setTimedSegmentStatus('select-start');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(null);
    timedSegmentTrackerRef.current = {
      phase: 'idle',
      segmentId: null,
      startPoint: null,
      endPoint: null,
      hasLeftStart: false,
      startedAt: 0,
    };
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleRunTimedSegment = (segment) => {
    setTimedSegmentDetail(null);
    setTimedSegmentHubVisible(false);
    setMapMode('segment');
    setDestination(null); setNearbyHazardBanner(null); setDismissedHazardIds([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setPuntA(segment.startPoint);
    setPuntB(segment.endPoint);
       setRouteCoordinates(
      Array.isArray(segment.coordinates) && segment.coordinates.length >= 2
        ? segment.coordinates
        : [segment.startPoint, segment.endPoint],
    );

    setTimedSegmentStatus('waiting');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(segment.id);
    timedSegmentTrackerRef.current = {
      phase: 'waiting',
      segmentId: segment.id,
      startPoint: segment.startPoint,
      endPoint: segment.endPoint,
      hasLeftStart: true,
      startedAt: 0,
    };
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const routeRequestRef = useRef(0);
  // Resolves to null when a newer route request superseded this one.
  const planRoute = async (waypoints, planOpts = {}) => {
    const requestId = ++routeRequestRef.current;
    const osrmRoute = await fetchOsrmRoute(waypoints, { avoidHighways, modeCorbes, heading: headingRef.current, useHeading: Boolean(planOpts.useHeading) });
    if (requestId !== routeRequestRef.current) return null;
    if (osrmRoute) {
      setRouteInfo(osrmRoute);
      return osrmRoute.coordinates;
    }
    setRouteInfo(null);
    return waypoints
      .slice(1)
      .flatMap((point, index) =>
        buildSimulatedRoadLeg(waypoints[index], point, modeCorbes).slice(index === 0 ? 0 : 1),
      );
  };
  const navTexts = getNavigationTexts(languageCode);
  useEffect(() => {
    navigationRouteRef.current = navigationRoute;
    try {
      if (navigationRoute !== null && navKeepAlivePlayer) {
        navKeepAlivePlayer.loop = true;
        navKeepAlivePlayer.volume = 0.01;
        navKeepAlivePlayer.play();
      } else if (navKeepAlivePlayer) {
        navKeepAlivePlayer.pause();
      }
    } catch {}
  }, [navigationRoute, navKeepAlivePlayer]);

  const navigationActive = navigationRoute !== null;
  const guidanceSteps = routeInfo && destination ? routeInfo.steps : [];
  const nextStep = navigationActive ? guidanceSteps[nextStepIndex] : null;
  const nextStepDistanceM = nextStep ? getDistanceKm(location, nextStep.location) * 1000 : 0;
  const lastSpokenThresholdRef = useRef({ stepIndex: -1, bucket: null });
  const routeNodesRef = useRef([]);
  const visitedWaypointKeysRef = useRef(new Set());
  useEffect(() => {
    routeNodesRef.current = Array.isArray(routeNodes) ? routeNodes : [];
  }, [routeNodes]);
  const ttsLangRef = useRef(languageCode);
  const availableVoicesRef = useRef([]);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedTtsVoice, setSelectedTtsVoice] = useState('');
  const [ttsVolume, setTtsVolume] = useState(100);
  const speechQueueRef = useRef([]);
  const isSpeakingRef = useRef(false);
  const speechGenRef = useRef(0);

  useEffect(() => {
    AsyncStorage.multiGet(['roadcrew_tts_volume', 'roadcrew_tts_voice']).then((pairs) => {
      if (pairs[0]?.[1] !== null && pairs[0]?.[1] !== undefined) setTtsVolume(Math.round(Number(pairs[0][1]) * 100));
      if (pairs[1]?.[1]) setSelectedTtsVoice(pairs[1][1]);
    }).catch((err) => {
      console.warn('Failed to load TTS preferences:', err);
    });
  }, []);

  useEffect(() => {
    let active = true;
    Speech.getAvailableVoicesAsync()
      .then((voices) => {
        const list = Array.isArray(voices) ? voices : [];
        availableVoicesRef.current = list;
        setAvailableVoices(list);
        const prefix = String(languageCode || 'es').toLowerCase().split('-')[0];
        const exact = list.find((v) => String(v?.language || '').toLowerCase().startsWith(prefix));
        ttsLangRef.current = exact?.language || (list.find((v) => String(v?.language || '').toLowerCase().startsWith('es'))?.language) || languageCode;
      })
      .catch(() => { ttsLangRef.current = languageCode; });
    return () => { active = false; };
  }, [languageCode]);

  const lastSpokenStepAtRef = useRef(0);
  const flushSpeechQueue = useCallback(async () => {
    if (isSpeakingRef.current || speechQueueRef.current.length === 0) return;
    const rawItem = speechQueueRef.current.shift();
    if (rawItem && typeof rawItem === 'object' && rawItem.expiresAt > 0 && Date.now() > rawItem.expiresAt) {
      return;
    }
    const nextUtterance = typeof rawItem === 'object' ? rawItem.text : rawItem;
    if (!nextUtterance) return;
    isSpeakingRef.current = true;
    const gen = ++speechGenRef.current;
    let savedVol = 1.0;
    let savedVoice = '';
    try {
      const vStr = await AsyncStorage.getItem('roadcrew_tts_volume');
      if (vStr !== null) savedVol = Number(vStr);
      savedVoice = (await AsyncStorage.getItem('roadcrew_tts_voice')) || '';
    } catch {}
    if (savedVol <= 0) {
      isSpeakingRef.current = false;
      speechQueueRef.current = [];
      return;
    }
    const validVoice = savedVoice && availableVoicesRef.current.some((v) => v?.identifier === savedVoice) ? savedVoice : '';
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionModeAndroid: 'duckOthers',
      interruptionModeIOS: 'duckOthers',
      shouldRouteThroughEarpiece: false,
      allowsRecordingIOS: false,
    }).catch(() => {});

    // Ensure proper audio focus for navigation speech on Android Auto
    if (Platform.OS === 'android') {
      try {
        const { Audio } = require('expo-audio');
        Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          interruptionModeAndroid: 'duckOthers',
          interruptionModeIOS: 'duckOthers',
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          shouldRouteThroughEarpiece: false,
        }).catch(() => {});
      } catch (e) {
        // Ignore if already set
      }
    }

    const unlockTimer = setTimeout(() => {
      if (speechGenRef.current === gen) { isSpeakingRef.current = false; flushSpeechQueue(); }
    }, 6500);
    const finish = (advance) => {
      if (speechGenRef.current !== gen) return;
      clearTimeout(unlockTimer);
      isSpeakingRef.current = false;
      try {
        if (navigationRouteRef.current !== null && navKeepAlivePlayer) {
          navKeepAlivePlayer.loop = true;
          navKeepAlivePlayer.volume = 0.01;
          navKeepAlivePlayer.play();
        }
      } catch {}
      if (advance) flushSpeechQueue();
    };
    try {
      if (navKeepAlivePlayer) {
        navKeepAlivePlayer.loop = true;
        navKeepAlivePlayer.volume = 0.01;
        navKeepAlivePlayer.play();
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 550));
    if (speechGenRef.current !== gen) return;

    const volumeValue = Math.min(1, Math.max(0.1, Number(savedVol) || 1.0));
    const baseOpts = {
      ...(ttsLangRef.current ? { language: ttsLangRef.current } : {}),
      volume: volumeValue,
      pitch: 1.02,
      rate: 1.0,
      onDone: () => finish(true),
      onStopped: () => finish(false),
    };
    Speech.speak(nextUtterance, {
      ...baseOpts,
      ...(validVoice ? { voice: validVoice } : {}),
      onError: () => {
        if (validVoice) {
          Speech.speak(nextUtterance, { ...baseOpts, onError: () => finish(true) });
        } else {
          finish(true);
        }
      },
    });
  }, []);

  const enqueueSpeech = useCallback((phrase, { interrupt = false, ttlMs = 0 } = {}) => {
    const clean = String(phrase || '').trim();
    if (!clean) return;
    const item = { text: clean, expiresAt: ttlMs > 0 ? Date.now() + ttlMs : 0 };
    if (interrupt) {
      speechGenRef.current += 1;
      speechQueueRef.current = [item];
      isSpeakingRef.current = false;
      try { Speech.stop(); } catch {}
      setTimeout(() => flushSpeechQueue(), 90);
      return;
    }
    // Latest-State Wins: màxim 1 frase pendent substituïble, mai s'acumula cua antiga
    speechQueueRef.current = [item];
    flushSpeechQueue();
  }, [flushSpeechQueue]);

  const speakStep = useCallback(
    (step, distanceM, nextStep = null) => {
      const now = Date.now();
      if (now - lastSpokenStepAtRef.current < 3800) return;
      lastSpokenStepAtRef.current = now;
      const instruction = describeStepVoice(step, navTexts);
      const unit = { ca: 'metres', es: 'metros', en: 'meters', fr: 'mètres', de: 'Meter' }[languageCode] || 'meters';
      const roundedDist = distanceM >= 1000 ? `${(distanceM / 1000).toFixed(1)} km` : `${Math.max(50, Math.round(distanceM / 50) * 50)} ${unit}`;
      const phrase = distanceM > 75 ? `${navTexts.inDistance} ${roundedDist}, ${instruction}` : instruction;
      enqueueSpeech(phrase, { interrupt: false, ttlMs: 4200 });
    },
    [navTexts, enqueueSpeech, languageCode],
  );

  const handleStartNavigation = () => {
    if (guidanceSteps.length === 0) return;
    currentRouteSavedRef.current = false;
    completedRoutePrefixRef.current = [];
    cleanRouteBeforeFuelRef.current = null;
    lastRerouteAtRef.current = Date.now();
    lastSpokenThresholdRef.current = { stepIndex: 0, bucket: 'start' };
    visitedWaypointKeysRef.current = new Set();
    setFollowUser(true);
    setNextStepIndex(0);
    setNavigationRoute(routeCoordinates);
    
    // Sync with group if in active group route
    if (activeRouteGroupId) {
      syncRouteNavigationStart({
        groupId: activeRouteGroupId,
        route: routeCoordinates,
        destination: destination,
        routeInfo: routeInfo,
      }).catch((err) => console.warn('Error syncing route start:', err.message));
    }
    
    mapRef.current?.animateCamera(
      {
        center: location,
        heading: headingRef.current ?? 0,
        pitch: 45,
        zoom: 17,
      },
      { duration: 700 },
    );
    speakStep(guidanceSteps[0], getDistanceKm(location, guidanceSteps[0].location) * 1000, guidanceSteps[1] || null);
  };

  const handleStopNavigation = () => {
    setRoutePaused(false);
    speechGenRef.current += 1;
    speechQueueRef.current = [];
    isSpeakingRef.current = false;
    lastSpokenStepAtRef.current = 0;
    try { Speech.stop(); } catch {}
    setNavigationRoute(null);
    lastSpokenThresholdRef.current = { stepIndex: -1, bucket: null };
    
    // Sync with group if in active group route
    if (activeRouteGroupId) {
      syncRouteNavigationStop(activeRouteGroupId).catch((err) => console.warn('Error syncing route stop:', err.message));
    }
    
    mapRef.current?.animateCamera({ center: location, heading: headingUpRef.current ? (headingRef.current ?? 0) : 0, pitch: headingUpRef.current ? 35 : 0, zoom: 15 }, { duration: 500 });
  };

  const handleTogglePauseRoute = () => {
    const newPausedState = !routePaused;
    setRoutePaused(newPausedState);
    
    // Sync with group if in active group route
    if (activeRouteGroupId) {
      syncRoutePauseState({
        groupId: activeRouteGroupId,
        paused: newPausedState,
      }).catch((err) => console.warn('Error syncing pause state:', err.message));
    }
  };

  useEffect(() => {
    guidancePositionRef.current = (position) => {
      if (!navigationActive || !destination || guidanceSteps.length === 0) return;
      const step = guidanceSteps[nextStepIndex];
      if (!step) return;

      const distToStepM = getDistanceKm(position, step.location) * 1000;
      const distToDestM = getDistanceKm(position, destination) * 1000;

      if (distToDestM < 35 || (nextStepIndex >= guidanceSteps.length - 1 && distToStepM < 35)) {
        const fullNav = navigationRouteRef.current && navigationRouteRef.current.length >= 2 ? navigationRouteRef.current : routeCoordinates;
        const finishedSnapshot = {
          coords: cleanRouteBeforeFuelRef.current ?? (completedRoutePrefixRef.current.length > 0 ? [...completedRoutePrefixRef.current, ...fullNav] : fullNav),
          label: destinationLabel,
          durationSeconds: routeInfo?.durationSeconds,
        };
        const shouldAskSave = !currentRouteSavedRef.current && finishedSnapshot.coords.length >= 2;
        const isMissile = pointerIcon.startsWith('missile');
        const isCat = pointerIcon === 'cat_mouse';
        const isDog = pointerIcon === 'dog_walk';
        const isFun = ['moto_rider', 'rally_drift', 'ufo_beam', 'pac_rider'].includes(pointerIcon);
        if (isFun) { setFunArriving(true); Vibration.vibrate([0, 90, 50, 140]); setTimeout(() => setFunArriving(false), 2100); }
        if (isDog) { setDogArriving(true); Vibration.vibrate([0, 80, 50, 120]); enqueueSpeech(navTexts.arrived, { interrupt: true }); setTimeout(() => setDogArriving(false), 2300); } else if (isCat) { setCatCatching(true); Vibration.vibrate([0, 90, 50, 140]); enqueueSpeech(navTexts.arrived, { interrupt: true }); setTimeout(() => setCatCatching(false), 2100); } else if (isMissile) {
          setMissileExploding(true);
          Vibration.vibrate([0, 140, 60, 320]);
          try { missileBoomPlayer.seekTo(0); missileBoomPlayer.play(); } catch (_) {}
          setTimeout(() => setMissileExploding(false), 2100);
        } else {
          enqueueSpeech(navTexts.arrived, { interrupt: true });
        }
        setNavigationRoute(null);
        setDestination(null); setNearbyHazardBanner(null); setDismissedHazardIds([]);
        setRouteCoordinates([]);
        if (shouldAskSave) {
          const showSavePrompt = () => {
            const trSave = {
              ca: { title: 'Ruta finalitzada 🏁', msg: 'Vols desar aquesta ruta a Les meves rutes?', ok: 'Sí, desar' },
              es: { title: 'Ruta finalizada 🏁', msg: '¿Quieres guardar esta ruta en Mis rutas?', ok: 'Sí, guardar' },
              en: { title: 'Route finished 🏁', msg: 'Do you want to save this route to My Routes?', ok: 'Yes, save' },
              fr: { title: 'Itinéraire terminé 🏁', msg: 'Veux-tu enregistrer cet itinéraire ?', ok: 'Oui, enregistrer' },
              de: { title: 'Route beendet 🏁', msg: 'Möchtest du diese Route speichern?', ok: 'Ja, speichern' },
            }[languageCode] || { title: 'Route finished 🏁', msg: 'Save this route?', ok: 'Save' };
            setConfirmDialog({
              title: trSave.title,
              message: trSave.msg,
              cancelText: 'No',
              confirmText: trSave.ok,
              onConfirm: () => handleSaveCurrentRouteToHistory(finishedSnapshot),
            });
          };
          if (isMissile || isCat || isDog || isFun) setTimeout(showSavePrompt, 2350);
          else showSavePrompt();
        }
        return;
      }

      if (distToStepM < 45 && nextStepIndex < guidanceSteps.length - 1) {
        const nextIdx = nextStepIndex + 1;
        const following = guidanceSteps[nextIdx];
        const nextDistM = getDistanceKm(position, following.location) * 1000;
        setNextStepIndex(nextIdx);
        lastSpokenThresholdRef.current = { stepIndex: nextIdx, bucket: nextDistM <= 85 ? '80' : nextDistM <= 220 ? '220' : 'immediate' };
        speakStep(following, nextDistM, guidanceSteps[nextIdx + 1] || null);
        return;
      }

      const bucket = distToStepM <= 80 ? '80' : distToStepM <= 220 ? '220' : null;
      if (
        bucket &&
        (lastSpokenThresholdRef.current.stepIndex !== nextStepIndex ||
          lastSpokenThresholdRef.current.bucket !== bucket)
      ) {
        lastSpokenThresholdRef.current = { stepIndex: nextStepIndex, bucket };
        speakStep(step, distToStepM, guidanceSteps[nextStepIndex + 1] || null);
      }

      const activePath = navigationRouteRef.current ?? routeCoordinates;
      const progressInfo = activePath.length >= 2 ? getClosestPathProgress(position, activePath) : null;
      const offRouteMeters = progressInfo ? progressInfo.distanceMeters : Infinity;

      const liveNodes = routeNodesRef.current.length > 0 ? routeNodesRef.current : (Array.isArray(routeNodes) ? routeNodes : []);
      liveNodes.forEach((n, idx) => {
        if (!validCoordinate(n)) return;
        const wpKey = `${idx}_${Number(n.latitude).toFixed(5)}_${Number(n.longitude).toFixed(5)}`;
        if (visitedWaypointKeysRef.current.has(wpKey)) return;
        const distWpM = getDistanceKm(position, n) * 1000;
        const wpProg = activePath.length >= 2 ? getClosestPathProgress(n, activePath) : null;
        const passed = progressInfo && wpProg && wpProg.distanceMeters < 150 && (progressInfo.progress - wpProg.progress) > 0.03;
        if (distWpM <= 120 || passed) visitedWaypointKeysRef.current.add(wpKey);
      });

      if (offRouteMeters > 65 && Date.now() - lastRerouteAtRef.current > 8000) {
        lastRerouteAtRef.current = Date.now();
        const cutIdx = Math.max(0, Math.min(activePath.length - 1, progressInfo?.segmentIndex ?? 0));
        const traveledBeforeReroute = activePath.slice(0, cutIdx + 1);
        if (traveledBeforeReroute.length > 0) completedRoutePrefixRef.current = [...completedRoutePrefixRef.current, ...traveledBeforeReroute];
        enqueueSpeech(navTexts.rerouting, { interrupt: true });
        const pendingWaypoints = liveNodes
          .filter((n, idx) => {
            if (!validCoordinate(n)) return false;
            const wpKey = `${idx}_${Number(n.latitude).toFixed(5)}_${Number(n.longitude).toFixed(5)}`;
            return !visitedWaypointKeysRef.current.has(wpKey) && getDistanceKm(position, n) * 1000 > 120;
          })
          .map((n) => ({ latitude: n.latitude, longitude: n.longitude }));
        const cleanWaypoints = pendingWaypoints.filter((wp) => getDistanceKm(wp, destination) * 1000 > 120);
        planRoute([position, ...cleanWaypoints, destination], { useHeading: true }).then((newRoute) => {
          if (!newRoute || newRoute.length < 2) return;
          setRouteCoordinates(newRoute);
          setNavigationRoute(newRoute);
          setNextStepIndex(0);
          lastSpokenThresholdRef.current = { stepIndex: 0, bucket: 'reroute' };
          // Sync reroute with group if in active group route
          if (activeRouteGroupId) {
            syncRouteReroute({
              groupId: activeRouteGroupId,
              newRoute: newRoute,
              currentStepIndex: nextIdx,
              position: position,
            }).catch((err) => console.warn('Error syncing reroute:', err.message));
          }
        });
      }
    };
  }, [navigationActive, destination, guidanceSteps, nextStepIndex, routeCoordinates, routeNodes, 
      navTexts, enqueueSpeech, languageCode, speakStep, navKeepAlivePlayer, pointerIcon, 
      setMissileExploding, navKeepAlivePlayer, handleSaveCurrentRouteToHistory, 
      setFollowUser, planRoute]);

  // Sync next step index with group when it changes during active navigation
  useEffect(() => {
    if (!navigationActive || !activeRouteGroupId || nextStepIndex < 0) return;
    
    syncNextStepIndex({
      groupId: activeRouteGroupId,
      stepIndex: nextStepIndex,
    }).catch((err) => console.warn('Error syncing next step index:', err.message));
  }, [navigationActive, activeRouteGroupId, nextStepIndex]);

  // Subscribe to route navigation state changes from group members
  useEffect(() => {
    if (!activeRouteGroupId || !navigationActive) return;
    
    const unsubscribe = subscribeRouteNavigationState(activeRouteGroupId, (navState) => {
      // Handle navigation state updates from group members
      if (navState?.paused !== undefined && navState.paused !== routePaused) {
        setRoutePaused(navState.paused);
      }
      if (navState?.currentStep !== undefined && navState.currentStep !== nextStepIndex) {
        setNextStepIndex(navState.currentStep);
      }
      if (navState?.route && navState.route !== navigationRoute) {
        setNavigationRoute(navState.route);
        setRouteCoordinates(navState.route);
      }
    });
    
    return () => {
      unsubscribe?.();
    };
  }, [activeRouteGroupId, navigationActive, routePaused, nextStepIndex, navigationRoute]);

  const promptToTimeRouteSegment = (path) => {
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    if (!Array.isArray(path) || path.length < 2) return;
    const matchingSegment = timedSegmentsRef.current
      .filter((segment) => segment?.startPoint && segment?.endPoint)
      .map((segment) => {
        const start = getClosestPathProgress(segment.startPoint, path);
        const finish = getClosestPathProgress(segment.endPoint, path);
        return { segment, start, finish };
      })
      .filter(
        ({ start, finish }) =>
          start &&
          finish &&
          start.distanceMeters <= 75 &&
          finish.distanceMeters <= 75 &&
          start.progress < finish.progress,
      )
      .sort((a, b) => a.start.progress - b.start.progress)[0]?.segment;

    if (!matchingSegment) return;

    const isEs = languageCode === 'es';
    setConfirmDialog({
      title: isEs ? 'Tram cronometrat detectat ⏱️' : 'Tram cronometrat detectat ⏱️',
      message: isEs
        ? `Esta ruta pasa por el tramo cronometrado "${matchingSegment.name}". ¿Quieres hacerlo?`
        : `Aquesta ruta passa pel tram cronometrat "${matchingSegment.name}". Vols fer-lo?`,
      cancelText: isEs ? 'No, ruta normal' : 'No, ruta normal',
      confirmText: isEs ? 'Sí, hacer tramo' : 'Sí, fer tram',
      onConfirm: () => {
        setMapMode('route');
        setTimedSegmentStatus('waiting');
        setTimedSegmentRunning(false);
        setTimedSegmentTimeMs(0);
        setActiveTimedSegmentId(matchingSegment.id);
        timedSegmentTrackerRef.current = {
          phase: 'waiting',
          segmentId: matchingSegment.id,
          segmentName: matchingSegment.name,
          startPoint: matchingSegment.startPoint,
          endPoint: matchingSegment.endPoint,
          hasLeftStart: true,
          approachingAlerted: false,
          startedAt: 0,
        };
      },
    });
  };

  const handleStartCircuitMode = () => {
    setMenuVisible(false);
    setCircuitHubVisible(false);
    setSearchQuery('');
    searchInputRef.current?.blur();
    setMapMode('generate');
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    setDestination(null); setNearbyHazardBanner(null); setDismissedHazardIds([]);
    setDestinationLabel('');
    setRouteNodes([]);
    setActiveRouteGroupId(null);
    setRouteMenuVisible(false);
    setRouteCoordinates([]);
    setPuntA(null);
    setPuntB(null);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCircuitStatus('idle');
    setCircuitSaveVisible(false);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleCreateDemoCircuit = () => {
    const center = userLocation ?? location;
    const coordinates = Array.from({ length: 17 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      const radius = index % 4 === 0 ? 1 : 0.78;
      return {
        latitude: center.latitude + Math.sin(angle) * 0.0022 * radius,
        longitude: center.longitude + Math.cos(angle) * 0.0028 * radius,
      };
    });
    setMenuVisible(false);
    setCircuitHubVisible(false);
    circuitTrackerRef.current.phase = 'idle';
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    setPuntA(null);
    setPuntB(null);
    if (mapMode === 'segment') setRouteCoordinates([]);
    setMapMode('route');
    setCircuitTrack(coordinates);
    setCircuitIsDemo(true);
    setCustomRoutePoints(coordinates);
    setCustomCircuitMeta(coordinates[0]);
    setCircuitStatus('completed');
    setCircuitSaveName(t.demoCircuit);
    setCircuitVisibility('private');
    setCircuitSaveVisible(true);
  };

  const handleStartDemoLap = () => {
    if (!activeCircuit?.isDemo || circuitLapRunning) return;
    demoLapStartedAtRef.current = Date.now();
    activeCircuitTimerRef.current = {
      circuit: activeCircuit,
      phase: 'demo',
      hasLeftStart: true,
      startedAt: demoLapStartedAtRef.current,
      nextCheckpoint: 0,
      splitStartedAt: demoLapStartedAtRef.current,
      splitTimes: [],
    };
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    setDemoLapRunning(true);
    setCircuitLapRunning(true);
  };

  const handleSetCircuitStart = (coordinates) => {
    const hasCurrentLocation =
      userLocation !== null &&
      getDistanceKm(userLocation, coordinates) * 1000 > CIRCUIT_START_RADIUS_METERS;
    circuitTrackerRef.current = {
      phase: 'waiting',
      startPoint: coordinates,
      hasLeftStart: hasCurrentLocation,
      track: [],
      startedAt: 0,
    };
    setCustomCircuitMeta(coordinates);
    setCustomRoutePoints([]);
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCircuitStatus('waiting');
  };
  const checkWeatherOnRoute = useCallback(
    async (routePoints) => {
      if (!alertesPlujaActives || !Array.isArray(routePoints) || routePoints.length < 2) {
        setMostrarBannerTempesta(false);
        setStormLocation(null);
        return;
      }

      try {
        const sampleIndexes = Array.from(
          new Set([
            Math.floor(routePoints.length * 0.33),
            Math.floor(routePoints.length * 0.66),
            routePoints.length - 1,
          ]),
        );

        const checks = await Promise.all(
          sampleIndexes.map(async (idx) => {
            const point = routePoints[idx];
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${point.latitude}&longitude=${point.longitude}&current=precipitation,weather_code&hourly=precipitation,weather_code&forecast_days=1`;

            const response = await fetch(url);
            if (!response.ok) return null;
            const data = await response.json();
            const curCode = data?.current?.weather_code ?? 0;
            const curPrecip = data?.current?.precipitation ?? 0;
            const nowHour = new Date().getHours();
            const nextHourCode = data?.hourly?.weather_code?.[Math.min(23, nowHour + 1)] ?? 0;
            const nextHourPrecip = data?.hourly?.precipitation?.[Math.min(23, nowHour + 1)] ?? 0;
            const code = Math.max(curCode, nextHourCode);
            const precipitation = Math.max(curPrecip, nextHourPrecip);
            // Codis WMO >= 51 corresponen a plugim, pluja, aiguats o tempesta elèctrica
            const isBadWeather = code >= 51 || precipitation > 0.2;
            return isBadWeather ? point : null;
          }),
        );

        const detectedStormPoint = checks.find(Boolean) ?? null;
        if (detectedStormPoint) {
          setStormLocation(detectedStormPoint);
          setMostrarBannerTempesta(true);
          Vibration.vibrate([0, 200, 100, 200]);
        } else {
          setStormLocation(null);
          setMostrarBannerTempesta(false);
        }
      } catch (error) {
        console.warn('Error consultant Open-Meteo:', error);
      }
    },
    [alertesPlujaActives],
  );

  const recalculateRouteNodes = async (dest, nodes, labelOverride) => {
    const waypoints = [location, ...nodes.map((n) => ({ latitude: n.latitude, longitude: n.longitude })), dest];
    const route = await planRoute(waypoints);
    if (!route) return;
    setDestination(dest);
    if (typeof labelOverride === 'string') setDestinationLabel(labelOverride);
    setRouteNodes(nodes);
    setRouteCoordinates(route);
    if (navigationActive) {
      setNavigationRoute(route);
      setNextStepIndex(0);
    }
    checkWeatherOnRoute(route);
    promptToTimeRouteSegment(route);
    maybePromptZoneRadarDownload(coordinates);
  };

  const skipFirstRoutingToggleRef = useRef(true);
  useEffect(() => {
    if (skipFirstRoutingToggleRef.current) {
      skipFirstRoutingToggleRef.current = false;
      return;
    }
    if (!destination) return;
    recalculateRouteNodes(destination, routeNodes);
  }, [avoidHighways, modeCorbes]);
  const handleRemoveRouteNode = async (idx) => {
    if (!destination) return;
    Vibration.vibrate(30);
    await recalculateRouteNodes(destination, routeNodes.filter((_, i) => i !== idx));
  };
  const handleAddStopBySearch = async () => {
    const q = stopSearchQuery.trim();
    if (!q || !destination || stopSearchLoading) return;
    setStopSearchLoading(true);
    try {
      const place = await geocodePlace(q, { near: location, languageCode });
      if (!place) { Alert.alert(t.searchDestinations, t.placeNotFound); return; }
      await recalculateRouteNodes(destination, [...routeNodes, { latitude: place.latitude, longitude: place.longitude, type: 'stop', label: place.name || q }]);
      setStopSearchQuery(''); setAddStopModalVisible(false); Vibration.vibrate(40);
    } finally { setStopSearchLoading(false); }
  };
  const handleInviteSelectedFriendsNow = async () => {
    if (!destination) {
      Alert.alert(t.groupRouteTitle, t.groupRouteSelectDest);
      return;
    }
    if (selectedInviteFriendUids.length === 0) return;
    const payload = buildRouteSharePayload();
    const gid = payload.routeData.groupId;
    await inviteFriendsToActiveRoute({
      groupId: gid,
      hostName: driverName.trim() || t.defaultPilotName,
      routeData: { ...payload.routeData, coordinates: routeCoordinates },
      invitedUids: selectedInviteFriendUids,
    });
    setInviteFriendsPickerOpen(false);
    setRouteMenuVisible(false);
    Alert.alert(
      t.groupRouteShared,
      t.groupRouteInvited.replace('{count}', selectedInviteFriendUids.length),
    );
  };

  const handleAcceptRouteInvite = async (invite) => {
    if (!invite?.routeData) return;
    setDismissedInviteGroupIds((prev) => [...prev, invite.groupId]);
    setIncomingRouteInvite(null);
    await handleLoadSharedRouteFromSocial({ ...invite.routeData, groupId: invite.groupId });
  };

  const buildRouteSharePayload = () => {
    const isEs = languageCode === 'es';
    const groupId = activeRouteGroupId || `rg_${Date.now().toString(36)}`;
    if (!activeRouteGroupId) setActiveRouteGroupId(groupId);
    const distKm = routeInfo?.distanceMeters ? (routeInfo.distanceMeters / 1000).toFixed(1) : '--';
    const durText = routeInfo?.durationSeconds ? formatDuration(routeInfo.durationSeconds) : '--';
    const stopsOnly = routeNodes.filter((n) => n.type === 'stop');
    const viaOnly = routeNodes.filter((n) => n.type === 'via');
    const destText = destinationLabel || `${destination.latitude.toFixed(4)}, ${destination.longitude.toFixed(4)}`;
    const routeData = {
      groupId,
      destination: { latitude: destination.latitude, longitude: destination.longitude },
      destinationLabel: destText,
      routeNodes: routeNodes.map((n) => ({ latitude: n.latitude, longitude: n.longitude, type: n.type, ...(n.label ? { label: n.label } : {}) })),
    };
    const deepLink = Linking.createURL('route', { scheme: APP_LINK_SCHEME, queryParams: { data: JSON.stringify(routeData) } });
    const lines = [`🏍️ *RoadCrew · Ruta compartida*`, `🏁 ${isEs ? 'Destino' : 'Destí'}: ${destText}`, `📏 ${distKm} km · ⏱️ ${durText}`];
    if (stopsOnly.length > 0) lines.push(`🛑 ${isEs ? 'Paradas' : 'Parades'}: ${stopsOnly.map((s) => s.label || 'Parada').join(' → ')}`);
    if (viaOnly.length > 0) lines.push(`📍 ${isEs ? 'Puntos de paso' : 'Punts de pas'}: ${viaOnly.length}`);
    lines.push(`📲 RoadCrew: ${deepLink}`);
    lines.push(`🗺️ Maps: https://google.com{destination.latitude},${destination.longitude}&travelmode=driving`);
    return { summaryTitle: destText, startLabel: stopsOnly[0]?.label || '', messageText: lines.join('\n'), routeData };
  };

  const handleLoadSharedRouteFromSocial = async (routeData) => {
    if (!routeData) return;
    const coords = Array.isArray(routeData.coordinates)
      ? routeData.coordinates.filter((p) => Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude))
      : [];
    const rawDest = routeData.destination || coords.at(-1);
    if (!rawDest || !Number.isFinite(rawDest.latitude) || !Number.isFinite(rawDest.longitude)) return;

    setMenuVisible(false);
    setMapMode('route');
    setNavigationRoute(null);
    const dest = { latitude: Number(rawDest.latitude), longitude: Number(rawDest.longitude) };
    const label = routeData.destinationLabel || routeData.name || '';
    setActiveRouteGroupId(routeData.groupId || null);

    if (coords.length >= 2 && !routeData.destination) {
      setRouteNodes([]);
      setDestinationLabel(label);
      setDestination(dest);
      setRouteCoordinates(coords);
      mapRef.current?.fitToCoordinates(coords, {
        edgePadding: { top: 120, right: 60, bottom: 140, left: 60 },
        animated: true,
      });
    } else {
      const nodes = Array.isArray(routeData.routeNodes) ? routeData.routeNodes : [];
      await recalculateRouteNodes(dest, nodes, label);
      mapRef.current?.fitToCoordinates([location, ...nodes, dest], {
        edgePadding: { top: 120, right: 60, bottom: 140, left: 60 },
        animated: true,
      });
    }
    Vibration.vibrate(50);
  };
  const handleShareRouteWhatsApp = async () => {
    if (!destination) return;
    setRouteMenuVisible(false);
    const payload = buildRouteSharePayload();
    const waUrl = `whatsapp://send?text=${encodeURIComponent(payload.messageText)}`;
    if (await Linking.canOpenURL(waUrl)) await Linking.openURL(waUrl);
    else await Share.share({ message: payload.messageText });
  };
  const handleShareRouteInAppChat = () => {
    if (!destination) return;
    setRouteMenuVisible(false); setPendingRouteShare({ mode: 'chat', ...buildRouteSharePayload() }); setSubSeccio('mural'); setMenuVisible(true);
  };
  const captureRouteMapSnapshot = async () => {
    try {
      const pts = (routeCoordinates && routeCoordinates.length >= 2 ? routeCoordinates : [location, destination]).filter((p) => validCoordinate(p));
      if (mapRef.current && pts.length >= 2) {
        mapRef.current.fitToCoordinates(pts, { edgePadding: { top: 60, right: 60, bottom: 60, left: 60 }, animated: false });
        await new Promise((r) => setTimeout(r, 320));
      }
      if (mapRef.current?.takeSnapshot) {
        const uri = await mapRef.current.takeSnapshot({ width: 900, height: 520, format: 'jpg', quality: 0.85, result: 'file' });
        if (uri) return { uri, type: 'image', mimeType: 'image/jpeg' };
      }
    } catch {}
    return null;
  };

  const handlePublishRouteToWall = async () => {
    if (!destination) return;
    setRouteMenuVisible(false);
    const payload = buildRouteSharePayload();
    const snap = await captureRouteMapSnapshot();
    const rider = driverName.trim() || 'Rider';
    const veh = vehicles.find((v) => v.id === selectedVehicleId)?.name?.trim() || 'RoadCrew Rider';
    const distTxt = routeInfo?.distanceKm ? ` · ${routeInfo.distanceKm.toFixed(1)} km` : '';
    const cleanTitle = `🧭 ${payload.summaryTitle || destinationLabel || 'Ruta'}${distTxt}`;
    await createWallPost({
      text: cleanTitle,
      authorName: rider,
      vehicleName: veh,
      multimedia: snap,
      multimediaList: snap ? [snap] : [],
      sharedRoute: payload.routeData,
    }).catch((err) => {
      console.warn('Failed to create wall post from timed segment:', err);
    });
    setSocialInitialTab('mur');
    setSubSeccio('mural');
    setMenuVisible(true);
  };

  const handleCreateMeetupFromRoute = async () => {
    if (!destination) return;
    setRouteMenuVisible(false);
    const snap = await captureRouteMapSnapshot();
    setPendingRouteShare({ mode: 'meetup', snapshotMedia: snap, ...buildRouteSharePayload() });
    setSocialInitialTab('rutes');
    setSubSeccio('mural');
    setMenuVisible(true);
  };
  const handleLongPress = async (event) => {
    const rawCoord = event?.nativeEvent?.coordinate;
    if (!rawCoord) return;
    const coordinates = { latitude: rawCoord.latitude, longitude: rawCoord.longitude };
    console.log('🗺️ Map tap:', mapMode, coordinates);

    if (mapMode === 'route' && showPublicSegments) {
      const nearestSegment = timedSegmentsRef.current
        .filter((segment) => segment.visibility === 'public')
        .map((segment) => ({
          segment,
          distanceMeters:
            getClosestPathProgress(coordinates, [
              segment.startPoint,
              segment.endPoint,
            ])?.distanceMeters ?? Infinity,
        }))
        .filter(({ distanceMeters }) => distanceMeters <= 15)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)[0]?.segment;

      if (nearestSegment) {
        handleLongPressTimedSegment(nearestSegment.id, nearestSegment.name);
        return;
      }
    }

    if (mapMode === 'segment') {
      if (timedSegmentStatus === 'select-start') {
        setPuntA(coordinates);
        setPuntB(null);
        setRouteCoordinates([]);
        setTimedSegmentStatus('select-finish');
        timedSegmentTrackerRef.current = {
          phase: 'idle',
          segmentId: null,
          startPoint: coordinates,
          endPoint: null,
          hasLeftStart: false,
          startedAt: 0,
        };
        } else if (timedSegmentStatus === 'select-finish' && puntA) {
        const osrmSegment = await fetchOsrmRoute([puntA, coordinates], { avoidHighways });
        const segmentPath =
          osrmSegment?.coordinates?.length >= 2
            ? osrmSegment.coordinates
            : [puntA, coordinates];
        const realDistanceKm =
          typeof osrmSegment?.distanceMeters === 'number'
            ? osrmSegment.distanceMeters / 1000
            : getDistanceKm(puntA, coordinates);

        const segment = {
          id: createTimedSegmentId(
            timedSegmentsRef.current.map((item) => item.id + 1),
          ),
          name: `${t.segment} ${timedSegmentsRef.current.length + 1}`,
          createdAt: new Date().toISOString(),
          distanceKm: realDistanceKm,
          startPoint: puntA,
          endPoint: coordinates,
          coordinates: segmentPath,
          visibility: 'public',
          records: [],
        };
        setPuntB(coordinates);
        setRouteCoordinates(segmentPath);
        setNewSegmentName("");
        setPendingNewSegment(segment);
      }

      return;
    }

    if (mapMode === 'generate') {
      handleSetCircuitStart(coordinates);
      return;
    }

    if (destination && !navigationActive) {
      const isEs = languageCode === 'es';
      setConfirmDialog({
        title: isEs ? 'Modificar ruta' : 'Modificar ruta',
        message: isEs ? '¿Quieres que la ruta pase por este punto?' : 'Vols que la ruta passi per aquest punt?',
        cancelText: t.cancel,
        confirmText: isEs ? 'Pasar por aquí' : 'Passar per aquí',
        isDestructive: false,
        onConfirm: async () => {
          Vibration.vibrate(35);
          await recalculateRouteNodes(destination, [...routeNodes, { latitude: coordinates.latitude, longitude: coordinates.longitude, type: 'via' }]);
        },
      });
      return;
    }
    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setRouteNodes([]);
    setDestinationLabel('');
    setDestination(coordinates);
    setRouteCoordinates(route);
    setPuntA(null);
    setPuntB(null);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    checkWeatherOnRoute(route);

    promptToTimeRouteSegment(route);
    maybePromptZoneRadarDownload(coordinates);
  };

  const handleSelectCircuit = async (circuit) => {
    const coordinates = { latitude: circuit.latitude, longitude: circuit.longitude };
    setMenuVisible(false);
    searchInputRef.current?.blur();
    setSearchQuery('');
    setMapMode('route');
    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setDestination(coordinates);
    setRouteCoordinates(route);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setPuntA(null);
    setPuntB(null);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    checkWeatherOnRoute(route);

    promptToTimeRouteSegment(route);
    mapRef.current?.animateToRegion(
      { ...coordinates, latitudeDelta: 0.025, longitudeDelta: 0.025 },
      900,
    );
  };

  const applySearchedPlace = async (place) => {
    const coordinates = { latitude: place.latitude, longitude: place.longitude };
    setPlaceCandidates([]);
    setMapMode('route');
    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setDestination(coordinates);
    setRouteCoordinates(route);
    setPuntA(null);
    setPuntB(null);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    checkWeatherOnRoute(route);

    promptToTimeRouteSegment(route);
    setSearchQuery('');
    searchInputRef.current?.blur();
    mapRef.current?.animateToRegion(
      { ...coordinates, latitudeDelta: 0.025, longitudeDelta: 0.025 },
      900,
    );
  };

  const handleSearchSubmit = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    if (searchResults.length > 0) {
      setPlaceCandidates([]);
      handleSelectCircuit(searchResults[0]);
      return;
    }

    const matches = await searchPlaces(query, { near: location, languageCode });
    if (!matches.length) {
      setPlaceCandidates([]);
      Alert.alert(t.searchDestinations, t.placeNotFound);
      return;
    }
    if (matches.length === 1) {
      await applySearchedPlace(matches[0]);
      return;
    }
    setPlaceCandidates(matches);
    searchInputRef.current?.blur();
  };

  const handleShareRoute = async () => {
    const groupId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const inviteUrl = Linking.createURL('group', {
      scheme: APP_LINK_SCHEME,
      queryParams: { id: groupId },
    });

    try {
      await Share.share({
        message: t.groupInvitationMessage
          .replace('{id}', groupId)
          .replace('{url}', inviteUrl),
      });
    } catch (error) {
      Alert.alert(
        t.groupRoutes,
        `${t.groupShareError}\n${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const handleJoinRouteGroup = () => {
    const groupId = parseGroupInvitationId(groupCode);
    if (!groupId) {
      Alert.alert(t.joinRouteGroup, t.groupCodeRequired);
      return;
    }

    setGroupCode(groupId);
    Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
  };

  const handleAddVehicle = () => {
    const nextId = vehicles.reduce((highestId, item) => Math.max(highestId, item.id), 0) + 1;
    setVehicleFormModal({ isNew: true, id: nextId, type: 'moto', alias: '', name: '', specs: '', mods: '', visibleOnWall: true, coverPhoto: '', photos: [] });
  };

  const handleAddVehiclePhotos = async (vehicleId) => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        quality: 0.82,
      });
      if (res.canceled || !Array.isArray(res.assets) || res.assets.length === 0) return;
      const uploadedUrls = [];
      for (const asset of res.assets) {
        if (!asset?.uri) continue;
        const url = await uploadVehiclePhoto(vehicleId, asset.uri);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length === 0) return;
      setVehicles((current) =>
        current.map((item) => {
          if (item.id !== vehicleId) return item;
          const prevPhotos = Array.isArray(item.photos) ? item.photos : [];
          const nextPhotos = [...prevPhotos, ...uploadedUrls];
          return { ...item, photos: nextPhotos, coverPhoto: item.coverPhoto || nextPhotos[0] || '' };
        }),
      );
    } catch {
      Alert.alert(t.myProfile, languageCode === 'es' ? 'No se han podido subir las fotos del vehículo.' : 'No s’han pogut pujar les fotos del vehicle.');
    }
  };

  const handleUpdateVehicle = (vehicleId, updates) => {
    setVehicles((current) =>
      current.map((item) => (item.id === vehicleId ? { ...item, ...updates } : item)),
    );
  };

  const handleRemoveVehicle = (vehicleId) => {
    const remainingVehicles = vehicles.filter((item) => item.id !== vehicleId);
    setVehicles(remainingVehicles);
    setSelectedVehicleId((current) =>
      current === vehicleId ? remainingVehicles[0]?.id ?? null : current,
    );
  };

  // Tipus del vehicle seleccionat al perfil; sense selecció, el primer vehicle desat.
  const vehicleSeleccionat =
    (vehicles.find((item) => item.id === selectedVehicleId) ?? vehicles[0])?.type ?? 'moto';
  const handleSaveCircuit = async () => {
    const name = circuitSaveName.trim();
    if (!name || circuitTrack.length < 3 || !circuitHistoryReady || circuitSaving) return;

    const distanceKm = circuitTrack.slice(1).reduce(
      (total, point, index) => total + getDistanceKm(circuitTrack[index], point),
      0,
    );
    const circuit = {
      id: Math.max(Date.now(), ...savedCircuits.map((item) => item.id + 1)),
      name,
      createdAt: new Date().toISOString(),
      distanceKm,
      coordinates: circuitTrack,
      countryCode: (CIRCUIT_COUNTRIES.find((c) => c.code === circuitCountryCode) || CIRCUIT_COUNTRIES[0]).code,
      countryFlag: (CIRCUIT_COUNTRIES.find((c) => c.code === circuitCountryCode) || CIRCUIT_COUNTRIES[0]).flag,
      visibility: circuitVisibility,
      isDemo: circuitIsDemo,
      bestLapMs: null,
      lastLapMs: null,
      bestSplitsMs: Array(CIRCUIT_SPLIT_COUNT).fill(null),
      lastSplitsMs: [],
      topLaps: [],
    };
    const nextCircuits = [...savedCircuits, circuit];

    setCircuitSaving(true);
    try {
      await AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(nextCircuits));
      savedCircuitsRef.current = nextCircuits;
      setSavedCircuits(nextCircuits);
      if (circuitVisibility === 'public' && !circuitIsDemo) {
        const sc = CIRCUIT_COUNTRIES.find((c) => c.code === circuitCountryCode) || CIRCUIT_COUNTRIES[0];
        await publishCommunityCircuit({ name, countryCode: sc.code, countryFlag: sc.flag, countryLabel: sc.label, distanceKm, coordinates: circuitTrack, authorName: driverName.trim() || 'Pilot' }).catch((err) => {
          console.warn('Failed to publish community circuit:', err);
        });
      }
      setCircuitVisibility('public');
      setCircuitSaveVisible(false);
    } catch (error) {
      Alert.alert(
        t.circuitHistoryStorageError,
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setCircuitSaving(false);
    }
  };

  const handleDiscardCircuit = () => {
    setCircuitSaveVisible(false);
    setCircuitStatus('idle');
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleShowSavedCircuit = (circuit) => {
    setMenuVisible(false);
    setCircuitHubVisible(false);
    setCircuitDetail(circuit);
    setCircuitDetailVisible(true);
  };

  const handleRunSelectedCircuit = () => {
    if (!circuitDetail) return;
    const circuit = circuitDetail;
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
    setActiveCircuit(circuit);
    setCircuitScreenVisible(true);
    setCircuitLapRunning(false);
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    activeCircuitTimerRef.current = {
      circuit,
      phase: 'waiting',
      hasLeftStart: false,
      startedAt: 0,
      nextCheckpoint: 0,
      splitStartedAt: 0,
      splitTimes: [],
    };
  };

  const handleOpenPublicCircuit = () => {
    if (!selectedPublicCircuit) return;
    const circuit = selectedPublicCircuit;
    setSelectedPublicCircuit(null);
    handleShowSavedCircuit(circuit);
  };

  const handleExitCircuitScreen = (returnToSelector = true) => {
    setCircuitScreenVisible(false);
    if (returnToSelector) setCircuitHubVisible(true);
    setCircuitLapRunning(false);
    setActiveCircuit(null);
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    activeCircuitTimerRef.current = {
      circuit: null,
      phase: 'idle',
      hasLeftStart: false,
      startedAt: 0,
      nextCheckpoint: 0,
      splitStartedAt: 0,
      splitTimes: [],
    };
  };

  const handleShareCircuitLap = (lap, circuitName) => {
    setPendingCircuitLapShare({
      ...lap,
      circuitName,
    });
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
    if (circuitScreenVisible) handleExitCircuitScreen(false);
    setMenuVisible(true);
    setSubSeccio('mural');
  };

  const handleCircuitLapShareHandled = useCallback(() => {
    setPendingCircuitLapShare(null);
  }, []);

  const handleOpenCircuitHub = () => {
    setMenuVisible(false);
    setCircuitHubVisible(true);
  };

  const handleOpenMenuHub = (hub) => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = hub;
      setMenuVisible(false);
    } else {
      if (hub === 'circuits') {
        handleOpenCircuitHub();
      } else {
        setMenuVisible(false);
        setTimedSegmentHubVisible(true);
      }
    }
  };

  const handleMenuDismiss = () => {
    const hub = pendingMenuHubRef.current;
    pendingMenuHubRef.current = null;
    if (hub === 'circuits') setCircuitHubVisible(true);
    if (hub === 'segments') setTimedSegmentHubVisible(true);
    if (hub === 'demo') handleCreateDemoCircuit();
    if (hub === 'intercom') setIntercomVisible(true);
    if (hub && typeof hub === 'object' && hub.route) handleSelectCircuit(hub.route);
    if (hub && typeof hub === 'object' && hub.communityRoute) displayCommunityRoute(hub.communityRoute);
  };

  const openIntercom = () => {
    setIntercomStarted(true);
    setSubSeccio('intercom');
    setMenuVisible(true);
  };

  const displayCommunityRoute = (route) => {
    if (!validCommunityRoute(route)) {
      Alert.alert(getCommunityRouteTexts(languageCode).error);
      return;
    }
    handleCancelAll();
    setDestination(route.coordinates[route.coordinates.length - 1]);
    setRouteCoordinates(route.coordinates);
    mapRef.current?.fitToCoordinates(route.coordinates, {
      edgePadding: { top: 100, right: 50, bottom: 120, left: 50 },
      animated: true,
    });
  };

  const handleLoadCommunityRoute = (route) => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = { communityRoute: route };
      setMenuVisible(false);
    } else {
      setMenuVisible(false);
      displayCommunityRoute(route);
    }
  };

  const handleCopyRouteToMyRoutes = async (copiedRoute, updatedRoutes) => {
    setSavedRoutes(updatedRoutes);
    if (uid) {
      setRoutesSyncStatus('syncing');
      backupSavedRoutesToCloud(updatedRoutes).then(() => {
        setRoutesSyncStatus('synced');
      }).catch((error) => {
        console.warn('Route cloud backup failed after copy:', error);
        setRoutesSyncStatus('idle');
      });
    }
  };

  const startRouteRecording = () => {
    if (!gpsReady || !validCoordinate(userLocation)) {
      setConfirmDialog({ title: recordingText.name, message: recordingText.gps, confirmText: 'OK', hideCancel: true });
      return;
    }
    if (recordingRef.current) return;
    const now = Date.now();
    recordingRef.current = {
      id: `${now}-${Math.random().toString(36).slice(2, 10)}`,
      startedAt: now,
      coordinates: [{ ...userLocation }],
      active: true,
    };
    setRecordedRoute(null);
    setRecordingStatus('recording');
    setMenuVisible(false);
  };

  const saveRecordedRoute = async () => {
    const recording = recordingRef.current;
    if (!recording || recording.coordinates.length < 2) {
      if (!recording) return;
      setConfirmDialog({ title: recordingText.name, message: recordingText.short, confirmText: 'OK', hideCancel: true });
      return;
    }
    
    setRecordingStatus('saving');
    recordingSaveLockRef.current = recordingSaveLockRef.current.then(async () => {
      try {
        recording.active = false;
        recording.endedAt ??= Date.now();
        const locale = typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES';
        const { route, errors } = await buildRecordedRoute({
          ...recording,
          name: `${recordingText.name} · ${new Date(recording.startedAt).toLocaleString(locale)}`,
        }, Location.reverseGeocodeAsync);
        const existing = await readRouteHistory();
        const next = [route, ...existing.filter((item) => String(item.id) !== String(route.id))];
        routeHistoryVersion.current += 1;
        await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(next));
        currentRouteSavedRef.current = true;
        setSavedRoutes(next);
        setRouteHistoryStatus('ready');
        setRecordedRoute(route);
        setPostRouteSummary(route);
        recordingRef.current = null;
        setRecordingStatus('complete');
        
        // Backup to cloud (non-blocking)
        if (uid) {
          setRoutesSyncStatus('syncing');
          backupSavedRoutesToCloud(next).then(() => {
            setRoutesSyncStatus('synced');
          }).catch((error) => {
            console.warn('Route cloud backup failed:', error);
            setRoutesSyncStatus('idle');
          });
        }
        
        if (errors.length) {
          errors.forEach((error) => console.warn('Route reverse geocoding failed:', error));
          setConfirmDialog({ title: recordingText.saved, message: recordingText.names, confirmText: 'OK', hideCancel: true });
        }
      } catch (error) {
        console.error('Recorded route save failed:', error);
        setRecordingStatus('error');
        setRouteHistoryStatus('error');
        setConfirmDialog({ title: recordingText.failure, message: error instanceof Error ? error.message : String(error), confirmText: 'OK', hideCancel: true });
      }
    }).catch((e) => {
      console.error('Unexpected error in saveRecordedRoute:', e);
      setRecordingStatus('error');
      setRouteHistoryStatus('error');
    });
  };

  const discardRouteRecording = () => {
    setConfirmDialog({
      title: recordingText.discard,
      message: recordingText.discardConfirm,
      cancelText: recordingText.cancel,
      confirmText: recordingText.discardAction,
      isDestructive: true,
      onConfirm: () => {
        recordingRef.current = null;
        setRecordingStatus('idle');
      },
    });
  };

  const publishSavedRoute = (route) => {
    if (!validCommunityRoute(route) || publishingRouteLock.current) return;
    setConfirmDialog({
      title: recordingText.publish,
      message: recordingText.confirm,
      cancelText: recordingText.cancel,
      confirmText: { ca: 'Publicar', es: 'Publicar', en: 'Publish', fr: 'Publier', de: 'Veröffentlichen' }[languageCode] || 'Publish',
      onConfirm: async () => {
        if (publishingRouteLock.current) return;
        publishingRouteLock.current = true;
        setPublishingRoute(true);
        try {
          await publishOnlineRoute(route);
          setConfirmDialog({ title: recordingText.publish, message: recordingText.success, confirmText: 'OK', hideCancel: true });
        } catch (error) {
          console.error('Community route publication failed:', error);
          setConfirmDialog({ title: recordingText.failure, message: error instanceof Error ? error.message : String(error), confirmText: 'OK', hideCancel: true });
        } finally {
          publishingRouteLock.current = false;
          setPublishingRoute(false);
        }
      },
    });
  };

  const currentRouteSavedRef = useRef(false);
  const completedRoutePrefixRef = useRef([]);
  const cleanRouteBeforeFuelRef = useRef(null);

  const commitSaveRouteWithTitle = async (coords, durationMs, customTitle) => {
    const isEs = languageCode === 'es';
    const now = Date.now();
    const locale = typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES';
    const routeTitle = (customTitle || '').trim() || `${recordingText.name} · ${new Date(now).toLocaleDateString(locale)}`;
    try {
      const { route } = await buildRecordedRoute(
        { id: `${now}-${Math.random().toString(36).slice(2, 10)}`, name: routeTitle, coordinates: coords, startedAt: now - durationMs, endedAt: now },
        Location.reverseGeocodeAsync,
      );
      const existing = await readRouteHistory();
      const next = [route, ...existing.filter((item) => String(item.id) !== String(route.id))];
      routeHistoryVersion.current += 1;
      await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(next));
      setSavedRoutes(next);
      setRouteHistoryStatus('ready');
      backupSavedRoutesToCloud(next).catch((err) => console.warn('Cloud route backup failed:', err));
      setConfirmDialog({
        title: isEs ? 'Ruta guardada' : 'Ruta desada',
        message: isEs ? `"${routeTitle}" se ha añadido a Mis rutas.` : `"${routeTitle}" s'ha afegit a Mis rutas.`,
        confirmText: 'OK',
        hideCancel: true,
      });
    } catch (error) {
      setConfirmDialog({
        title: recordingText.failure,
        message: error instanceof Error ? error.message : String(error),
        confirmText: 'OK',
        hideCancel: true,
      });
    }
  };

  const handleRenameSavedRoute = async (routeId, newTitle) => {
    const clean = (newTitle || '').trim();
    if (!clean) return;
    const existing = await readRouteHistory();
    const next = existing.map((item) => (String(item.id) === String(routeId) ? { ...item, name: clean } : item));
    routeHistoryVersion.current += 1;
    await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(next));
    setSavedRoutes(next);
  };

  const handleSaveCurrentRouteToHistory = async (snapshot = null) => {
    const fullNav = navigationRouteRef.current && navigationRouteRef.current.length >= 2 ? navigationRouteRef.current : routeCoordinates;
    const combinedRouteCoords = cleanRouteBeforeFuelRef.current ?? (fullNav.length > 1 ? [...completedRoutePrefixRef.current, ...fullNav] : customRoutePoints);
    const rawCoords = snapshot?.coords ?? combinedRouteCoords;
    const coords = rawCoords.filter((p) => validCoordinate(p));
    if (coords.length < 2) return;
    setRouteMenuVisible(false);
    const isEs = languageCode === 'es';
    const now = Date.now();
    const durSec = snapshot?.durationSeconds ?? routeInfo?.durationSeconds;
    const durationMs = Number.isFinite(durSec) ? durSec * 1000 : 0;
    const baseLabel = (snapshot?.label ?? destinationLabel ?? '').trim();
    const locale = typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES';
    const suggestedTitle = baseLabel
      ? `${baseLabel} · ${new Date(now).toLocaleDateString(locale)}`
      : `${recordingText.name} · ${new Date(now).toLocaleDateString(locale)}`;
    setRouteNameDialog({
      title: isEs ? 'Nombre de la ruta' : 'Nom de la ruta',
      value: suggestedTitle,
      onSave: (chosen) => void commitSaveRouteWithTitle(coords, durationMs, chosen),
    });
    return;
  };

  const handleSelectSavedRoute = (route) => {
    if (validCommunityRoute(route)) {
      handleLoadCommunityRoute(route);
      return;
    }
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = { route };
      setMenuVisible(false);
    } else {
      handleSelectCircuit(route);
    }
  };

  const handleMenuDemoCircuit = () => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = 'demo';
      setMenuVisible(false);
    } else {
      handleCreateDemoCircuit();
    }
  };

  const handleCloseCircuitDetail = () => {
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
  };

  const handleStartTimer = () => {
    timerStartedAtRef.current = Date.now() - cronoTime;
    setCronoRunning(true);
  };

  const handleResetTimer = () => {
    setCronoRunning(false);
    setCronoTime(0);
    setLapTimes([]);
    setPuntA(null);
    setPuntB(null);
    setRouteCoordinates([]);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setSectorTimes({ s1: 0, s2: 0, s3: 0 });
  };

  const clearGasGuidance = () => {
    if (gasCriticalTimeoutRef.current) {
      clearTimeout(gasCriticalTimeoutRef.current);
      gasCriticalTimeoutRef.current = null;
    }
    setGasBannerFix(false);
    setGasCriticalBanner(false);
  };

  const executeCancelAll = () => {
    Vibration.vibrate(100);
    routeRequestRef.current += 1;
    Speech.stop();
    setNavigationRoute(null);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
    timedSegmentTrackerRef.current = {
      phase: 'idle',
      segmentId: null,
      startPoint: null,
      endPoint: null,
      hasLeftStart: false,
      startedAt: 0,
    };
    searchInputRef.current?.blur();
    setSearchQuery('');
    setMapMode('route');
    setDestination(null); setNearbyHazardBanner(null); setDismissedHazardIds([]);
    setDestinationLabel('');
    setRouteNodes([]);
    setActiveRouteGroupId(null);
    setRouteMenuVisible(false);
    setRouteCoordinates([]);
    setPuntA(null);
    setPuntB(null);
    setCircuitStatus('idle');
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setTimedSegmentStatus('idle');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(null);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setMostrarBannerTempesta(false);
  };

  const openPublishModalFromCurrentRoute = () => {
    const coords = routeCoordinates
      .filter((p) => Number.isFinite(p?.latitude) && Number.isFinite(p?.longitude))
      .map(({ latitude, longitude }) => ({ latitude: Number(latitude), longitude: Number(longitude) }));
    const labelText = destinationLabel.trim();
    const isCirc = coords.length >= 2 ? getDistanceKm(coords.at(0), coords.at(-1)) < 1.5 : false;
    const distKm = Number.isFinite(routeInfo?.distanceMeters) ? routeInfo.distanceMeters / 1000 : undefined;
    const durMin = Number.isFinite(routeInfo?.durationSeconds) ? routeInfo.durationSeconds / 60 : undefined;
    executeCancelAll();
    if (coords.length < 2) return;
    subscribeCollection(['users'], (items) => {
      const names = items
        .map((u) => (typeof u.name === 'string' ? u.name.trim() : ''))
        .filter((n) => n && n !== (driverName.trim() || 'Rider'));
      setAvailableRiders([...new Set(names)]);
    }).then((unsub) => setTimeout(() => unsub?.(), 4000)).catch(() => {});

    setPublishRouteModal({
      name: labelText ? `Ruta · ${labelText}` : '',
      originName: '',
      destinationName: labelText,
      isCircular: isCirc,
      routeType: modeCorbes ? 'Corbes' : 'Panoràmica',
      description: '',
      photos: [],
      participants: [],
      customParticipant: '',
      coordinates: coords,
      distanceKm: distKm,
      durationMinutes: durMin,
      shareOnWall: true,
      submitting: false,
    });
  };

  const handleCancelAll = () => {
    executeCancelAll();
  };


  const playShortSafetyAlert = (alertTitle, isCurrentAlert = () => true) => {
    Vibration.vibrate(45);
    (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        await fuelAlertPlayer.seekTo(0);
        if (isCurrentAlert()) fuelAlertPlayer.play();
      } catch (error) {
        Alert.alert(alertTitle, error instanceof Error ? error.message : String(error));
      }
    })();
  };

  useEffect(() => {
    let active = true;
    let unsub;
    const targetGroup = activeRouteGroupId || 'global';
    subscribeCollection(['route_emergencies'], (items) => {
      if (!active) return;
      const activeForGroup = items.filter((item) => item.active && (item.groupId || 'global') === targetGroup);
      setRouteEmergencies(activeForGroup);
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [activeRouteGroupId]);

  const getHazardTypeLabel = useCallback((kind = 'hazard') => {
    const dict = {
      police: { ca: 'Control policial', es: 'Control policial', en: 'Police checkpoint', fr: 'Contrôle de police', de: 'Polizeikontrolle' },
      roadwork: { ca: 'Obres a la via', es: 'Obras en la vía', en: 'Roadworks ahead', fr: 'Travaux sur la route', de: 'Baustelle voraus' },
      hazard: { ca: 'Grava o obstacle', es: 'Grava u obstáculo', en: 'Gravel or obstacle', fr: 'Gravillons ou obstacle', de: 'Schotter oder Hindernis' },
    };
    return (dict[kind] || dict.hazard)[languageCode] || (dict[kind] || dict.hazard).en;
  }, [languageCode]);

  useEffect(() => {
    if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude) || dangerMarkers.length === 0) {
      setNearbyHazardBanner(null);
      return;
    }
    const myName = driverName.trim() || 'Rider';
    let closest = null;
    let closestMeters = Infinity;

    for (const marker of dangerMarkers) {
      if (!marker || dismissedHazardIds.includes(marker.id)) continue;
      if (!Number.isFinite(marker.latitude) || !Number.isFinite(marker.longitude)) continue;
      // Evitar que salti a l'autor durant els primers 25 segons després de marcar-lo
      if (marker.isLocal && marker.createdAtMs && Date.now() - marker.createdAtMs < 25000) continue;
      const distKm = getDistanceKm(location, { latitude: marker.latitude, longitude: marker.longitude });
      const distMeters = Math.round(distKm * 1000);
      if (distMeters <= 350 && distMeters < closestMeters) {
        closestMeters = distMeters;
        closest = { ...marker, distanceMeters: distMeters };
      }
    }

    if (!closest) {
      setNearbyHazardBanner(null);
      return;
    }

    setNearbyHazardBanner(closest);
    const key = closest.id || `${closest.latitude.toFixed(4)}_${closest.longitude.toFixed(4)}`;
    if (!alertedHazardIdsRef.current.has(key) && closest.driverName !== myName) {
      alertedHazardIdsRef.current.add(key);
      playShortSafetyAlert(closest.label || getHazardTypeLabel(closest.hazardType));
    }
  }, [destination, location, dangerMarkers, dismissedHazardIds, driverName, t.hazard]);

  useEffect(() => {
    let active = true;
    let unsub;
    const targetGroup = activeRouteGroupId || 'global';
    subscribeCollection(['route_hazards'], (items) => {
      if (!active) return;
      const maxAgeMs = 45 * 60 * 1000;
      const nowMs = Date.now();
      const activeHazards = items.filter((item) => {
        if (!item.active || !['global', targetGroup].includes(item.groupId || 'global')) return false;
        if (!Number.isFinite(item.latitude) || !Number.isFinite(item.longitude)) return false;
        const createdMs = typeof item.createdAt?.toMillis === 'function'
          ? item.createdAt.toMillis()
          : Number.isFinite(item.createdAtMs)
            ? item.createdAtMs
            : 0;
        return Boolean(createdMs && nowMs - createdMs <= maxAgeMs);
      });
      setDangerMarkers(activeHazards);
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [activeRouteGroupId]);

  const stopEmergencyAlert = () => {
    if (emergencyAlarmIntervalRef.current) {
      clearInterval(emergencyAlarmIntervalRef.current);
      emergencyAlarmIntervalRef.current = null;
    }
    if (emergencyAlarmTimeoutRef.current) {
      clearTimeout(emergencyAlarmTimeoutRef.current);
      emergencyAlarmTimeoutRef.current = null;
    }
    emergencyAlarmSessionRef.current += 1;
    try { fuelAlertPlayer.pause(); } catch {}
    Vibration.cancel();
    setAlertaActiva(false);
    setEmergencyFlash(false);
    setDismissedEmergencyIds([]);
    clearRouteEmergencyAlert(activeRouteGroupIdRef.current || activeRouteGroupId || 'global').catch((err) => {
      console.warn('Failed to clear emergency alert:', err);
    });
  };

  const handleEmergencyAlert = () => {
    if (alertaActiva) {
      stopEmergencyAlert();
      return;
    }
    setEmergencyFlash(false);
    setAlertaActiva(true);
    setDismissedEmergencyIds([]);
    const rider = driverName.trim() || 'Rider';
    const grp = activeRouteGroupIdRef.current || activeRouteGroupId || 'global';
    if (location && Number.isFinite(location.latitude) && Number.isFinite(location.longitude)) {
      setRouteEmergencyAlert({
        groupId: grp,
        driverName: rider,
        latitude: location.latitude,
        longitude: location.longitude,
      }).catch(() => {});
    }

    if (emergencyAlarmIntervalRef.current) {
      clearInterval(emergencyAlarmIntervalRef.current);
    }
    if (emergencyAlarmTimeoutRef.current) {
      clearTimeout(emergencyAlarmTimeoutRef.current);
    }

    const alarmSession = emergencyAlarmSessionRef.current + 1;
    emergencyAlarmSessionRef.current = alarmSession;
    const playEmergencyBeep = () =>
      playShortSafetyAlert(
        t.emergency,
        () => emergencyAlarmSessionRef.current === alarmSession,
      );
    playEmergencyBeep();
    emergencyAlarmIntervalRef.current = setInterval(playEmergencyBeep, 500);
    emergencyAlarmTimeoutRef.current = setTimeout(() => {
      if (emergencyAlarmSessionRef.current !== alarmSession) return;
      if (emergencyAlarmIntervalRef.current) {
        clearInterval(emergencyAlarmIntervalRef.current);
        emergencyAlarmIntervalRef.current = null;
      }
      emergencyAlarmSessionRef.current += 1;
      fuelAlertPlayer.pause();
      Vibration.cancel();
      emergencyAlarmTimeoutRef.current = null;
    }, 5000);
  };

  const handleDetourStorm = async () => {
    setMostrarBannerTempesta(false);
    if (!destination) return;
    const stormPoint = stormLocation ?? destination;
    const dLat = destination.latitude - location.latitude;
    const dLon = destination.longitude - location.longitude;
    const detourWaypoint = {
      latitude: (location.latitude + stormPoint.latitude) / 2 - dLon * 0.25,
      longitude: (location.longitude + stormPoint.longitude) / 2 + dLat * 0.25,
    };
    const detourRoute = await planRoute([location, detourWaypoint, destination]);
    if (!detourRoute) return;
    setRouteCoordinates(detourRoute);
    if (navigationActive) {
      setNavigationRoute(detourRoute);
      setNextStepIndex(0);
    }
  };

  useEffect(() => {
    if (!activeRouteGroupId) return;
    let active = true;
    let unsub;
    subscribeCollection(['route_fuel_stops'], async (items) => {
      if (!active) return;
      const shared = items.find((item) => item.groupId === activeRouteGroupId);
      if (!shared) return;
      if (shared.active && shared.station && destination) {
        const stop = { ...shared.station, requestedBy: shared.requestedBy, uid: shared.uid || shared.id };
        setGasMarker((prev) => {
          if (prev?.latitude === stop.latitude && prev?.longitude === stop.longitude) return prev;
          return stop;
        });
        setGasBannerFix(true);
        if (!cleanRouteBeforeFuelRef.current && routeCoordinates.length > 1) {
          cleanRouteBeforeFuelRef.current = [...completedRoutePrefixRef.current, ...routeCoordinates];
        }
        const middlePoints = routeNodes.map((n) => ({ latitude: n.latitude, longitude: n.longitude }));
        const fuelRoute = await planRoute([location, stop, ...middlePoints, destination]);
        if (fuelRoute && active) {
          setRouteCoordinates(fuelRoute);
          if (navigationActive) {
            setNavigationRoute(fuelRoute);
            setNextStepIndex(0);
          }
        }
      } else if (shared.active === false) {
        setGasMarker(null);
        clearGasGuidance();
        if (destination) recalculateRouteNodes(destination, routeNodes);
      }
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [activeRouteGroupId, destination]);

  const handleFuelStop = async () => {
    setStormAlertActive(false);
    if (!destination) return;

    playShortSafetyAlert(t.fuel);

    // Buscar el primer integrant del grup (el que va més avançat cap a la destinació)
    let leadOrigin = location;
    if (activeRouteGroupId && Array.isArray(groupRiders) && groupRiders.length > 0) {
      const candidates = [
        location,
        ...groupRiders
          .filter((r) => Number.isFinite(r?.latitude) && Number.isFinite(r?.longitude))
          .map((r) => ({ latitude: r.latitude, longitude: r.longitude })),
      ];
      candidates.sort((a, b) => getDistanceKm(a, destination) - getDistanceKm(b, destination));
      if (candidates.at(0)) leadOrigin = candidates.at(0);
    }

    const realStation = await findNearestGasStation(leadOrigin, destination);
    if (!realStation) {
      const isEs = languageCode === "es";
      Alert.alert(
        t.fuel,
        isEs ? "No se ha encontrado ninguna gasolinera real cerca de la ruta." : "No s’ha trobat cap benzinera real a prop de la ruta."
      );
      return;
    }
    const stop = {
      latitude: realStation.latitude,
      longitude: realStation.longitude,
      name: realStation.name,
      distanceKm: getDistanceKm(location, realStation),
    };

    const isCritical = stop.distanceKm > 30;
    const requester = driverName.trim() || 'Rider';
    const stopWithAuthor = { ...stop, requestedBy: requester, isLocal: true };
    setGasMarker(stopWithAuthor);
    if (activeRouteGroupId) {
      setRouteFuelStop({ groupId: activeRouteGroupId, station: stopWithAuthor, requestedBy: requester }).catch(() => {});
    }

    if (!cleanRouteBeforeFuelRef.current && routeCoordinates.length > 1) {
      cleanRouteBeforeFuelRef.current = [...completedRoutePrefixRef.current, ...routeCoordinates];
    }
    const middlePoints = routeNodes.map((n) => ({ latitude: n.latitude, longitude: n.longitude }));
    const fuelRoute = await planRoute([location, stop, ...middlePoints, destination]);
    if (!fuelRoute) return;
    setRouteCoordinates(fuelRoute);
    if (navigationActive) {
      setNavigationRoute(fuelRoute);
      setNextStepIndex(0);
    }
    setGasBannerFix(true);
    if (gasCriticalTimeoutRef.current) clearTimeout(gasCriticalTimeoutRef.current);
    setGasCriticalBanner(isCritical);
    gasCriticalTimeoutRef.current = isCritical
      ? setTimeout(() => {
          setGasCriticalBanner(false);
          gasCriticalTimeoutRef.current = null;
        }, 3500)
      : null;
  };


  const handleHazardAlert = async (hazardType = 'hazard') => {
    const rider = driverName.trim() || 'Rider';
    const targetGroup = activeRouteGroupId || 'global';
    const lbl = getHazardTypeLabel(hazardType);
    const coords = { latitude: location.latitude, longitude: location.longitude };
    const tempId = `local_${Date.now()}`;
    alertedHazardIdsRef.current.add(tempId);
    setDangerMarkers((current) => [
      ...current,
      { id: tempId, groupId: targetGroup, hazardType, label: lbl, driverName: rider, ...coords, isLocal: true, createdAtMs: Date.now() },
    ]);
    playShortSafetyAlert(lbl);
    try {
      await publishRouteHazard({
        groupId: targetGroup,
        driverName: rider,
        latitude: coords.latitude,
        longitude: coords.longitude,
        label: lbl,
        hazardType,
      });
    } catch (err) {
      console.warn('Error publicant perill de ruta:', err);
    }
  };

  const carActionsRef = useRef({});
  const bestCircuitLapMs = React.useMemo(() => {
    if (!activeCircuit) return 0;
    const found = savedCircuits.find((c) => c.id === activeCircuit.id || c.name === activeCircuit.name);
    const laps = Array.isArray(found?.laps) ? found.laps : [];
    const valid = laps.map((l) => Number(l?.durationMs || l?.lapTimeMs || 0)).filter((ms) => ms > 0);
    return valid.length > 0 ? Math.min(...valid) : 0;
  }, [activeCircuit, savedCircuits]);

  useEffect(() => {
    carActionsRef.current = {
      police: () => handleHazardAlert('police'),
      roadwork: () => handleHazardAlert('roadwork'),
      hazard: () => handleHazardAlert('hazard'),
      emergency: handleEmergencyAlert,
      fuel: () => (destination ? handleFuelStop() : Alert.alert(t.fuel, t.longRoute)),
      toggleLapTimer: () => {
        const lt = activeCircuitTimerRef.current;
        if (!lt) return;
        if (circuitLapRunning) {
          const elapsed = lt.startedAt ? Date.now() - lt.startedAt : currentCircuitLapMs;
          lt.phase = 'paused';
          lt.pausedElapsedMs = elapsed;
          setCircuitLapRunning(false);
          setCurrentCircuitLapMs(elapsed);
        } else {
          const now = Date.now();
          const carry = lt.pausedElapsedMs || 0;
          lt.phase = 'running';
          lt.isOutLap = true;
          lt.hasLeftStart = true;
          lt.startedAt = now - carry;
          lt.splitStartedAt = now;
          lt.pausedElapsedMs = 0;
          setCircuitLapRunning(true);
        }
      },
    };
  });

  useEffect(() => carService.start(() => carActionsRef.current), []);
  useEffect(() => {
    updateAutoState({
      location,
      routeCoordinates,
      dangerMarkers,
      speedKmh,
      destinationLabel: destinationLabel || '',
      nextInstruction: nextStep?.instruction || '',
      nextStepDistanceM,
      radarAlert: sectionRadarStatus?.title || '',
      speedLimitKmh: sectionRadarStatus?.limit || null,
      pointerIcon: pointerIcon || 'hud_neon',
      stepIcon: nextStep ? getStepIcon(nextStep) : 'navigation',
      activeCircuitName: activeCircuit?.name || '',
      circuitLapRunning,
      circuitLapCount,
      currentCircuitLapMs,
      bestCircuitLapMs,
    });
  }, [location, routeCoordinates, dangerMarkers, speedKmh, destinationLabel, nextStep, nextStepDistanceM, sectionRadarStatus, activeCircuit, circuitLapRunning, circuitLapCount, currentCircuitLapMs, bestCircuitLapMs]);

  useEffect(() => {
    if (routeCoordinates.length > 1) carService.setRoute(routeCoordinates);
    else carService.clearRoute();
  }, [routeCoordinates]);

  const circuitHistoryContent = (
    <>
      <View style={styles.circuitHistorySection}>
        <Text style={styles.circuitHistoryTitle}>{t.circuitHistory}</Text>
        <Text style={styles.rankPrivacyNotice}>{t.publicCircuitsLocalOnly}</Text>
        {!circuitHistoryReady ? (
          <Text style={styles.emptyVehiclesText}>{t.loadingProfile}</Text>
        ) : savedCircuits.length === 0 ? (
          <Text style={styles.emptyVehiclesText}>{t.noSavedCircuits}</Text>
        ) : (
                 savedCircuits.map((circuit) => (
            <View key={circuit.id} style={[styles.savedCircuitButton, { flexDirection: 'row', alignItems: 'center' }]}>
              <TouchableOpacity
                accessibilityRole="button"
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                onPress={() => handleShowSavedCircuit(circuit)}
              >
                <View style={styles.savedCircuitDetails}>
                  <Text style={styles.savedCircuitName}>{circuit.name}</Text>
                  <Text style={styles.savedCircuitMeta}>
                    {Number(circuit.distanceKm).toFixed(2)} km ·{' '}
                    {new Date(circuit.createdAt).toLocaleDateString(typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES')}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#ff8533" />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={{ paddingLeft: 12, paddingVertical: 6 }}
                onPress={() => handleDeleteSavedCircuit(circuit.id, circuit.name)}
              >
                <Ionicons name="trash-outline" size={20} color="#FF5252" />
              </TouchableOpacity>
            </View>
          ))

        )}
      </View>
      <View style={styles.circuitHistorySection}>
        <Text style={styles.circuitHistoryTitle}>{t.generalRanking}</Text>
        <Text style={styles.rankPrivacyNotice}>{t.localCircuit}</Text>
        {generalLapRanking.length === 0 ? (
          <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
        ) : (
          generalLapRanking.map((lap, index) => (
            <View key={`overall-${lap.id}`} style={styles.rankRow}>
              <Text style={styles.rankPosition}>{index + 1}</Text>
              <View style={styles.rankDriverDetails}>
                <Text style={styles.rankDriverName}>{lap.driverName}</Text>
                <Text style={styles.rankVehicleName}>
                  {lap.vehicle} · {lap.circuitName}
                </Text>
              </View>
              <Text style={styles.rankLapTime}>{formatTime(lap.timeMs)}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${t.shareLap}: ${lap.circuitName}`}
                style={styles.lapShareButton}
                onPress={() => handleShareCircuitLap(lap, lap.circuitName)}
              >
                <Ionicons name="share-outline" size={18} color="#ff8533" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </>
  );
useEffect(() => {
  if (Platform.OS === 'android') {
    NavigationBar.setVisibilityAsync('hidden');
  }
}, []);
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
 
      {circuitDetailVisible && circuitDetail ? (
        <View style={[styles.circuitScreen, { flex: 1 }]}>
          <View style={styles.circuitScreenHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={styles.circuitBackButton}
              onPress={handleCloseCircuitDetail}
            >
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <View style={styles.circuitScreenTitleWrap}>
              <Text style={styles.circuitScreenTitle}>{circuitDetail.name}</Text>
              <Text style={styles.circuitScreenSubtitle}>
                {Number(circuitDetail.distanceKm).toFixed(2)} km
              </Text>
            </View>
            <Ionicons name="flag" size={23} color="#ff8533" />
          </View>
          <ScrollView contentContainerStyle={styles.circuitDetailContent}>
            <TelemetrySensorsPanel enabled={telemetrySensorsEnabled} onToggleEnabled={handleToggleTelemetrySensors} vehicleType={(vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.type || 'moto'} active={circuitLapRunning} gpsHz={gpsHz} languageCode={languageCode} resetKey={lapSensorResetKey} onStatsChange={(st) => { sensorStatsRef.current = st; }} />
            <View style={styles.lapTimeCard}>
              <Text style={styles.lapTimeLabel}>{t.bestLap}</Text>
              <Text style={styles.bestLapTime}>
                {circuitDetail.bestLapMs ? formatTime(circuitDetail.bestLapMs) : '--:--.--'}
              </Text>
            </View>
            <View style={styles.circuitRankPanel}>
              <Text style={styles.circuitSplitsTitle}>{t.circuitRankings}</Text>
              <Text style={styles.rankPrivacyNotice}>{t.personalBestLaps}</Text>
              {(circuitDetail.topLaps ?? []).length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                circuitDetail.topLaps.map((lap, index) => {
  const isExpanded = expandedLapId === lap.id;
  const formattedDate = lap.createdAt ? new Date(lap.createdAt).toLocaleString(typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES') : '--';
  return (
<View key={lap.id}><TouchableOpacity activeOpacity={0.75} style={[styles.rankRow, isExpanded && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderColor: '#00E676' }]} onPress={() => setExpandedLapId(isExpanded ? null : lap.id)}><Text style={styles.rankPosition}>{index + 1}</Text><View style={styles.rankDriverDetails}><Text style={styles.rankDriverName}>{lap.driverName}</Text><Text style={styles.rankVehicleName}>{lap.vehicle}</Text></View><Text style={styles.rankLapTime}>{formatTime(lap.timeMs)}</Text><Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color='#8A94A6' style={{ marginHorizontal: 6 }} /><TouchableOpacity accessibilityRole='button' accessibilityLabel={`${t.shareLap}: ${circuitDetail.name}`} style={styles.lapShareButton} onPress={() => handleShareCircuitLap(lap, circuitDetail.name)}><Ionicons name='share-outline' size={18} color='#00E676' /></TouchableOpacity></TouchableOpacity>{isExpanded && (<View style={styles.rankTelemetryCard}><View style={styles.rankTelemetryRow}><View style={styles.rankTelemetryItem}><Ionicons name='calendar-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Fecha' : 'Data'}</Text><Text style={styles.rankTelemetryValue}>{formattedDate}</Text></View></View><View style={styles.rankTelemetryItem}><Ionicons name='partly-sunny-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Meteo' : 'Temps'}</Text><Text style={styles.rankTelemetryValue}>{formatWeatherSummary(lap.weatherCode, lap.temperatureC, languageCode, t)}</Text></View></View></View><View style={styles.rankTelemetryRow}><View style={styles.rankTelemetryItem}><Ionicons name='speedometer-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Máxima' : 'Vel. Màxima'}</Text><Text style={styles.rankTelemetryValue}>{lap.maxSpeedKmh ? `${lap.maxSpeedKmh} km/h` : '--'}</Text></View></View><View style={styles.rankTelemetryItem}><Ionicons name='analytics-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Media' : 'Vel. Mitjana'}</Text><Text style={styles.rankTelemetryValue}>{lap.avgSpeedKmh ? `${lap.avgSpeedKmh} km/h` : '--'}</Text></View></View></View></View>)}</View>
  );
})
              )}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
              onPress={handleRunSelectedCircuit}
            >
              <Text style={styles.menuMasterButtonText}>{t.runCircuit} ▶</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : circuitScreenVisible && activeCircuit ? (
        <CircuitLapTimerScreen
          activeCircuit={activeCircuit} isLandscape={isLandscape} t={t} styles={styles} formatTime={formatTime} languageCode={languageCode}
          circuitLapRunning={circuitLapRunning} circuitLapCount={circuitLapCount} currentCircuitLapMs={currentCircuitLapMs} currentCircuitSplits={currentCircuitSplits}
          activeSplitIndex={activeSplitIndex} splitCount={CIRCUIT_SPLIT_COUNT} vehicleType={(vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.type || 'moto'}
          gpsHz={gpsHz} lapSensorResetKey={lapSensorResetKey} telemetrySensorsEnabled={telemetrySensorsEnabled} onToggleTelemetrySensors={handleToggleTelemetrySensors} obdPanelEnabled={obdPanelEnabled} onToggleObdPanel={handleToggleObdPanel} obdSelectedMetrics={obdSelectedMetrics} obdUnits={obdUnits}
          onStatsChange={(st) => { sensorStatsRef.current = st; }} lapListTab={lapListTab} setLapListTab={setLapListTab}
          currentCoords={userLocation || location} circuitKey={matchCircuitKey(activeCircuit.name)}
          onStopLapTimer={() => { const lt = activeCircuitTimerRef.current; if (!lt) return; if (circuitLapRunning) { const elapsed = lt.startedAt ? Date.now() - lt.startedAt : currentCircuitLapMs; lt.phase = "paused"; lt.pausedElapsedMs = elapsed; setCircuitLapRunning(false); setCurrentCircuitLapMs(elapsed); } else { const now = Date.now(); const carry = lt.pausedElapsedMs || 0; lt.phase = "running"; lt.isOutLap = true; lt.hasLeftStart = true; lt.startedAt = now - carry; lt.splitStartedAt = now; lt.pausedElapsedMs = 0; setCircuitLapRunning(true); } }}
          onExit={() => handleExitCircuitScreen(true)} onShareLap={handleShareCircuitLap}
        />
      ) : (
        <>
      {alertaActiva && (
        <View
          pointerEvents="none"
          style={[
            styles.emergencyOverlay,
            { backgroundColor: emergencyFlash ? 'rgba(255, 0, 0, 0.25)' : 'rgba(255, 0, 0, 0.08)' },
          ]}
        />
      )}

         <View style={[styles.topControlsContainer, { top: 90, justifyContent: 'flex-end' }, isLandscape && styles.topControlsLandscape]}>
        {mapMode === 'route' && !destination ? (
          <View style={styles.searchWrapper}>
            <TextInput
              ref={searchInputRef}
              accessibilityLabel={t.searchDestinations}
              style={[styles.searchInput, isLandscape && styles.searchInputLandscape]}
              value={searchQuery}
              onChangeText={(txt) => { setSearchQuery(txt); if (placeCandidates.length > 0) setPlaceCandidates([]); }}
              onSubmitEditing={handleSearchSubmit}
              placeholder={t.searchDestinations}
              placeholderTextColor="#aaa"
              returnKeyType="search"
            />

          </View>
        ) : (
          <View style={styles.searchWrapper} pointerEvents="none" />
        )}
        {!(destination && mapMode === 'route' && speedKmh > 10) && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Menú"
          style={[styles.settingsButton, isLandscape && styles.settingsButtonLandscape]}
          onPress={() => {
            setSubSeccio('principal');
            setMenuVisible(true);
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="menu" size={24} color="#00E676" />
        </TouchableOpacity>
        )}
      </View>


      {alertesPlujaActives && mostrarBannerTempesta && (
        <View style={[styles.bannerTempesta, { top: "auto", bottom: 155, left: 12, right: 12, paddingVertical: 10, paddingHorizontal: 12, zIndex: 1800 }]}>
          <View style={[styles.bannerHeader, { justifyContent: "space-between", marginBottom: 4 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              <Ionicons name="thunderstorm" size={20} color="#00E676" />
              <Text style={[styles.bannerTitle, { fontSize: 13, flex: 1 }]} numberOfLines={1}>{t.stormRouteAlertTitle}</Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setMostrarBannerTempesta(false)}
              style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#00E676", alignItems: "center", justifyContent: "center", marginLeft: 8 }}
            >
              <Ionicons name="close" size={16} color="#00E676" />
            </TouchableOpacity>
          </View>

          {vehicleSeleccionat === 'cotxe' ? (
            <Text style={[styles.bannerSubtitle, { fontSize: 12, marginBottom: 0 }]}>
              {t.stormRouteAlertShort}
            </Text>
          ) : (
            <View>
              <Text style={[styles.bannerSubtitle, { fontSize: 12, marginBottom: 8 }]}>
                {t.stormRouteAlertBody}
              </Text>
              <View style={styles.bannerActions}>
                <TouchableOpacity
                  style={styles.bannerButton}
                  onPress={() => setMostrarBannerTempesta(false)}
                >
                  <Text style={styles.bannerButtonText}>{t.stormContinue}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.bannerButton, styles.bannerButtonHighlight]}
                  onPress={handleDetourStorm}
                >
                  <Text style={styles.bannerButtonText}>{t.stormReroute}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.bannerButton}
                  onPress={() => {
                    setMostrarBannerTempesta(false);
                    handleFuelStop();
                  }}
                >
                  <Text style={styles.bannerButtonText}>{t.stormFindShelter}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}

      {mapMode === 'route' && normalizedSearch.length > 0 && (
    <View style={[styles.searchResults, isLandscape && { top: null, bottom: 70, left: 142, right: 76 }]}>

          {placeCandidates.length > 0 ? (
            <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
              {placeCandidates.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.searchResultItem}
                  onPress={() => applySearchedPlace(item)}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text numberOfLines={1} style={styles.rowText}>{item.shortName}</Text>
                    <Text numberOfLines={1} style={{ color: "#8A94A6", fontSize: 11, marginTop: 2 }}>{item.name}</Text>
                  </View>
                  <Ionicons name="navigate-outline" size={18} color="#00E676" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : searchResults.length > 0 ? (
            searchResults.map((circuit) => (
              <TouchableOpacity
                key={circuit.name}
                style={styles.searchResultItem}
                onPress={() => handleSelectCircuit(circuit)}
              >
                <Text style={styles.rowText}>{circuit.name}</Text>
                <Text style={styles.searchResultCountry}>{t[circuit.country]}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.noSearchResults}>{t.noSearchResults}</Text>
          )}
        </View>
      )}

      {adjustingFinishLine && circuitTrack.length >= 3 && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 92, zIndex: 95, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 16, padding: 14, gap: 10 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13, textAlign: 'center' }}>
            {languageCode === 'es' ? 'Arrastra la bandera de meta sobre la línea blanca del circuito' : 'Arrossega la bandera de meta sobre la línia blanca del circuit'}
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 11, alignItems: 'center' }}
            onPress={() => {
              setAdjustingFinishLine(false);
              setCircuitSaveVisible(true);
            }}
          >
            <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 14 }}>
              {languageCode === 'es' ? 'Confirmar línea de meta' : 'Confirmar línia de meta'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {mapMode === 'generate' && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 22, right: 22, top: '28%', zIndex: 90, alignItems: 'center' }}>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.85}
            style={{
              width: '100%',
              minHeight: 255,
              paddingVertical: 22,
              borderRadius: 26,
              backgroundColor: circuitStatus === 'recording' ? '#FF3B30' : '#00E676',
              borderWidth: 3,
              borderColor: '#FFFFFF',
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 18,
              shadowColor: '#000',
              shadowOpacity: 0.45,
              shadowRadius: 10,
              elevation: 10,
            }}
            onPress={() => {
              const cur = userLocation || location;
              if (!cur) return;
              if (circuitStatus !== 'recording') {
                setCustomCircuitMeta(cur);
                setPuntA(cur);
                setCircuitTrack([cur]);
                setCustomRoutePoints([cur]);
                circuitTrackerRef.current = {
                  phase: 'recording',
                  startPoint: cur,
                  startedAt: Date.now(),
                  hasLeftStart: false,
                  track: [cur],
                };
                setCircuitStatus('recording');
                Vibration.vibrate([0, 300]);
              } else {
                const track = circuitTrackerRef.current.track;
                if (track.length >= 3) {
                  const closed = [...track, circuitTrackerRef.current.startPoint || cur];
                  circuitTrackerRef.current.phase = 'completed';
                  circuitTrackerRef.current.track = closed;
                  setCircuitTrack(closed);
                  setCustomRoutePoints(closed);
                  setCircuitStatus('completed');
                  setMapMode('route');
                  setCircuitSaveName('');
                  setCircuitVisibility('private');
                  setCircuitSaveVisible(true);
                  Vibration.vibrate([0, 200, 100, 200]);
                }
              }
            }}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
              <Svg width={156} height={96} viewBox="0 0 156 96">
                <Defs>
                  <ClipPath id="waveL">
                    <Path d="M 56,16 C 44,18 34,26 24,34 C 16,40 12,42 8,44 L 28,78 C 36,74 44,66 52,58 C 60,50 68,48 74,48 Z" />
                  </ClipPath>
                  <ClipPath id="waveR">
                    <Path d="M 100,16 C 112,18 122,26 132,34 C 140,40 144,42 148,44 L 128,78 C 120,74 112,66 104,58 C 96,50 88,48 82,48 Z" />
                  </ClipPath>
                </Defs>

                {/* Bandera esquerra penjant del pal cap a fora */}
                <Path d="M 56,16 C 44,18 34,26 24,34 C 16,40 12,42 8,44 L 28,78 C 36,74 44,66 52,58 C 60,50 68,48 74,48 Z" fill="#FFFFFF" />
                <G clipPath="url(#waveL)">
                  <G transform="rotate(-28 56 16)">
                    <Rect x="44" y="16" width="12" height="10" fill="#0B0D10" />
                    <Rect x="20" y="16" width="12" height="10" fill="#0B0D10" />
                    <Rect x="32" y="26" width="12" height="10" fill="#0B0D10" />
                    <Rect x="8" y="26" width="12" height="10" fill="#0B0D10" />
                    <Rect x="44" y="36" width="12" height="10" fill="#0B0D10" />
                    <Rect x="20" y="36" width="12" height="10" fill="#0B0D10" />
                    <Rect x="32" y="46" width="12" height="11" fill="#0B0D10" />
                    <Rect x="8" y="46" width="12" height="11" fill="#0B0D10" />
                  </G>
                </G>
                <Path d="M 56,16 C 44,18 34,26 24,34 C 16,40 12,42 8,44 L 28,78 C 36,74 44,66 52,58 C 60,50 68,48 74,48 Z" fill="none" stroke="#0B0D10" strokeWidth="3.5" strokeLinejoin="round" />

                {/* Bandera dreta penjant del pal cap a fora */}
                <Path d="M 100,16 C 112,18 122,26 132,34 C 140,40 144,42 148,44 L 128,78 C 120,74 112,66 104,58 C 96,50 88,48 82,48 Z" fill="#FFFFFF" />
                <G clipPath="url(#waveR)">
                  <G transform="rotate(28 100 16)">
                    <Rect x="100" y="16" width="12" height="10" fill="#0B0D10" />
                    <Rect x="124" y="16" width="12" height="10" fill="#0B0D10" />
                    <Rect x="112" y="26" width="12" height="10" fill="#0B0D10" />
                    <Rect x="136" y="26" width="12" height="10" fill="#0B0D10" />
                    <Rect x="100" y="36" width="12" height="10" fill="#0B0D10" />
                    <Rect x="124" y="36" width="12" height="10" fill="#0B0D10" />
                    <Rect x="112" y="46" width="12" height="11" fill="#0B0D10" />
                    <Rect x="136" y="46" width="12" height="11" fill="#0B0D10" />
                  </G>
                </G>
                <Path d="M 100,16 C 112,18 122,26 132,34 C 140,40 144,42 148,44 L 128,78 C 120,74 112,66 104,58 C 96,50 88,48 82,48 Z" fill="none" stroke="#0B0D10" strokeWidth="3.5" strokeLinejoin="round" />

                {/* Pals creuats en X exactament com a la referència */}
                <Line x1="55" y1="13" x2="98" y2="86" stroke={circuitStatus === 'recording' ? '#FFFFFF' : '#0B0D10'} strokeWidth="4.8" strokeLinecap="round" />
                <SvgCircle cx="54" cy="11" r="4.2" fill={circuitStatus === 'recording' ? '#FFFFFF' : '#0B0D10'} />
                <Line x1="101" y1="13" x2="58" y2="86" stroke={circuitStatus === 'recording' ? '#FFFFFF' : '#0B0D10'} strokeWidth="4.8" strokeLinecap="round" />
                <SvgCircle cx="102" cy="11" r="4.2" fill={circuitStatus === 'recording' ? '#FFFFFF' : '#0B0D10'} />
              </Svg>
            </View>
            <Text style={{ color: circuitStatus === 'recording' ? '#FFFFFF' : '#0B0D10', fontSize: circuitStatus === 'recording' ? 22 : 34, lineHeight: circuitStatus === 'recording' ? 28 : 40, fontWeight: '900', textAlign: 'center', letterSpacing: 1 }}>
              {circuitStatus === 'recording'
                ? ({ es: 'GRABANDO CIRCUITO...\n(CIERRA AUTOMÁTICO AL PASAR POR META)', en: 'RECORDING TRACK...\n(AUTO-CLOSES AT FINISH LINE)', fr: 'ENREGISTREMENT DU CIRCUIT...\n(FERMETURE AUTO À LA LIGNE)', it: 'REGISTRAZIONE CIRCUITO...\n(CHIUSURA AUTO AL TRAGUARDO)', de: 'STRECKE WIRD AUFGEZEICHNET...\n(SCHLIESST AUTOMATISCH AM ZIEL)', pt: 'GRAVANDO CIRCUITO...\n(FECHA AUTO AO PASSAR NA META)' }[languageCode] || 'GRAVANT CIRCUIT...\n(TANCA AUTOMÀTIC AL PASSAR PER META)')
                : ({ es: 'INICIAR\nGRABACIÓN', en: 'START\nRECORDING', fr: 'DÉMARRER\nENREGISTREMENT', it: 'AVVIA\nREGISTRAZIONE', de: 'AUFNAHME\nSTARTEN', pt: 'INICIAR\nGRAVAÇÃO' }[languageCode] || 'INICIAR\nGRAVACIÓ')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {mapMode === 'segment' && (
        <View style={styles.guideBar}>
          <Text style={styles.guideText}>
            {timedSegmentStatus === 'select-finish'
              ? t.selectTimedSegmentFinish
              : timedSegmentStatus === 'waiting'
                ? t.waitingForTimedSegmentStart
                : timedSegmentStatus === 'running'
                  ? t.recordingTimedSegment
                  : timedSegmentStatus === 'completed'
                    ? t.timedSegmentFinished
                    : t.selectTimedSegmentStart}
          </Text>
        </View>
      )}

      {(destination !== null ||
        mapMode === 'generate' ||
        mapMode === 'segment' ||
        timedSegmentStatus === 'waiting' ||
        timedSegmentStatus === 'running') && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.clearRoute}
          style={[styles.cancelDestinationButton, isLandscape && { bottom: 78, right: 14 }]}
          onPress={() => {
            Vibration.vibrate(35);
            const isEs = languageCode === 'es';
            const canPublish = mapMode === 'route' && destination && Array.isArray(routeCoordinates) && routeCoordinates.length >= 2;
            setConfirmDialog({
              title: isEs ? 'Salir de la ruta' : 'Sortir de la ruta',
              message: isEs ? '¿Quieres finalizar y salir de la ruta actual?' : 'Vols finalitzar i sortir de la ruta actual?',
              cancelText: isEs ? 'Cancelar' : 'Cancel·lar',
              confirmText: isEs ? 'Salir' : 'Sortir',
              ...(canPublish ? {
                secondaryText: isEs ? 'Salir y publicar' : 'Sortir i publicar',
                onSecondary: openPublishModalFromCurrentRoute,
              } : {}),
              isDestructive: true,
              onConfirm: executeCancelAll,
            });
          }}
        >
          <Ionicons name="close" size={24} color="#00E676" />
        </TouchableOpacity>
      )}

      {recordingStatus !== 'idle' && (
        <View style={styles.routeRecordingPanel}>
          <Text style={styles.routeRecordingText}>
            {recordingStatus === 'recording' ? recordingText.active
              : recordingStatus === 'saving' ? recordingText.saving
              : recordingStatus === 'complete' ? recordingText.saved : recordingText.failure}
          </Text>
          {(recordingStatus === 'recording' || recordingStatus === 'error') && (
            <>
              <TouchableOpacity accessibilityRole="button" style={styles.routePublishButton} onPress={saveRecordedRoute}>
                <Text style={styles.routePublishText}>{recordingStatus === 'error' ? recordingText.retry : recordingText.stop}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.routeSecondaryButton} onPress={discardRouteRecording}>
                <Text style={styles.routeRecordingText}>{recordingText.discard}</Text>
              </TouchableOpacity>
            </>
          )}
          {recordingStatus === 'complete' && recordedRoute && (
            <>
              <TouchableOpacity accessibilityRole="button" style={styles.routePublishButton}
                disabled={publishingRoute} accessibilityState={{ disabled: publishingRoute }}
                onPress={() => publishSavedRoute(recordedRoute)}>
                <Text style={styles.routePublishText}>{recordingText.publish}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.routeSecondaryButton}
                disabled={publishingRoute} onPress={() => { setRecordedRoute(null); setRecordingStatus('idle'); }}>
                <Text style={styles.routeRecordingText}>{recordingText.done}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
      <MapView
        toolbarEnabled={false}
        ref={mapRef}
        style={styles.map}
        mapPadding={{ top: isLandscape ? 95 : 170, right: 0, bottom: 0, left: 0 }}
        customMapStyle={darkMapStyle}
        userInterfaceStyle="dark"
        initialRegion={{
          ...location,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={false}
        showsMyLocationButton
        onPress={(e) => {
          const coord = e?.nativeEvent?.coordinate;
          if (mapMode === 'route' && coord) {
            handleLongPress({ nativeEvent: { coordinate: { latitude: coord.latitude, longitude: coord.longitude } } });
          }
        }}
        onLongPress={handleLongPress}
      
        onRegionChangeComplete={(region) => { if (Number.isFinite(region?.latitudeDelta)) setMapLatDelta(region.latitudeDelta);
          setMapViewportCenter({ latitude: region.latitude, longitude: region.longitude }); }}
        onPanDrag={() => {
          if (followUser) setFollowUser(false);
        }}
        onMyLocationButtonPress={() => {
          setFollowUser(true);
          if (userLocation) {
            mapRef.current?.animateCamera(
              {
                center: userLocation,
                heading: headingUpRef.current && headingRef.current !== null ? headingRef.current : 0,
                pitch: headingUpRef.current ? (navigationActive ? 45 : 35) : 0,
                zoom: navigationActive ? 17 : 15,
              },
              { duration: 500 },
            );
          }
        }}
      >

    
        {routeCoordinates.length > 1 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor={
              mapMode === 'segment'
                ? '#FFD600'
                : (mapMode === 'generate' || Boolean(customCircuitMeta))
                  ? '#0088FF'
                  : '#00E676'
            }
            strokeWidth={(mapMode === 'segment' || mapMode === 'generate' || Boolean(customCircuitMeta)) ? 2.2 : 5}
          />
        )}
        {customRoutePoints.length > 1 && (
          <Polyline
            coordinates={customRoutePoints}
            strokeColor={
              mapMode === 'segment'
                ? '#FFD600'
                : (mapMode === 'generate' || Boolean(customCircuitMeta))
                  ? '#0088FF'
                  : '#00E676'
            }
            strokeWidth={5}
          />
        )}
               {(smoothUserLocation || userLocation) && (
          <Marker
            key={`user-ptr-${pointerIcon}-${missileExploding ? 'boom' : 'normal'}-${pointerIcon.startsWith('hud_') ? `${Boolean(destination && nextStep)}_${nextStep ? getStepIcon(nextStep) : 'nav'}_${Math.round((nextStepDistanceM || 0) / 15)}` : ''}`}
            coordinate={smoothUserLocation || userLocation}
            title={t.vehicle}
            anchor={{ x: 0.5, y: pointerIcon.startsWith('hud_') ? 0.38 : 0.42 }}
            flat={!headingUp && !pointerIcon.startsWith('hud_')}
            rotation={headingUp || pointerIcon.startsWith('hud_') ? 0 : userHeading}
            tracksViewChanges={(!pointerIcon.startsWith('hud_') && Boolean(POINTER_OPTIONS.find((item) => item.id === pointerIcon)?.custom)) || missileExploding || catCatching || dogArriving || funArriving}
          >
            {pointerIcon === 'moto_rider' ? (<MotoRiderPointerView speedKmh={speedKmh} arriving={funArriving} size={68} />) : pointerIcon === 'rally_drift' ? (<RallyDriftPointerView speedKmh={speedKmh} arriving={funArriving} size={68} />) : pointerIcon === 'ufo_beam' ? (<UfoPointerView speedKmh={speedKmh} arriving={funArriving} size={68} />) : pointerIcon === 'pac_rider' ? (<PacRiderPointerView speedKmh={speedKmh} arriving={funArriving} size={66} />) : pointerIcon.startsWith('hud_') ? (<HudManeuverPointerView styleType={pointerIcon === 'hud_road' ? 'road' : 'neon'} iconName={nextStep ? getStepIcon(nextStep) : 'navigation'} distanceM={nextStepDistanceM} hasRoute={Boolean(destination && nextStep)} heading={userHeading} speedKmh={speedKmh} speedLimitKmh={sectionRadarStatus?.limit || null} roundaboutExit={nextStep?.roundaboutExit || nextStep?.exitNumber || null} size={76} />) : pointerIcon.startsWith('missile') ? (
              <ComicMissileView speedKmh={speedKmh} exploding={missileExploding} dark={pointerIcon === 'missile_dark'} size={68} />
            ) : pointerIcon === 'dog_walk' ? (<DogPointerView speedKmh={speedKmh} arriving={dogArriving} size={68} />) : pointerIcon === 'cat_mouse' ? (<CatPointerView speedKmh={speedKmh} catching={catCatching} size={68} />) : (
            <View style={{ alignItems: 'center', minHeight: pointerIcon.startsWith('missile') ? 120 : 68, justifyContent: 'flex-start' }}>
              <Image
                source={(POINTER_OPTIONS.find((p) => p.id === pointerIcon) || POINTER_OPTIONS[0]).img}
                style={{ width: (pointerIcon.startsWith('moto_') || pointerIcon.startsWith('missile')) ? 68 : 54, height: (pointerIcon.startsWith('moto_') || pointerIcon.startsWith('missile')) ? 68 : 54, resizeMode: 'contain' }}
              />
              {pointerIcon.startsWith('missile') && (speedKmh || 0) > 2 && (() => {
                const ratio = Math.min(1, Math.max(0.08, (speedKmh || 0) / 130));
                const flameH = Math.round(10 + ratio * 44);
                const flameW = Math.round(7 + ratio * 13);
                return (
                  <View style={{ alignItems: 'center', marginTop: -8 }}>
                    <View style={{ width: flameW, height: flameH, borderBottomLeftRadius: flameW, borderBottomRightRadius: flameW, backgroundColor: 'rgba(255, 45, 0, 0.9)', alignItems: 'center' }}>
                      <View style={{ width: Math.max(4, Math.round(flameW * 0.62)), height: Math.max(6, Math.round(flameH * 0.72)), borderBottomLeftRadius: flameW, borderBottomRightRadius: flameW, backgroundColor: '#FFAB00', alignItems: 'center' }}>
                        <View style={{ width: Math.max(2, Math.round(flameW * 0.3)), height: Math.max(4, Math.round(flameH * 0.45)), borderBottomLeftRadius: flameW, borderBottomRightRadius: flameW, backgroundColor: '#FFFDE7' }} />
                      </View>
                    </View>
                  </View>
                );
              })()}
            </View>
            )}
          </Marker>
        )}
    {liveRiders.map((rider) => {
          const riderId = rider.uid || rider.id;
          const showLabel = selectedRiderLabel?.uid === riderId || selectedRiderLabel?.id === riderId;
          return (
            <Marker
              key={`live-rider-${riderId}`}
              coordinate={{ latitude: rider.latitude, longitude: rider.longitude }}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={showLabel}
              onPress={() => handlePressLiveRider(rider)}
            >
              <View style={{ alignItems: 'center' }}>
                {showLabel && (
                  <View
                    style={{
                      backgroundColor: '#151921',
                      borderColor: '#00E5FF',
                      borderWidth: 1,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 12,
                      marginBottom: 5,
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>
                      {rider.name}
                    </Text>
                  </View>
                )}
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    backgroundColor: '#00E5FF',
                    borderWidth: 2.5,
                    borderColor: '#FFFFFF',
                  }}
                />
              </View>
            </Marker>
          );
        })}

        {showRadarsOnMap && radarLegalMode === 'exact' && mapLatDelta <= 0.55 && (() => {
          const refCenter = mapViewportCenter || location;
          if (!refCenter) return [];
          const seen = new Map();
          for (const r of [...radarsSincronitzats, ...SECTION_RADARS]) {
            if (!r?.start || !r?.end || getDistanceKm(refCenter, r.start) > 75) continue;
            const key = `${r.start.latitude.toFixed(4)}_${r.start.longitude.toFixed(4)}_${r.end.latitude.toFixed(4)}_${r.end.longitude.toFixed(4)}`;
            const prev = seen.get(key);
            if (!prev || (!sectionRadarPaths[prev.id] && sectionRadarPaths[r.id])) seen.set(key, r);
          }
          return Array.from(seen.values());
        })()
          .map((r) => (
            <Polyline
              key={`section-line-${r.id}`}
              coordinates={sectionRadarPaths[r.id] || [r.start, r.end]}
              strokeColor="#FF3B30"
              strokeWidth={2.2}
              zIndex={45}
            />
          ))}
        {showRadarsOnMap && radarLegalMode === 'exact' && mapLatDelta <= 0.38 && (() => {
          const refCenter = mapViewportCenter || location;
          if (!refCenter) return [];
          return radarsSincronitzats
            .filter((r) => r?.start && getDistanceKm(refCenter, r.start) <= 75)
            .sort((x, y) => getDistanceKm(refCenter, x.start) - getDistanceKm(refCenter, y.start))
            .slice(0, 180);
        })()
          .map((r) => (
            <Marker
              key={`map-radar-${r.id}-${mapLatDelta <= 0.11 ? "full" : "dot"}`}
              coordinate={r.start}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={50}
              title={`${r.kind === "section" || r.end ? t.sectionRadar : "Radar"}${r.limit ? ` · ${r.limit} km/h` : ""}`}
            >
              {mapLatDelta <= 0.11 ? (
                <View style={{ alignItems: "center" }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#151921", borderWidth: 1.6, borderColor: "#FF3B30", alignItems: "center", justifyContent: "center" }}>
                    <MaterialCommunityIcons name="cctv" size={12} color="#FFFFFF" />
                  </View>
                  {!!r.limit && (
                    <View style={{ marginTop: -4, backgroundColor: "#FFFFFF", borderWidth: 1.2, borderColor: "#FF3B30", borderRadius: 6, paddingHorizontal: 3.5, paddingVertical: 0.5 }}>
                      <Text style={{ color: "#0B0D10", fontWeight: "900", fontSize: 8 }}>{r.limit}</Text>
                    </View>
                  )}
                </View>
              ) : (
                <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: "#FF3B30", borderWidth: 1, borderColor: "#FFFFFF" }} />
              )}
            </Marker>
          ))}
        {destination && (pointerIcon === 'cat_mouse' ? (<Marker coordinate={destination} title={destinationLabel || "Destinació"} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={true}><MouseDestinationView size={48} /></Marker>) : pointerIcon === 'dog_walk' ? (<Marker coordinate={destination} title={destinationLabel || "Destinació"} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={true}><ParkDestinationView size={48} /></Marker>) : pointerIcon.startsWith('missile') ? (<Marker coordinate={destination} title={destinationLabel || "Destinació"} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={true}><CrosshairDestinationView size={44} /></Marker>) : (<Marker coordinate={destination} title={destinationLabel || "Destinació"} pinColor="#ff6d00" />))}
        {routeNodes.map((node, index) => {
          const isStop = node.type === 'stop';
          const stopNumber = routeNodes.slice(0, index + 1).filter((n) => n.type === 'stop').length;
          return (
            <Marker key={`route-node-${index}-${node.latitude}-${node.longitude}`} coordinate={{ latitude: node.latitude, longitude: node.longitude }} anchor={{ x: 0.5, y: 0.5 }} title={isStop ? (node.label || `Parada ${stopNumber}`) : `Punt de pas ${index + 1}`} onPress={() => { const isEs = languageCode === 'es'; setConfirmDialog({ title: isStop ? (node.label || `Parada ${stopNumber}`) : (isEs ? 'Punto de paso' : 'Punt de pas'), message: isEs ? '¿Eliminar este punto de la ruta?' : 'Vols eliminar aquest punt de la ruta?', cancelText: t.cancel, confirmText: 'Eliminar', isDestructive: true, onConfirm: () => handleRemoveRouteNode(index) }); }}>
              {isStop ? (
                <View style={{ backgroundColor: '#151921', borderWidth: 2, borderColor: '#FFB300', borderRadius: 16, paddingHorizontal: 7, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 3 }}><Ionicons name="flag" size={13} color="#FFB300" /><Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{stopNumber}</Text></View>
              ) : (
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#151921', borderWidth: 2, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#00E676' }} /></View>
              )}
            </Marker>
          );
        })}
        {savedCircuits
          .filter((circuit) => showPublicCircuits && circuit.visibility === 'public')
          .map((circuit) => (
            <Marker
              key={`public-circuit-${circuit.id}`}
              coordinate={circuit.coordinates[0]}
              anchor={{ x: 0.5, y: 0.5 }}
              title={circuit.name}
              description={t.downloadCircuit}
              onPress={() => setSelectedPublicCircuit(circuit)}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#0088FF', alignItems: 'center', justifyContent: 'center' }}>
                <FontAwesome5 name="flag-checkered" size={10} color="#0088FF" />
              </View>
            </Marker>
          ))}
        {timedSegments
          .filter(
            (segment) =>
              showPublicSegments &&
              segment.visibility === 'public' &&
              (mapMode !== 'segment' ||
                segment.id !== activeTimedSegmentId),
          )
          .map((segment) => (
            <React.Fragment key={`public-segment-${segment.id}`}>
              <Polyline
                coordinates={
                  Array.isArray(segment.coordinates) && segment.coordinates.length >= 2
                    ? segment.coordinates
                    : [segment.startPoint, segment.endPoint]
                }
                strokeColor="#FFD600"
                strokeWidth={2.2}
                tappable
                onPress={() => setTimedSegmentDetail(segment)}
              />
              <Marker
                coordinate={segment.startPoint}
                anchor={{ x: 0.5, y: 0.5 }}
                title={`${segment.name} · ${t.timedSegmentStart}`}
                onPress={() => setTimedSegmentDetail(segment)}
              >
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="play" size={9} color="#00E676" />
                </View>
              </Marker>
              <Marker
                coordinate={segment.endPoint}
                anchor={{ x: 0.5, y: 0.5 }}
                title={`${segment.name} · ${t.timedSegmentFinish}`}
                onPress={() => setTimedSegmentDetail(segment)}
              >
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#FFD600', alignItems: 'center', justifyContent: 'center' }}>
                  <FontAwesome5 name="flag-checkered" size={9} color="#FFD600" />
                </View>
              </Marker>
            </React.Fragment>
          ))}
        {customCircuitMeta && (
          <Marker
            coordinate={customCircuitMeta}
            draggable={adjustingFinishLine}
            onDragEnd={(e) => {
              const newStart = e.nativeEvent.coordinate;
              setCustomCircuitMeta(newStart);
              setPuntA(newStart);
              if (circuitTrack.length >= 3) {
                let bestIdx = 0;
                let bestD = Infinity;
                circuitTrack.forEach((pt, idx) => {
                  const d = getDistanceKm(pt, newStart);
                  if (d < bestD) { bestD = d; bestIdx = idx; }
                });
                const core = circuitTrack.slice(0, -1);
                const rotated = [...core.slice(bestIdx), ...core.slice(0, bestIdx)];
                const updated = [newStart, ...rotated, newStart];
                setCircuitTrack(updated);
                setCustomRoutePoints(updated);
              }
            }}
            anchor={{ x: 0.5, y: 0.5 }}
            title={t.circuitStart}
          >
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#0088FF', alignItems: 'center', justifyContent: 'center' }}>
              <FontAwesome5 name="flag-checkered" size={10} color="#0088FF" />
            </View>
          </Marker>
        )}
        {puntA && (showPublicSegments || timedSegmentStatus === 'select-finish') && (
          <Marker coordinate={puntA} anchor={{ x: 0.5, y: 0.5 }} title={t.timedSegmentStart}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="play" size={9} color="#00E676" />
            </View>
          </Marker>
        )}
        {puntB && showPublicSegments && (
          <Marker coordinate={puntB} anchor={{ x: 0.5, y: 0.5 }} title={t.timedSegmentFinish}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#FFD600', alignItems: 'center', justifyContent: 'center' }}>
              <FontAwesome5 name="flag-checkered" size={9} color="#FFD600" />
            </View>
          </Marker>
        )}
        {(routeEmergencies.length > 0 ? routeEmergencies : (alertaActiva ? [{ id: 'local', driverName: driverName.trim() || 'Rider', latitude: location.latitude, longitude: location.longitude, isLocal: true }] : [])).map((em) => (
          <Marker
            key={`emergency-${em.id}`}
            coordinate={{ latitude: em.latitude, longitude: em.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            title={`${languageCode === 'es' ? 'Parada de emergencia' : "Parada d'emergència"} · ${em.driverName}`}
            onPress={() => {
              if (!em.isLocal && em.driverName !== (driverName.trim() || 'Rider')) return;
              const isEs = languageCode === 'es';
              setConfirmDialog({
                title: isEs ? 'Finalizar emergencia' : 'Finalitzar emergència',
                message: isEs ? '¿Ya estás en marcha? Se eliminará el aviso para todo el grupo.' : 'Ja tornes a estar en marxa? S’eliminarà l’avís per a tot el grup.',
                cancelText: t.cancel,
                confirmText: isEs ? 'Finalizar' : 'Finalitzar',
                onConfirm: () => { setAlertaActiva(false); setEmergencyFlash(false); clearRouteEmergencyAlert(activeRouteGroupId || 'global').catch(() => {}); },
              });
            }}
          >
            <View style={{ backgroundColor: '#151921', borderWidth: 2, borderColor: '#00E676', borderRadius: 20, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name="hammer-wrench" size={20} color="#FF3B30" />
            </View>
          </Marker>
        ))}
        {dangerMarkers.map((marker, index) => {
          const ht = marker.hazardType || 'hazard';
          const col = ht === 'police' ? '#38BDF8' : ht === 'roadwork' ? '#FF9100' : '#FFD600';
          const ic = ht === 'police' ? 'shield-checkmark' : ht === 'roadwork' ? 'construct' : 'warning';
          return (
            <Marker
              key={`danger-${marker.id || index}`}
              coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
              anchor={{ x: 0.5, y: 0.5 }}
              title={marker.label || getHazardTypeLabel(ht)}
            >
              <View style={{ backgroundColor: '#151921', borderWidth: 2, borderColor: col, borderRadius: 20, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={ic} size={20} color={col} />
              </View>
            </Marker>
          );
        })}
        {showMotorPoisOnMap && mapLatDelta <= 1.2 && (() => {
          const refCenter = mapViewportCenter || location;
          if (!refCenter) return [];
          return motorPois.filter((p) => p?.latitude && p?.longitude && getDistanceKm(refCenter, p) <= 160);
        })()
          .map((p) => (
            <Marker
              key={`motor-poi-${p.id}`}
              coordinate={{ latitude: Number(p.latitude), longitude: Number(p.longitude) }}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={() => {
                const dest = { latitude: Number(p.latitude), longitude: Number(p.longitude) };
                setConfirmDialog({
                  title: `🏁 ${p.name}`,
                  message: `${p.type ? `[${languageCode === 'es' ? (p.type === 'Museu' ? 'Museo' : p.type === 'Port històric' ? 'Puerto histórico' : p.type === 'Circuit' ? 'Circuito' : p.type) : languageCode === 'en' ? (p.type === 'Museu' ? 'Museum' : p.type === 'Port històric' ? 'Historic pass' : p.type === 'Circuit' ? 'Circuit' : p.type) : p.type}]\n` : ''}${(languageCode === 'es' && p.description_es) ? p.description_es : (languageCode === 'en' && p.description_en) ? p.description_en : (p.description || '')}`,
                  cancelText: t.cancel,
                  confirmText: languageCode === 'es' ? '🧭 Ir allí' : '🧭 Anar-hi',
                  onConfirm: () => {
                    setDestination(dest);
                    setDestinationLabel(p.name);
                    recalculateRouteNodes(dest, []);
                  },
                });
              }}
            >
              <View style={{ backgroundColor: "#2563EB", borderWidth: 1.5, borderColor: "#FFFFFF", borderRadius: 14, width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
                <MaterialCommunityIcons name="flag-checkered" size={15} color="#FFFFFF" />
              </View>
            </Marker>
          ))}
        {showBikerSpotsOnMap && mapLatDelta <= 0.65 && (() => {
          const refCenter = mapViewportCenter || location;
          if (!refCenter) return [];
          return bikerSpots
            .filter((s) => s?.latitude && s?.longitude && getDistanceKm(refCenter, s) <= 95)
            .sort((x, y) => getDistanceKm(refCenter, x) - getDistanceKm(refCenter, y))
            .slice(0, 85);
        })()
          .map((s) => (
            <Marker
              key={`biker-spot-${s.id}`}
              coordinate={{ latitude: Number(s.latitude), longitude: Number(s.longitude) }}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={() => { setSelectedFoodSpot(s); setNewSpotName(s.name || ""); setFoodTab("detail"); setFoodModalVisible(true); }}
            >
              <View style={{ backgroundColor: "#F59E0B", borderWidth: 1.5, borderColor: "#FFFFFF", borderRadius: 9, width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
                <FontAwesome5 name="utensils" size={14} color="#FFFFFF" />
              </View>
            </Marker>
          ))}
        {gasMarker && (
          <Marker
            coordinate={gasMarker}
            anchor={{ x: 0.5, y: 0.5 }}
            title={gasMarker.name ? `${gasMarker.name} (${gasMarker.distanceKm?.toFixed(1)} km)` : t.fuel}
            onPress={() => {
              const isMine = gasMarker.isLocal || gasMarker.requestedBy === (driverName.trim() || 'Rider');
              if (!isMine) return;
              const isEs = languageCode === 'es';
              setConfirmDialog({
                title: isEs ? 'Quitar parada de gasolinera' : 'Treure parada de benzinera',
                message: isEs ? '¿Volver a la ruta directa para todo el grupo?' : 'Tornar a la ruta directa per a tot el grup?',
                cancelText: t.cancel,
                confirmText: isEs ? 'Quitar' : 'Treure',
                onConfirm: async () => {
                  setGasMarker(null);
                  clearGasGuidance();
                  if (activeRouteGroupId) clearRouteFuelStop(activeRouteGroupId).catch(() => {});
                  if (destination) await recalculateRouteNodes(destination, routeNodes);
                },
              });
            }}
          >
            <View style={{ backgroundColor: '#151921', borderWidth: 2, borderColor: '#00E676', borderRadius: 20, width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <MaterialCommunityIcons name="gas-station" size={20} color="#FFD600" />
            </View>
          </Marker>
        )}
        {stormAlertActive && destination && (
          <Circle
            center={destination}
            radius={500}
            fillColor="rgba(255, 102, 0, 0.12)"
            strokeColor="rgba(255, 102, 0, 0.6)"
          />
        )}
      </MapView>
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 8, right: 12, zIndex: 10, flexDirection: 'row', alignItems: 'center', opacity: 0.72 }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12, letterSpacing: 1.5, textShadowColor: 'rgba(0,0,0,0.85)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}>ROAD</Text>
        <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 12, letterSpacing: 1.5, textShadowColor: 'rgba(0,0,0,0.85)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}>CREW</Text>
      </View>

      {incomingChatBanner && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            const targetChatId = incomingChatBanner?.chatId;
            setIncomingChatBanner(null);
            if (targetChatId) setPendingOpenChatId(String(targetChatId));
            setSocialInitialTab("xats");
            setSubSeccio("mural");
            setMenuVisible(true);
          }}
          style={{
            position: "absolute",
            top: 52,
            left: 14,
            right: 14,
            zIndex: 9999,
            backgroundColor: "#151921",
            borderWidth: 1.5,
            borderColor: "#00E676",
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            shadowColor: "#000",
            shadowOpacity: 0.45,
            shadowRadius: 8,
            elevation: 10,
          }}
        >
          <Ionicons name="chatbubble-ellipses" size={22} color="#00E676" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13 }} numberOfLines={1}>{incomingChatBanner.title}</Text>
            <Text style={{ color: "#CBD5E1", fontSize: 12 }} numberOfLines={1}>{incomingChatBanner.body}</Text>
          </View>
          <TouchableOpacity onPress={() => setIncomingChatBanner(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={18} color="#8A94A6" />
          </TouchableOpacity>
        </TouchableOpacity>
      )}
      {sectionRadarStatus && (
        <View
          style={styles.bannerRadarTram}
          onStartShouldSetResponder={() => true}
          onStartShouldSetResponderCapture={() => true}
        >
          <View style={styles.radarTramBannerHeader}>
            <Text style={styles.txtAlerta}>⚠️ {t.sectionRadar} ({sectionRadarStatus.road})</Text>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 4.5, borderColor: '#E53935', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#0B0D10', fontSize: 16, fontWeight: '900', includeFontPadding: false }}>{sectionRadarStatus.limit}</Text>
            </View>
          </View>

          <View style={styles.radarTramBannerBody}>
            <View style={styles.columnaDada}>
              <Text style={styles.txtEtiqueta}>{t.sectionRemaining}</Text>
              <Text style={styles.txtValor}>
                {sectionRadarStatus.remainingKm > 1
                  ? `${sectionRadarStatus.remainingKm.toFixed(2)} km`
                  : `${(sectionRadarStatus.remainingKm * 1000).toFixed(0)} m`}
              </Text>
            </View>

            <View style={styles.columnaDada}>
              <Text style={styles.txtEtiqueta}>{t.sectionAverageSpeed}</Text>
              <Text
                style={[
                  styles.txtValor,
                  {
                    color: sectionRadarStatus.averageKmh > sectionRadarStatus.limit ? '#FF3333' : '#00FF66',
                  },
                ]}
              >
                {sectionRadarStatus.averageKmh} <Text style={{ fontSize: 14 }}>km/h</Text>
              </Text>
            </View>
          </View>
        </View>
      )}

      {showSpeedometer && (
        <View pointerEvents="none" style={[styles.speedBadge, isLandscape && styles.speedBadgeLandscape]}>
          <Text style={styles.speedValue}>{speedKmh}</Text>
          <Text style={styles.speedUnit}>KM/H GPS</Text>
        </View>
      )}

      {showWeatherBadge && (
        <View pointerEvents="none" style={[styles.weatherBadge, isLandscape && styles.weatherBadgeLandscape]}>
          <Text style={styles.weatherBadgeText}>
            {mapWeather ? formatWeatherCompact(mapWeather.weatherCode, mapWeather.temperatureC) : '🌤️ --°C'}
          </Text>
        </View>
      )}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Centrar mapa"
        style={[
          styles.recenterButton,
          !followUser && styles.recenterButtonActive,
          isLandscape && styles.recenterButtonLandscape,
        ]}
        onPress={handleRecenterMap}
      >
        <Ionicons
          name={followUser ? 'locate-outline' : 'locate'}
          size={24}
          color={followUser ? '#E5E5EA' : '#00E676'}
        />
      </TouchableOpacity>


      {(cronoRunning || cronoTime > 0 || (puntA && mapMode !== 'segment')) && (
        <View style={styles.telemetryPanel}>
          <Text style={styles.timerText}>{formatTime(cronoTime)}</Text>
          {Object.entries(sectorTimes).map(([sector, time]) =>
            time > 0 ? (
              <Text key={sector} style={styles.sectorText}>
                {sector.toUpperCase()}: {formatTime(time)}
              </Text>
            ) : null,
          )}

          <View style={styles.timerActions}>
            <TouchableOpacity
              style={styles.timerButton}
              onPress={() => {
                if (cronoRunning) {
                  setLapTimes((current) => [...current, cronoTime]);
                } else {
                  handleStartTimer();
                }
              }}
            >
              <Text style={styles.actionText}>{cronoRunning ? t.lap : '▶'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.timerButton} onPress={handleResetTimer}>
              <Text style={styles.actionText}>{t.reset}</Text>
            </TouchableOpacity>
          </View>
          {lapTimes.slice(-3).map((time, index) => (
            <Text key={`${time}-${index}`} style={styles.sectorText}>
              {t.lap} {lapTimes.length - Math.min(3, lapTimes.length) + index + 1}: {formatTime(time)}
            </Text>
          ))}
        </View>
      )}

      {(mapMode === 'segment' || timedSegmentRunning || timedSegmentStatus === 'waiting') &&
        ['waiting', 'running', 'completed'].includes(timedSegmentStatus) && (
          <View style={styles.timedSegmentTimerPanel}>
            <Text style={styles.telemetryLabel}>
              {timedSegmentRunning
                ? t.recordingTimedSegment
                : timedSegmentStatus === 'waiting'
                  ? t.timedSegmentRouteStarted
                  : t.segment}
            </Text>
            <Text style={styles.timerText}>{formatTime(timedSegmentTimeMs)}</Text>
          </View>
        )}

          {destination && mapMode === 'route' && guidanceSteps.length > 0 && (
        <View style={[styles.navBanner, isLandscape && styles.navBannerLandscape]}>
          {nextStep ? (
            isLandscape ? (
              <>
                <View
                  style={{
                    width: '100%',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <MaterialCommunityIcons name={getStepIcon(nextStep)} size={32} color="#00E676" />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={navTexts.stop}
                    style={[styles.navStopButton, { width: 32, height: 32, borderRadius: 8 }]}
                    onPress={handleStopNavigation}
                  >
                    <Ionicons name="close-outline" size={20} color="#fff" />
                  </TouchableOpacity>
                </View>
                <View style={[styles.navBannerBody, styles.navBannerBodyLandscape]}>
                  <Text style={[styles.navDistance, styles.navDistanceLandscape]}>
                    {formatDistanceMeters(nextStepDistanceM)}
                  </Text>
                  <Text
                    style={[styles.navInstruction, styles.navInstructionLandscape]}
                    numberOfLines={3}
                  >
                    {describeStep(nextStep, navTexts)}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <MaterialCommunityIcons name={getStepIcon(nextStep)} size={34} color="#00E676" />
                <View style={styles.navBannerBody}>
                  <Text style={styles.navDistance}>{formatDistanceMeters(nextStepDistanceM)}</Text>
                  <Text style={styles.navInstruction} numberOfLines={2}>
                    {describeStep(nextStep, navTexts)}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Pausar ruta"
                  style={[styles.navStopButton, { backgroundColor: routePaused ? "#00E676" : "#151921", borderWidth: 1.5, borderColor: "#00E676", marginRight: 6 }]}
                  onPress={handleTogglePauseRoute}
                >
                  <Ionicons name={routePaused ? "play" : "pause"} size={20} color={routePaused ? "#0B0D10" : "#00E676"} />
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={navTexts.stop}
                  style={styles.navStopButton}
                  onPress={handleStopNavigation}
                >
                  <Ionicons name="close-outline" size={22} color="#fff" />
                </TouchableOpacity>
              </>
            )
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>{formatDuration(routeInfo.durationSeconds)} · {formatDistanceMeters(routeInfo.distanceMeters)}</Text>
                <Text style={{ color: '#8A94A6', fontSize: 12 }} numberOfLines={1}>{routeNodes.filter((n) => n.type === 'stop').length} {languageCode === 'es' ? 'paradas' : 'parades'} · {routeNodes.filter((n) => n.type === 'via').length} {languageCode === 'es' ? 'puntos de paso' : 'punts de pas'}</Text>
              </View>
              <TouchableOpacity accessibilityRole="button" style={[styles.navStartButton, { paddingHorizontal: 16, backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676" }]} onPress={() => setRouteMenuVisible(true)}>
                <Ionicons name="options-outline" size={20} color="#00E676" />
                <Text style={[styles.navStartText, { color: '#FFFFFF', fontWeight: '800' }]}>{languageCode === 'es' ? 'Opciones ruta' : 'Opcions ruta'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {destination && mapMode === 'route' && routePaused && (
        <View style={{ position: "absolute", bottom: isLandscape ? 82 : 104, left: 14, right: 14, zIndex: 3500, elevation: 35, backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676", borderRadius: 14, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              <Ionicons name="pause-circle" size={22} color="#00E676" />
              <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13, flex: 1 }}>
                {languageCode === "es" ? "Ruta en pausa · ¿Buscamos un bar o restaurante para descansar?" : "Ruta en pausa · Vols buscar un bar o restaurant per descansar?"}
              </Text>
            </View>
            <TouchableOpacity style={{ backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#00E676", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }} onPress={() => setRoutePaused(false)}>
              <Text style={{ color: "#00E676", fontWeight: "800", fontSize: 11 }}>{languageCode === "es" ? "Reanudar" : "Reprendre"}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TouchableOpacity style={{ flex: 1, backgroundColor: "#00E676", borderRadius: 10, paddingVertical: 9, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }} onPress={handleOpenFoodModal}>
              <Ionicons name="restaurant" size={16} color="#0B0D10" />
              <Text style={{ color: "#0B0D10", fontWeight: "900", fontSize: 12 }}>{languageCode === "es" ? "Buscar bar / restaurante" : "Buscar bar / restaurant"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={{ flex: 1, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#FF6600", borderRadius: 10, paddingVertical: 9, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 6 }} onPress={() => { setSelectedFoodSpot(null); setFoodTab("rate"); setFoodModalVisible(true); }}>
              <Ionicons name="star" size={16} color="#FF6600" />
              <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 12 }}>{languageCode === "es" ? "Puntuar / Añadir" : "Puntuar / Afegir"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {gasBannerFix && gasMarker && (() => {
        const isMine = gasMarker.isLocal || gasMarker.requestedBy === (driverName.trim() || 'Rider');
        return (
          <View style={{ position: 'absolute', top: 90, left: 15, right: 78, minHeight: 54, zIndex: 1200, elevation: 20, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name="gas-station" size={16} color="#FFD600" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }} numberOfLines={1}>
                  {gasMarker.name || t.fuel}{Number.isFinite(gasMarker.distanceKm) ? ` · ${gasMarker.distanceKm.toFixed(1)} km` : ''}
                </Text>
                <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '600' }} numberOfLines={1}>
                  {gasMarker.requestedBy ? `Ruta desviada · ${gasMarker.requestedBy}` : 'Ruta desviada'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isMine && (
                <TouchableOpacity
                  style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#FFD600', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}
                  onPress={async () => {
                    setGasMarker(null);
                    clearGasGuidance();
                    if (activeRouteGroupId) clearRouteFuelStop(activeRouteGroupId).catch(() => {});
                    if (destination) await recalculateRouteNodes(destination, routeNodes);
                  }}
                >
                  <Text style={{ color: '#FFD600', fontWeight: '700', fontSize: 11 }}>
                    {languageCode === 'es' ? 'Quitar' : 'Treure'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }}
                onPress={() => setGasBannerFix(false)}
              >
                <Text style={{ color: '#00E676', fontWeight: '700', fontSize: 11 }}>
                  {languageCode === 'es' ? 'Ocultar' : 'Amagar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })()}

      {incomingRouteInvite && !dismissedInviteGroupIds.includes(incomingRouteInvite.groupId) && (
        <View style={{ position: 'absolute', top: 90, left: 15, right: 78, minHeight: 54, zIndex: 2600, elevation: 32, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }} numberOfLines={1}>🏍️ {incomingRouteInvite.hostName || 'Pilot'} · {languageCode === 'es' ? 'Invitación a ruta' : 'Invitació a ruta'}</Text>
            <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '600' }} numberOfLines={1}>{incomingRouteInvite.routeData?.destinationLabel || 'Ruta en grup'}</Text>
          </View>
          <TouchableOpacity style={{ backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }} onPress={() => handleAcceptRouteInvite(incomingRouteInvite)}>
            <Text style={{ color: '#0B0D10', fontWeight: '800', fontSize: 11 }}>{languageCode === 'es' ? 'Unirse' : 'Unir-se'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 }} onPress={() => setDismissedInviteGroupIds((prev) => [...prev, incomingRouteInvite.groupId])}>
            <Text style={{ color: '#00E676', fontWeight: '700', fontSize: 11 }}>✕</Text>
          </TouchableOpacity>
        </View>
      )}

      {stormAlertActive && (
        <View style={{ position: 'absolute', top: 90, left: 15, right: 78, minHeight: 54, zIndex: 1150, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12, flex: 1 }}>⛽ {t.searchingFuel}</Text>
          <TouchableOpacity style={{ backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 }} onPress={handleFuelStop}>
            <Text style={{ color: '#0B0D10', fontWeight: '800', fontSize: 11 }}>{t.recalculate}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }} onPress={() => setStormAlertActive(false)}>
            <Text style={{ color: '#00E676', fontWeight: '700', fontSize: 11 }}>{t.dismiss}</Text>
          </TouchableOpacity>
        </View>
      )}

      {(() => {
        const list = routeEmergencies.length > 0 ? routeEmergencies : (alertaActiva ? [{ id: 'local', driverName: driverName.trim() || 'Rider', isLocal: true }] : []);
        const visibleEm = list.find((em) => !dismissedEmergencyIds.includes(em.id));
        if (!visibleEm) return null;
        const isMine = visibleEm.isLocal || visibleEm.driverName === (driverName.trim() || 'Rider');
        return (
          <View style={{ position: 'absolute', top: 90, left: 15, right: 78, minHeight: 54, zIndex: 2500, elevation: 30, backgroundColor: '#151921', borderWidth: 1.5, borderColor: emergencyFlash ? '#FF3B30' : '#00E676', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialCommunityIcons name="hammer-wrench" size={16} color="#FF3B30" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }} numberOfLines={1}>{languageCode === 'es' ? 'Parada de emergencia' : languageCode === 'en' ? 'Emergency stop' : "Parada d'emergència"}</Text>
                <Text style={{ color: '#FF3B30', fontSize: 11, fontWeight: '700' }} numberOfLines={1}>{visibleEm.driverName}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {isMine ? (
                <TouchableOpacity style={{ backgroundColor: '#FF3B30', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }} onPress={stopEmergencyAlert}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 11 }}>{languageCode === 'es' ? 'Desactivar' : 'Desactivar'}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }} onPress={() => { setEmergencyFlash(false); setDismissedEmergencyIds((prev) => [...prev, visibleEm.id]); }}>
                  <Text style={{ color: '#00E676', fontWeight: '700', fontSize: 11 }}>{languageCode === 'es' ? 'Ocultar' : 'Amagar'}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        );
      })()}

      {nearbyHazardBanner && (
        <View
          style={{
            position: 'absolute',
            top: isLandscape ? 66 : 148,
            left: 14,
            right: 14,
            zIndex: 2400,
            backgroundColor: '#151921',
            borderWidth: 1.5,
            borderColor: '#00E676',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 9,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          {(() => {
            const ht = nearbyHazardBanner.hazardType || 'hazard';
            const col = ht === 'police' ? '#38BDF8' : ht === 'roadwork' ? '#FF9100' : '#FFD600';
            const ic = ht === 'police' ? 'shield-checkmark' : ht === 'roadwork' ? 'construct' : 'warning';
            const lbl = nearbyHazardBanner.label || getHazardTypeLabel(ht);
            return (
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: col, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ic} size={17} color={col} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: col, fontWeight: '800', fontSize: 12 }} numberOfLines={1}>
                    {`${lbl.toUpperCase()} · ${nearbyHazardBanner.distanceMeters} m`}
                  </Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 11 }} numberOfLines={1}>
                    {languageCode === 'es' ? 'Aviso comunitario en la vía' : 'Avís comunitari a la via'}
                  </Text>
                </View>
              </View>
            );
          })()}
          <TouchableOpacity
            style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 }}
            onPress={() => {
              if (nearbyHazardBanner.id) {
                setDismissedHazardIds((prev) => [...prev, nearbyHazardBanner.id]);
              }
              setNearbyHazardBanner(null);
            }}
          >
            <Text style={{ color: '#00E676', fontWeight: '700', fontSize: 11 }}>{languageCode === 'es' ? 'Ocultar' : 'Amagar'}</Text>
          </TouchableOpacity>
        </View>
      )}

        <View style={[styles.bottomToolBar, isLandscape && styles.bottomToolBarLandscape]}>
        <TouchableOpacity accessibilityLabel="Police" style={[styles.toolBtnRect, isLandscape && styles.toolBtnRectLandscape, { borderColor: '#38BDF8' }]} onPress={() => handleHazardAlert('police')}>
          <Ionicons name="shield-checkmark-outline" size={isLandscape ? 21 : 22} color="#38BDF8" />
        </TouchableOpacity>
        <TouchableOpacity accessibilityLabel="Roadwork" style={[styles.toolBtnRect, isLandscape && styles.toolBtnRectLandscape, { borderColor: '#FF9100' }]} onPress={() => handleHazardAlert('roadwork')}>
          <Ionicons name="construct-outline" size={isLandscape ? 21 : 22} color="#FF9100" />
        </TouchableOpacity>
        <TouchableOpacity accessibilityLabel={t.hazard} style={[styles.toolBtnRect, isLandscape && styles.toolBtnRectLandscape, { borderColor: '#FFD600' }]} onPress={() => handleHazardAlert('hazard')}>
          <Ionicons name="warning-outline" size={isLandscape ? 21 : 22} color="#FFD600" />
        </TouchableOpacity>
        {Boolean(activeRouteGroupId) && (
          <>
            <TouchableOpacity
              accessibilityLabel={t.emergency}
              style={[styles.toolBtnRect, isLandscape && styles.toolBtnRectLandscape, { borderColor: '#00E676' }]}
              onPress={handleEmergencyAlert}
            >
              <MaterialCommunityIcons name="hammer-wrench" size={isLandscape ? 22 : 23} color="#00E676" />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel={t.fuel}
              style={[styles.toolBtnRect, isLandscape && styles.toolBtnRectLandscape, { borderColor: '#00E676' }]}
              onPress={() => {
                if (!destination) {
                  Alert.alert(t.fuel, t.longRoute);
                  return;
                }
                handleFuelStop();
              }}
            >
              <MaterialCommunityIcons name="gas-station" size={22} color="#00E676" />
            </TouchableOpacity>
          </>
        )}
{(Boolean(activeRouteGroupId) || intercomControl.available) && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={!intercomControl.available ? t.openIntercom : intercomControl.muted ? t.unmuteMicrophone : t.muteMicrophone}
          accessibilityState={{ selected: intercomControl.available && !intercomControl.muted }}
          style={[
            styles.toolBtnRect,
            isLandscape && styles.toolBtnRectLandscape,
            intercomControl.muted ? styles.micMutedBtn : styles.micEnabledBtn,
          ]}
          onPress={() => {
            if (intercomControl.available) intercomRef.current?.toggleMute();
            else openIntercom();
          }}
          onLongPress={() => setAudioSettingsVisible(true)}
          delayLongPress={350}
        >
          <Ionicons
            name={intercomControl.muted ? 'mic-off' : 'mic'}
            size={22}
            color={intercomControl.muted ? '#FFFFFF' : '#0B0D10'}
          />
        </TouchableOpacity>
        )}
      </View>


      <Modal visible={!legalAccepted} animationType="fade" transparent={false} onRequestClose={() => {}}>
        <View style={{ flex: 1, backgroundColor: '#0B0D10', padding: 22, justifyContent: 'center' }}>
          <View style={{ backgroundColor: '#151921', borderRadius: 16, padding: 20, borderWidth: 1.5, borderColor: '#00E676' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Ionicons name="shield-checkmark" size={28} color="#00E676" />
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900', flex: 1 }}>
                {languageCode === 'es' ? 'Aviso Legal y Seguridad Vial' : 'Avís Legal i Seguretat Viària'}
              </Text>
            </View>
            <ScrollView style={{ maxHeight: 290, marginBottom: 14 }}>
              <Text style={{ color: '#E2E8F0', fontSize: 13, lineHeight: 20 }}>
                {languageCode === 'es'
                  ? 'Antes de acceder a RoadCrew, debes leer y aceptar expresamente estas condiciones:\n\n1. Uso responsable: Mantén la atención en la carretera y manipula la pantalla solo con la moto detenida.\n\n2. Normativa vigente: Respeta los límites de velocidad y señales. Las funciones de cronometraje están pensadas exclusivamente para circuitos cerrados y autorizados.\n\n3. Exención de responsabilidad: El usuario asume toda la responsabilidad por su conducción y uso de la app, eximiendo al creador de RoadCrew de cualquier reclamación o daño por mal uso.'
                  : 'Abans d’accedir a RoadCrew, has de llegir i acceptar expressament aquestes condicions:\n\n1. Ús responsable: Mantén l’atenció a la carretera i manipula la pantalla només amb la moto aturada.\n\n2. Normativa vigent: Respecta els límits de velocitat i senyals. Les funcions de cronometratge estan pensades exclusivament per a circuits tancats i autoritzats.\n\n3. Exempció de responsabilitat: L’usuari assumeix tota la responsabilitat per la seva conducció i ús de l’app, eximint el creador de RoadCrew de qualsevol reclamació o dany per mal ús.'}
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, marginBottom: 14 }}
              onPress={() => setLegalCheckChecked((v) => !v)}
            >
              <Ionicons name={legalCheckChecked ? 'checkbox' : 'square-outline'} size={24} color={legalCheckChecked ? '#00E676' : '#8A94A6'} />
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', flex: 1 }}>
                {languageCode === 'es' ? 'He leído y acepto expresamente las condiciones y asumo toda la responsabilidad.' : 'He llegit i accepto expressament les condicions i assumeixo tota la responsabilitat.'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={!legalCheckChecked}
              style={{ backgroundColor: legalCheckChecked ? '#00E676' : '#252C3A', borderRadius: 12, paddingVertical: 14, alignItems: 'center' }}
              onPress={async () => {
                await AsyncStorage.setItem(LEGAL_ACCEPTANCE_STORAGE_KEY, new Date().toISOString()).catch(() => {});
                setLegalAccepted(true);
              }}
            >
              <Text style={{ color: legalCheckChecked ? '#0B0D10' : '#8A94A6', fontWeight: '900', fontSize: 15 }}>
                {languageCode === 'es' ? 'Firmar y entrar en RoadCrew' : 'Signar i entrar a RoadCrew'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={routeMenuVisible} animationType="fade" transparent onRequestClose={() => setRouteMenuVisible(false)}>
        <View style={styles.audioModalBackdrop}>
          <View style={[styles.audioSettingsCard, { backgroundColor: '#151921', borderColor: '#252C3A', borderWidth: 1, maxHeight: '85%' }]}>
            <View style={styles.audioSettingsHeader}>
              <Text style={styles.audioSettingsTitle}>{languageCode === 'es' ? 'Opciones de ruta' : 'Opcions de ruta'}</Text>
              <TouchableOpacity style={styles.audioCloseButton} onPress={() => setRouteMenuVisible(false)}><Ionicons name="close-outline" size={22} color="#fff" /></TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            <TouchableOpacity style={[styles.menuMasterButton, styles.menuMasterButtonAccent, { marginBottom: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }]} onPress={() => { setRouteMenuVisible(false); handleStartNavigation(); if (pocketOnRouteStart) setMapPocketMode(pocketOnRouteStart); }}>
              <Ionicons name="navigate" size={20} color="#00E676" />
              <Text style={[styles.menuMasterButtonText, { color: '#FFFFFF' }]}>{languageCode === 'en' ? 'Start route' : languageCode === 'fr' ? 'Démarrer l’itinéraire' : languageCode === 'de' ? 'Route starten' : 'Iniciar ruta'}</Text>
            </TouchableOpacity>
            {((vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.type || 'moto') !== 'cotxe' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#0B0D10', borderWidth: 1, borderColor: pocketOnRouteStart ? '#00E676' : '#252C3A', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Ionicons name="eye-off-outline" size={20} color={pocketOnRouteStart ? '#00E676' : '#8A94A6'} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{languageCode === 'es' ? 'Modo Bolsillo' : languageCode === 'en' ? 'Pocket Mode' : 'Mode Butxaca'}</Text>
                    <Text style={{ color: '#8A94A6', fontSize: 11 }} numberOfLines={1}>
                      {pocketOnRouteStart === 'tft' ? 'Mirroring TFT (1%)' : pocketOnRouteStart === 'oled' ? (languageCode === 'es' ? 'Negro OLED' : 'Negre OLED') : (languageCode === 'es' ? 'Activar al iniciar ruta' : 'Activar en iniciar ruta')}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={Boolean(pocketOnRouteStart)}
                  onValueChange={(val) => {
                    if (!val) { setPocketOnRouteStart(null); setMapPocketMode(null); }
                    else { setRouteMenuVisible(false); setMapPocketSelector(true); }
                  }}
                  trackColor={{ false: '#252C3A', true: '#00E676' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            )}
            <TouchableOpacity style={[styles.menuOptionItem, { marginBottom: 14, borderColor: '#00E676', borderWidth: 1 }]} onPress={() => { setRouteMenuVisible(false); setAddStopModalVisible(true); }}>
              <Ionicons name="flag-outline" size={20} color="#FFB300" style={styles.optionIcon} />
              <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Añadir paradas / Gestionar puntos' : 'Afegir parades / Gestionar punts'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.menuOptionItem, { marginBottom: 14, borderColor: '#00E676', borderWidth: 1 }]} onPress={handleSaveCurrentRouteToHistory}>
              <Ionicons name="bookmark-outline" size={20} color="#00E676" style={styles.optionIcon} />
              <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Guardar en Mis rutas' : 'Desar a Mis rutas'}</Text>
            </TouchableOpacity>
            <Text style={[styles.audioSettingLabel, { marginBottom: 8 }]}>{languageCode === 'es' ? 'PARTICIPANTES Y PRIVACIDAD EN GRUPO' : 'PARTICIPANTS I PRIVACITAT EN GRUP'}</Text>
            <TouchableOpacity
              style={[styles.menuOptionItem, { marginBottom: 8, borderColor: '#00E676', borderWidth: 1 }]}
              onPress={() => setInviteFriendsPickerOpen((v) => !v)}
            >
              <Ionicons name="person-add-outline" size={20} color="#00E676" style={styles.optionIcon} />
              <Text style={styles.menuOptionText}>
                {languageCode === 'es' ? 'Añadir amigos a la ruta activa' : 'Afegir amics a la ruta activa'}
                {activeRouteGroupId ? ` (${liveRiders.length + 1} en ruta)` : ''}
              </Text>
              <Ionicons name={inviteFriendsPickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#00E676" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            {inviteFriendsPickerOpen && (
              <View style={{ backgroundColor: '#0E1218', borderRadius: 10, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#252C3A' }}>
                {myOnlineFriends.length === 0 ? (
                  <Text style={{ color: '#8A94A6', fontSize: 12 }}>{languageCode === 'es' ? 'Aún no sigues a ningún piloto en RoadCrew.' : 'Encara no segueixes cap pilot a RoadCrew.'}</Text>
                ) : (
                  <>
                    {myOnlineFriends.map((fr) => {
                      const uid = fr.uid || fr.id;
                      const sel = selectedInviteFriendUids.includes(uid);
                      return (
                        <TouchableOpacity
                          key={uid}
                          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1B212C' }}
                          onPress={() => setSelectedInviteFriendUids((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]))}
                        >
                          <Ionicons name={sel ? 'checkbox' : 'square-outline'} size={20} color={sel ? '#00E676' : '#8A94A6'} style={{ marginRight: 8 }} />
                          <Text style={{ color: '#FFF', fontSize: 13, fontWeight: 'bold', flex: 1 }}>{fr.name || 'Pilot'}</Text>
                          {!!fr.vehicle && <Text style={{ color: '#8A94A6', fontSize: 11 }}>{fr.vehicle}</Text>}
                        </TouchableOpacity>
                      );
                    })}
                    <TouchableOpacity
                      style={{ backgroundColor: selectedInviteFriendUids.length ? '#00E676' : '#252C3A', borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginTop: 8 }}
                      disabled={selectedInviteFriendUids.length === 0}
                      onPress={handleInviteSelectedFriendsNow}
                    >
                      <Text style={{ color: selectedInviteFriendUids.length ? '#0B0D10' : '#8A94A6', fontWeight: 'bold', fontSize: 13 }}>
                        {languageCode === 'es' ? `Convidar (${selectedInviteFriendUids.length}) y compartir ruta` : `Convidar (${selectedInviteFriendUids.length}) i compartir ruta`}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
            <View style={[styles.menuOptionItem, { marginBottom: 10, justifyContent: 'space-between' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons name={shareLocationInGroup ? 'eye-outline' : 'eye-off-outline'} size={20} color="#00E676" style={styles.optionIcon} />
                <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Mostrar mi ubicación al grupo' : 'Mostrar la meva ubicació al grup'}</Text>
              </View>
              <Switch
                trackColor={{ false: '#252C3A', true: '#00C853' }}
                thumbColor={shareLocationInGroup ? '#FFFFFF' : '#8A94A6'}
                value={shareLocationInGroup}
                onValueChange={setShareLocationInGroup}
              />
            </View>
            {activeRouteGroupId && (
              <TouchableOpacity
                style={[styles.menuOptionItem, { marginBottom: 12, borderColor: '#FF5252', borderWidth: 1 }]}
                onPress={() => { leaveActiveRouteGroup(activeRouteGroupId); setActiveRouteGroupId(null); setRouteMenuVisible(false); }}
              >
                <Ionicons name="exit-outline" size={20} color="#FF5252" style={styles.optionIcon} />
                <Text style={[styles.menuOptionText, { color: '#FF5252' }]}>{languageCode === 'es' ? 'Salir de la ruta en grupo' : 'Sortir de la ruta en grup'}</Text>
              </TouchableOpacity>
            )}
            {groupIntercomCode && (
              <View style={[styles.menuOptionItem, { marginBottom: 12, borderColor: '#00E676', borderWidth: 1, flexDirection: 'column' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <Ionicons name="mic-outline" size={20} color="#00E676" style={styles.optionIcon} />
                  <Text style={[styles.menuOptionText, { color: '#00E676', flex: 1 }]}>
                    {languageCode === 'es' ? 'Intercomunicador del Grupo' : 'Intercomunicador del Grup'}
                  </Text>
                </View>
                <Text style={[styles.menuOptionText, { fontSize: 12, color: '#B0BEC5', marginLeft: 28 }]}>
                  {languageCode === 'es' ? 'Sala: ' : 'Sala: '}{groupIntercomCode}
                </Text>
                <Text style={[styles.menuOptionText, { fontSize: 11, color: '#90A4AE', marginLeft: 28, marginTop: 4 }]}>
                  {languageCode === 'es' ? 'Conectados: ' : 'Connectats: '}
                  {Object.values(groupMembersIntercomStatus).filter((m) => m.intercomJoined).length}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.menuOptionItem, { marginBottom: 8, borderColor: '#00E676', borderWidth: 1 }]}
              onPress={() => setShareRoutePickerOpen((v) => !v)}
            >
              <Ionicons name="share-social-outline" size={20} color="#00E676" style={styles.optionIcon} />
              <Text style={styles.menuOptionText}>{t.shareRouteHeader}</Text>
              <Ionicons name={shareRoutePickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#00E676" style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
            {shareRoutePickerOpen && (
              <View style={{ backgroundColor: '#0E1218', borderRadius: 10, padding: 8, marginBottom: 8, borderWidth: 1, borderColor: '#252C3A' }}>
                <TouchableOpacity style={[styles.menuOptionItem, { marginBottom: 6 }]} onPress={handleShareRouteInAppChat}>
                  <Ionicons name="chatbubbles-outline" size={20} color="#00E676" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Enviar al chat de RoadCrew' : 'Enviar al xat de RoadCrew'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.menuOptionItem, { marginBottom: 6 }]} onPress={handleShareRouteWhatsApp}>
                  <Ionicons name="logo-whatsapp" size={20} color="#25D366" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Compartir por WhatsApp' : 'Compartir per WhatsApp'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.menuOptionItem, { marginBottom: 6 }]} onPress={handlePublishRouteToWall}>
                  <Ionicons name="newspaper-outline" size={20} color="#00E676" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Publicar ruta en el Muro' : 'Publicar ruta al Mur'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.menuOptionItem} onPress={handleCreateMeetupFromRoute}>
                  <Ionicons name="people-outline" size={20} color="#00E676" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{languageCode === 'es' ? 'Crear una quedada con esta ruta' : 'Crear una quedada amb aquesta ruta'}</Text>
                </TouchableOpacity>
              </View>
            )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal visible={addStopModalVisible} animationType="slide" transparent onRequestClose={() => setAddStopModalVisible(false)}>
        <View style={styles.audioModalBackdrop}>
          <View style={[styles.audioSettingsCard, { backgroundColor: '#151921', borderColor: '#252C3A', borderWidth: 1, maxHeight: '80%' }]}>
            <View style={styles.audioSettingsHeader}>
              <Text style={styles.audioSettingsTitle}>{languageCode === 'es' ? 'Paradas y puntos de paso' : 'Parades i punts de pas'}</Text>
              <TouchableOpacity style={styles.audioCloseButton} onPress={() => setAddStopModalVisible(false)}><Ionicons name="close-outline" size={22} color="#fff" /></TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <TextInput style={[styles.menuInput, { flex: 1, marginBottom: 0 }]} value={stopSearchQuery} onChangeText={setStopSearchQuery} onSubmitEditing={handleAddStopBySearch} placeholder={languageCode === 'es' ? 'Buscar parada (ej. Vic, Ripoll...)' : 'Cercar parada (ex. Vic, Ripoll...)'} placeholderTextColor="#8A94A6" returnKeyType="search" />
              <TouchableOpacity style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }} onPress={handleAddStopBySearch} disabled={stopSearchLoading}><Ionicons name="add" size={24} color="#00E676" /></TouchableOpacity>
            </View>
            <Text style={{ color: '#8A94A6', fontSize: 12, marginBottom: 10 }}>{languageCode === 'es' ? 'Consejo: Mantén pulsado cualquier punto en el mapa para añadir un punto de paso sin parada.' : 'Consell: Mantén premut qualsevol punt al mapa per afegir un punt de pas sense parada.'}</Text>
            <ScrollView>
              {routeNodes.length === 0 ? (<Text style={styles.emptyVehiclesText}>{languageCode === 'es' ? 'Ruta directa sin paradas ni puntos intermedios.' : 'Ruta directa sense parades ni punts intermedis.'}</Text>) : routeNodes.map((node, idx) => (
                <View key={`manage-node-${idx}`} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B0D10', padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#252C3A' }}>
                  <Ionicons name={node.type === 'stop' ? 'flag' : 'ellipse'} size={16} color={node.type === 'stop' ? '#FFB300' : '#00E676'} style={{ marginRight: 10 }} />
                  <View style={{ flex: 1 }}><Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>{node.type === 'stop' ? (node.label || `Parada ${idx + 1}`) : `${languageCode === 'es' ? 'Punto de paso' : 'Punt de pas'} ${idx + 1}`}</Text><Text style={{ color: '#8A94A6', fontSize: 11 }}>{node.latitude.toFixed(4)}, {node.longitude.toFixed(4)}</Text></View>
                  <TouchableOpacity onPress={() => handleRemoveRouteNode(idx)} style={{ padding: 6 }}><Ionicons name="trash-outline" size={18} color="#FF5252" /></TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal visible={publishRouteModal !== null} animationType="slide" transparent onRequestClose={() => setPublishRouteModal(null)}>
        <View style={styles.audioModalBackdrop}>
          <View style={[styles.audioSettingsCard, { backgroundColor: '#151921', borderColor: '#00E676', borderWidth: 1.5, maxWidth: 380, maxHeight: '88%' }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <Ionicons name="map-outline" size={24} color="#00E676" />
                <Text style={[styles.audioSettingsTitle, { flex: 1 }]}>{languageCode === 'es' ? 'Publicar ruta en la Comunidad' : 'Publicar ruta a la Comunitat'}</Text>
              </View>
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 4 }}>{languageCode === 'es' ? 'Nombre de la ruta *' : 'Nom de la ruta *'}</Text>
              <TextInput value={publishRouteModal?.name || ''} onChangeText={(v) => setPublishRouteModal((p) => p ? { ...p, name: v } : p)} placeholder={languageCode === 'es' ? 'Ej: Collformic y Montseny' : 'Ex: Collformic i Montseny'} placeholderTextColor="#8A94A6" style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 }} />
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 4 }}>{languageCode === 'es' ? 'Lugar de salida' : 'Lloc de sortida'}</Text>
              <TextInput value={publishRouteModal?.originName || ''} onChangeText={(v) => setPublishRouteModal((p) => p ? { ...p, originName: v } : p)} placeholder={languageCode === 'es' ? 'Ej: Granollers' : 'Ex: Granollers'} placeholderTextColor="#8A94A6" style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 }} />
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 4 }}>{languageCode === 'es' ? 'Destino / Zona' : 'Destí / Zona'}</Text>
              <TextInput value={publishRouteModal?.destinationName || ''} onChangeText={(v) => setPublishRouteModal((p) => p ? { ...p, destinationName: v } : p)} placeholder={languageCode === 'es' ? 'Ej: Santa Fe del Montseny' : 'Ex: Santa Fe del Montseny'} placeholderTextColor="#8A94A6" style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 10 }} />
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>{languageCode === 'es' ? 'Recorrido' : 'Traçat'}</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                {[{ value: false, label: t.pointToPointLabel }, { value: true, label: t.circularLabel }].map((opt) => {
                  const sel = Boolean(publishRouteModal?.isCircular) === opt.value;
                  return (
                    <TouchableOpacity key={String(opt.value)} onPress={() => setPublishRouteModal((p) => p ? { ...p, isCircular: opt.value } : p)} style={{ flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: sel ? '#00E676' : '#252C3A', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: sel ? '#FFFFFF' : '#8A94A6', fontWeight: '700', fontSize: 13 }}>{opt.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>{languageCode === 'es' ? 'Tipo de ruta' : 'Tipus de ruta'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {(languageCode === 'es' ? ['Curvas', 'Panorámica', 'Rápida', 'Trail / Off-road'] : ['Corbes', 'Panoràmica', 'Ràpida', 'Trail / Off-road']).map((tipo) => {
                  const sel = publishRouteModal?.routeType === tipo;
                  return (
                    <TouchableOpacity key={tipo} onPress={() => setPublishRouteModal((p) => p ? { ...p, routeType: tipo } : p)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: sel ? '#00E676' : '#252C3A' }}>
                      <Text style={{ color: sel ? '#FFFFFF' : '#8A94A6', fontWeight: '700', fontSize: 12 }}>{tipo}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 4 }}>{languageCode === 'es' ? 'Descripción / Notas (opcional)' : 'Descripció / Notes (opcional)'}</Text>
              <TextInput value={publishRouteModal?.description || ''} onChangeText={(v) => setPublishRouteModal((p) => p ? { ...p, description: v } : p)} placeholder={languageCode === 'es' ? 'Asfalto, ritmo, parada...' : 'Asfalt, ritme, parada...'} placeholderTextColor="#8A94A6" multiline style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, minHeight: 54, marginBottom: 14 }} />
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
                {languageCode === 'es' ? 'Fotos de la ruta (hasta 5)' : 'Fotos de la ruta (fins a 5)'}
              </Text>
              {Array.isArray(publishRouteModal?.photos) && publishRouteModal.photos.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }} contentContainerStyle={{ gap: 8 }}>
                  {publishRouteModal.photos.map((ph, idx) => (
                    <View key={`pub-ph-${idx}`} style={{ width: 96, height: 84, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#00E676', backgroundColor: '#0B0D10' }}>
                      <Image source={{ uri: ph.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      <TouchableOpacity
                        onPress={() => setPublishRouteModal((p) => p ? { ...p, photos: p.photos.filter((_, i) => i !== idx) } : p)}
                        style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(11,13,16,0.85)', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Ionicons name="close" size={14} color="#FF5252" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
              {(publishRouteModal?.photos?.length || 0) < 5 && (
                <TouchableOpacity onPress={async () => {
                  try {
                    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
                    if (!perm.granted) return;
                    const restants = 5 - (publishRouteModal?.photos?.length || 0);
                    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: restants, quality: 0.75 });
                    if (!res.canceled && Array.isArray(res.assets) && res.assets.length > 0) {
                      const noves = res.assets.map((a) => ({ type: 'image', uri: a.uri, mimeType: a.mimeType || 'image/jpeg' }));
                      setPublishRouteModal((p) => p ? { ...p, photos: [...(p.photos || []), ...noves].slice(0, 5) } : p);
                    }
                  } catch (e) { console.warn(e); }
                }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 42, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', marginBottom: 12 }}>
                  <Ionicons name="images-outline" size={18} color="#00E676" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>{languageCode === 'es' ? 'Añadir fotos' : 'Afegir fotos'}</Text>
                </TouchableOpacity>
              )}
              <Text style={{ color: '#B0BEC5', fontSize: 12, fontWeight: '700', marginBottom: 6 }}>{languageCode === 'es' ? 'Participantes' : 'Participants'}</Text>
              {availableRiders.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  {availableRiders.slice(0, 12).map((r) => {
                    const act = (publishRouteModal?.participants || []).includes(r);
                    return (
                      <TouchableOpacity key={r} onPress={() => setPublishRouteModal((p) => p ? { ...p, participants: act ? p.participants.filter((x) => x !== r) : [...p.participants, r] } : p)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: act ? '#00E676' : '#252C3A' }}>
                        <Text style={{ color: act ? '#00E676' : '#B0BEC5', fontSize: 12, fontWeight: '700' }}>{act ? `✓ ${r}` : r}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                <TextInput value={publishRouteModal?.customParticipant || ''} onChangeText={(v) => setPublishRouteModal((p) => p ? { ...p, customParticipant: v } : p)} placeholder={languageCode === 'es' ? 'Añadir compañero...' : 'Afegir company...'} placeholderTextColor="#8A94A6" style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 }} />
                <TouchableOpacity onPress={() => setPublishRouteModal((p) => { if (!p) return p; const n = p.customParticipant.trim(); return !n || p.participants.includes(n) ? { ...p, customParticipant: '' } : { ...p, participants: [...p.participants, n], customParticipant: '' }; })} style={{ width: 42, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="add" size={20} color="#00E676" />
                </TouchableOpacity>
              </View>
              {(publishRouteModal?.participants || []).length > 0 && <Text style={{ color: '#00E676', fontSize: 11, marginBottom: 12 }}>{(publishRouteModal?.participants || []).join(' · ')}</Text>}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: publishRouteModal?.shareOnWall ? '#00E676' : '#252C3A', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 }}>
                  <Ionicons name="megaphone-outline" size={20} color="#00E676" />
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', flex: 1 }}>
                    {languageCode === 'es' ? 'Publicar también en el muro de SocialCrew' : 'Publicar també al mur de SocialCrew'}
                  </Text>
                </View>
                <Switch
                  trackColor={{ false: '#252C3A', true: '#00C853' }}
                  thumbColor={publishRouteModal?.shareOnWall ? '#FFFFFF' : '#8A94A6'}
                  value={Boolean(publishRouteModal?.shareOnWall)}
                  onValueChange={(v) => setPublishRouteModal((p) => p ? { ...p, shareOnWall: v } : p)}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', alignItems: 'center', justifyContent: 'center' }} onPress={() => setPublishRouteModal(null)}>
                  <Text style={{ color: '#8A94A6', fontWeight: '700', fontSize: 14 }}>{t.doNotPublish}</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={publishRouteModal?.submitting} style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }} onPress={async () => {
                  if (!publishRouteModal) return;
                  const isEs = languageCode === 'es';
                  const sPt = publishRouteModal.coordinates.at(0);
                  const ePt = publishRouteModal.coordinates.at(-1);
                  const oClean = publishRouteModal.originName.trim();
                  const dClean = publishRouteModal.destinationName.trim();
                  const finalName = publishRouteModal.name.trim() || (oClean && dClean ? `${oClean} ➔ ${dClean}` : '') || `Ruta ${driverName.trim() || 'Rider'} (${new Date().toLocaleDateString()})`;
                  const places = [];
                  if (sPt) places.push({ latitude: sPt.latitude, longitude: sPt.longitude, name: oClean || (isEs ? 'Salida' : 'Sortida') });
                  if (ePt) places.push({ latitude: ePt.latitude, longitude: ePt.longitude, name: dClean || (isEs ? 'Destino' : 'Destí') });
                  const zoneText = [oClean, dClean].filter(Boolean).join(' - ');
                  const payload = {
                    id: `route_${Date.now()}`,
                    name: finalName,
                    coordinates: publishRouteModal.coordinates,
                    places,
                    isCircular: Boolean(publishRouteModal.isCircular),
                    routeType: publishRouteModal.routeType || '',
                    ...(Array.isArray(publishRouteModal.participants) && publishRouteModal.participants.length > 0 ? { participants: publishRouteModal.participants } : {}),
                    ...(zoneText ? { zone: zoneText } : {}),
                    ...(publishRouteModal.description.trim() ? { description: publishRouteModal.description.trim() } : {}),
                    ...(Number.isFinite(publishRouteModal.distanceKm) ? { distanceKm: publishRouteModal.distanceKm } : {}),
                    ...(Number.isFinite(publishRouteModal.durationMinutes) ? { durationMinutes: publishRouteModal.durationMinutes } : {}),
                    createdAt: new Date().toISOString(),
                  };
                  setPublishRouteModal((p) => p ? { ...p, submitting: true } : p);
                  try {
                    await publishOnlineRoute(payload);
                    if (publishRouteModal.shareOnWall) {
                      const rider = driverName.trim() || 'Rider';
                      const activeVehicle = Array.isArray(vehicles) ? vehicles.find((v) => v.id === selectedVehicleId) : null;
                      const vehicleLabel = activeVehicle ? `${activeVehicle.brand || ''} ${activeVehicle.model || ''}`.trim() : '';
                      const kmPart = Number.isFinite(payload.distanceKm) ? `${payload.distanceKm.toFixed(1)} km` : '';
                      const metaParts = [kmPart, payload.routeType].filter(Boolean).join(' · ');
                      const metaSuffix = metaParts ? ` (${metaParts})` : '';
                      const wallText = isEs
                        ? `🏍️ ¡Ey! ${rider} ha publicado una ruta nueva en la Comunidad: "${finalName}"${metaSuffix}. ¡Ya la podéis cargar en el mapa!`
                        : `🏍️ Ei! ${rider} ha publicat una ruta nova a la Comunitat: "${finalName}"${metaSuffix}. Ja la podeu carregar al mapa!`;
                      const photoArray = Array.isArray(publishRouteModal.photos) ? publishRouteModal.photos : [];
                      const coordArray = Array.isArray(payload.coordinates) ? payload.coordinates : [];
                      await createWallPost({
                        text: wallText,
                        authorName: rider,
                        vehicleName: vehicleLabel,
                        multimedia: photoArray.length > 0 ? photoArray[0] : null,
                        multimediaList: photoArray,
                        sharedRoute: {
                          name: finalName,
                          destinationLabel: finalName,
                          destination: coordArray.length > 0 ? coordArray[coordArray.length - 1] : undefined,
                          coordinates: coordArray,
                          places: payload.places,
                        },
                        participants: Array.isArray(publishRouteModal.participants) ? publishRouteModal.participants : [],
                      }).catch((wallErr) => console.warn('Error publicant avís al mur:', wallErr));
                    }
                    setPublishRouteModal(null);
                    setSubSeccio('communityRoutes');
                    setMenuVisible(true);
                  } catch (error) {
                    setPublishRouteModal(null);
                    setConfirmDialog({ title: isEs ? 'Error al publicar' : 'Error en publicar', message: error instanceof Error ? error.message : String(error), confirmText: 'OK' });
                  }
                }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>{publishRouteModal?.submitting ? '...' : 'Publicar ruta'}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        visible={confirmDialog !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setConfirmDialog(null)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={[styles.audioSettingsCard, { backgroundColor: '#151921', borderColor: '#00E676', borderWidth: 1.5 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Ionicons
                name={confirmDialog?.isDestructive ? 'alert-circle-outline' : 'navigate-circle-outline'}
                size={24}
                color='#00E676'
              />
              <Text style={[styles.audioSettingsTitle, { flex: 1 }]}>{confirmDialog?.title}</Text>
            </View>
            {!!confirmDialog?.message && (
              <Text style={{ color: '#E0E6ED', fontSize: 14, lineHeight: 20, marginBottom: 18 }}>
                {confirmDialog.message}
              </Text>
            )}
            <View style={{ gap: 10 }}>
              {!!confirmDialog?.secondaryText && (
                <TouchableOpacity
                  style={{ minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}
                  onPress={() => {
                    const action = confirmDialog?.onSecondary;
                    setConfirmDialog(null);
                    action?.();
                  }}
                >
                  <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 14 }}>
                    {confirmDialog.secondaryText}
                  </Text>
                </TouchableOpacity>
              )}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => setConfirmDialog(null)}
                >
                  <Text style={{ color: '#8A94A6', fontWeight: '700', fontSize: 14 }}>
                    {confirmDialog?.cancelText || t.cancel}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}
                  onPress={() => {
                    const action = confirmDialog?.onConfirm;
                    setConfirmDialog(null);
                    action?.();
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
                    {confirmDialog?.confirmText || 'OK'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={audioSettingsVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setAudioSettingsVisible(false)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.audioSettingsCard}>
            <View style={styles.audioSettingsHeader}>
              <Text style={styles.audioSettingsTitle}>{t.audioSettings}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setAudioSettingsVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.audioSettingLabel}>{t.groupVolume}</Text>
            <View style={styles.volumeControl}>
              <TouchableOpacity
                accessibilityLabel="-10%"
                style={styles.volumeButton}
                onPress={() => setGroupVolume((volume) => Math.max(0, volume - 10))}
              >
                <Ionicons name="remove" size={20} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.volumeValue}>{groupVolume}%</Text>
              <TouchableOpacity
                accessibilityLabel="+10%"
                style={styles.volumeButton}
                onPress={() => setGroupVolume((volume) => Math.min(100, volume + 10))}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={[styles.audioSettingLabel, { marginTop: 12 }]}>{{ca:'Volum Veu GPS',es:'Volumen Voz GPS',en:'GPS Voice Volume',fr:'Volume Voix GPS',de:'GPS-Stimmlautstärke'}[languageCode] || 'GPS Voice Volume'}</Text>
            <View style={styles.volumeControl}>
              <TouchableOpacity style={styles.volumeButton} onPress={() => { const v = Math.max(0, ttsVolume - 10); setTtsVolume(v); AsyncStorage.setItem('roadcrew_tts_volume', String(v / 100)).catch(() => {}); }}>
                <Ionicons name="remove" size={20} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.volumeValue}>{ttsVolume}%</Text>
              <TouchableOpacity style={styles.volumeButton} onPress={() => { const v = Math.min(100, ttsVolume + 10); setTtsVolume(v); AsyncStorage.setItem('roadcrew_tts_volume', String(v / 100)).catch(() => {}); }}>
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.channelButton, styles.channelButtonSelected, { marginLeft: 10, paddingHorizontal: 12 }]}
                onPress={() => enqueueSpeech({ ca: 'Atenció, radar fix a 300 metres.', es: 'Atención, radar fijo a 300 metros.', en: 'Caution, fixed speed camera in 300 meters.', fr: 'Attention, radar fixe à 300 mètres.', de: 'Achtung, fester Blitzer in 300 Metern.' }[languageCode] || 'GPS voice test', { interrupt: true })}
              >
                <Text style={styles.actionText}>🔊 {{ca:'Provar',es:'Probar',en:'Test',fr:'Tester',de:'Test'}[languageCode] || 'Test'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.audioSettingLabel, { marginTop: 12 }]}>{{ca:'Veu de navegació',es:'Voz de navegación',en:'Navigation voice',fr:'Voix de navigation',de:'Navigationsstimme'}[languageCode] || 'Navigation voice'}</Text>
            <ScrollView style={{ maxHeight: 150, marginBottom: 10 }} nestedScrollEnabled>
              {(() => {
                const langFiltered = availableVoices
                  .filter((v) => String(v?.language || '').toLowerCase().startsWith(String(languageCode || 'es').toLowerCase().split('-')[0]))
                  .sort((a, b) => (b.quality === 'Enhanced' ? 1 : 0) - (a.quality === 'Enhanced' ? 1 : 0));
                const visibleList = showAllVoices ? langFiltered : langFiltered.slice(0, 3);
                return [
                  { identifier: '', name: { ca: 'Automàtica (Recomanada)', es: 'Automática (Recomendada)', en: 'Automatic (Recommended)', fr: 'Automatique (Recommandée)', de: 'Automatisch (Empfohlen)' }[languageCode] || 'Automatic', language: languageCode },
                  ...visibleList,
                ];
              })().map((v, idx) => {
                const act = selectedTtsVoice === (v.identifier || '');
                return (
                  <TouchableOpacity
                    key={v.identifier || `auto-${idx}`}
                    onPress={() => {
                      const id = v.identifier || '';
                      setSelectedTtsVoice(id);
                      AsyncStorage.setItem('roadcrew_tts_voice', id).catch(() => {});
                    }}
                    style={[styles.channelButton, act && styles.channelButtonSelected, { marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12 }]}
                  >
                    <Text style={[styles.actionText, { flex: 1 }]} numberOfLines={1}>
                      {(() => {
                        const raw = String(v.name || v.identifier || '');
                        const isTechnical = /^[a-z]{2}-[a-z]{2}-/i.test(raw) || raw.includes('-x-') || raw.includes('_');
                        const voiceLabel = { ca: 'Veu', es: 'Voz', en: 'Voice', fr: 'Voix', de: 'Stimme' }[languageCode] || 'Voice';
                        const qualityTag = v.quality === 'Enhanced' || raw.toLowerCase().includes('network')
                          ? ({ ca: 'Alta qualitat (HD)', es: 'Alta calidad (HD)', en: 'High Quality (HD)', fr: 'Haute qualité (HD)', de: 'Hohe Qualität (HD)' }[languageCode] || 'HD')
                          : ({ ca: 'Estàndard (Offline)', es: 'Estándar (Offline)', en: 'Standard (Offline)', fr: 'Standard (Hors ligne)', de: 'Standard (Offline)' }[languageCode] || 'Offline');
                        return isTechnical ? `${voiceLabel} ${idx} · ${qualityTag}` : `${raw} · ${qualityTag}`;
                      })()}
                    </Text>
                    <Text style={{ color: '#8A94A6', fontSize: 11 }}>{v.language}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity onPress={() => setShowAllVoices((v) => !v)} style={{ alignSelf: 'center', paddingVertical: 6 }}>
                <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '800' }}>{showAllVoices ? '▲ Mostrar menys veus' : '▼ Mostrar totes les veus'}</Text>
              </TouchableOpacity>
            </ScrollView>
            <Text style={styles.audioSettingLabel}>{t.voiceChannel}</Text>
            <View style={styles.channelOptions}>
              {[
                { id: 'group', label: t.groupChannel },
                { id: 'riding', label: t.ridingChannel },
              ].map((channel) => (
                <TouchableOpacity
                  key={channel.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: voiceChannel === channel.id }}
                  style={[
                    styles.channelButton,
                    voiceChannel === channel.id && styles.channelButtonSelected,
                  ]}
                  onPress={() => setVoiceChannel(channel.id)}
                >
                  <Text style={styles.actionText}>{channel.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={circuitSaveVisible}
        animationType="fade"
        transparent
        onRequestClose={handleDiscardCircuit}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{t.saveCircuitTitle}</Text>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#1E2631', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 10 }}
              onPress={() => {
                setCircuitSaveVisible(false);
                setAdjustingFinishLine(true);
                if (circuitTrack[0]) {
                  mapRef.current?.animateToRegion({ ...circuitTrack[0], latitudeDelta: 0.0025, longitudeDelta: 0.0025 }, 400);
                }
              }}
            >
              <Ionicons name="locate" size={16} color="#00E676" />
              <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 12 }}>
                {languageCode === 'es' ? 'Ajustar línea de meta en el mapa' : 'Ajustar línia de meta al mapa'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.circuitDistanceText}>
              {(circuitTrack.slice(1).reduce(
                (total, point, index) => total + getDistanceKm(circuitTrack[index], point),
                0,
              )).toFixed(2)}{' '}
              km
            </Text>
            <TextInput
              accessibilityLabel={t.circuitName}
              style={styles.menuInput}
              value={circuitSaveName}
              onChangeText={setCircuitSaveName}
              placeholder={t.circuitName}
              placeholderTextColor="#999"
              maxLength={60}
              autoFocus
            />
            <Text style={styles.visibilityLabel}>{t.circuitCountryLabel}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>{CIRCUIT_COUNTRIES.map((c) => (<TouchableOpacity key={c.code} style={[styles.visibilityOption, { paddingHorizontal: 8, paddingVertical: 5, minWidth: 0 }, circuitCountryCode === c.code && styles.visibilityOptionSelected]} onPress={() => setCircuitCountryCode(c.code)}><Text style={styles.actionText}>{c.flag} {c.label}</Text></TouchableOpacity>))}</View>
            <Text style={styles.visibilityLabel}>{t.circuitVisibility}</Text>
            <View style={styles.visibilitySelector}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'private' }}
                style={[
                  styles.visibilityOption,
                  circuitVisibility === 'private' && styles.visibilityOptionSelected,
                ]}
                onPress={() => setCircuitVisibility('private')}
              >
                <Ionicons name="lock-closed-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.privateCircuit}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'public' }}
                style={[
                  styles.visibilityOption,
                  circuitVisibility === 'public' && styles.visibilityPublicSelected,
                ]}
                onPress={() => setCircuitVisibility('public')}
              >
                <Ionicons name="globe-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.publicCircuit}</Text>
              </TouchableOpacity>
            </View>
            {circuitVisibility === 'public' && (
              <Text style={styles.publicLocalNotice}>{t.localPublicNotice}</Text>
            )}
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitCancelButton}
                onPress={handleDiscardCircuit}
                disabled={circuitSaving}
              >
                <Text style={styles.actionText}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.circuitConfirmButton,
                  (!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving) &&
                    styles.circuitConfirmButtonDisabled,
                ]}
                onPress={handleSaveCircuit}
                disabled={!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving}
              >
                <Text style={styles.actionText}>{t.saveCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={selectedPublicCircuit !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedPublicCircuit(null)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{selectedPublicCircuit?.name}</Text>
            <Text style={styles.circuitDistanceText}>
              {selectedPublicCircuit
                ? `${Number(selectedPublicCircuit.distanceKm).toFixed(2)} km · ${t.localCircuit}`
                : t.localCircuit}
            </Text>
            <Text style={styles.publicLocalNotice}>{t.publicCircuitsLocalOnly}</Text>
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitCancelButton}
                onPress={() => setSelectedPublicCircuit(null)}
              >
                <Text style={styles.actionText}>{t.close}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitConfirmButton}
                onPress={handleOpenPublicCircuit}
              >
                <Text style={styles.actionText}>{t.openCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={timedSegmentDetail !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setTimedSegmentDetail(null)}
      >
        <View style={[styles.modalContainer, isLandscape && { padding: 0, backgroundColor: "#0B0D10" }]}>
          <View style={[styles.menuCard, isLandscape && { marginTop: 0, marginBottom: 0, borderRadius: 0, borderWidth: 0, paddingTop: 34, paddingBottom: 6 }]}>
            <View style={[styles.menuHeader, isLandscape && { marginBottom: 6, paddingBottom: 6 }]}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.menuTitle, { flex: 1 }]}>{timedSegmentDetail?.name}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setTimedSegmentDetail(null)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.menuContentContainer}>
              <Text style={styles.rankPrivacyNotice}>{t.timedSegmentRankingLocal}</Text>
              <View style={styles.lapTimeCard}>
                <Text style={styles.lapTimeLabel}>{t.timedSegmentRanking}</Text>
                <Text style={styles.bestLapTime}>
                  {timedSegmentDetail
                    ? `${Number(timedSegmentDetail.distanceKm).toFixed(2)} km`
                    : '--'}
                </Text>
              </View>
              {bestLocalTimedSegmentPosition > 0 && (
                <Text style={styles.localPositionText}>
                  {t.localPosition}: #{bestLocalTimedSegmentPosition}
                </Text>
              )}
              {rankedTimedSegmentRecords.length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                rankedTimedSegmentRecords.map((record, index) => {
  const isExpanded = expandedSegmentRecordId === record.id;
  const formattedDate = record.createdAt ? new Date(record.createdAt).toLocaleString(typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES') : '--';
  return (
<View key={record.id}><TouchableOpacity activeOpacity={0.75} style={[styles.rankRow, isExpanded && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderColor: '#00E676' }]} onPress={() => setExpandedSegmentRecordId(isExpanded ? null : record.id)}><Text style={styles.rankPosition}>{index + 1}</Text><View style={styles.rankDriverDetails}><Text style={styles.rankVehicleName}>{record.vehicle}</Text>{record.isLocal && (<Text style={styles.localTimeLabel}>{t.myTime}</Text>)}</View><Text style={styles.rankLapTime}>{formatTime(record.timeMs)}</Text><Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color='#8A94A6' style={{ marginLeft: 8 }} /></TouchableOpacity>{isExpanded && (<View style={styles.rankTelemetryCard}><View style={styles.rankTelemetryRow}><View style={styles.rankTelemetryItem}><Ionicons name='calendar-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Fecha' : 'Data'}</Text><Text style={styles.rankTelemetryValue}>{formattedDate}</Text></View></View><View style={styles.rankTelemetryItem}><Ionicons name='partly-sunny-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Meteo' : 'Temps'}</Text><Text style={styles.rankTelemetryValue}>{formatWeatherSummary(record.weatherCode, record.temperatureC, languageCode, t)}</Text></View></View></View><View style={styles.rankTelemetryRow}><View style={styles.rankTelemetryItem}><Ionicons name='speedometer-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Máxima' : 'Vel. Màxima'}</Text><Text style={styles.rankTelemetryValue}>{record.maxSpeedKmh ? `${record.maxSpeedKmh} km/h` : '--'}</Text></View></View><View style={styles.rankTelemetryItem}><Ionicons name='analytics-outline' size={15} color='#00E676' /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Media' : 'Vel. Mitjana'}</Text><Text style={styles.rankTelemetryValue}>{record.avgSpeedKmh ? `${record.avgSpeedKmh} km/h` : '--'}</Text></View></View></View></View>)}</View>
  );
})
              )}
              {timedSegmentDetail && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
                  onPress={() => handleRunTimedSegment(timedSegmentDetail)}
                >
                  <Text style={styles.menuMasterButtonText}>{t.runTimedSegment} ▶</Text>
                </TouchableOpacity>
              )}
              {timedSegmentDetail && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.menuOptionItem, { marginTop: 10 }]}
                  onPress={() => handleShareTimedSegment(timedSegmentDetail)}
                >
                  <Ionicons name="share-social-outline" size={22} color="#00E676" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{t.shareTimedSegment}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(pendingNewSegment)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingNewSegment(null)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#151921", borderRadius: 16, padding: 18, borderWidth: 1, borderColor: "#252C3A" }}>
            <Text style={{ color: "#FFFFFF", fontSize: 18, fontWeight: "800", marginBottom: 6 }}>
              {languageCode === "es" ? "Nombre del tramo" : "Nom del tram"}
            </Text>
            <Text style={{ color: "#8A94A6", fontSize: 13, marginBottom: 12 }}>
              {pendingNewSegment ? `${Number(pendingNewSegment.distanceKm).toFixed(2)} km` : ""}
            </Text>
            <TextInput
              style={{ backgroundColor: "#0B0D10", color: "#FFFFFF", borderRadius: 10, borderWidth: 1, borderColor: "#252C3A", paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, marginBottom: 14 }}
              placeholder={{ ca: "Nom del tram", es: "Nombre del tramo", en: "Segment name", fr: "Nom du tronçon", it: "Nome del tratto", de: "Streckenname", pt: "Nome do trecho" }[languageCode] || "Segment name"}
              placeholderTextColor="#666"
              value={newSegmentName}
              onChangeText={setNewSegmentName}
              autoFocus
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: "#252C3A", alignItems: "center" }}
                onPress={() => {
                  setPendingNewSegment(null);
                  setPuntA(null);
                  setPuntB(null);
                  setRouteCoordinates([]);
                  setTimedSegmentStatus("select-start");
                }}
              >
                <Text style={{ color: "#B0BEC5", fontWeight: "700" }}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: "#00E676", alignItems: "center" }}
                onPress={() => {
                  if (!pendingNewSegment) return;
                  const finalName = newSegmentName.trim() || pendingNewSegment.name;
                  const savedSeg = { ...pendingNewSegment, name: finalName };
                  saveTimedSegments([...timedSegmentsRef.current, savedSeg]);
                  timedSegmentTrackerRef.current = {
                    phase: "waiting",
                    segmentId: savedSeg.id,
                    startPoint: savedSeg.startPoint,
                    endPoint: savedSeg.endPoint,
                    hasLeftStart: true,
                    startedAt: 0,
                  };
                  setActiveTimedSegmentId(savedSeg.id);
                  setTimedSegmentStatus("waiting");
                  setTimedSegmentTimeMs(0);
                  setPendingNewSegment(null);
                }}
              >
                <Text style={{ color: "#0B0D10", fontWeight: "800" }}>{languageCode === "es" ? "Guardar" : "Desar"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={timedSegmentHubVisible}
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => setTimedSegmentHubVisible(false)}
      >
        <View style={[styles.modalContainer, isLandscape && { padding: 0, backgroundColor: "#0B0D10" }]}>
          <View style={[styles.menuCard, isLandscape && { marginTop: 0, marginBottom: 0, borderRadius: 0, borderWidth: 0, paddingTop: 34, paddingBottom: 6 }]}>
            <View style={[styles.menuHeader, subSeccio === 'mural' && { paddingHorizontal: 16 }]}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.back}
                onPress={() => {
                  setTimedSegmentHubVisible(false);
                  setSubSeccio('circuits');
                  setMenuVisible(true);
                }}
                style={{ width: 40, alignItems: "flex-start", justifyContent: "center" }}
              >
                <Ionicons name="arrow-back" size={24} color="#00E676" />
              </TouchableOpacity>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.menuTitle, { flex: 1, textAlign: "center" }]}>{t.timedSegments}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setTimedSegmentHubVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.menuContentContainer}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
                disabled={!timedSegmentsReady}
                onPress={handleStartTimedSegmentMode}
              >
                <Text style={styles.menuMasterButtonText}>{t.createTimedSegment} ⏱️</Text>
              </TouchableOpacity>
              <View style={styles.circuitHistorySection}>
                <Text style={styles.circuitHistoryTitle}>{t.timedSegmentRanking}</Text>
                <Text style={styles.rankPrivacyNotice}>{t.timedSegmentRankingLocal}</Text>
                {!timedSegmentsReady ? (
                  <Text style={styles.emptyVehiclesText}>{t.loadingProfile}</Text>
                ) : timedSegments.length === 0 ? (
                  <Text style={styles.emptyVehiclesText}>{t.noTimedSegments}</Text>
                ) : (
                                   timedSegments.map((segment) => (
                    <View key={segment.id} style={[styles.savedCircuitButton, { flexDirection: 'row', alignItems: 'center' }]}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                        onPress={() => {
                          setTimedSegmentHubVisible(false);
                          setTimedSegmentDetail(segment);
                        }}
                      >
                        <View style={styles.savedCircuitDetails}>
                          <Text style={styles.savedCircuitName}>{segment.name}</Text>
                          <Text style={styles.savedCircuitMeta}>
                            {Number(segment.distanceKm).toFixed(2)} km · {segment.records.length}{' '}
                            {t.rankings.toLowerCase()}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#ff8533" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={{ paddingLeft: 12, paddingVertical: 6 }}
                        onPress={() => handleLongPressTimedSegment(segment.id, segment.name)}
                      >
                        <Ionicons name="trash-outline" size={20} color="#FF5252" />
                      </TouchableOpacity>
                    </View>
                  ))

                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={circuitHubVisible}
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => setCircuitHubVisible(false)}
      >
        <View style={[styles.modalContainer, isLandscape && { padding: 0, backgroundColor: "#0B0D10" }]}>
          <View style={[styles.menuCard, isLandscape && { marginTop: 0, marginBottom: 0, borderRadius: 0, borderWidth: 0, paddingTop: 34, paddingBottom: 6 }]}>
            <View style={styles.menuHeader}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.back}
                onPress={() => {
                  setCircuitHubVisible(false);
                  setSubSeccio('circuits');
                  setMenuVisible(true);
                  setTimeout(() => setSubSeccio('circuits'), 60);
                }}
                style={{ paddingRight: 10 }}
              >
                <Ionicons name="arrow-back" size={24} color="#00E676" />
              </TouchableOpacity>
              <Text style={styles.menuTitle}>{t.circuitMode}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setCircuitHubVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView
              contentContainerStyle={styles.menuContentContainer}
              keyboardShouldPersistTaps="handled"
            >
              <RanquingsCircuitsComponent
                t={t}
                savedCircuits={savedCircuits}
                communityCircuits={communityCircuits}
                globalLapRecords={globalLapRecords}
                circuitReviews={circuitReviews}
                currentUid={currentUserUidRef.current}
                riderProfile={{ name: driverName, motorcycle: (vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.name || "" }}
                onNavigateToCircuit={(c) => { setCircuitHubVisible(false); handleSelectCircuit({ name: c.rawName || c.nom, latitude: c.latitude, longitude: c.longitude }); }}
                onRunCircuitLapTimer={(c) => setPendingSetupCircuit(c)}
                onSelectSavedCircuit={handleShowSavedCircuit}
                onDeleteSavedCircuit={handleDeleteSavedCircuit}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        statusBarTranslucent
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
        onDismiss={handleMenuDismiss}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.menuContainer, isLandscape && { paddingTop: 26, paddingBottom: 4, paddingHorizontal: 16 }, subSeccio === 'mural' && { paddingHorizontal: 0 }]}>
            <View style={[styles.menuHeader, isLandscape && { paddingBottom: 4, marginBottom: 4 }, isLandscape && subSeccio === 'principal' && { flexDirection: 'row-reverse' }]}>
              {subSeccio !== 'principal' && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.back}
                  onPress={() =>
                    setSubSeccio(
                      subSeccio === 'historialCircuits' || subSeccio === 'rankingsCircuits' ? 'circuits' : subSeccio === 'intercom' ? 'configuracio' : 'principal',
                    )
                  }
                  style={{ paddingRight: 10 }}
                >
                  <Ionicons name="arrow-back" size={24} color="#00E676" />
                </TouchableOpacity>
              )}
              {subSeccio === 'principal' ? (
                <View style={[styles.menuBrandContainer, isLandscape ? { justifyContent: 'center', paddingRight: 42 } : { flex: 1, justifyContent: 'center', paddingLeft: 28 }]}>
                  <View style={[styles.menuBrandLogoBox, { backgroundColor: '#0B0D10', borderWidth: 0, overflow: 'visible' }, isLandscape && { width: 64, height: 42, marginRight: 10 }]}>
                    <Image
                      source={require('./assets/logo_original_transparent.png')}
                      style={{ width: isLandscape ? 64 : 74, height: isLandscape ? 46 : 54, resizeMode: 'contain' }}
                      accessible={false}
                    />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={[styles.menuBrandTitle, isLandscape && { fontSize: 22, lineHeight: 24 }, { color: "#FFFFFF" }]}>ROAD</Text>
                    <Text style={[styles.menuBrandTitle, isLandscape && { fontSize: 22, lineHeight: 24 }, { color: "#00E676" }]}>CREW</Text>
                  </View>
                </View>
              ) : (
              <Text style={styles.menuTitle}>
                {subSeccio === 'instruccions'
                    ? t.appInstructions
                    : subSeccio === 'perfil'
                      ? t.myProfile
                      : subSeccio === 'circuits'
                        ? t.timerModes
                        : subSeccio === 'historialCircuits'
                          ? t.circuitTimeHistory
                          : subSeccio === 'rankingsCircuits'
                            ? t.circuitRankings
                            : subSeccio === 'compartir'
                              ? t.groupRoutes
                              : subSeccio === 'communityRoutes'
                                ? getCommunityRouteTexts(languageCode).title
                              : subSeccio === 'intercom'
                                ? 'Intercom Grup'
                              : subSeccio === 'mural'
                                ? t.socialTabTitle
                                : subSeccio === 'configuracio' ? ({ca:'Configuració',es:'Configuración',en:'Settings',fr:'Paramètres',de:'Einstellungen'}[languageCode] || 'Settings') : t.myRoutes}
              </Text>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={subSeccio === 'principal' ? styles.menuBrandClose : { width: 40, alignItems: "flex-end", justifyContent: "center" }}
                onPress={() => setMenuVisible(false)}
              >
                <Ionicons name="close" size={28} color="#00E676" />
              </TouchableOpacity>
            </View>

            {subSeccio === 'communityRoutes' ? (
              <CommunityRoutesScreen language={languageCode} currentCoords={userLocation || location}
                  driverName={driverName.trim() || 'Rider'} savedRoutes={[]}
                historyStatus={routeHistoryStatus} onLoadRoute={handleLoadCommunityRoute} onCopyRoute={handleCopyRouteToMyRoutes} />
              ) : subSeccio === 'configuracio' ? (
  <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 90 }}>
    <Text style={styles.menuSectionHeader}>{{ca:'ÀUDIO I COMUNICACIÓ',es:'AUDIO Y COMUNICACIÓN',en:'AUDIO & COMMUNICATION',fr:'AUDIO & COMMUNICATION',de:'AUDIO & KOMMUNIKATION'}[languageCode] || 'AUDIO'}</Text>
    <View style={styles.menuGrid}>
      <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 62, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 8 }]} onPress={openIntercom}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}><Ionicons name="mic-outline" size={22} color="#00E676" /></View>
          <Text style={[styles.menuGridTitle, { fontSize: 15, textAlign: 'left' }]}>{{ca:'Intercom Grup',es:'Intercom Grupo',en:'Group Intercom',fr:'Intercom Groupe',de:'Gruppen-Intercom'}[languageCode] || 'Intercom'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#8A94A6" />
      </TouchableOpacity>
      <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 62, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 14 }]} onPress={() => setAudioSettingsVisible(true)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}><Ionicons name="volume-high-outline" size={22} color="#00E676" /></View>
          <Text style={[styles.menuGridTitle, { fontSize: 15, textAlign: 'left' }]}>{{ca:'Veus i Avisos GPS',es:'Voces y Avisos GPS',en:'GPS Voices & Alerts',fr:'Voix et Alertes GPS',de:'GPS-Stimmen & Warnungen'}[languageCode] || 'GPS Voices'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#8A94A6" />
      </TouchableOpacity>
    </View>
    {(() => {
      const activePtr = POINTER_OPTIONS.find((p) => p.id === pointerIcon) || POINTER_OPTIONS[0];
      const renderPtrCard = (i) => {
        const act = pointerIcon === i.id;
        return (
          <TouchableOpacity
            key={i.id}
            onPress={() => { setPointerIcon(i.id); AsyncStorage.setItem('roadcrew_pointer_icon', i.id).catch(() => {}); }}
            style={[styles.menuGridCard, { width: '31%', minHeight: 102, padding: 10, borderColor: act ? '#00E676' : undefined, borderWidth: act ? 1.5 : undefined }]}
          >
            {i.custom === 'moto_rider' ? (<View style={{ marginBottom: 2 }}><MotoRiderPointerView speedKmh={20} size={50} /></View>) : i.custom === 'rally_drift' ? (<View style={{ marginBottom: 2 }}><RallyDriftPointerView speedKmh={20} size={50} /></View>) : i.custom === 'ufo_beam' ? (<View style={{ marginBottom: 2 }}><UfoPointerView speedKmh={20} size={50} /></View>) : i.custom === 'pac_rider' ? (<View style={{ marginBottom: 2 }}><PacRiderPointerView speedKmh={20} size={48} /></View>) : (i.custom === 'hud_neon' || i.custom === 'hud_road') ? (<View style={{ marginBottom: 2 }}><HudManeuverPointerView styleType={i.custom === 'hud_road' ? 'road' : 'neon'} iconName="arrow-top-right" distanceM={120} hasRoute={true} size={52} /></View>) : (i.custom === 'missile' || i.custom === 'missile_dark') ? (<View style={{ marginBottom: -14 }}><ComicMissileView speedKmh={45} dark={i.custom === 'missile_dark'} size={46} /></View>) : i.custom === 'dog' ? (<View style={{ marginBottom: 4 }}><DogPointerView speedKmh={15} size={52} /></View>) : i.custom === 'cat' ? (<View style={{ marginBottom: 4 }}><CatPointerView speedKmh={0} size={52} /></View>) : (<Image source={i.img} style={{ width: (i.id.startsWith('moto_') || i.id.startsWith('missile')) ? 58 : 46, height: (i.id.startsWith('moto_') || i.id.startsWith('missile')) ? 58 : 46, resizeMode: 'contain', marginBottom: 6 }} />)}
            <Text style={[styles.menuGridTitle, { fontSize: 11, color: act ? '#00E676' : '#FFFFFF' }]} numberOfLines={1} adjustsFontSizeToFit>{i.l[languageCode] || i.l.en}</Text>
          </TouchableOpacity>
        );
      };
      return (
        <View style={{ marginBottom: 14 }}>
          <TouchableOpacity
            style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 62, paddingVertical: 10, paddingHorizontal: 14, borderColor: pointerPickerOpen ? '#00E676' : undefined, borderWidth: pointerPickerOpen ? 1.5 : undefined }]}
            onPress={() => setPointerPickerOpen((v) => !v)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}><Ionicons name="navigate-outline" size={22} color="#00E676" /></View>
              <View>
                <Text style={[styles.menuGridTitle, { fontSize: 15, textAlign: 'left' }]}>{{ca:'Icona del Punter al Mapa',es:'Icono del Puntero en el Mapa',en:'Map Pointer Icon',fr:'Icône du Pointeur Carte',de:'Kartenzeiger-Symbol'}[languageCode] || 'Map Pointer'}</Text>
                <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '700' }}>{activePtr.l[languageCode] || activePtr.l.en}</Text>
              </View>
            </View>
            <Ionicons name={pointerPickerOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#00E676" />
          </TouchableOpacity>
          {pointerPickerOpen && (
            <View style={{ marginTop: 10, backgroundColor: '#0E1218', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#252C3A' }}>
              <Text style={[styles.menuSectionHeader, { marginTop: 2 }]}>{{ca:'✨ PUNTERS ANIMATS I HUD',es:'✨ PUNTEROS ANIMADOS Y HUD',en:'✨ ANIMATED & HUD POINTERS',fr:'✨ POINTEURS ANIMÉS ET HUD',de:'✨ ANIMIERTE & HUD-ZEIGER'}[languageCode] || 'ANIMATED POINTERS'}</Text>
              <View style={styles.menuGrid}>{POINTER_OPTIONS.filter((p) => p.custom).map(renderPtrCard)}</View>
              <Text style={[styles.menuSectionHeader, { marginTop: 10 }]}>{{ca:'🏍️ PUNTERS CLÀSSICS',es:'🏍️ PUNTEROS CLÁSICOS',en:'🏍️ CLASSIC POINTERS',fr:'🏍️ POINTEURS CLASSIQUES',de:'🏍️ KLASSISCHE ZEIGER'}[languageCode] || 'CLASSIC POINTERS'}</Text>
              <View style={styles.menuGrid}>{POINTER_OPTIONS.filter((p) => !p.custom).map(renderPtrCard)}</View>
            </View>
          )}
        </View>
      );
    })()}
    <Text style={styles.menuSectionHeader}>{{ca:"PANTALLA D'INICI PER DEFECTE",es:'PANTALLA DE INICIO POR DEFECTO',en:'DEFAULT START SCREEN',fr:'ÉCRAN DE DÉMARRAGE PAR DÉFAUT',de:'STANDARD-STARTBILDSCHIRM'}[languageCode] || 'START SCREEN'}</Text>
    <View style={styles.menuGrid}>
      {[
        {id:'menu',icon:'grid-outline',l:{ca:'Menú',es:'Menú',en:'Menu',fr:'Menu',de:'Menü'}},
        {id:'mapa',icon:'map-outline',l:{ca:'Mapa',es:'Mapa',en:'Map',fr:'Carte',de:'Karte'}},
        {id:'mur',icon:'megaphone-outline',l:{ca:'Mur',es:'Muro',en:'Wall',fr:'Mur',de:'Pinnwand'}},
      ].map(x=>{const act=defaultStartScreen===x.id;return(
        <TouchableOpacity key={x.id} onPress={()=>{setDefaultStartScreen(x.id);AsyncStorage.setItem('roadcrew_start_screen',x.id).catch(()=>{});}} style={[styles.menuGridCard,{width:'31%',minHeight:88,padding:10,borderColor:act?'#00E676':undefined,borderWidth:act?1.5:undefined}]}>
          <View style={[styles.menuGridIconBadge,{marginBottom:6}]}><Ionicons name={x.icon} size={24} color={act?'#00E676':'#8A94A6'} /></View>
          <Text style={[styles.menuGridTitle,{fontSize:13,color:act?'#00E676':'#FFFFFF'}]}>{x.l[languageCode]||x.l.en}</Text>
        </TouchableOpacity>
      );})}
    </View>
  </ScrollView>
) : subSeccio === 'intercom' ? (
              <View style={{ flex: 1 }}>
                <IntercomScreen
                  ref={intercomRef}
                  language={languageCode}
                  driverName={driverName.trim() || 'Rider'}
                  groupIntercomCode={groupIntercomCode}
                  groupMembersIntercomStatus={groupMembersIntercomStatus}
                  onControlChange={setIntercomControl}
                  onClose={() => setSubSeccio('principal')}
                />
              </View>
            ) : subSeccio === 'mural' ? (
              <View style={[styles.menuOptionsList, { flex: 1, paddingHorizontal: 0, width: '100%' }]}>
                <SocialCrew
                  key={`social-${socialInitialTab}`}
                  t={t}
                  idioma={languageCode}
                  initialTab={socialInitialTab}
                  pendingOpenChatId={pendingOpenChatId}
                  onPendingChatOpened={() => setPendingOpenChatId(null)}
                  onOpenAgenda={() => { setMotorAgendaVisible(true); autoSyncUpcomingMotorEventsIfNeeded((items) => setMotorEvents((prev) => [...items, ...prev.filter((p) => !items.some((i) => i.id === p.id))])); }}
                  currentCoords={userLocation || location}
                  driverName={driverName.trim() || 'Rider'}
                  avatarUrl={driverAvatarUrl}
                  vehicleName={vehicles.find((vehicle) => vehicle.id === selectedVehicleId)?.name?.trim() || 'RoadCrew Rider'}
                  officialCircuits={officialCircuitCountries.flatMap((country) => country.circuits)}
                  savedCircuits={savedCircuits}
                  pendingLapShare={pendingCircuitLapShare}
                  onLapShareHandled={handleCircuitLapShareHandled}
                  pendingRouteShare={pendingRouteShare}
                  onRouteShareHandled={() => setPendingRouteShare(null)}
                  onLoadSharedRoute={handleLoadSharedRouteFromSocial}
                />
              </View>
            ) : (
            <ScrollView
              style={styles.menuOptionsList}
              keyboardShouldPersistTaps="handled"
            >
              {subSeccio === 'principal' ? (
                   <View>
                  <Text style={styles.menuSectionHeader}>COCKPIT &amp; CREW</Text>
                  {isLandscape ? (
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
                      <View style={{ flex: 1, gap: 8 }}>
                        <TouchableOpacity style={[styles.menuGridCardFeatured, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => { setSocialInitialTab('mur'); setSubSeccio('mural'); }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><Ionicons name="megaphone-outline" size={19} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 14, textAlign: 'left', flexShrink: 1 }]} numberOfLines={1}>{t.socialTabTitle}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#00E676" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.menuGridCardFeatured, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => setSubSeccio('circuits')}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><FontAwesome5 name="flag-checkered" size={17} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 14, textAlign: 'left', flexShrink: 1 }]} numberOfLines={1}>{t.timerModes}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#00E676" />
                        </TouchableOpacity>
                      </View>
                      <View style={{ flex: 1, gap: 8 }}>
                        <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => { setRouteHistoryStatus('loading'); setSubSeccio('communityRoutes'); }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><Ionicons name="compass-outline" size={19} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: 'left', flexShrink: 1 }]} numberOfLines={2}>{getCommunityRouteTexts(languageCode).title}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#8A94A6" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => { setRouteHistoryStatus('loading'); setSubSeccio('rutes'); }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><Ionicons name="map-outline" size={19} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: 'left', flexShrink: 1 }]} numberOfLines={2}>{t.myRoutes}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#8A94A6" />
                        </TouchableOpacity>
                      </View>
                      <View style={{ flex: 1, gap: 8 }}>
                        <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => setSubSeccio('configuracio')}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><Ionicons name="settings-outline" size={19} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: 'left', flexShrink: 1 }]} numberOfLines={2}>{{ca:'Configuració',es:'Configuración',en:'Settings',fr:'Paramètres',de:'Einstellungen'}[languageCode] || 'Settings'}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#8A94A6" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.menuGridCard, { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 102, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 0 }]} onPress={() => setSubSeccio('perfil')}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                            <View style={[styles.menuGridIconBadge, { marginBottom: 0, width: 32, height: 32 }]}><Ionicons name="person-outline" size={19} color="#00E676" /></View>
                            <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: 'left', flexShrink: 1 }]} numberOfLines={2}>{t.myProfile}</Text>
                          </View>
                          <Ionicons name="chevron-forward" size={18} color="#8A94A6" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.menuGrid}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCardFeatured, { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: isLandscape ? 64 : 96, paddingVertical: isLandscape ? 10 : 14, paddingHorizontal: 14, marginBottom: 10 }]}
                      onPress={() => { setSocialInitialTab("mur"); setSubSeccio("mural"); }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}>
                          <Ionicons name="megaphone-outline" size={24} color="#00E676" />
                        </View>
                        <Text style={[styles.menuGridTitle, { fontSize: 16, textAlign: "left" }]}>{t.socialTabTitle}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={22} color="#00E676" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCardFeatured, { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: isLandscape ? 64 : 96, paddingVertical: isLandscape ? 10 : 14, paddingHorizontal: 14, marginBottom: 10 }]}
                      onPress={() => setSubSeccio("circuits")}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}>
                          <FontAwesome5 name="flag-checkered" size={22} color="#00E676" />
                        </View>
                        <Text style={[styles.menuGridTitle, { fontSize: 16, textAlign: "left" }]}>{t.timerModes}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={22} color="#00E676" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCard, { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: isLandscape ? 46 : 61, paddingVertical: isLandscape ? 6 : 10, paddingHorizontal: 14, marginBottom: 10 }]}
                      onPress={() => setSubSeccio("perfil")}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                        <View style={[styles.menuGridIconBadge, { marginBottom: 0 }]}>
                          <Ionicons name="person-outline" size={24} color="#00E676" />
                        </View>
                        <Text style={[styles.menuGridTitle, { fontSize: 16, textAlign: "left" }]}>{t.myProfile}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={22} color="#8A94A6" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCard, isLandscape && { width: '23.8%', minHeight: 74, padding: 10 }]}
                      onPress={() => setSubSeccio('configuracio')}
                    >
                      <View style={styles.menuGridIconBadge}>
                        <Ionicons name="settings-outline" size={24} color="#00E676" />
                      </View>
                      <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: "center" }]} numberOfLines={2}>{{ca:'Configuració',es:'Configuración',en:'Settings',fr:'Paramètres',de:'Einstellungen'}[languageCode] || 'Settings'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCard, isLandscape && { width: '23.8%', minHeight: 74, padding: 10 }]}
                      onPress={() => {
                        setRouteHistoryStatus('loading');
                        setSubSeccio('communityRoutes');
                      }}
                    >
                      <View style={styles.menuGridIconBadge}>
                        <Ionicons name="compass-outline" size={24} color="#00E676" />
                      </View>
                      <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: "center" }]} numberOfLines={2}>{getCommunityRouteTexts(languageCode).title}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCard, isLandscape && { width: '23.8%', minHeight: 74, padding: 10 }, recordingStatus !== 'idle' && styles.menuGridCardDisabled]}
                      disabled={recordingStatus !== 'idle'}
                      accessibilityState={{ disabled: recordingStatus !== 'idle' }}
                      onPress={startRouteRecording}
                    >
                      <View style={styles.menuGridIconBadge}>
                        <Ionicons name="radio-button-on-outline" size={24} color="#00E676" />
                      </View>
                      <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: "center" }]} numberOfLines={2}>{recordingText.start}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuGridCard, isLandscape && { width: '23.8%', minHeight: 74, padding: 10 }]}
                      onPress={() => {
                        setRouteHistoryStatus('loading');
                        setSubSeccio('rutes');
                      }}
                    >
                      <View style={styles.menuGridIconBadge}>
                        <Ionicons name="map-outline" size={24} color="#00E676" />
                      </View>
                      <Text style={[styles.menuGridTitle, { fontSize: 13, textAlign: "center" }]} numberOfLines={2}>{t.myRoutes}</Text>
                    </TouchableOpacity>

                  </View>
                  )}

                  <Text style={styles.menuSectionHeader}>{{ca:'AJUSTOS DEL MAPA',es:'AJUSTES DEL MAPA',en:'MAP SETTINGS',fr:'PARAMÈTRES DE LA CARTE',de:'KARTENEINSTELLUNGEN'}[languageCode] || 'MAP SETTINGS'}</Text>
                  <View style={[styles.menuSwitchGrid, isLandscape && { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }]}>
                    {isLandscape && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={recordingStatus !== 'idle'}
                        style={[styles.menuSwitchTile, { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, recordingStatus !== 'idle' && styles.menuGridCardDisabled]}
                        onPress={startRouteRecording}
                      >
                        <View style={styles.menuSwitchTileTop}>
                          <Ionicons name="radio-button-on-outline" size={22} color="#00E676" />
                          <Text style={styles.menuSwitchTileText}>{recordingText.start}</Text>
                        </View>
                        <Ionicons name="play" size={16} color="#00E676" />
                      </TouchableOpacity>
                    )}
                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, modeCorbes && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <MaterialCommunityIcons name="vector-curve" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>{t.curves}</Text>
                      </View>
                      <Switch
                          accessibilityLabel={t.curves}
                          trackColor={{ false: '#252C3A', true: '#00C853' }}
                          thumbColor={modeCorbes ? '#FFFFFF' : '#8A94A6'}
                          value={modeCorbes}
                          onValueChange={setModeCorbes}
                        />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, avoidHighways && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <MaterialCommunityIcons name="road-variant" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>{t.avoidHighways}</Text>
                      </View>
                      <Switch
                          accessibilityLabel={t.avoidHighways}
                          trackColor={{ false: '#252C3A', true: '#00C853' }}
                          thumbColor={avoidHighways ? '#FFFFFF' : '#8A94A6'}
                          value={avoidHighways}
                          onValueChange={setAvoidHighways}
                        />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, alertesPlujaActives && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <Ionicons name="rainy-outline" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>{t.rainAlerts}</Text>
                      </View>
                      <Switch
                          accessibilityLabel={t.rainAlerts}
                          trackColor={{ false: '#252C3A', true: '#00C853' }}
                          thumbColor={alertesPlujaActives ? '#FFFFFF' : '#8A94A6'}
                          value={alertesPlujaActives}
                          onValueChange={setAlertesPlujaActives}
                        />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, showWeatherBadge && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <Ionicons name="partly-sunny-outline" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>
                          {languageCode === 'es' ? 'Mostrar tiempo en el mapa' : languageCode === 'en' ? 'Show weather on map' : 'Mostrar temps al mapa'}
                        </Text>
                      </View>
                      <Switch
                        trackColor={{ false: '#252C3A', true: '#00C853' }}
                        thumbColor={showWeatherBadge ? '#FFFFFF' : '#8A94A6'}
                        value={showWeatherBadge}
                        onValueChange={setShowWeatherBadge}
                      />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, showSpeedometer && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <Ionicons name="speedometer-outline" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>
                          {languageCode === 'es' ? 'Mostrar velocímetro' : languageCode === 'en' ? 'Show speedometer' : 'Mostrar velocímetre'}
                        </Text>
                      </View>
                      <Switch
                        trackColor={{ false: '#252C3A', true: '#00C853' }}
                        thumbColor={showSpeedometer ? '#FFFFFF' : '#8A94A6'}
                        value={showSpeedometer}
                        onValueChange={setShowSpeedometer}
                      />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, showRadarsOnMap && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <Ionicons name="camera-outline" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>
                          {languageCode === 'es' ? 'Mostrar radares en mapa' : languageCode === 'en' ? 'Show speed cameras' : 'Mostrar radars al mapa'}
                        </Text>
                      </View>
                      <Switch
                        trackColor={{ false: '#252C3A', true: '#00C853' }}
                        thumbColor={showRadarsOnMap ? '#FFFFFF' : '#8A94A6'}
                        value={showRadarsOnMap}
                        onValueChange={setShowRadarsOnMap}
                      />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, showBikerSpotsOnMap && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <Ionicons name="restaurant-outline" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>
                          {languageCode === 'es' ? 'Mostrar bares y restaurantes' : languageCode === 'en' ? 'Show biker restaurants' : 'Mostrar bars i restaurants'}
                        </Text>
                      </View>
                      <Switch
                        trackColor={{ false: '#252C3A', true: '#00C853' }}
                        thumbColor={showBikerSpotsOnMap ? '#FFFFFF' : '#8A94A6'}
                        value={showBikerSpotsOnMap}
                        onValueChange={setShowBikerSpotsOnMap}
                      />
                    </View>

                    <View style={[styles.menuSwitchTile, isLandscape && { width: '48.8%', minHeight: 52, paddingVertical: 8, paddingHorizontal: 12 }, showMotorPoisOnMap && styles.menuSwitchTileActive]}>
                      <View style={styles.menuSwitchTileTop}>
                        <MaterialCommunityIcons name="flag-checkered" size={22} color="#00E676" />
                        <Text style={styles.menuSwitchTileText}>
                          {languageCode === 'es' ? 'Mostrar lugares de interés' : languageCode === 'en' ? 'Show points of interest' : 'Mostrar llocs d’interès'}
                        </Text>
                      </View>
                      <Switch
                        trackColor={{ false: '#252C3A', true: '#00C853' }}
                        thumbColor={showMotorPoisOnMap ? '#FFFFFF' : '#8A94A6'}
                        value={showMotorPoisOnMap}
                        onValueChange={setShowMotorPoisOnMap}
                      />
                    </View>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuSwitchTile, { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, marginTop: 4 }, isLandscape && { width: "48.8%", minHeight: 52, paddingVertical: 8, paddingHorizontal: 12, marginTop: 0 }]}
                      onPress={() => { setMenuVisible(false); setAddMotorPoiVisible(true); }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Ionicons name="add-circle-outline" size={22} color="#00E676" />
                        <Text style={[styles.menuGridTitle, { fontSize: 14, textAlign: "left" }]}>
                          {languageCode === "es" ? "Añadir lugares de interés" : "Afegir llocs d’interès"}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#00E676" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={[styles.menuSwitchTile, { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, marginTop: 4 }, isLandscape && { width: "48.8%", minHeight: 52, paddingVertical: 8, paddingHorizontal: 12, marginTop: 0 }]}
                      onPress={() => { setMenuVisible(false); setSelectedFoodSpot(null); setNewSpotName(''); setFoodTab('rate'); setFoodModalVisible(true); }}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Ionicons name="restaurant-outline" size={22} color="#00E676" />
                        <Text style={[styles.menuGridTitle, { fontSize: 14, textAlign: "left" }]}>
                          {languageCode === "es" ? "Añadir bar o restaurante" : languageCode === "en" ? "Add biker bar / restaurant" : "Afegir bar o restaurant"}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#00E676" />
                    </TouchableOpacity>

                  </View>

                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('instruccions')}
                  >
                    <Ionicons name="information-circle-outline" size={22} color="#00E676" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.appInstructions}</Text>
                  </TouchableOpacity>


                </View>

              ) : subSeccio === 'instruccions' ? (
                <View style={styles.instructionsCard}>
                  <View style={styles.instructionsHeader}>
                    <Ionicons name="information-circle-outline" size={24} color="#00E676" />
                    <Text style={[styles.instructionsTitle, { fontSize: 18 }]}>
                      {languageCode === 'es' ? 'Guía completa de RoadCrew' : languageCode === 'en' ? 'RoadCrew Complete Guide' : 'Guia completa de RoadCrew'}
                    </Text>
                  </View>

                  <Text style={[styles.instructionsSectionTitle, { color: '#00E676', fontSize: 15 }]}>
                    1. {languageCode === 'es' ? 'Navegación GPS, Curvas y Radares' : languageCode === 'en' ? 'GPS Navigation, Curves & Speed Cameras' : 'Navegació GPS, Revolts i Radars'}
                  </Text>
                  <Text style={[styles.instructionsText, { fontSize: 13.5, lineHeight: 20 }]}>
                    {languageCode === 'es'
                      ? 'Busca un destino en la barra superior o mantén pulsado el mapa para añadir paradas y puntos de paso. Activa Curvas para carreteras reviradas, recibe avisos de radares fijos, móviles y de tramo con señal de límite y velocidad media, y disfruta de zoom automático en rotondas. Para cancelar ruta, mantén pulsada la X 2 segundos.'
                      : languageCode === 'en'
                        ? 'Search a destination or long-press the map to add stops and waypoints. Enable Curves for twisty roads, get fixed, mobile and average-speed camera alerts, and enjoy auto-zoom on roundabouts. Hold X for 2 seconds to cancel.'
                        : 'Cerca una destinació a la barra superior o mantén premut el mapa per afegir parades i punts de pas. Activa Revolts per a carreteres revirades, rep avisos de radars fixos, mòbils i de tram amb senyal de límit i velocitat mitjana, i aprofita el zoom automàtic en rotondes. Per cancel·lar ruta, mantén premuda la X 2 segons.'}
                  </Text>

                  <Text style={[styles.instructionsSectionTitle, { color: '#00E676', fontSize: 15 }]}>
                    2. {languageCode === 'es' ? 'Rutas en Grupo, Intercom y Alertas' : languageCode === 'en' ? 'Group Rides, Intercom & Alerts' : 'Rutes en Grup, Intercom i Alertes'}
                  </Text>
                  <Text style={[styles.instructionsText, { fontSize: 13.5, lineHeight: 20 }]}>
                    {languageCode === 'es'
                      ? 'En Opciones de ruta invita amigos para compartir trazado y ubicación en vivo (con opción de ocultar la tuya) y habla por el Intercomunicador de Grupo sin límite de distancia. Usa los botones de alerta para avisar de avería, gasolina o peligro.'
                      : languageCode === 'en'
                        ? 'In Route Options, invite friends to share live route and location, and talk via Group Intercom. Use alert buttons for breakdowns, fuel stops, or road hazards.'
                        : 'A Opcions de ruta convida amics per compartir traçat i ubicació en viu (amb opció d’ocultar la teva) i parla per l’Intercomunicador de Grup sense límit de distància. Fes servir els botons d’alerta per avisar d’avaria, benzina o perill.'}
                  </Text>

                  <Text style={[styles.instructionsSectionTitle, { color: '#00E676', fontSize: 15 }]}>
                    3. {languageCode === 'es' ? 'SocialCrew, Comunidad y Quedadas' : languageCode === 'en' ? 'SocialCrew, Community & Meetups' : 'SocialCrew, Comunitat i Sortides'}
                  </Text>
                  <Text style={[styles.instructionsText, { fontSize: 13.5, lineHeight: 20 }]}>
                    {languageCode === 'es'
                      ? 'Publica fotos, vídeos y rutas en el Muro, chatea con notas de voz y archivos GPX, y organiza Quedadas. En Rutas de la Comunidad y Mis Rutas guarda, valora, exporta e importa recorridos.'
                      : languageCode === 'en'
                        ? 'Post photos, videos and routes on the Wall, chat with voice notes and GPX files, and organize Meetups. Save, rate, export and import routes.'
                        : 'Publica fotos, vídeos i rutes al Mur, xateja amb notes de veu i fitxers GPX, i organitza Sortides. A Rutes de la Comunitat i Les meves rutes desa, valora, exporta i importa recorreguts.'}
                  </Text>

                  <Text style={[styles.instructionsSectionTitle, { color: '#00E676', fontSize: 15 }]}>
                    4. {languageCode === 'es' ? 'Circuito (LapTimer), Tramos, OBD2 y Coche' : languageCode === 'en' ? 'Circuit, Segments, OBD2 & Car Screen' : 'Circuit (LapTimer), Trams, OBD2 i Cotxe'}
                  </Text>
                  <Text style={[styles.instructionsText, { fontSize: 13.5, lineHeight: 20 }]}>
                    {languageCode === 'es'
                      ? 'Cronometra vueltas en circuitos oficiales o grabados y tramos de punto A a B. Conecta OBD2 para telemetría en vivo, activa fuerzas G e inclinación, usa el Modo Bolsillo (OLED/TFT) y proyecta la app en Android Auto o CarPlay.'
                      : languageCode === 'en'
                        ? 'Time laps on circuits and point-to-point segments. Connect OBD2 for live telemetry, enable G-forces and lean angle, use Pocket Mode, and project to Android Auto or CarPlay.'
                        : 'Cronometra voltes en circuits oficials o gravats i trams de punt A a B. Connecta OBD2 per a telemetria en viu, activa forces G i inclinació, fes servir el Mode Butxaca (OLED/TFT) i projecta l’app a Android Auto o CarPlay.'}
                  </Text>

                  <View style={{ backgroundColor: '#0E1218', borderRadius: 10, padding: 12, marginTop: 12, borderWidth: 1, borderColor: '#FF5252' }}>
                    <Text style={{ color: '#FF5252', fontWeight: 'bold', fontSize: 13.5, marginBottom: 4 }}>⚖️ {languageCode === 'es' ? 'Exención de responsabilidad' : languageCode === 'en' ? 'Disclaimer' : 'Exempció de responsabilitat'}</Text>
                    <Text style={{ color: '#C5CEDB', fontSize: 12.5, lineHeight: 18 }}>
                      {languageCode === 'es'
                        ? 'RoadCrew es una herramienta de apoyo recreativa. El usuario es el único responsable de respetar las normas de circulación y límites de velocidad. El cronometraje está destinado exclusivamente a circuitos cerrados o autorizados. El desarrollador queda exento de cualquier responsabilidad por mal uso o infracción.'
                        : 'RoadCrew és una eina de suport recreativa. L’usuari és l’únic responsable de respectar les normes de circulació i límits de velocitat. El cronometratge està destinat exclusivament a circuits tancats o autoritzats. El desenvolupador queda exempt de qualsevol responsabilitat per mal ús o infracció.'}
                    </Text>
                  </View>
                </View>
                          ) : subSeccio === 'circuits' ? (
                <View>
                  <View style={styles.menuGrid}>
                    {(() => {
                      const btnStyle = [styles.menuGridCardFeatured, isLandscape && { width: '23.8%', minHeight: 82, padding: 8 }];
                      const txtStyle = [styles.menuGridTitle, { fontSize: 12, textAlign: 'center' }];
                      const bRecord = (
                        <TouchableOpacity key="b-rec" accessibilityRole="button" style={btnStyle} onPress={handleStartCircuitMode}>
                          <View style={styles.menuGridIconBadge}><Ionicons name="flag-outline" size={24} color="#00E676" /></View>
                          <Text style={txtStyle} numberOfLines={2}>{t.record}</Text>
                        </TouchableOpacity>
                      );
                      const bCreateSeg = (
                        <TouchableOpacity key="b-cseg" accessibilityRole="button" accessibilityState={{ disabled: !timedSegmentsReady }} disabled={!timedSegmentsReady} style={[...btnStyle, !timedSegmentsReady && styles.menuGridCardDisabled]} onPress={handleStartTimedSegmentMode}>
                          <View style={styles.menuGridIconBadge}><Ionicons name="git-commit-outline" size={24} color="#00E676" /></View>
                          <Text style={txtStyle} numberOfLines={2}>{t.createTimedSegment}</Text>
                        </TouchableOpacity>
                      );
                      const bCircuit = (
                        <TouchableOpacity key="b-circ" accessibilityRole="button" style={btnStyle} onPress={() => handleOpenMenuHub('circuits')}>
                          <View style={styles.menuGridIconBadge}><FontAwesome5 name="flag-checkered" size={20} color="#00E676" /></View>
                          <Text style={txtStyle} numberOfLines={2}>{t.circuitMode}</Text>
                        </TouchableOpacity>
                      );
                      const bTimedSeg = (
                        <TouchableOpacity key="b-tseg" accessibilityRole="button" style={btnStyle} onPress={() => handleOpenMenuHub('segments')}>
                          <View style={styles.menuGridIconBadge}><Ionicons name="stopwatch-outline" size={24} color="#00E676" /></View>
                          <Text style={txtStyle} numberOfLines={2}>{t.timedSegments}</Text>
                        </TouchableOpacity>
                      );
                      return isLandscape ? [bRecord, bCircuit, bTimedSeg, bCreateSeg] : [bRecord, bCreateSeg, bCircuit, bTimedSeg];
                    })()}

                    <View style={[styles.menuSwitchTile, { borderColor: "#00E676", borderWidth: 1.5 }, isLandscape && { width: '48.8%', minHeight: 46, paddingVertical: 6, paddingHorizontal: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, showPublicCircuits && styles.menuSwitchTileActive]}>
                      <View style={[styles.menuSwitchTileTop, { flex: 1 }]}>
                        <Ionicons name="flag-outline" size={20} color="#00E676" />
                        <Text style={[styles.menuSwitchTileText, { flexShrink: 1 }]} numberOfLines={2}>{t.showPublicCircuits}</Text>
                      </View>
                      <Switch accessibilityLabel={t.showPublicCircuits} trackColor={{ false: '#252C3A', true: '#00C853' }} thumbColor={showPublicCircuits ? '#FFFFFF' : '#8A94A6'} value={showPublicCircuits} onValueChange={setShowPublicCircuits} />
                    </View>

                    <View style={[styles.menuSwitchTile, { borderColor: "#00E676", borderWidth: 1.5 }, isLandscape && { width: '48.8%', minHeight: 46, paddingVertical: 6, paddingHorizontal: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, showPublicSegments && styles.menuSwitchTileActive]}>
                      <View style={[styles.menuSwitchTileTop, { flex: 1 }]}>
                        <Ionicons name="git-commit-outline" size={20} color="#00E676" />
                        <Text style={[styles.menuSwitchTileText, { flexShrink: 1 }]} numberOfLines={2}>{t.showPublicSegments}</Text>
                      </View>
                      <Switch accessibilityLabel={t.showPublicSegments} trackColor={{ false: '#252C3A', true: '#00C853' }} thumbColor={showPublicSegments ? '#FFFFFF' : '#8A94A6'} value={showPublicSegments} onValueChange={setShowPublicSegments} />
                    </View>

                    <View style={[styles.menuSwitchTile, { borderColor: "#00E676", borderWidth: 1.5 }, isLandscape && { width: '48.8%', minHeight: 46, paddingVertical: 6, paddingHorizontal: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, obdPanelEnabled && styles.menuSwitchTileActive]}>
                      <View style={[styles.menuSwitchTileTop, { flex: 1 }]}>
                        <Ionicons name="hardware-chip-outline" size={20} color="#00E676" />
                        <Text style={[styles.menuSwitchTileText, { flexShrink: 1 }]} numberOfLines={2}>
                          {languageCode === 'es' ? 'Telemetría OBD2' : languageCode === 'en' ? 'OBD2 Telemetry' : languageCode === 'fr' ? 'Télémétrie OBD2' : languageCode === 'de' ? 'OBD2 Telemetrie' : 'Telemetria OBD2'}
                        </Text>
                      </View>
                      <Switch trackColor={{ false: '#252C3A', true: '#00C853' }} thumbColor={obdPanelEnabled ? '#FFFFFF' : '#8A94A6'} value={obdPanelEnabled} onValueChange={handleToggleObdPanel} />
                    </View>

                    <View style={[styles.menuSwitchTile, { borderColor: "#00E676", borderWidth: 1.5 }, isLandscape && { width: '48.8%', minHeight: 46, paddingVertical: 6, paddingHorizontal: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, telemetrySensorsEnabled && styles.menuSwitchTileActive]}>
                      <View style={[styles.menuSwitchTileTop, { flex: 1 }]}>
                        <Ionicons name="speedometer-outline" size={20} color="#00E676" />
                        <Text style={[styles.menuSwitchTileText, { flexShrink: 1 }]} numberOfLines={2}>
                          {languageCode === 'es' ? 'Fuerzas G / Inclinación' : languageCode === 'en' ? 'G-Forces / Lean Angle' : languageCode === 'fr' ? 'Forces G / Inclinaison' : languageCode === 'de' ? 'G-Kräfte / Schräglage' : 'Forces G / Inclinació'}
                        </Text>
                      </View>
                      <Switch trackColor={{ false: '#252C3A', true: '#00C853' }} thumbColor={telemetrySensorsEnabled ? '#FFFFFF' : '#8A94A6'} value={telemetrySensorsEnabled} onValueChange={handleToggleTelemetrySensors} />
                    </View>

                    <TouchableOpacity onPress={() => setObdConfigVisible(true)} style={[styles.menuSwitchTile, { borderColor: "#00E676", borderWidth: 1.5, backgroundColor: '#151921' }, isLandscape && { width: '48.8%', minHeight: 46, paddingVertical: 6, paddingHorizontal: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
                      <View style={[styles.menuSwitchTileTop, { flex: 1 }]}>
                        <Ionicons name="options-outline" size={20} color="#00E676" />
                        <Text style={[styles.menuSwitchTileText, { flexShrink: 1, color: '#00E676' }]} numberOfLines={2}>
                          {languageCode === 'es' ? 'Elegir telemetría OBD2' : languageCode === 'en' ? 'Choose OBD2 telemetry' : languageCode === 'fr' ? 'Choisir télémétrie OBD2' : languageCode === 'de' ? 'OBD2-Werte wählen' : 'Triar telemetria OBD2'}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#00E676" />
                    </TouchableOpacity>
                  </View>
                </View>
              ) : subSeccio === 'historialCircuits' ? (
                <View>{circuitHistoryContent}</View>
              ) : subSeccio === 'rankingsCircuits' ? (
                <RanquingsCircuitsComponent
                t={t}
                savedCircuits={savedCircuits}
                communityCircuits={communityCircuits}
                globalLapRecords={globalLapRecords}
                circuitReviews={circuitReviews}
                currentUid={currentUserUidRef.current}
                riderProfile={{ name: driverName, motorcycle: (vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0])?.name || "" }}
                onNavigateToCircuit={(c) => { setCircuitHubVisible(false); handleSelectCircuit({ name: c.rawName || c.nom, latitude: c.latitude, longitude: c.longitude }); }}
                onRunCircuitLapTimer={(c) => setPendingSetupCircuit(c)}
                onSelectSavedCircuit={handleShowSavedCircuit}
                onDeleteSavedCircuit={handleDeleteSavedCircuit}
              />
              ) : subSeccio === 'rutes' ? (
                <View style={{ paddingBottom: 20 }}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 12, paddingVertical: 11, marginBottom: 14 }}
                    onPress={async () => {
                      try {
                        const parsed = await pickAndParseGpxFile();
                        if (!parsed) return;
                        const destPt = parsed.coordinates[parsed.coordinates.length - 1];
                        setMenuVisible(false);
                        setMapMode('route');
                        setRouteNodes([]);
                        setDestination(destPt);
                        setDestinationLabel(parsed.name);
                        setRouteCoordinates(parsed.coordinates);
                        mapRef.current?.fitToCoordinates?.(parsed.coordinates, { edgePadding: { top: 90, right: 50, bottom: 130, left: 50 }, animated: true });
                      } catch {
                        Alert.alert('GPX', languageCode === 'es' ? 'No se pudo leer el archivo GPX.' : 'No s’ha pogut llegir l’arxiu GPX.');
                      }
                    }}
                  >
                    <Ionicons name="folder-open-outline" size={20} color="#00E676" />
                    <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 13 }}>
                      {languageCode === 'es' ? 'Importar archivo GPX' : languageCode === 'en' ? 'Import GPX file' : languageCode === 'fr' ? 'Importer fichier GPX' : languageCode === 'de' ? 'GPX-Datei importieren' : 'Importar fitxer GPX'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.formLabel}>{t.routeHistoryTitle}</Text>
                  <Text style={[styles.footerText, { textAlign: 'left', marginBottom: 15 }]}>
                    {t.routeHistoryDescription}
                  </Text>
                  {routeHistoryStatus === 'loading' ? (
                    <Text style={styles.instructionsText}>{t.routeHistoryLoading}</Text>
                  ) : routeHistoryStatus === 'error' ? (
                    <Text style={styles.instructionsText}>{t.routeHistoryError}</Text>
                  ) : savedRoutes.length === 0 ? (
                    <>
                      <Text style={styles.instructionsText}>{t.noRouteHistory}</Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.menuOptionItem}
                        onPress={() => Alert.alert(t.routeHistoryExample, t.routeHistoryExampleNotice)}
                      >
                        <Ionicons name="navigate-circle-outline" size={24} color="#00E676" style={styles.optionIcon} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.menuOptionText}>{t.routeHistoryExample}</Text>
                          <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>
                            {t.routeHistoryExampleDescription}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <TextInput
                        placeholder={languageCode === 'es' ? 'Buscar rutas...' : 'Cercar rutes...'}
                        placeholderTextColor="#8A94A6"
                        value={routeSearchText}
                        onChangeText={setRouteSearchText}
                        style={{
                          backgroundColor: '#0B0D10',
                          borderWidth: 1,
                          borderColor: '#252C3A',
                          borderRadius: 10,
                          color: '#FFFFFF',
                          paddingHorizontal: 12,
                          paddingVertical: 10,
                          fontSize: 14,
                          marginBottom: 14,
                        }}
                      />
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{savedRoutes.filter((route) => matchesRoute(route, routeSearchText)).map((route) => (
                      <View key={String(route.id)} style={{ width: isLandscape ? '48.8%' : '100%', backgroundColor: '#151921', borderRadius: 14, borderWidth: 1, borderColor: '#252C3A', padding: 10, marginBottom: 12 }}>
                        <View style={[styles.menuOptionItem, { flexDirection: 'row', alignItems: 'center', marginBottom: 0, borderWidth: 0, paddingHorizontal: 4 }]}>
                          <TouchableOpacity
                            accessibilityRole="button"
                            style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                            onPress={() => handleSelectSavedRoute(route)}
                          >
                            <Ionicons name="navigate-circle-outline" size={24} color="#00E676" style={styles.optionIcon} />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.menuOptionText}>{route.name}</Text>
                              {route.description ? (
                                <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>
                                  {route.description}
                                </Text>
                              ) : null}
                            </View>
                          </TouchableOpacity>
                          <TouchableOpacity
                            accessibilityRole="button"
                            style={{ paddingLeft: 10, paddingVertical: 6 }}
                            onPress={() => setRouteNameDialog({
                              title: languageCode === 'es' ? 'Renombrar ruta' : 'Canviar nom de la ruta',
                              value: route.name || '',
                              onSave: (chosen) => void handleRenameSavedRoute(route.id, chosen),
                            })}
                          >
                            <Ionicons name="pencil-outline" size={20} color="#00E676" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            accessibilityRole="button"
                            style={{ paddingLeft: 10, paddingVertical: 6 }}
                            onPress={() => handleDeleteSavedRoute(route.id, route.name)}
                          >
                            <Ionicons name="trash-outline" size={20} color="#FF5252" />
                          </TouchableOpacity>
                        </View>
                        {validCommunityRoute(route) && (
                          <TouchableOpacity
                            accessibilityRole="button"
                            style={styles.routePublishButton}
                            disabled={publishingRoute}
                            accessibilityState={{ disabled: publishingRoute }}
                            onPress={() => publishSavedRoute(route)}
                          >
                            <Text style={styles.routePublishText}>{recordingText.publish}</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}</View>
                    </>
                  )}
                </View>
                           ) : subSeccio === 'compartir' ? (
                <View style={{ paddingBottom: 20 }}>
                  <Text style={styles.menuSectionHeader}>{t.shareCurrentRoute}</Text>
                  <View style={styles.cockpitCard}>
                    <Text style={{ color: '#E2E8F0', fontSize: 13, lineHeight: 19, marginBottom: 8 }}>
                      {t.groupRoutesDescription}
                    </Text>
                    <Text style={{ color: '#8A94A6', fontSize: 11, marginBottom: 12 }}>
                      {t.groupRoutesUnavailable}
                    </Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.cockpitOutlineBtn}
                      onPress={handleShareRoute}
                    >
                      <Ionicons name="share-social-outline" size={20} color="#00E676" />
                      <Text style={styles.cockpitOutlineBtnText}>{t.createRouteGroup}</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.menuSectionHeader}>{t.joinExistingRoute}</Text>
                  <View style={styles.cockpitCard}>
                    <TextInput
                      accessibilityLabel={t.groupCodePlaceholder}
                      style={[styles.cockpitInput, { marginBottom: 10 }]}
                      value={groupCode}
                      onChangeText={setGroupCode}
                      placeholder={t.groupCodePlaceholder}
                      placeholderTextColor="#64748B"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.cockpitOutlineBtn}
                      onPress={handleJoinRouteGroup}
                    >
                      <Ionicons name="log-in-outline" size={22} color="#00E676" />
                      <Text style={styles.cockpitOutlineBtnText}>{t.joinRouteGroup}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={{ paddingBottom: 20 }}>
                  {!profileReady && (
                    <Text style={styles.profileLoadingText}>{t.loadingProfile}</Text>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: isLandscape ? 6 : 12, marginBottom: isLandscape ? 10 : 14 }}>
                    <View style={{ alignItems: 'center' }}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={handlePickProfileAvatar}
                        disabled={avatarUploading}
                        style={{ width: isLandscape ? 58 : 74, height: isLandscape ? 58 : 74, borderRadius: isLandscape ? 29 : 37, backgroundColor: '#151921', borderWidth: 2, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
                      >
                        {driverAvatarUrl ? (
                          <Image source={{ uri: driverAvatarUrl }} style={{ width: isLandscape ? 58 : 74, height: isLandscape ? 58 : 74 }} />
                        ) : (
                          <Ionicons name="person" size={isLandscape ? 28 : 36} color="#00E676" />
                        )}
                        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(11,13,16,0.78)', paddingVertical: 2, alignItems: 'center' }}>
                          <Ionicons name="camera" size={12} color="#00E676" />
                        </View>
                      </TouchableOpacity>
                      {avatarUploading && <Text style={{ color: '#00E676', fontSize: 10, fontWeight: '700', marginTop: 3 }}>{languageCode === 'es' ? 'Subiendo...' : 'Pujant...'}</Text>}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.menuSectionHeader, { marginTop: 0, marginBottom: 4 }]}>{t.driverName}</Text>
                      <View style={[styles.cockpitCard, { marginBottom: 0 }]}>
                        <TextInput
                          accessibilityLabel={t.driverName}
                          style={styles.cockpitInput}
                          editable={profileReady}
                          value={driverName}
                          onChangeText={setDriverName}
                          onBlur={persistProfileNow}
                          autoCorrect={false}
                          spellCheck={false}
                          placeholder={t.driverName}
                          placeholderTextColor="#64748B"
                          autoCapitalize="words"
                        />
                      </View>
                    </View>
                  </View>

                  <Text style={styles.menuSectionHeader}>
                    {{ca:'GARATGE',es:'GARAJE',en:'GARAGE',fr:'GARAGE',de:'GARAGE'}[languageCode] || 'GARAGE'} · {t.vehicles} ({vehicles.length})
                  </Text>
                  {profileReady && vehicles.length === 0 && (
                    <Text style={styles.emptyVehiclesText}>{t.noVehicles}</Text>
                  )}
                  <View style={isLandscape ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 10 } : { gap: 10, marginBottom: 12 }}>
                  {vehicles.map((v, index) => {
                    const isSelected = selectedVehicleId === v.id;
                    const thumb = v.coverPhoto || (Array.isArray(v.photos) ? v.photos[0] : "");
                    const primaryLabel = (v.alias || "").trim() || (v.name || "").trim() || `${t.vehicle} ${index + 1}`;
                    const secondaryLabel = (v.alias || "").trim() ? [v.name, v.specs].filter(Boolean).join(" · ") : (v.specs || "");
                    return (
                      <View key={v.id} style={[{ flexDirection: "row", alignItems: "center", backgroundColor: "#151921", borderRadius: 14, borderWidth: isSelected ? 1.5 : 1, borderColor: isSelected ? "#00E676" : "#252C3A", padding: 10, gap: 12 }, isLandscape && { width: "49%", marginBottom: 4 }]}>
                        <TouchableOpacity activeOpacity={0.85} disabled={!profileReady} onPress={() => setVehicleFormModal({ isNew: false, visibleOnWall: true, alias: "", specs: "", mods: "", photos: [], coverPhoto: "", ...v })} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}>
                          <View style={{ width: 64, height: 64, borderRadius: 12, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
                            {thumb ? <Image source={{ uri: thumb }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /> : <MaterialCommunityIcons name={v.type === "moto" ? "motorbike" : "car-outline"} size={30} color="#00E676" />}
                            <View style={{ position: "absolute", bottom: 2, right: 2, backgroundColor: "rgba(11,13,16,0.85)", borderRadius: 6, padding: 2 }}><MaterialCommunityIcons name={v.type === "moto" ? "motorbike" : "car-outline"} size={12} color="#00E676" /></View>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <Text style={{ color: "#FFFFFF", fontSize: 15.5, fontWeight: "900", flexShrink: 1 }} numberOfLines={1}>{primaryLabel}</Text>
                              {v.visibleOnWall === false && <Ionicons name="eye-off-outline" size={14} color="#8A94A6" />}
                            </View>
                            {!!secondaryLabel && <Text style={{ color: "#94A3B8", fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{secondaryLabel}</Text>}
                            <Text style={{ color: "#00E676", fontSize: 11, fontWeight: "700", marginTop: 4 }}>✏️ Fitxa, fotos i millores</Text>
                          </View>
                        </TouchableOpacity>
                        <Switch disabled={!profileReady} value={isSelected} onValueChange={(val) => { if (val) setSelectedVehicleId(v.id); }} trackColor={{ false: "#252C3A", true: "rgba(0,230,118,0.45)" }} thumbColor={isSelected ? "#00E676" : "#8A94A6"} />
                      </View>
                    );
                  })}
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={!profileReady}
                    accessibilityState={{ disabled: !profileReady }}
                    style={styles.cockpitOutlineBtn}
                    onPress={handleAddVehicle}
                  >
                    <Ionicons name="add-circle-outline" size={20} color="#00E676" />
                    <Text style={styles.cockpitOutlineBtnText}>{t.addVehicle}</Text>
                  </TouchableOpacity>


                </View>
              )}

            </ScrollView>
            )}

            <View style={styles.menuFooter}>
              <Text style={styles.footerText}>RoadCrew v2026.1</Text>
            </View>
          </View>
        </View>
      </Modal>
        </>
      )}
      {intercomStarted && (
        <>
          {!intercomVisible && !circuitScreenVisible && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Intercom"
              style={styles.intercomReopen}
              onPress={() => setIntercomVisible(true)}
            >
              <Ionicons name="mic-outline" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          <View
            style={[styles.intercomOverlay, !intercomVisible && styles.intercomHidden]}
            accessibilityElementsHidden={!intercomVisible}
            importantForAccessibility={intercomVisible ? 'auto' : 'no-hide-descendants'}
          >
            <IntercomScreen
              ref={intercomRef}
              language={languageCode}
              driverName={driverName.trim() || 'Rider'}
              onControlChange={setIntercomControl}
              onClose={() => setIntercomVisible(false)}
            />
          </View>
        </>
      )}
      <Modal visible={addMotorPoiVisible} transparent animationType="fade" onRequestClose={() => setAddMotorPoiVisible(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", padding: 18 }}>
          <View style={{ backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#FFD600", borderRadius: 16, padding: 16, gap: 10 }}>
            <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "900" }}>
              {languageCode === "es" ? "🏁 Nuevo lugar de interés del motor" : "🏁 Nou lloc d’interès del motor"}
            </Text>
            <TextInput style={{ backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", borderRadius: 10, padding: 10, color: "#FFFFFF" }} placeholder={languageCode === "es" ? "Nombre (ej: Mirador, Museo, Puerto...)" : "Nom (ex: Mirador, Museu, Port...)"} placeholderTextColor="#8A94A6" value={newPoiName} onChangeText={setNewPoiName} />
            <View style={{ flexDirection: "row", gap: 6 }}>
              {["Port històric", "Museu", "Circuit", "Mirador"].map((tp) => (
                <TouchableOpacity key={tp} style={{ flex: 1, backgroundColor: newPoiType === tp ? "#FFD600" : "#0B0D10", borderRadius: 8, paddingVertical: 7, alignItems: "center" }} onPress={() => setNewPoiType(tp)}>
                  <Text style={{ color: newPoiType === tp ? "#0B0D10" : "#FFFFFF", fontWeight: "800", fontSize: 11 }}>{tp}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={{ backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", borderRadius: 10, padding: 10, color: "#FFFFFF", minHeight: 64, textAlignVertical: "top" }} multiline placeholder={languageCode === "es" ? "Descripción breve..." : "Descripció breu..."} placeholderTextColor="#8A94A6" value={newPoiDesc} onChangeText={setNewPoiDesc} />
            <Text style={{ color: "#FFD600", fontSize: 11, fontWeight: "700" }}>
              {languageCode === "es" ? "📍 Se guardará usando la ubicación GPS actual del móvil." : "📍 Es desarà fent servir la ubicació GPS actual del mòbil."}
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#8A94A6", borderRadius: 10, paddingVertical: 10, alignItems: "center" }} onPress={() => setAddMotorPoiVisible(false)}>
                <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={savingPoi}
                style={{ flex: 1, backgroundColor: "#00E676", borderRadius: 10, paddingVertical: 10, alignItems: "center" }}
                onPress={async () => {
                  const pt = userLocation || location;
                  if (!newPoiName.trim() || !pt) return;
                  setSavingPoi(true);
                  try {
                    await createMotorPoi({ name: newPoiName.trim(), type: newPoiType, description: newPoiDesc, latitude: pt.latitude, longitude: pt.longitude, authorName: driverName.trim() || "Rider" });
                    setNewPoiName(""); setNewPoiDesc(""); setAddMotorPoiVisible(false);
                  } finally { setSavingPoi(false); }
                }}
              >
                <Text style={{ color: "#0B0D10", fontWeight: "900" }}>{savingPoi ? "..." : (languageCode === "es" ? "Guardar" : "Desar")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <TrackSetupModal visible={Boolean(pendingSetupCircuit)} vehicle={vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0]} circuitName={pendingSetupCircuit?.rawName || pendingSetupCircuit?.nom || pendingSetupCircuit?.name} weatherTempC={mapWeather?.temperatureC ?? null} languageCode={languageCode} onSkip={() => pendingSetupCircuit && launchCircuitLapTimer(pendingSetupCircuit, null)} onConfirm={(data) => pendingSetupCircuit && launchCircuitLapTimer(pendingSetupCircuit, data)} />
      <ObdConfigModal visible={obdConfigVisible} onClose={() => setObdConfigVisible(false)} languageCode={languageCode} selectedMetrics={obdSelectedMetrics} onChangeMetrics={setObdSelectedMetrics} obdUnits={obdUnits} onChangeUnits={setObdUnits} />
      <PocketModeOverlay selectorVisible={mapPocketSelector} onCloseSelector={() => setMapPocketSelector(false)} languageCode={languageCode} onSelectMode={(m) => { setMapPocketSelector(false); setPocketOnRouteStart(m); if (mapMode === 'route') setMapPocketMode(m); else setRouteMenuVisible(true); }} />
      <PocketLockShield mode={mapPocketMode} languageCode={languageCode} onUnlock={() => setMapPocketMode(null)} />
      <RouteSummaryModal route={postRouteSummary} languageCode={languageCode} onClose={() => setPostRouteSummary(null)} />
      <MotorAgendaModal
        visible={motorAgendaVisible}
        onClose={() => setMotorAgendaVisible(false)}
        languageCode={languageCode}
        motorEvents={motorEvents}
        refPt={userLocation || location}
        onNavigateToPoint={(coord, label) => {
          setMenuVisible(false);
          setDestination(coord);
          setDestinationLabel(label);
          recalculateRouteNodes(coord, []);
        }}
        onCreateEvent={(ev) => createMotorEvent({ ...ev, authorName: driverName.trim() || "Rider" })}
      />
      <Modal visible={vehicleFormModal !== null} animationType="slide" onRequestClose={() => setVehicleFormModal(null)}>
        {vehicleFormModal && (
          <View style={{ flex: 1, backgroundColor: "#0B0D10", paddingTop: 44, paddingHorizontal: 16, paddingBottom: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <TouchableOpacity onPress={() => setVehicleFormModal(null)} style={{ padding: 4 }}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity>
              <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "900" }}>{vehicleFormModal.isNew ? "Nou vehicle" : "Fitxa del vehicle"}</Text>
              {!vehicleFormModal.isNew ? (
                <TouchableOpacity onPress={() => Alert.alert(t.removeVehicle, t.removeVehicleConfirm, [{ text: t.cancel, style: "cancel" }, { text: t.removeVehicle, style: "destructive", onPress: () => { handleRemoveVehicle(vehicleFormModal.id); setVehicleFormModal(null); } }])} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#151921", borderWidth: 1, borderColor: "#FF5252", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="trash-outline" size={18} color="#FF5252" />
                </TouchableOpacity>
              ) : <View style={{ width: 34 }} />}
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32, gap: 10 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: "row", gap: 8 }}>
                {[{ k: "moto", ic: "motorbike", l: t.motorcycle }, { k: "cotxe", ic: "car-outline", l: t.car }].map((tp) => {
                  const act = vehicleFormModal.type === tp.k;
                  return (
                    <TouchableOpacity key={tp.k} onPress={() => setVehicleFormModal((prev) => ({ ...prev, type: tp.k }))} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, borderRadius: 12, backgroundColor: act ? "#00E676" : "#151921", borderWidth: 1, borderColor: act ? "#00E676" : "#252C3A" }}>
                      <MaterialCommunityIcons name={tp.ic} size={20} color={act ? "#0B0D10" : "#00E676"} />
                      <Text style={{ color: act ? "#0B0D10" : "#FFFFFF", fontWeight: "900", fontSize: 13 }}>{tp.l}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <TextInput style={styles.cockpitInput} value={vehicleFormModal.name} onChangeText={(name) => setVehicleFormModal((p) => ({ ...p, name }))} placeholder="Marca, model i versió (ex: Yamaha MT-09 SP)" placeholderTextColor="#64748B" />
              <TextInput style={styles.cockpitInput} value={vehicleFormModal.alias} onChangeText={(alias) => setVehicleFormModal((p) => ({ ...p, alias }))} placeholder="Àlies / Nom propi (opcional, ex: La Bèstia)" placeholderTextColor="#64748B" />
              <TextInput style={styles.cockpitInput} value={vehicleFormModal.specs} onChangeText={(specs) => setVehicleFormModal((p) => ({ ...p, specs }))} placeholder="Cilindrada, potència i any (ex: 890cc · 119 CV · 2024)" placeholderTextColor="#64748B" />
              <TextInput style={[styles.cockpitInput, { minHeight: 86, height: "auto", paddingVertical: 10, textAlignVertical: "top" }]} multiline value={vehicleFormModal.mods} onChangeText={(mods) => setVehicleFormModal((p) => ({ ...p, mods }))} placeholder="🔧 Modificacions i preparacions (escapament, suspensions, frens, electrònica...)" placeholderTextColor="#64748B" />
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#151921", borderRadius: 12, borderWidth: 1, borderColor: "#252C3A", paddingHorizontal: 14, paddingVertical: 10 }}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13.5 }}>Mostrar al perfil públic del Mur</Text>
                  <Text style={{ color: "#8A94A6", fontSize: 11.5, marginTop: 2 }}>Permet que altres pilots vegin fotos i millores</Text>
                </View>
                <Switch value={vehicleFormModal.visibleOnWall !== false} onValueChange={(val) => setVehicleFormModal((p) => ({ ...p, visibleOnWall: val }))} trackColor={{ false: "#252C3A", true: "rgba(0,230,118,0.45)" }} thumbColor={vehicleFormModal.visibleOnWall !== false ? "#00E676" : "#8A94A6"} />
              </View>
              <Text style={{ color: "#00E676", fontSize: 12, fontWeight: "900", marginTop: 4 }}>📸 GALERIA (toca una foto per posar-la de perfil)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, alignItems: "center" }}>
                <TouchableOpacity disabled={garageUploading} onPress={async () => { try { const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.82 }); if (res.canceled || !Array.isArray(res.assets)) return; setGarageUploading(true); const urls = []; for (const a of res.assets) { if (!a?.uri) continue; let finalUrl = null; try { finalUrl = await uploadVehiclePhoto(vehicleFormModal.id, a.uri); } catch {} if (!finalUrl && FileSystem.documentDirectory) { try { const dest = `${FileSystem.documentDirectory}garage_${vehicleFormModal.id}_${Date.now()}_${Math.random().toString(36).slice(2,6)}.jpg`; await FileSystem.copyAsync({ from: a.uri, to: dest }); finalUrl = dest; } catch {} } if (finalUrl) urls.push(finalUrl); } if (urls.length > 0) setVehicleFormModal((p) => { if (!p) return p; const next = [...(Array.isArray(p.photos) ? p.photos : []), ...urls]; return { ...p, photos: next, coverPhoto: p.coverPhoto || next[0] || "" }; }); } finally { setGarageUploading(false); } }} style={{ width: 82, height: 82, borderRadius: 12, backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676", borderStyle: "dashed", alignItems: "center", justifyContent: "center", opacity: garageUploading ? 0.5 : 1 }}>
                  <Ionicons name={garageUploading ? "cloud-upload-outline" : "camera-outline"} size={24} color="#00E676" />
                  <Text style={{ color: "#00E676", fontSize: 10, fontWeight: "800", marginTop: 4 }}>{garageUploading ? "Pujant..." : "+ Fotos"}</Text>
                </TouchableOpacity>
                {(Array.isArray(vehicleFormModal.photos) ? vehicleFormModal.photos : []).map((photoUrl, pIdx) => {
                  const isCover = (vehicleFormModal.coverPhoto || vehicleFormModal.photos?.[0]) === photoUrl;
                  return (
                    <TouchableOpacity key={`fm-${pIdx}`} onPress={() => setVehicleFormModal((p) => ({ ...p, coverPhoto: photoUrl }))} style={{ width: 82, height: 82, borderRadius: 12, overflow: "hidden", borderWidth: isCover ? 2 : 1, borderColor: isCover ? "#00E676" : "#252C3A" }}>
                      <Image source={{ uri: photoUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                      <TouchableOpacity onPress={() => setVehicleFormModal((p) => { const next = p.photos.filter((u) => u !== photoUrl); return { ...p, photos: next, coverPhoto: isCover ? (next[0] || "") : p.coverPhoto }; })} style={{ position: "absolute", top: 3, right: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(11,13,16,0.88)", alignItems: "center", justifyContent: "center" }}><Ionicons name="close" size={13} color="#FF5252" /></TouchableOpacity>
                      {isCover && <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,230,118,0.9)", paddingVertical: 2, alignItems: "center" }}><Text style={{ color: "#0B0D10", fontSize: 9, fontWeight: "900" }}>PERFIL</Text></View>}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TouchableOpacity disabled={garageUploading} onPress={() => { const { isNew, ...cleanVehicle } = vehicleFormModal; const nextVehicles = isNew ? [...vehicles, cleanVehicle] : vehicles.map((item) => item.id === cleanVehicle.id ? cleanVehicle : item); const nextSelId = (isNew && !selectedVehicleId) ? cleanVehicle.id : selectedVehicleId; setVehicles(nextVehicles); if (isNew && !selectedVehicleId) setSelectedVehicleId(cleanVehicle.id); setVehicleFormModal(null); AsyncStorage.setItem(DRIVER_PROFILE_STORAGE_KEY, JSON.stringify({ driverName, driverAvatarUrl, vehicles: nextVehicles, selectedVehicleId: nextSelId })).catch(() => {}); const actV = nextVehicles.find((item) => item.id === nextSelId) || nextVehicles[0]; void syncUserGarageToCloud({ name: driverName, vehicle: actV?.name || '', vehicles: nextVehicles, selectedVehicleId: nextSelId }).catch(() => {}); }} style={{ backgroundColor: garageUploading ? "#252C3A" : "#00E676", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 }}>
                <Text style={{ color: garageUploading ? "#8A94A6" : "#0B0D10", fontWeight: "900", fontSize: 14 }}>{garageUploading ? "ESPERA, PUJANT FOTOS..." : "DESAR VEHICLE"}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
      </Modal>
<Modal visible={routeNameDialog !== null} animationType="fade" transparent onRequestClose={() => setRouteNameDialog(null)}>
        <View style={styles.audioModalBackdrop}>
          <View style={[styles.audioSettingsCard, { backgroundColor: '#151921', borderColor: '#00E676', borderWidth: 1.5 }]}>
            <View style={styles.audioSettingsHeader}>
              <Text style={styles.audioSettingsTitle}>{routeNameDialog?.title || (languageCode === 'es' ? 'Nombre de la ruta' : 'Nom de la ruta')}</Text>
              <TouchableOpacity style={styles.audioCloseButton} onPress={() => setRouteNameDialog(null)}>
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.menuInput, { marginBottom: 14 }]}
              value={routeNameDialog?.value ?? ''}
              onChangeText={(txt) => setRouteNameDialog((prev) => (prev ? { ...prev, value: txt } : prev))}
              placeholder={languageCode === 'es' ? 'Introduce un nombre...' : 'Introdueix un nom...'}
              placeholderTextColor="#8A94A6"
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                onPress={() => setRouteNameDialog(null)}
              >
                <Text style={{ color: '#8A94A6', fontWeight: '800', fontSize: 14 }}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}
                onPress={() => {
                  const dlg = routeNameDialog;
                  setRouteNameDialog(null);
                  dlg?.onSave?.(dlg.value);
                }}
              >
                <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 14 }}>
                  {languageCode === 'es' ? 'Guardar ruta' : languageCode === 'en' ? 'Save route' : 'Desar ruta'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <FoodStopModal
        visible={foodModalVisible}
        onClose={() => setFoodModalVisible(false)}
        languageCode={languageCode}
        foodTab={foodTab}
        setFoodTab={setFoodTab}
        foodSearchQuery={foodSearchQuery}
        setFoodSearchQuery={setFoodSearchQuery}
        onSearchOsm={async (km = 15) => { const r = userLocation || location; if (!r) return; setFoodOsmResults(await searchNearbyRestaurantsOSM(r, foodSearchQuery, km)); }}
        bikerSpots={bikerSpots}
        foodOsmResults={foodOsmResults}
        refPt={userLocation || location}
        getDistanceKm={getDistanceKm}
        onRouteToRestaurant={handleRouteToRestaurant}
        selectedFoodSpot={selectedFoodSpot}
        setSelectedFoodSpot={setSelectedFoodSpot}
        newSpotName={newSpotName}
        setNewSpotName={setNewSpotName}
        newSpotRating={newSpotRating}
        setNewSpotRating={setNewSpotRating}
        newSpotComment={newSpotComment}
        setNewSpotComment={setNewSpotComment}
        newSpotPhotoUri={newSpotPhotoUri}
        setNewSpotPhotoUri={setNewSpotPhotoUri}
        shareSpotToWall={shareSpotToWall}
        setShareSpotToWall={setShareSpotToWall}
        savingFoodSpot={savingFoodSpot}
        onSaveAndRateSpot={handleSaveAndRateSpot}
      />
    </View>
  );
}
