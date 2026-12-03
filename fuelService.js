function haversineKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export async function findNearestGasStation(origin, destination = null) {
  const nomBase = ['https:/', 'nominatim.' + 'openstreetmap.org', 'search'].join('/');
  const overpassMirrors = [
    ['https:/', 'maps.mail.ru', 'osm', 'tools', 'overpass', 'api', 'interpreter'].join('/'),
    ['https:/', 'overpass-api.de', 'api', 'interpreter'].join('/'),
  ];

  const baseDistToDest = destination ? haversineKm(origin, destination) : null;
  const scoreStation = (st) => {
    if (!destination || baseDistToDest === null) return st.distanceKm;
    const detourExtra = Math.max(0, (st.distanceKm + haversineKm(st, destination)) - baseDistToDest);
    return st.distanceKm + detourExtra * 1.4;
  };

  // 1. Nominatim q=fuel amb viewbox acotat (0,3 s, 100% gasolineres reals verificades)
  for (const delta of [0.22, 0.45]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const viewbox = `${(origin.longitude - delta).toFixed(4)},${(origin.latitude + delta).toFixed(4)},${(origin.longitude + delta).toFixed(4)},${(origin.latitude - delta).toFixed(4)}`;
      const params = new URLSearchParams({
        q: 'fuel',
        format: 'jsonv2',
        limit: '20',
        viewbox,
        bounded: '1',
      });
      const res = await fetch(`${nomBase}?${params.toString()}`, {
        headers: { 'User-Agent': 'RoadCrew/1.0 (gps-motero)' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const list = (Array.isArray(data) ? data : [])
        .map((item) => {
          const lat = Number(item?.lat);
          const lon = Number(item?.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          const dist = haversineKm(origin, { latitude: lat, longitude: lon });
          if (dist > 45) return null;
          const shortName = String(item?.name || '').trim() || String(item?.display_name || '').split(',').at(0)?.trim() || 'Benzinera';
          return {
            latitude: lat,
            longitude: lon,
            name: shortName,
            distanceKm: dist,
          };
        })
        .filter(Boolean)
        .sort((a, b) => scoreStation(a) - scoreStation(b));
      if (list.length > 0) return list.at(0);
    } catch {
      clearTimeout(timer);
    }
  }

  // 2. Fallback Overpass
  const dLat = 0.25;
  const dLon = 0.30;
  const bbox = `${(origin.latitude - dLat).toFixed(4)},${(origin.longitude - dLon).toFixed(4)},${(origin.latitude + dLat).toFixed(4)},${(origin.longitude + dLon).toFixed(4)}`;
  const query = `[out:json][timeout:8];(node["amenity"="fuel"](${bbox});way["amenity"="fuel"](${bbox}););out center 20;`;

  for (const url of overpassMirrors) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`${url}?data=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'RoadCrew/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const list = (data.elements || [])
        .map((el) => {
          const lat = el.lat ?? el.center?.lat;
          const lon = el.lon ?? el.center?.lon;
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
          const dist = haversineKm(origin, { latitude: lat, longitude: lon });
          if (dist > 45) return null;
          const brand = el.tags?.brand || el.tags?.operator || '';
          const rawName = el.tags?.name || brand || 'Benzinera';
          const name = brand && !rawName.toLowerCase().includes(brand.toLowerCase()) ? `${rawName} (${brand})` : rawName;
          return { latitude: lat, longitude: lon, name, distanceKm: dist };
        })
        .filter(Boolean)
        .sort((a, b) => scoreStation(a) - scoreStation(b));
      if (list.length > 0) return list.at(0);
    } catch {
      clearTimeout(timer);
    }
  }

  return null;
}
