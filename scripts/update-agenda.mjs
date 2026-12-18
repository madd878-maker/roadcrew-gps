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
  { id: 'rally-costa-brava-2027', title: '🏎️ Rally Costa Brava (FIA Historic)', city: 'Girona', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Ral·li', dateLabel: '11 - 13 Mar 2027', startDate: '2027-03-11', endDate: '2027-03-13', lat: 41.9794, lon: 2.8214, url: 'https://rallyclassics.club' },
  { id: 'rally-sierra-morena-2027', title: '🏎️ Rally Sierra Morena (S-CER / ERC)', city: 'Córdoba', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Ral·li', dateLabel: '09 - 11 Abr 2027', startDate: '2027-04-09', endDate: '2027-04-11', lat: 37.8882, lon: -4.7794, url: 'https://rfeda.es' },
  { id: 'rally-islas-canarias-2027', title: '🌍 Rally Islas Canarias (WRC)', city: 'Las Palmas de Gran Canaria', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Ral·li', dateLabel: '22 - 25 Abr 2027', startDate: '2027-04-22', endDate: '2027-04-25', lat: 28.1235, lon: -15.4363, url: 'https://rallyislascanarias.com' },
  { id: 'rally-princesa-asturias-2027', title: '🏎️ Rally Princesa de Asturias (S-CER)', city: 'Oviedo (Asturias)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Ral·li', dateLabel: '10 - 12 Set 2027', startDate: '2027-09-10', endDate: '2027-09-12', lat: 43.3614, lon: -5.8593, url: 'https://rfeda.es' },
  { id: 'rally-racc-catalunya-2027', title: '🏁 RallyRACC Catalunya - Costa Daurada', city: 'Salou / PortAventura (Tarragona)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Ral·li', dateLabel: '22 - 24 Oct 2027', startDate: '2027-10-22', endDate: '2027-10-24', lat: 41.0869, lon: 1.1572, url: 'https://rallyracc.com' },
  { id: 'la-leyenda-2027', title: '❄️ La Leyenda Continúa 2027 (Concentración Invernal)', city: 'Cantalejo (Segovia)', country: 'ES', region: 'espana', vehicleType: 'Motos', category: 'Concentració', dateLabel: '08 - 10 Gen 2027', startDate: '2027-01-08', endDate: '2027-01-10', lat: 41.2586, lon: -3.9289, url: 'https://laleyendacontinua.info' },
  { id: 'javalambre-2027', title: '🏔️ Estrella de Javalambre 2027 (Reunión Libre)', city: 'Manzanera (Teruel)', country: 'ES', region: 'espana', vehicleType: 'Motos', category: 'Concentració', dateLabel: '30 - 31 Gen 2027', startDate: '2027-01-30', endDate: '2027-01-31', lat: 40.0583, lon: -0.8314, url: 'https://tumotoweb.com' },
  { id: 'volrace-ice-2027', title: '🔥 Volrace Ice · Drift, Grip & Car Expo', city: 'Cheste (Valencia)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Festival Motor', dateLabel: '20 - 21 Feb 2027', startDate: '2027-02-20', endDate: '2027-02-21', lat: 39.4858, lon: -0.6281, url: 'https://volrace.com' },
  { id: 'eurocrew-valencia-2027', title: '🚘 Eurocrew · Stance & Car Culture Meet', city: 'Cheste (Valencia)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Car Meet', dateLabel: '20 - 21 Mar 2027', startDate: '2027-03-20', endDate: '2027-03-21', lat: 39.4858, lon: -0.6281, url: 'https://eurocrew.es' },
  { id: 'espiritu-montjuic-2027', title: 'Espíritu de Montjuïc · Clàssics & Le Mans Classic', city: 'Montmeló (Barcelona)', country: 'ES', region: 'espana', vehicleType: 'Mixt', category: 'Fira / Trobada', dateLabel: '02 - 04 Abr 2027', startDate: '2027-04-02', endDate: '2027-04-04', lat: 41.57, lon: 2.2611, url: 'https://espiritudemontjuic.com' },
  { id: 'f1-barcelona-2027', title: 'Formula 1 Gran Premio de España - Montmeló', city: 'Montmeló (Barcelona)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '04 - 06 Jun 2027', startDate: '2027-06-04', endDate: '2027-06-06', lat: 41.57, lon: 2.2611, url: 'https://circuitcat.com' },
  { id: 'volrace-summer-2027', title: '🔥 Volrace Summer · Drift, Track & Expo', city: 'Circuito del Jarama (Madrid)', country: 'ES', region: 'espana', vehicleType: 'Cotxes', category: 'Festival Motor', dateLabel: '19 - 20 Jun 2027', startDate: '2027-06-19', endDate: '2027-06-20', lat: 40.6172, lon: -3.5856, url: 'https://volrace.com' },
  { id: 'lemans-24h-2027', title: '24 Heures du Mans 2027 (WEC)', city: 'Le Mans', country: 'FR', region: 'europa', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '09 - 13 Jun 2027', startDate: '2027-06-09', endDate: '2027-06-13', lat: 47.956, lon: 0.2076, url: 'https://24h-lemans.com' },
  { id: 'nurburgring-24h-2027', title: 'ADAC RAVENOL 24h Nürburgring 2027', city: 'Nürburg', country: 'DE', region: 'europa', vehicleType: 'Cotxes', category: 'Competició', dateLabel: '27 - 30 Mai 2027', startDate: '2027-05-27', endDate: '2027-05-30', lat: 50.3356, lon: 6.9475, url: 'https://24h-rennen.de' },
  { id: 'goodwood-fos-2027', title: 'Goodwood Festival of Speed 2027', city: 'Chichester (West Sussex)', country: 'UK', region: 'europa', vehicleType: 'Mixt', category: 'Fira / Trobada', dateLabel: '15 - 18 Jul 2027', startDate: '2027-07-15', endDate: '2027-07-18', lat: 50.8594, lon: -0.7589, url: 'https://goodwood.com' },
  { id: 'gp-valencia-2027', title: '🏆 Gran Premio Motul de la Comunitat Valenciana (MotoGP)', city: 'Cheste (Valencia)', country: 'ES', region: 'espana', vehicleType: 'Motos', category: 'Competició', dateLabel: '19 - 21 Nov 2027', startDate: '2027-11-19', endDate: '2027-11-21', lat: 39.4858, lon: -0.6281, url: 'https://circuitricardotormo.com' },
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
  const cutoffDate = ev.endDate || ev.startDate;
  if (cutoffDate && cutoffDate < todayISO) continue;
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
