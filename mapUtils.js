import * as Linking from 'expo-linking';

export const APP_LINK_SCHEME = 'roadcrew';
export const SHARED_SEGMENT_LINK_PATH = 'tram';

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
export const SECTION_RADAR_TRIGGER_KM = 0.08;
export const SECTION_RADAR_MAX_DURATION_MS = 30 * 60 * 1000;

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

export function createFuelStop(origin, destination) {
  const distanceKm = getDistanceKm(origin, destination);
  if (distanceKm === 0) return origin;

  const progress = (distanceKm - Math.min(3, distanceKm / 2)) / distanceKm;
  return {
    latitude: origin.latitude + (destination.latitude - origin.latitude) * progress,
    longitude: origin.longitude + (destination.longitude - origin.longitude) * progress,
  };
}

export function createFuelStopAtDistance(origin, destination, distanceKm) {
  const totalDistanceKm = getDistanceKm(origin, destination);
  if (totalDistanceKm === 0) return origin;

  const progress = Math.min(distanceKm, totalDistanceKm) / totalDistanceKm;
  return {
    latitude: origin.latitude + (destination.latitude - origin.latitude) * progress,
    longitude: origin.longitude + (destination.longitude - origin.longitude) * progress,
  };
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
    }
    traversedDistance += distances[index];
  });

  return { distanceMeters: closestDistance, progress: closestProgress };
}

export function normalizeSearchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
