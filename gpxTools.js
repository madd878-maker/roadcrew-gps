import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

export function parseGpxContent(xmlText, fallbackName = 'Ruta GPX') {
  if (!xmlText || typeof xmlText !== 'string') return null;
  const nameMatch = xmlText.match(/<name[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/name>/i);
  const name = (nameMatch?.[1] || fallbackName).replace(/<[^>]+>/g, '').trim() || fallbackName;
  const coords = [];
  const ptRegex = /<(?:trkpt|rtept|wpt)\b[^>]*?\blat=["']([-+]?\d+(?:\.\d+)?)["'][^>]*?\blon=["']([-+]?\d+(?:\.\d+)?)["'][^>]*>/gi;
  let m;
  while ((m = ptRegex.exec(xmlText)) !== null) {
    const latitude = parseFloat(m[1]);
    const longitude = parseFloat(m[2]);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) coords.push({ latitude, longitude });
  }
  if (coords.length < 2) {
    const altRegex = /<(?:trkpt|rtept|wpt)\b[^>]*?\blon=["']([-+]?\d+(?:\.\d+)?)["'][^>]*?\blat=["']([-+]?\d+(?:\.\d+)?)["'][^>]*>/gi;
    while ((m = altRegex.exec(xmlText)) !== null) {
      const longitude = parseFloat(m[1]);
      const latitude = parseFloat(m[2]);
      if (Number.isFinite(latitude) && Number.isFinite(longitude)) coords.push({ latitude, longitude });
    }
  }
  if (coords.length < 2) return null;
  const step = Math.max(1, Math.floor(coords.length / 400));
  const simplified = coords.filter((_, idx) => idx === 0 || idx === coords.length - 1 || idx % step === 0);
  return { name, coordinates: simplified };
}

export async function pickAndParseGpxFile() {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/gpx+xml', 'application/xml', 'text/xml', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]?.uri) return null;
  const asset = res.assets[0];
  const xml = await FileSystem.readAsStringAsync(asset.uri);
  return parseGpxContent(xml, (asset.name || 'Ruta GPX').replace(/\.gpx$/i, ''));
}

export function buildGpxString(name = 'RoadCrew Route', coordinates = []) {
  const esc = String(name).replace(/[<>&'"]/g, '');
  const pts = coordinates.map((c) => `      <trkpt lat="${c.latitude.toFixed(6)}" lon="${c.longitude.toFixed(6)}"></trkpt>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RoadCrew" xmlns="http://topografix.com">\n  <trk>\n    <name>${esc}</name>\n    <trkseg>\n${pts}\n    </trkseg>\n  </trk>\n</gpx>`;
}
