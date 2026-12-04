import fs from 'node:fs';

const FILE = 'agenda-events.json';
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const now = new Date();
const todayISO = now.toISOString().slice(0, 10);

const CIRCUITS = [
  { key: 'montmel', name: 'Circuit de Barcelona-Catalunya', lat: 41.57, lon: 2.2611 },
  { key: 'catalunya', name: 'Circuit de Barcelona-Catalunya', lat: 41.57, lon: 2.2611 },
  { key: 'alcarr', name: 'Circuit d’Alcarràs', lat: 41.6119, lon: 0.4539 },
  { key: 'calafat', name: 'Circuit de Calafat', lat: 40.9294, lon: 0.8408 },
  { key: 'castellol', name: 'Parcmotor Castellolí', lat: 41.5886, lon: 1.6714 },
  { key: 'jerez', name: 'Circuito de Jerez-Ángel Nieto', lat: 36.7083, lon: -6.0342 },
  { key: 'cheste', name: 'Circuit Ricardo Tormo (Cheste)', lat: 39.4858, lon: -0.6281 },
  { key: 'valencia', name: 'Circuit Ricardo Tormo (Cheste)', lat: 39.4858, lon: -0.6281 },
  { key: 'motorland', name: 'MotorLand Aragón (Alcañiz)', lat: 41.0783, lon: -0.2075 },
  { key: 'aragon', name: 'MotorLand Aragón (Alcañiz)', lat: 41.0783, lon: -0.2075 },
  { key: 'jarama', name: 'Circuito de Madrid Jarama', lat: 40.6172, lon: -3.5856 },
  { key: 'navarra', name: 'Circuito de Navarra (Los Arcos)', lat: 42.5608, lon: -2.1642 },
  { key: 'albacete', name: 'Circuito de Albacete', lat: 39.0058, lon: -1.7953 },
  { key: 'almer', name: 'Circuito de Almería', lat: 37.0836, lon: -2.2683 },
  { key: 'andaluc', name: 'Circuito de Andalucía', lat: 37.0819, lon: -2.2669 },
  { key: 'portim', name: 'Autódromo Internacional do Algarve', lat: 37.2272, lon: -8.6267 },
  { key: 'estoril', name: 'Circuito do Estoril', lat: 38.7506, lon: -9.3942 },
];

function detectCircuit(txt) {
  const low = String(txt || '').toLowerCase();
  return CIRCUITS.find((c) => low.includes(c.key)) || { name: 'Espanya', lat: 40.4168, lon: -3.7038 };
}

function normKey(ev) {
  const d = String(ev.startDate || '').slice(0, 10);
  const t = String(ev.title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const c = String(ev.city || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 12);
  return `${d}|${c}|${t.slice(0, 22)}`;
}

const CORE_2027_EVENTS = [
  { id: 'f1-barcelona-2027', title: 'Formula 1 Gran Premio de España - Montmeló', city: 'Montmeló (Barcelona)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '04 - 06 Jun 2027', startDate: '2027-06-04', endDate: '2027-06-06', lat: 41.57, lon: 2.2611, url: 'https://circuitcat.com' },
  { id: 'lemans-24h-2027', title: '24 Heures du Mans 2027 (WEC)', city: 'Le Mans', country: 'FR', region: 'europa', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '12 - 13 Jun 2027', startDate: '2027-06-12', endDate: '2027-06-13', lat: 47.956, lon: 0.2076, url: 'https://24h-lemans.com' },
  { id: 'nurburgring-24h-2027', title: 'ADAC RAVENOL 24h Nürburgring 2027', city: 'Nürburg', country: 'DE', region: 'europa', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '22 - 23 Mai 2027', startDate: '2027-05-22', endDate: '2027-05-23', lat: 50.3356, lon: 6.9475, url: 'https://24h-rennen.de' },
  { id: 'espiritu-montjuic-2027', title: 'Espíritu de Montjuïc · Clàssics & GT', city: 'Montmeló (Barcelona)', country: 'ES', region: 'espana', vehicleType: 'Mixt', category: 'Fira / Trobada', dateLabel: '19 - 21 Mar 2027', startDate: '2027-03-19', endDate: '2027-03-21', lat: 41.57, lon: 2.2611, url: 'https://espiritudemontjuic.com' },
  { id: 'goodwood-fos-2027', title: 'Goodwood Festival of Speed 2027', city: 'Chichester (West Sussex)', country: 'UK', region: 'europa', vehicleType: 'Mixt', category: 'Fira / Trobada', dateLabel: '08 - 11 Jul 2027', startDate: '2027-07-08', endDate: '2027-07-11', lat: 50.8594, lon: -0.7589, url: 'https://goodwood.com' },
];

async function fetchExternalEvents() {
  const discovered = [];
  try {
    const res = await fetch('https://todocircuito.com', { headers: { 'User-Agent': 'RoadCrewAgendaBot/1.0' } });
    if (res.ok) {
      const html = await res.text();
      const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      const rx = /((?:Tandas|Rodada|Curso|Pista abierta)[^.]{6,110})\.\s*Organizador:\s*([A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ._-]{2,45}?)\s+el\s+(\d{1,2})\.(\d{1,2})\.(\d{4})/gi;
      let m;
      while ((m = rx.exec(plain)) !== null) {
        const startDate = `${m[5]}-${String(m[4]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
        if (startDate < todayISO) continue;
        const c = detectCircuit(m[1]);
        const title = `${m[1].trim()} · ${m[2].trim()}`;
        const slug = `tc-${startDate}-${title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 56);
        discovered.push({
          id: slug,
          title,
          city: c.name,
          country: 'ES',
          region: 'espana',
          vehicleType: 'Motos',
          category: 'Trackday',
          dateLabel: `${String(m[3]).padStart(2, '0')}/${String(m[4]).padStart(2, '0')}/${m[5]}`,
          startDate,
          endDate: startDate,
          lat: c.lat,
          lon: c.lon,
          url: 'https://todocircuito.com',
        });
      }
    }
  } catch {}
  return discovered;
}

const scraped = await fetchExternalEvents();
const mergedInput = [
  ...(raw.events || []).map((e) => ({ vehicleType: 'Motos', ...e })),
  ...CORE_2027_EVENTS,
  ...scraped,
];

const seenIds = new Set();
const seenKeys = new Set();
const activeEvents = [];

for (const ev of mergedInput) {
  if (ev.endDate && ev.endDate < todayISO) continue;
  const k = normKey(ev);
  if (seenIds.has(ev.id) || seenKeys.has(k)) continue;
  seenIds.add(ev.id);
  seenKeys.add(k);
  const start = new Date(`${ev.startDate}T00:00:00Z`);
  const daysLeft = Math.max(0, Math.ceil((start.getTime() - now.getTime()) / 86400000));
  activeEvents.push({ ...ev, daysLeft });
}

activeEvents.sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));

const output = {
  updatedAt: now.toISOString(),
  total: activeEvents.length,
  events: activeEvents,
};

fs.writeFileSync(FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
console.log(`Agenda actualitzada (Moto + Cotxe, sense duplicats): ${activeEvents.length} esdeveniments actius (${todayISO})`);
