import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';

export const APP_LINK_SCHEME = 'roadcrew';
export const SHARED_SEGMENT_LINK_PATH = 'tram';
export const DRIVER_PROFILE_STORAGE_KEY = '@roadcrew/driver-profile-v1';
export const CIRCUIT_HISTORY_STORAGE_KEY = '@roadcrew/circuit-history-v1';
export const ROUTES_HISTORY_STORAGE_KEY = '@roadcrew/routes-history-v1';
export const TIMED_SEGMENTS_STORAGE_KEY = '@roadcrew/timed-segments-v1';
export const LEGAL_ACCEPTANCE_STORAGE_KEY = '@roadcrew/legal-accepted-v1';
export const LEGACY_STORAGE_KEYS = {
  [DRIVER_PROFILE_STORAGE_KEY]: '@gps-motero/driver-profile-v1',
  [CIRCUIT_HISTORY_STORAGE_KEY]: '@gps-motero/circuit-history-v1',
  [ROUTES_HISTORY_STORAGE_KEY]: '@gps-motero/routes-history-v1',
  [TIMED_SEGMENTS_STORAGE_KEY]: '@gps-motero/timed-segments-v1',
};
export const CIRCUIT_START_RADIUS_METERS = 35;
export const MIN_CIRCUIT_DURATION_MS = 15000;
export const TIMED_SEGMENT_RADIUS_METERS = 45;
export const MIN_TIMED_SEGMENT_DURATION_MS = 5000;
export const CIRCUIT_SPLIT_COUNT = 4;

export const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#202124' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#c4c7c9' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#202124' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#555b61' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#858078' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#292b2d' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#111820' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#272c29' }] },
];
export async function getMigratedStorageItem(key) {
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

export async function readRouteHistory() {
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



export const officialCircuitCountries = [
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

export const initialLocation = { latitude: 41.385, longitude: 2.173 };

export function buildSimulatedRoadLeg(origin, destination, useCurves) {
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
export const SECTION_RADARS = [
  {
    id: 'tram_c17_nord',
    limit: 100,
    road: 'C-17',
    start: { latitude: 41.6521, longitude: 2.2543 },
    end: { latitude: 41.6894, longitude: 2.2612 },
  },
];
export const SECTION_RADAR_MAX_DURATION_MS = 30 * 60 * 1000;

export function getDistanceKm(origin, destination) {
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

export function formatTime(milliseconds) {
  const safeTime = Math.max(0, milliseconds);
  const minutes = Math.floor(safeTime / 60000);
  const seconds = Math.floor((safeTime % 60000) / 1000);
  const centiseconds = Math.floor((safeTime % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

export function isValidCoordinate(point) {
  return (
    Number.isFinite(point?.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}

export function formatWeatherCompact(weatherCode, temperatureC) {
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

export function formatWeatherSummary(weatherCode, temperatureC, lang, t) {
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

export async function fetchCurrentWeatherSnapshot(coords) {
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

export function createTimedSegmentShareUrl(segment) {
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
export function parseSharedTimedSegmentUrl(url) {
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

export function parseGroupInvitationId(value) {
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

export function createTimedSegmentId(existingIds) {
  return Math.max(Date.now(), ...existingIds);
}

export function getClosestPathProgress(point, path) {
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

export function normalizeSearchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export const POINTER_OPTIONS = [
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


export function orderWaypointsNearestChain(origin, waypoints) {
  if (!Array.isArray(waypoints) || waypoints.length <= 1 || !isValidCoordinate(origin)) {
    return Array.isArray(waypoints) ? [...waypoints] : [];
  }
  const remaining = waypoints.map((wp, idx) => ({ wp, idx }));
  const ordered = [];
  let cursor = origin;
  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i].wp;
      if (!isValidCoordinate(candidate)) continue;
      const d = getDistanceKm(cursor, candidate);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    ordered.push(picked.wp);
    cursor = picked.wp;
  }
  return ordered;
}
