import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { addDoc, arrayUnion, collection, doc, getFirestore, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';

import { RAW_BIKER_SPOTS_CATALOG, dedupeBikerSpots } from './bikerSpotsCatalog';

const STORAGE_KEY = 'roadcrew_downloaded_biker_spots_v1';

export const SEED_BIKER_SPOTS = dedupeBikerSpots(RAW_BIKER_SPOTS_CATALOG.filter((p) => ['ES', 'AD'].includes(p.country)));

export function detectDeviceCountryCode() {
  try {
    return String(Localization.getLocales?.()?.[0]?.regionCode || 'ES').toUpperCase();
  } catch {
    return 'ES';
  }
}

export async function loadLocalBikerSpots(countryFilter = null) {
  const target = (countryFilter || detectDeviceCountryCode()).toUpperCase();
  let extra = [];
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) extra = JSON.parse(raw);
  } catch {}
  const merged = dedupeBikerSpots([...SEED_BIKER_SPOTS, ...(Array.isArray(extra) ? extra : [])]);
  if (target === 'ALL') return merged;
  const filtered = merged.filter((s) => !s.country || s.country === target || (['ES', 'AD'].includes(s.country) && target === 'ES'));
  return filtered.length > 0 ? filtered : merged;
}

export function subscribeGlobalBikerSpots(onUpdate) {
  const db = getFirestore(initializeFirebase());
  return onSnapshot(collection(db, 'biker_spots'), (snap) => {
    onUpdate(snap.docs.map((d) => {
      const data = d.data();
      const reviews = Array.isArray(data.reviews) ? data.reviews : [];
      const avg = reviews.length > 0 ? reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / reviews.length : Number(data.rating) || 5;
      return { id: d.id, ...data, rating: avg, isCommunity: true };
    }));
  }, () => {});
}

export async function searchNearbyRestaurantsOSM(coords, queryText = '', radiusKm = 15) {
  if (!coords?.latitude || !coords?.longitude) return [];
  const lat = Number(coords.latitude);
  const lon = Number(coords.longitude);
  const radiusM = Math.max(2000, Math.min(40000, Math.round(Number(radiusKm || 15) * 1000)));
  const q = queryText.trim().toLowerCase();
  const overpassQuery = `[out:json][timeout:12];(node["amenity"~"^(restaurant|bar|cafe|pub)$"](around:${radiusM},${lat},${lon});way["amenity"~"^(restaurant|bar|cafe|pub)$"](around:${radiusM},${lat},${lon}););out center 45;`;
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'RoadCrewApp/1.0' },
      body: `data=${encodeURIComponent(overpassQuery)}`,
    });
    const data = await res.json();
    const elements = Array.isArray(data?.elements) ? data.elements : [];
    const mapped = elements.map((el) => {
      const pLat = Number(el.lat ?? el.center?.lat);
      const pLon = Number(el.lon ?? el.center?.lon);
      const tags = el.tags || {};
      const name = tags.name || tags.brand || '';
      const street = [tags['addr:street'], tags['addr:housenumber'], tags['addr:city']].filter(Boolean).join(', ');
      const typeLabel = tags.amenity === 'bar' ? 'Bar' : tags.amenity === 'cafe' ? 'Cafeteria' : 'Restaurant';
      return { id: `osm-${el.type}-${el.id}`, name, address: street || typeLabel, latitude: pLat, longitude: pLon, category: typeLabel, isOsm: true };
    }).filter((p) => p.name && Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
    if (!q) return mapped;
    return mapped.filter((p) => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q));
  } catch {
    return [];
  }
}

export async function saveOrRateBikerSpot({ existingSpotId, name, latitude, longitude, country, category, rating, comment, authorName, photoUrl }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  const cleanRating = Math.max(1, Math.min(5, Number(rating) || 5));
  const review = { uid: user.uid, authorName: authorName || 'Rider', rating: cleanRating, comment: (comment || '').trim(), photoUrl: photoUrl || '', createdAt: Date.now() };
  if (existingSpotId && !/^(osm|es|fr|it|pt|ad)-/.test(String(existingSpotId))) {
    await updateDoc(doc(db, 'biker_spots', String(existingSpotId)), { reviews: arrayUnion(review), updatedAt: serverTimestamp() });
    return String(existingSpotId);
  }
  const docRef = await addDoc(collection(db, 'biker_spots'), {
    name: (name || 'Bar Motero').trim(),
    latitude: Number(latitude),
    longitude: Number(longitude),
    country: (country || detectDeviceCountryCode()).toUpperCase(),
    category: category || 'Bar / Restaurant motero',
    rating: cleanRating,
    notes: (comment || '').trim(),
    photoUrl: photoUrl || '',
    reviews: [review],
    createdBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}
