import { SPAIN_RADARS } from './radarsDatabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const STORAGE_KEY_RADARS = '@gps-motero/user-zone-radars-v1';
const STORAGE_KEY_ZONES = '@gps-motero/user-radar-zones-v1';

export async function loadLocalZoneRadars() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_RADARS);
    const parsed = raw ? JSON.parse(raw) : [];
    const extra = Array.isArray(parsed) ? parsed : [];
    return [...SPAIN_RADARS, ...extra];
  } catch {
    return [];
  }
}

export async function clearLocalZoneRadars() {
  await AsyncStorage.removeItem(STORAGE_KEY_RADARS);
  await AsyncStorage.removeItem(STORAGE_KEY_ZONES);
}

export async function hasDownloadedZoneNear(center, radiusKm = 55) {
  if (!center || !Number.isFinite(center.latitude) || !Number.isFinite(center.longitude)) return true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_ZONES);
    const zones = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(zones)) return false;
    return zones.some((z) => {
      const dLat = (z.latitude - center.latitude) * 111;
      const dLon = (z.longitude - center.longitude) * 85;
      return Math.hypot(dLat, dLon) <= radiusKm;
    });
  } catch {
    return false;
  }
}

export async function fetchOsmSectionRadars(center = { latitude: 41.65, longitude: 2.25 }) {
  const lat = Number(center?.latitude) || 41.65;
  const lon = Number(center?.longitude) || 2.25;
  const dLat = 0.55;
  const dLon = 0.70;
  const bbox = `${(lat - dLat).toFixed(4)},${(lon - dLon).toFixed(4)},${(lat + dLat).toFixed(4)},${(lon + dLon).toFixed(4)}`;
  const query = `[out:json][timeout:14];(relation["enforcement"="average_speed"](${bbox});node["highway"="speed_camera"](${bbox}););out body;>;out skel qt;`;
  const endpoints = [
    ['https:/', 'maps.mail.ru', 'osm', 'tools', 'overpass', 'api', 'interpreter'].join('/'),
    ['https:/', 'overpass.kumi.systems', 'api', 'interpreter'].join('/'),
    ['https:/', 'overpass-api.de', 'api', 'interpreter'].join('/'),
  ];

  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch(`${url}?data=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'RoadCrew/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const elements = Array.isArray(data?.elements) ? data.elements : [];
      const nodes = new Map();
      const sectionNodeIds = new Set();
      for (const el of elements) {
        if (el.type === 'node' && Number.isFinite(el.lat) && Number.isFinite(el.lon)) {
          nodes.set(el.id, { latitude: el.lat, longitude: el.lon });
        }
      }
      const parsed = [];
      for (const el of elements) {
        if (el.type !== 'relation' || !Array.isArray(el.members)) continue;
        const fromMember = el.members.find((m) => m.type === 'node' && m.role === 'from');
        const toMember = el.members.find((m) => m.type === 'node' && m.role === 'to');
        if (fromMember) sectionNodeIds.add(fromMember.ref);
        if (toMember) sectionNodeIds.add(toMember.ref);
        const start = fromMember ? nodes.get(fromMember.ref) : null;
        const end = toMember ? nodes.get(toMember.ref) : null;
        if (!start || !end) continue;
        const tags = el.tags || {};
        const rawSpeed = parseInt(String(tags.maxspeed || '').replace(/\D/g, ''), 10);
        const limit = Number.isFinite(rawSpeed) && rawSpeed >= 20 && rawSpeed <= 140 ? rawSpeed : 100;
        const road = tags.ref || tags.road || tags.name || 'Radar de tram';
        parsed.push({ id: `osm-tram-${el.id}`, kind: 'section', road, limit, start, end });
      }
      for (const el of elements) {
        if (el.type !== 'node' || el.tags?.highway !== 'speed_camera') continue;
        if (sectionNodeIds.has(el.id)) continue;
        if (!Number.isFinite(el.lat) || !Number.isFinite(el.lon)) continue;
        const tags = el.tags || {};
        const rawSpeed = parseInt(String(tags.maxspeed || '').replace(/\D/g, ''), 10);
        const limit = Number.isFinite(rawSpeed) && rawSpeed >= 20 && rawSpeed <= 140 ? rawSpeed : null;
        const road = tags.ref || tags.road || tags.name || 'Radar';
        parsed.push({ id: `osm-cam-${el.id}`, kind: 'fixed', road, limit, start: { latitude: el.lat, longitude: el.lon } });
      }
      if (parsed.length > 0) return parsed;
    } catch {
      clearTimeout(timer);
    }
  }
  return [];
}

export async function downloadAndMergeZoneRadars(center, setRadarsEstat) {
  const estatXarxa = await NetInfo.fetch();
  if (!estatXarxa.isConnected) return { ok: false, count: 0 };
  const fresh = await fetchOsmSectionRadars(center);
  const existing = await loadLocalZoneRadars();
  const map = new Map(existing.map((r) => [r.id, r]));
  for (const r of fresh) map.set(r.id, r);
  const merged = Array.from(map.values());
  await AsyncStorage.setItem(STORAGE_KEY_RADARS, JSON.stringify(merged));
  const rawZones = await AsyncStorage.getItem(STORAGE_KEY_ZONES);
  const zones = rawZones ? JSON.parse(rawZones) : [];
  zones.push({ latitude: center.latitude, longitude: center.longitude, savedAt: Date.now() });
  await AsyncStorage.setItem(STORAGE_KEY_ZONES, JSON.stringify(zones));
  if (setRadarsEstat) setRadarsEstat(merged);
  return { ok: true, count: fresh.length, total: merged.length };
}

export const sincronitzarRadarsAutomaticament = async (setRadarsEstat, options = {}) => {
  const { onLocalOnly } = options;
  const cached = await loadLocalZoneRadars();
  if (setRadarsEstat) setRadarsEstat(cached.length ? cached : SPAIN_RADARS);
  if (onLocalOnly) onLocalOnly();
};
