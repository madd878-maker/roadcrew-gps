import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@roadcrew/community-routes-local-v1';
const RATINGS_KEY = '@roadcrew/community-route-ratings-local-v1';
const COMMENTS_KEY = '@roadcrew/community-route-comments-local-v1';
let pendingComments = Promise.resolve();

function enqueueComments(operation) {
  const result = pendingComments.then(operation);
  pendingComments = result.then(() => undefined, () => undefined);
  return result;
}

export function validCoordinate(point) {
  return point && Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90
    && Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

export function validRoute(route) {
  return route && ['string', 'number'].includes(typeof route.id)
    && (typeof route.id !== 'number' || Number.isFinite(route.id))
    && String(route.id).trim() !== '' && typeof route.name === 'string' && route.name.trim()
    && Array.isArray(route.coordinates) && route.coordinates.length >= 2
    && route.coordinates.every(validCoordinate);
}

export function distanceKm(a, b) {
  const radians = (value) => value * Math.PI / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function summarizeRoute(route) {
  if (!validRoute(route)) throw new Error('Invalid route geometry');
  const points = route.coordinates;
  const start = points[0];
  const end = points[points.length - 1];
  let farthestIndex = 0;
  let farthestDistance = -1;
  let distance = 0;
  points.forEach((point, index) => {
    const fromStart = distanceKm(start, point);
    if (fromStart > farthestDistance) {
      farthestIndex = index;
      farthestDistance = fromStart;
    }
    if (index > 0) distance += distanceKm(points[index - 1], point);
  });
  const label = (point) => {
    const named = Array.isArray(route.places) && route.places.find((place) =>
      validCoordinate(place) && typeof place.name === 'string' && place.name.trim()
      && distanceKm(place, point) < 0.001);
    return named ? named.name.trim() : `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
  };
  const circular = distanceKm(start, end) < 1.5;
  const startLabel = label(start);
  return {
    circular,
    itinerary: circular
      ? `${startLabel} ➔ ${label(points[farthestIndex])} ➔ ${startLabel}`
      : `${startLabel} ➔ ${label(end)}`,
    distanceKm: Number.isFinite(route.distanceKm) && route.distanceKm >= 0 ? route.distanceKm : distance,
    durationMinutes: Number.isFinite(route.durationMinutes) && route.durationMinutes >= 0 ? route.durationMinutes : null,
  };
}

export async function buildRecordedRoute({ id, name, coordinates, startedAt, endedAt }, reverseGeocode) {
  const route = { id, name, coordinates: coordinates.map(({ latitude, longitude }) => ({ latitude, longitude })) };
  if (!validRoute(route) || !Number.isFinite(startedAt) || !Number.isFinite(endedAt) || endedAt < startedAt) {
    throw new Error('Invalid recorded route');
  }
  const summary = summarizeRoute(route);
  const start = route.coordinates[0];
  const end = route.coordinates[route.coordinates.length - 1];
  let farthest = start;
  for (const point of route.coordinates) {
    if (distanceKm(start, point) > distanceKm(start, farthest)) farthest = point;
  }
  const points = summary.circular ? [start, farthest, end] : [start, end];
  const places = [];
  const errors = [];
  for (const point of points) {
    if (places.some((place) => place.latitude === point.latitude && place.longitude === point.longitude)) continue;
    try {
      const addresses = await reverseGeocode(point);
      const address = addresses[0];
      const name = address?.city || address?.subregion || address?.district;
      if (!name || !name.trim()) throw new Error('No locality found');
      places.push({ ...point, name: name.trim() });
    } catch (error) {
      errors.push(error);
    }
  }
  return {
    route: { ...route, places, distanceKm: summary.distanceKm, durationMinutes: (endedAt - startedAt) / 60000,
      createdAt: new Date(startedAt).toISOString() },
    errors,
  };
}

export function matchesRoute(route, query) {
  const normalize = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
  const places = Array.isArray(route.places) ? route.places : [];
  const terms = [route.name, route.description, route.zone, ...places.map((place) => place?.name)]
    .filter((value) => typeof value === 'string');
  return normalize(terms.join(' ')).includes(normalize(query.trim()));
}

export async function readCommunityRoutes() {
  const value = await AsyncStorage.getItem(STORAGE_KEY);
  const routes = value === null ? [] : JSON.parse(value);
  if (!Array.isArray(routes) || !routes.every(validRoute)
      || new Set(routes.map((route) => String(route.id))).size !== routes.length) {
    throw new Error('Invalid local community routes');
  }
  return routes;
}

export async function publishCommunityRoute(route) {
  if (!validRoute(route)) throw new Error('Route has no valid saved geometry');
  const routes = await readCommunityRoutes();
  const next = [...routes.filter((item) => String(item.id) !== String(route.id)), route];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function readLocalRatings() {
  const value = await AsyncStorage.getItem(RATINGS_KEY);
  const ratings = value === null ? {} : JSON.parse(value);
  if (!ratings || typeof ratings !== 'object' || Array.isArray(ratings)
      || Object.values(ratings).some((rating) => !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    throw new Error('Invalid local route ratings');
  }
  return ratings;
}

function validateComments(comments) {
  if (!Array.isArray(comments)) throw new Error('Invalid local comments');
  const ids = new Set();
  for (const comment of comments) {
    if (!comment || typeof comment.id !== 'string' || !comment.id.trim() || ids.has(comment.id)
        || typeof comment.routeId !== 'string' || !comment.routeId.trim()
        || typeof comment.text !== 'string' || !comment.text.trim() || comment.text.length > 1000
        || !Number.isFinite(comment.createdAt)) {
      throw new Error('Invalid local comments');
    }
    ids.add(comment.id);
  }
  return comments;
}

async function readComments() {
  const value = await AsyncStorage.getItem(COMMENTS_KEY);
  return validateComments(value === null ? [] : JSON.parse(value));
}

export function readLocalComments() {
  return enqueueComments(readComments);
}

export function addLocalComment(routeId, text) {
  return enqueueComments(async () => {
    if (!['string', 'number'].includes(typeof routeId) || !String(routeId).trim()
        || typeof text !== 'string' || !text.trim() || text.trim().length > 1000) {
      throw new Error('Invalid local comment');
    }
    const routes = await readCommunityRoutes();
    if (!routes.some((route) => String(route.id) === String(routeId))) {
      throw new Error('Route not found');
    }
    const comments = await readComments();
    const now = Date.now();
    let suffix = 0;
    while (comments.some((comment) => comment.id === `${now}-${suffix}`)) suffix += 1;
    const updated = [...comments, { id: `${now}-${suffix}`, routeId: String(routeId), text: text.trim(), createdAt: now }];
    await AsyncStorage.setItem(COMMENTS_KEY, JSON.stringify(updated));
    return updated;
  });
}

export function deleteLocalComment(routeId, commentId) {
  return enqueueComments(async () => {
    const comments = await readComments();
    const index = comments.findIndex((comment) => comment.id === commentId && comment.routeId === String(routeId));
    if (index < 0) throw new Error('Comment not found');
    const updated = comments.filter((_, itemIndex) => itemIndex !== index);
    await AsyncStorage.setItem(COMMENTS_KEY, JSON.stringify(updated));
    return updated;
  });
}
