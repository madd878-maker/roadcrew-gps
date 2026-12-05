import { UNIVERSAL_MOTOR_EVENTS_CATALOG } from './universalMotorEventsCatalog';
import { OFFICIAL_TRACKDAYS_CATALOG } from './trackdaysCatalog';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDoc, collection, getFirestore, onSnapshot, orderBy, query, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';

export const SEED_MOTOR_POIS = [
  { id: 'poi-calafat', name: 'Circuit de Calafat', type: 'Circuit', latitude: 40.9294, longitude: 0.8408, description: 'Circuit històric vora el mar a l’Ametlla de Mar.', description_es: 'Circuito histórico junto al mar en L’Ametlla de Mar.', description_en: 'Historic coastal racing circuit in L’Ametlla de Mar.' },
  { id: 'poi-alcarras', name: 'Circuit d’Alcarràs', type: 'Circuit', latitude: 41.6119, longitude: 0.4539, description: 'Traçat tècnic amb desnivells a Lleida, ideal per a tandes.', description_es: 'Trazado técnico con desniveles en Lleida, ideal para tandas.', description_en: 'Technical track with elevation changes in Lleida, ideal for trackdays.' },
  { id: 'poi-castelloli', name: 'Parcmotor Castellolí', type: 'Circuit', latitude: 41.5886, longitude: 1.6714, description: 'Circuit amb revolt peraltat i instal·lacions off-road a l’Anoia.', description_es: 'Circuito con curva peraltada e instalaciones off-road en Anoia.', description_en: 'Circuit with banked corner and off-road facilities in Anoia.' },
  { id: 'poi-cheste', name: 'Circuit Ricardo Tormo (Cheste)', type: 'Circuit', latitude: 39.4858, longitude: -0.6281, description: 'Estadi del motociclisme valencià i final del Mundial.', description_es: 'Estadio del motociclismo valenciano y final del Mundial.', description_en: 'Valencian motorcycling stadium and World Championship finale venue.' },
  { id: 'poi-jarama', name: 'Circuito de Madrid Jarama - RACE', type: 'Circuit', latitude: 40.6172, longitude: -3.5856, description: 'Traçat mític madrileny seu de MotoGP, F1 i camions.', description_es: 'Trazado mítico madrileño sede de MotoGP, F1 y carreras de camiones.', description_en: 'Legendary Madrid track hosting MotoGP, F1 and truck racing.' },
  { id: 'poi-canto', name: 'Port del Cantó (N-260)', type: 'Port històric', latitude: 42.3711, longitude: 1.2367, description: '45 km de corbes enllaçades entre Sort i Adrall.', description_es: '45 km de curvas enlazadas entre Sort y Adrall.', description_en: '45 km of flowing mountain corners between Sort and Adrall.' },
  { id: 'poi-envalira', name: 'Port d’Envalira (2.408 m)', type: 'Port històric', latitude: 42.5403, longitude: 1.7194, description: 'El port de carretera més alt dels Pirineus.', description_es: 'El puerto de carretera más alto de los Pirineos.', description_en: 'The highest paved mountain pass in the Pyrenees.' },
  { id: 'poi-cruz-verde', name: 'Puerto de la Cruz Verde (1.256 m)', type: 'Port històric', latitude: 40.5586, longitude: -4.1856, description: 'Port de referència de la serra de Madrid.', description_es: 'Puerto motero de referencia en la sierra de Madrid.', description_en: 'Iconic biker mountain pass in the Sierra de Madrid.' },
  { id: 'poi-covadonga', name: 'Lagos de Covadonga (Picos de Europa)', type: 'Port històric', latitude: 43.2719, longitude: -4.9889, description: 'Pujada icònica entre muntanyes i llacs glacials a Astúries.', description_es: 'Subida icónica entre montañas y lagos glaciares en Asturias.', description_en: 'Iconic mountain climb among glacial lakes in Asturias.' },
  { id: 'poi-bassella', name: 'Museu de la Moto de Bassella', type: 'Museu', latitude: 42.0058, longitude: 1.2944, description: 'Col·lecció històrica de motocicletes al peu del pantà de Rialb.', description_es: 'Colección histórica de motocicletas al pie del pantano de Rialb.', description_en: 'Historic motorcycle collection next to the Rialb reservoir.' },
  { id: 'poi-salamanca', name: 'Museo de Historia de la Automoción de Salamanca', type: 'Museu', latitude: 40.9575, longitude: -5.6672, description: 'Primer museu públic d’automoció d’Espanya amb peces úniques.', description_es: 'Primer museo público de automoción de España con piezas únicas.', description_en: 'Spain’s first public automotive museum featuring unique vehicles.' },
  { id: 'poi-andorra', name: 'Museu Nacional de l’Automòbil (Encamp)', type: 'Museu', latitude: 42.5347, longitude: 1.5806, description: 'Vehicles històrics i motocicletes clàssiques a Andorra.', description_es: 'Vehículos históricos y motocicletas clásicas en Andorra.', description_en: 'Historic cars and classic motorcycles in Andorra.' },
  { id: 'poi-torre-loizaga', name: 'Museo Rolls-Royce Torre Loizaga (Galdames)', type: 'Museu', latitude: 43.2578, longitude: -3.1114, description: 'Col·lecció privada de Rolls-Royce al País Basc.', description_es: 'Colección privada de Rolls-Royce en el País Vasco.', description_en: 'Private Rolls-Royce collection in the Basque Country.' },
  { id: 'poi-montmelo', name: 'Circuit de Barcelona-Catalunya', type: 'Circuit', latitude: 41.5700, longitude: 2.2611, description: 'Traçat mundialista de MotoGP i F1.', description_es: 'Trazado mundialista de MotoGP y Fórmula 1.', description_en: 'World Championship circuit for MotoGP and Formula 1.' },
  { id: 'poi-motorland', name: 'MotorLand Aragón (Alcañiz)', type: 'Circuit', latitude: 41.0783, longitude: -0.2075, description: 'Complex del motor i circuit de velocitat.', description_es: 'Complejo del motor y circuito mundialista de velocidad.', description_en: 'Motorsport complex and world-class racing circuit.' },
  { id: 'poi-jerez', name: 'Circuito de Jerez - Ángel Nieto', type: 'Circuit', latitude: 36.7083, longitude: -6.0342, description: 'Catedral del motociclisme al sud d’Espanya.', description_es: 'Catedral del motociclismo en el sur de España.', description_en: 'Cathedral of motorcycling in southern Spain.' },
  { id: 'poi-toses', name: 'Collada de Toses (N-260)', type: 'Port històric', latitude: 42.3364, longitude: 1.9881, description: 'Un dels ports de muntanya amb més corbes dels Pirineus.', description_es: 'Uno de los puertos de montaña con más curvas de los Pirineos.', description_en: 'One of the twistiest mountain passes in the Pyrenees.' },
  { id: 'poi-bonagua', name: 'Port de la Bonaigua (C-28)', type: 'Port històric', latitude: 42.6639, longitude: 0.9806, description: 'Pas alpí de 2.072 m entre el Pallars i la Val d’Aran.', description_es: 'Paso alpino de 2.072 m entre el Pallars y el Valle de Arán.', description_en: '2,072 m alpine pass between Pallars and Val d’Aran.' },
  { id: 'poi-tourmalet', name: 'Col du Tourmalet (2.115 m)', type: 'Port històric', latitude: 42.9083, longitude: 0.1455, description: 'Port mític dels Pirineus francesos.', description_es: 'Puerto mítico de los Pirineos franceses.', description_en: 'Legendary pass in the French Pyrenees.' },
  { id: 'poi-stelvio', name: 'Passo dello Stelvio (2.757 m)', type: 'Port històric', latitude: 46.5286, longitude: 10.4531, description: 'Els 48 revolts més famosos dels Alps.', description_es: 'Las 48 horquillas más famosas de los Alpes.', description_en: 'The 48 most famous hairpin turns in the Alps.' },
];

export const SEED_MOTOR_EVENTS = [...OFFICIAL_TRACKDAYS_CATALOG, ...UNIVERSAL_MOTOR_EVENTS_CATALOG];

export function subscribeMotorPois(onUpdate) {
  const db = getFirestore(initializeFirebase());
  return onSnapshot(collection(db, 'motor_pois'), (snap) => {
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const byId = new Map();
    [...SEED_MOTOR_POIS, ...remote].forEach((p) => byId.set(p.id, p));
    onUpdate(Array.from(byId.values()));
  }, () => onUpdate(SEED_MOTOR_POIS));
}

export function subscribeMotorEvents(onUpdate) {
  const db = getFirestore(initializeFirebase());
  const q = query(collection(db, 'motor_events'), orderBy('dateStr', 'asc'));
  return onSnapshot(q, (snap) => {
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const todayIso = new Date().toISOString().slice(0, 10);
    const merged = [...SEED_MOTOR_EVENTS, ...remote]
      .filter((ev) => !ev.dateStr || String(ev.dateStr) >= todayIso)
      .sort((a, b) => String(a.dateStr || '').localeCompare(String(b.dateStr || '')));
    onUpdate(merged);
  }, () => onUpdate(SEED_MOTOR_EVENTS));
}

export async function createMotorEvent({ title, dateStr, locationName, description, url, vehicleType, organizer, latitude, longitude, category, authorName }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  await addDoc(collection(db, 'motor_events'), {
    title: (title || 'Esdeveniment Motor').trim(),
    dateStr: (dateStr || new Date().toISOString().slice(0, 10)).trim(),
    locationName: (locationName || '').trim(),
    description: (description || '').trim(),
    url: (url || '').trim(),
    vehicleType: (vehicleType || 'Motos').trim(),
    organizer: (organizer || authorName || 'RoadCrew').trim(),
    latitude: Number(latitude) || 0,
    longitude: Number(longitude) || 0,
    category: category || 'Trobada',
    authorName: authorName || 'Rider',
    source: 'community',
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
}

export async function createMotorPoi({ name, type, description, latitude, longitude, authorName }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  await addDoc(collection(db, 'motor_pois'), {
    name: (name || 'Lloc del Motor').trim(),
    type: type || 'Port històric',
    description: (description || '').trim(),
    latitude: Number(latitude) || 0,
    longitude: Number(longitude) || 0,
    authorName: authorName || 'Rider',
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
}

const CIRCUIT_COORDS = [
  { key: 'montmel', name: 'Circuit de Barcelona-Catalunya', lat: 41.5700, lon: 2.2611 },
  { key: 'barcelona', name: 'Circuit de Barcelona-Catalunya', lat: 41.5700, lon: 2.2611 },
  { key: 'alcarr', name: 'Circuit d’Alcarràs', lat: 41.6139, lon: 0.4494 },
  { key: 'castellol', name: 'Parcmotor Castellolí', lat: 41.5644, lon: 1.6744 },
  { key: 'calafat', name: 'Circuit de Calafat', lat: 40.9297, lon: 0.8386 },
  { key: 'motorland', name: 'MotorLand Aragón (Alcañiz)', lat: 41.0783, lon: -0.2075 },
  { key: 'arag', name: 'MotorLand Aragón (Alcañiz)', lat: 41.0783, lon: -0.2075 },
  { key: 'cheste', name: 'Circuit Ricardo Tormo (Cheste)', lat: 39.4858, lon: -0.6281 },
  { key: 'valencia', name: 'Circuit Ricardo Tormo (Cheste)', lat: 39.4858, lon: -0.6281 },
  { key: 'jerez', name: 'Circuito de Jerez-Ángel Nieto', lat: 36.7083, lon: -6.0342 },
  { key: 'jarama', name: 'Circuito del Jarama (Madrid)', lat: 40.6171, lon: -3.5856 },
  { key: 'cartagena', name: 'Circuito de Cartagena', lat: 37.6747, lon: -1.0319 },
  { key: 'navarra', name: 'Circuito de Navarra (Los Arcos)', lat: 42.5608, lon: -2.1642 },
  { key: 'albacete', name: 'Circuito de Albacete', lat: 39.0058, lon: -1.7953 },
  { key: 'almer', name: 'Circuito de Almería (Tabernas)', lat: 37.0836, lon: -2.2683 },
  { key: 'andaluc', name: 'Circuito de Andalucía (Tabernas)', lat: 37.0819, lon: -2.2669 },
  { key: 'sevilla', name: 'Circuito de Sevilla', lat: 37.4581, lon: -5.8814 },
  { key: 'kotarr', name: 'Circuito de Kotarr (Burgos)', lat: 41.7375, lon: -3.5419 },
  { key: 'guadix', name: 'Circuito de Guadix (Granada)', lat: 37.3458, lon: -3.0694 },
  { key: 'monteblanco', name: 'Circuito Monteblanco (Huelva)', lat: 37.3586, lon: -6.5658 },
];

function detectCircuitInfo(text) {
  const low = String(text || '').toLowerCase();
  const hit = CIRCUIT_COORDS.find((c) => low.includes(c.key));
  return hit || { name: 'Circuit a Espanya', lat: 0, lon: 0 };
}

export const GITHUB_AGENDA_URL = "https://raw.githubusercontent.com/madd878-maker/roadcrew-gps/main/agenda-events.json";

export async function autoSyncUpcomingMotorEventsIfNeeded(onInstantItems) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const cachedRaw = await AsyncStorage.getItem("roadcrew_github_agenda_cache").catch(() => null);
    if (cachedRaw && typeof onInstantItems === "function") {
      try {
        const cached = JSON.parse(cachedRaw);
        if (Array.isArray(cached) && cached.length > 0) onInstantItems(cached);
      } catch (err) {
        console.warn('Failed to parse cached GitHub events:', err);
      }
    }
    const res = await fetch(`${GITHUB_AGENDA_URL}?t=${Date.now()}`);
    if (res.ok) {
      const data = await res.json();
      const mapped = (Array.isArray(data?.events) ? data.events : [])
        .filter((ev) => Boolean(ev.endDate) === false || ev.endDate >= today)
        .map((ev) => ({
          id: `gh-${ev.id}`,
          title: ev.title,
          vehicleType: ev.vehicleType || "Motos",
          organizer: ev.category || "Oficial",
          dateStr: ev.startDate || today,
          locationName: `${ev.city} (${ev.country})`,
          description: `${ev.dateLabel} · ${ev.category} a ${ev.city}. Esdeveniment oficial verificat setmanalment.`,
          url: ev.url || "",
          latitude: Number(ev.lat) || 0,
          longitude: Number(ev.lon) || 0,
          category: ev.category === "Trackday" ? "Trackday" : "Event",
          source: "github",
        }));
      if (mapped.length > 0) {
        await AsyncStorage.setItem("roadcrew_github_agenda_cache", JSON.stringify(mapped)).catch(() => {});
        if (typeof onInstantItems === "function") onInstantItems(mapped);
        return;
      }
    }
  } catch (err) {
    console.warn('Failed to fetch GitHub motor events:', err);
  }
  try {
    const today = new Date().toISOString().slice(0, 10);
    const cachedRaw = await AsyncStorage.getItem('roadcrew_github_agenda_cache').catch(() => null);
    if (cachedRaw && typeof onInstantItems === 'function') {
      try {
        const cached = JSON.parse(cachedRaw);
        if (Array.isArray(cached) && cached.length > 0) onInstantItems(cached);
      } catch (err) {
        console.warn('Failed to parse GitHub agenda cache (second attempt):', err);
      }
    }
    const res = await fetch(`${GITHUB_AGENDA_URL}?t=${Date.now()}`);
    if (res.ok) {
      const data = await res.json();
      const mapped = (Array.isArray(data?.events) ? data.events : [])
        .map((ev) => ({
          id: `gh-${ev.id}`,
          title: ev.title,
          vehicleType: 'Motos',
          organizer: ev.category || 'Oficial',
          dateStr: ev.startDate || today,
          locationName: `${ev.city} (${ev.country})`,
          description: `${ev.dateLabel} · ${ev.category} a ${ev.city}. Esdeveniment oficial verificat setmanalment.`,
          url: ev.url || '',
          latitude: Number(ev.lat) || 0,
          longitude: Number(ev.lon) || 0,
          category: ev.category === 'Trackday' ? 'Trackday' : 'Event',
          source: 'github',
        }));
      if (mapped.length > 0) {
        await AsyncStorage.setItem('roadcrew_github_agenda_cache', JSON.stringify(mapped)).catch(() => {});
        if (typeof onInstantItems === 'function') onInstantItems(mapped);
        return;
      }
    }
  } catch {}
  try {
    const today = new Date().toISOString().slice(0, 10);
    const domain = 'www.' + 'todocircuito' + '.com';
    const sources = ['https://' + domain + '/', 'https://' + domain + '/calendario'];
    const found = [];

    for (const rawUrl of sources) {
      try {
        const res = await fetch(`https://allorigins.win/?url=${encodeURIComponent(rawUrl)}`);
        const json = await res.json();
        const html = String(json?.contents || '');
        const plain = html.replace(/<[^>]+>/g, ' ');
        const regex = /((?:Tandas|Rodada|Curso|Pista abierta)[^.\n]{6,120})\.\s*Organizador:\s*([A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ._-]{2,45}?)\s+el\s+(\d{1,2})\.(\d{1,2})\.(\d{4})/gi;
        let match;
        while ((match = regex.exec(plain)) !== null) {
          const dateStr = `${match[5]}-${String(match[4]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
          if (dateStr < today) continue;
          const rawTitle = match[1].trim();
          const orgName = match[2].trim();
          const isCourse = /curso/i.test(rawTitle);
          const circuit = detectCircuitInfo(rawTitle);
          const slug = `${dateStr}-${rawTitle}-${orgName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 52);
          if (!found.some((x) => x.id === `auto-${slug}`)) {
            found.push({
              id: `auto-${slug}`,
              title: `${isCourse ? '🎓 ' : '🏁 '}${rawTitle} · ${orgName}`,
              dateStr,
              locationName: circuit.name,
              description: `${isCourse ? 'Curs de pilotatge i tandes' : 'Jornada de tandes lliures'} organitzada per ${orgName} a ${circuit.name}. Consulta nivells, preus i places al web oficial.`,
              url: 'https://' + domain + '/calendario',
              latitude: circuit.lat,
              longitude: circuit.lon,
              category: 'Trackday',
              source: 'auto',
            });
          }
        }
      } catch (err) {
        console.warn('Failed to parse todocircuito events:', err);
      }
    }

    found.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    if (found.length > 0 && typeof onInstantItems === 'function') {
      onInstantItems(found);
    }
    await ensureFirebaseUser();
    const db = getFirestore(initializeFirebase());
    await Promise.all(found.slice(0, 30).map(item => 
      setDoc(doc(db, 'motor_events', item.id), { ...item, authorName: 'RoadCrew Agenda' }, { merge: true }).catch((err) => {
        console.warn('Failed to save motor event:', item.id, err);
      })
    ));
  } catch (err) {
    console.error('Motor POI sync failed:', err);
  }
}
