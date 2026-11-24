// The public demo server is for light testing only: set EXPO_PUBLIC_OSRM_URL to your own OSRM instance in production.
const OSRM_BASE_URL = (process.env.EXPO_PUBLIC_OSRM_URL || 'https://router.project-osrm.org').replace(/\/+$/, '');
const OSRM_TIMEOUT_MS = 8000;

async function requestRoute(waypoints, { avoidHighways = false, heading = null, signal } = {}) {
  const path = waypoints.map(({ longitude, latitude }) => `${longitude},${latitude}`).join(';');
  const params = new URLSearchParams({ overview: 'full', geometries: 'geojson', steps: 'true' });
  if (avoidHighways) params.set('exclude', 'motorway');
  // The rider's heading stops OSRM from snapping the start to the opposite carriageway (forcing a U-turn loop).
  if (Number.isFinite(heading) && heading >= 0) {
    params.set('bearings', ['' + Math.round(heading) + ',60', ...waypoints.slice(1).map(() => '')].join(';'));
  }

  const response = await fetch(`${OSRM_BASE_URL}/route/v1/driving/${path}?${params}`, { signal });
  if (!response.ok) throw new Error(`OSRM HTTP ${response.status}`);
  const data = await response.json();
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route?.geometry?.coordinates?.length) {
    throw new Error(`OSRM ${data.code ?? 'sense ruta'}`);
  }

  // Drop 'depart' steps and intermediate 'arrive' steps (waypoints such as a fuel stop).
  const steps = route.legs.flatMap((leg, legIndex) =>
    leg.steps
      .filter(({ maneuver }) => maneuver.type !== 'depart' && (maneuver.type !== 'arrive' || legIndex === route.legs.length - 1))
      .map(({ maneuver, name }) => ({
        type: maneuver.type,
        modifier: maneuver.modifier,
        exit: maneuver.exit,
        name: name || '',
        location: { latitude: maneuver.location[1], longitude: maneuver.location[0] },
      })),
  );

  return {
    coordinates: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
    steps,
    distanceMeters: route.distance,
    durationSeconds: route.duration,
  };
}

// Returns { coordinates, steps, distanceMeters, durationSeconds } or null when OSRM is unreachable.
export async function fetchOsrmRoute(waypoints, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  try {
    try {
      return await requestRoute(waypoints, { ...options, signal: controller.signal });
    } catch (error) {
      // Retry without optional constraints (motorway exclude, bearings) that some servers reject or cannot satisfy.
      if (controller.signal.aborted || (!options.avoidHighways && !Number.isFinite(options.heading))) throw error;
      return await requestRoute(waypoints, { signal: controller.signal });
    }
  } catch (error) {
    console.warn('OSRM: no s’ha pogut obtenir la ruta.', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
