// Nominatim usage policy: max 1 request/second, identify the app, no autocomplete (search on submit only).
// Set EXPO_PUBLIC_NOMINATIM_URL to your own instance for heavy use.
const NOMINATIM_BASE_URL = (process.env.EXPO_PUBLIC_NOMINATIM_URL || 'https://nominatim.openstreetmap.org').replace(/\/+$/, '');
const GEOCODE_TIMEOUT_MS = 8000;
const MIN_INTERVAL_MS = 1100;

let lastRequestAt = 0;

// Returns { latitude, longitude, name } for the best match, or null when nothing is found or the service fails.
export async function geocodePlace(query, { near, languageCode = 'en' } = {}) {
  const text = query.trim();
  if (!text) return null;

  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();

  const params = new URLSearchParams({ q: text, format: 'jsonv2', limit: '1', addressdetails: '0' });
  if (near) {
    // Bias (not restrict) results toward the rider's surroundings (~±2°).
    const { latitude, longitude } = near;
    params.set('viewbox', `${longitude - 2},${latitude + 2},${longitude + 2},${latitude - 2}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const response = await fetch(`${NOMINATIM_BASE_URL}/search?${params}`, {
      signal: controller.signal,
      headers: { 'Accept-Language': languageCode, 'User-Agent': 'RoadCrew/1.0 (gps-motero)' },
    });
    if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
    const [match] = await response.json();
    const latitude = Number(match?.lat);
    const longitude = Number(match?.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    return { latitude, longitude, name: match.display_name };
  } catch (error) {
    console.warn('Nominatim: no s’ha pogut geocodificar.', error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
