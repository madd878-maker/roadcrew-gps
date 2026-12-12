const MAPBOX_TOKEN = (process.env.EXPO_PUBLIC_MAPBOX_TOKEN || '').trim();
const STADIA_KEY = (process.env.EXPO_PUBLIC_STADIA_KEY || '').trim();
const MAPBOX_BASE = ['https:/', 'https://mapbox.com', 'directions', 'v5', 'mapbox', 'driving'].join('/');
const VALHALLA_BASE = (process.env.EXPO_PUBLIC_VALHALLA_URL || (STADIA_KEY ? ['https:/', 'https://stadiamaps.com', 'route', 'v1'].join('/') : ['https:/', 'valhalla1.openstreetmap.de', 'route'].join('/'))).replace(/\/+$/, '');
const OSRM_BASE = (process.env.EXPO_PUBLIC_OSRM_URL || ['https:/', 'router.project-osrm.org'].join('/')).replace(/\/+$/, '');
const ROUTE_TIMEOUT_MS = 14000;

function decodePolyline6(encoded) {
  const coords = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let shift = 0, result = 0, byte;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push({ latitude: lat / 1e6, longitude: lng / 1e6 });
  }
  return coords;
}

function mapValhallaManeuverType(type) {
  if (type === 4 || type === 5 || type === 6) return 'arrive';
  if (type === 26 || type === 27) return 'roundabout';
  if (type === 7 || type === 8) return 'merge';
  if (type === 18 || type === 19 || type === 20 || type === 21) return 'off ramp';
  return 'turn';
}

function mapValhallaModifier(type) {
  if (type === 9 || type === 16 || type === 21) return 'slight right';
  if (type === 10 || type === 18 || type === 20) return 'right';
  if (type === 11) return 'sharp right';
  if (type === 12 || type === 13) return 'uturn';
  if (type === 14) return 'sharp left';
  if (type === 15 || type === 19) return 'left';
  if (type === 17) return 'slight left';
  return 'straight';
}

async function requestMapboxRoute(waypoints, { avoidHighways = false, useHeading = false, heading = null, signal } = {}) {
  if (!MAPBOX_TOKEN) throw new Error('Mapbox token no configurat');
  const limited = waypoints.length > 25 ? [waypoints[0], ...waypoints.slice(1, -1).filter((_, i) => i % Math.ceil((waypoints.length - 2) / 23) === 0), waypoints[waypoints.length - 1]] : waypoints;
  const path = limited.map(({ longitude, latitude }) => `${longitude.toFixed(6)},${latitude.toFixed(6)}`).join(';');
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    geometries: 'geojson',
    overview: 'full',
    steps: 'true',
    banner_instructions: 'false',
  });
  if (avoidHighways) params.set('exclude', 'motorway,toll');
  if (useHeading && Number.isFinite(heading) && heading >= 0 && heading <= 360) {
    params.set('bearings', [`${Math.round(heading) % 360},45`, ...limited.slice(1).map(() => '')].join(';'));
  }
  const response = await fetch(`${MAPBOX_BASE}/${path}?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`Mapbox HTTP ${response.status}`);
  const data = await response.json();
  const route = Array.isArray(data.routes) ? data.routes[0] : null;
  if (data.code !== 'Ok' || !route?.geometry?.coordinates?.length) throw new Error(`Mapbox ${data.code || 'sense ruta'}`);
  const steps = (route.legs || []).flatMap((leg, legIndex) =>
    (leg.steps || [])
      .filter(({ maneuver }) => maneuver && maneuver.type !== 'depart' && (maneuver.type !== 'arrive' || legIndex === route.legs.length - 1))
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

async function requestValhallaRoute(waypoints, { avoidHighways = false, modeCorbes = false, useHeading = false, heading = null, signal } = {}) {
  const locations = waypoints.map((pt, idx) => {
    const loc = {
      lat: pt.latitude,
      lon: pt.longitude,
      type: idx === 0 || idx === waypoints.length - 1 ? 'break' : 'through',
    };
    if (useHeading && idx === 0 && Number.isFinite(heading) && heading >= 0 && heading <= 360) {
      loc.heading = Math.round(heading) % 360;
      loc.heading_tolerance = 50;
    }
    return loc;
  });
  const body = {
    locations,
    costing: modeCorbes ? 'motorcycle' : 'auto',
    costing_options: modeCorbes ? {
      motorcycle: { use_highways: avoidHighways ? 0 : 0.45, use_tolls: avoidHighways ? 0 : 0.5, use_trails: 0, use_hills: 0.95 },
    } : {
      auto: { use_highways: avoidHighways ? 0 : 1.0, use_tolls: avoidHighways ? 0 : 1.0 },
    },
    directions_options: { units: 'kilometers', language: 'ca-ES' },
  };
  const url = STADIA_KEY ? `${VALHALLA_BASE}?api_key=${encodeURIComponent(STADIA_KEY)}` : VALHALLA_BASE;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error(`Valhalla HTTP ${response.status}`);
  const data = await response.json();
  const legs = data?.trip?.legs;
  if (!Array.isArray(legs) || legs.length === 0) throw new Error('Valhalla sense ruta');
  const coordinates = [];
  const steps = [];
  let distanceMeters = 0, durationSeconds = 0;
  legs.forEach((leg, legIndex) => {
    const legCoords = decodePolyline6(leg.shape || '');
    legCoords.forEach((coord, idx) => { if (!(legIndex > 0 && idx === 0)) coordinates.push(coord); });
    distanceMeters += (leg.summary?.length || 0) * 1000;
    durationSeconds += leg.summary?.time || 0;
    (leg.maneuvers || []).forEach((m) => {
      if (m.type === 1 || m.type === 2 || m.type === 3) return;
      if ((m.type === 4 || m.type === 5 || m.type === 6) && legIndex < legs.length - 1) return;
      const point = legCoords[m.begin_shape_index] || legCoords[0];
      if (!point) return;
      steps.push({
        type: mapValhallaManeuverType(m.type),
        modifier: mapValhallaModifier(m.type),
        exit: m.roundabout_exit_count,
        name: Array.isArray(m.street_names) && m.street_names.length > 0 ? m.street_names[0] : '',
        location: point,
      });
    });
  });
  if (coordinates.length < 2) throw new Error('Valhalla geometria insuficient');
  return { coordinates, steps, distanceMeters, durationSeconds };
}

async function requestOsrmFallback(waypoints, { avoidHighways = false, useHeading = false, heading = null, signal } = {}) {
  const path = waypoints.map(({ longitude, latitude }) => `${longitude},${latitude}`).join(';');
  const params = new URLSearchParams({ overview: 'full', geometries: 'geojson', steps: 'true' });
  if (avoidHighways) params.set('exclude', 'motorway');
  if (useHeading && Number.isFinite(heading) && heading >= 0 && heading <= 360) {
    params.set('bearings', [`${Math.round(heading) % 360},45`, ...waypoints.slice(1).map(() => '')].join(';'));
  }
  const response = await fetch(`${OSRM_BASE}/route/v1/driving/${path}?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`OSRM HTTP ${response.status}`);
  const data = await response.json();
  const route = Array.isArray(data.routes) ? data.routes[0] : null;
  if (data.code !== 'Ok' || !route?.geometry?.coordinates?.length) throw new Error('OSRM sense ruta');
  const steps = (route.legs || []).flatMap((leg, legIndex) =>
    (leg.steps || [])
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

export async function fetchOsrmRoute(waypoints, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ROUTE_TIMEOUT_MS);
  const preferCurvy = Boolean(options.modeCorbes);
  const engines = preferCurvy
    ? [() => requestValhallaRoute(waypoints, { ...options, signal: controller.signal }), () => requestMapboxRoute(waypoints, { ...options, signal: controller.signal }), () => requestOsrmFallback(waypoints, { ...options, signal: controller.signal })]
    : [() => requestMapboxRoute(waypoints, { ...options, signal: controller.signal }), () => requestValhallaRoute(waypoints, { ...options, signal: controller.signal }), () => requestOsrmFallback(waypoints, { ...options, signal: controller.signal })];
  try {
    for (const runEngine of engines) {
      try {
        return await runEngine();
      } catch (err) {
        if (controller.signal.aborted) throw err;
        console.warn('Salt de motor de ruta:', err?.message || err);
      }
    }
    return null;
  } catch (error) {
    console.warn('Cap motor de ruta disponible:', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
