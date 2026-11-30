function haversineKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export async function findNearestGasStation(origin) {
  // 1. Photon API (OSM ràpid i sense bloquejos)
  for (const term of new Array('gasolinera', 'estacion de servicio', 'fuel')) {
    try {
      const url = `https://komoot.io{encodeURIComponent(term)}&lat=${origin.latitude}&lon=${origin.longitude}&limit=10`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const list = (data.features || [])
          .map((f) => {
            const coords = f.geometry?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return null;
            const lon = coords.at(0);
            const lat = coords.at(1);
            const dist = haversineKm(origin, { latitude: lat, longitude: lon });
            if (dist > 45) return null;
            return {
              latitude: lat,
              longitude: lon,
              name: f.properties?.name || f.properties?.street || 'Benzinera',
              distanceKm: dist,
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.distanceKm - b.distanceKm);
        if (list.length > 0) return list.at(0);
      }
    } catch {}
  }

  // 2. Fallback Overpass directe
  try {
    const query = `[out:json][timeout:8];node["amenity"="fuel"](around:15000,${origin.latitude},${origin.longitude});out 10;`;
    const res = await fetch('https://overpass-api.de', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
    });
    if (res.ok) {
      const data = await res.json();
      const list = (data.elements || [])
        .map((el) => ({
          latitude: el.lat,
          longitude: el.lon,
          name: el.tags?.name || el.tags?.brand || 'Benzinera',
          distanceKm: haversineKm(origin, { latitude: el.lat, longitude: el.lon }),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
      if (list.length > 0) return list.at(0);
    }
  } catch {}

  return null;
}
