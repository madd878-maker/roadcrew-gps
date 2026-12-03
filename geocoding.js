const NOMINATIM_BASE_URL = (process.env.EXPO_PUBLIC_NOMINATIM_URL || 'https://nominatim.openstreetmap.org').replace(/\/+$/, '');
const PHOTON_BASE_URL = 'https://photon.komoot.io/api';
const GEOCODE_TIMEOUT_MS = 8000;
const MIN_INTERVAL_MS = 1100;

let lastRequestAt = 0;

function scoreLocality(r) {
  const urbanTypes = new Set(['city', 'town', 'village', 'hamlet', 'suburb', 'quarter', 'neighbourhood']);
  if (r?.category === 'place' && urbanTypes.has(r?.type) && r?.osm_type === 'node') return 0;
  if (r?.category === 'place' && urbanTypes.has(r?.type)) return 1;
  if (r?.category === 'boundary' && r?.type === 'administrative') return 2;
  return 3;
}

function rankLocalityMatches(results) {
  if (!Array.isArray(results) || results.length === 0) return [];
  const sorted = [...results].sort((a, b) => scoreLocality(a) - scoreLocality(b));
  const unique = [];
  for (const item of sorted) {
    const lat = Number(item?.lat);
    const lon = Number(item?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const isDup = unique.some((u) => Math.abs(u.latitude - lat) < 0.015 && Math.abs(u.longitude - lon) < 0.015);
    if (!isDup) {
      const parts = String(item.display_name || '').split(',');
      unique.push({
        id: String(item.place_id || `${lat}-${lon}`),
        latitude: lat,
        longitude: lon,
        name: String(item.display_name || ''),
        shortName: String(item.name || parts.at(0) || '').trim(),
      });
    }
    if (unique.length >= 12) break;
  }
  return unique;
}

async function searchPhoton(text, near) {
  const params = new URLSearchParams({ q: text, limit: '35' });
  if (near) {
    params.set('lat', String(near.latitude));
    params.set('lon', String(near.longitude));
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const res = await fetch(`${PHOTON_BASE_URL}?${params.toString()}`, { signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    const features = (Array.isArray(data?.features) ? data.features : []).filter((f) => ["place", "boundary"].includes(f?.properties?.osm_key));
    return features.map((f, idx) => {
      const p = f?.properties || {};
      const coords = f?.geometry?.coordinates || [];
      const lon = Number(coords.at(0));
      const lat = Number(coords.at(1));
      const subtitle = [p.county || p.state, p.country].filter(Boolean).join(', ');
      const displayName = [p.name, subtitle].filter(Boolean).join(', ');
      return {
        place_id: p.osm_id ? `ph-${p.osm_type}-${p.osm_id}` : `ph-${idx}-${lat}-${lon}`,
        lat,
        lon,
        name: p.name || '',
        display_name: displayName,
        category: p.osm_key || '',
        type: p.osm_value || '',
        osm_type: p.osm_type === 'N' ? 'node' : p.osm_type,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchPlaces(query, { near, languageCode = 'en' } = {}) {
  const text = query.trim();
  if (!text) return [];

  const photonRaw = await searchPhoton(text, near);
  const rankedPhoton = rankLocalityMatches(photonRaw);
  if (rankedPhoton.length > 0) return rankedPhoton;

  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();

  const params = new URLSearchParams({ q: text, format: 'jsonv2', limit: '35', addressdetails: '0' });
  if (near) {
    const { latitude, longitude } = near;
    params.set('viewbox', `${longitude - 2},${latitude + 2},${longitude + 2},${latitude - 2}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const response = await fetch(`${NOMINATIM_BASE_URL}/search?${params.toString()}`, {
      signal: controller.signal,
      headers: { 'Accept-Language': languageCode, 'User-Agent': 'RoadCrew/1.0 (gps-motero)' },
    });
    if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
    const results = await response.json();
    return rankLocalityMatches(results);
  } catch (error) {
    console.warn('Nominatim: no s’ha pogut geocodificar.', error);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function geocodePlace(query, { near, languageCode = 'en' } = {}) {
  const matches = await searchPlaces(query, { near, languageCode });
  return matches.at(0) || null;
}
