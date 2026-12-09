import React, { useMemo, useState } from 'react';
import { Linking, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const AGENDA_I18N = {
  ca: { header: "📅 Agenda del Motor", trackdays: "🏁 Trackdays", events: "🏍️ Events", portals: "🌐 Portals", searchPh: "Cercar circuit, ciutat, organitzador o data...", all: "Tots", motos: "🏍️ Motos", cars: "🚗 Cotxes", mixed: "🏍️🚗 Mixt", cancel: "Cancel·lar", pubTd: "+ PUBLICAR TRACKDAY / TANDADES", pubEv: "+ PUBLICAR EVENT", tdTitlePh: "Títol (ex: Tandes lliures per nivells)", evTitlePh: "Títol de l’event", orgPh: "Organitzador (ex: Motor Extremo, Motoclub...)", datePh: "Data (AAAA-MM-DD, ex: 2026-12-20)", circuitPh: "Circuit (ex: Montmeló, Alcarràs, Castellolí...)", placePh: "Població o punt de trobada (farà servir el teu GPS)", tdUrlPh: "🔗 Enllaç d’inscripció i informació (https://...)", evUrlPh: "🔗 Enllaç web o inscripció (opcional)", tdDescPh: "Nivells, horaris, preus, servei de pneumàtics...", evDescPh: "Explicació de l’event, horaris, programa...", saveBtn: "DESAR A L’AGENDA", emptyTd: "Encara no hi ha trackdays publicats. Publica el primer amb el seu enllaç d’inscripció!", emptyEv: "Encara no hi ha events publicats en aquesta pestanya.", organizes: "Organitza:", defaultDesc: "Event publicat per la comunitat RoadCrew.", signupBtn: "🔗 Inscripció i info", goBtn: "🧭 Anar-hi" },
  es: { header: "📅 Agenda del Motor", trackdays: "🏁 Trackdays", events: "🏍️ Eventos", portals: "🌐 Portales", searchPh: "Buscar circuito, ciudad, organizador o fecha...", all: "Todos", motos: "🏍️ Motos", cars: "🚗 Coches", mixed: "🏍️🚗 Mixto", cancel: "Cancelar", pubTd: "+ PUBLICAR TRACKDAY / TANDAS", pubEv: "+ PUBLICAR EVENTO", tdTitlePh: "Título (ej: Tandas libres por niveles)", evTitlePh: "Título del evento", orgPh: "Organizador (ej: Motor Extremo, Motoclub...)", datePh: "Fecha (AAAA-MM-DD, ej: 2026-12-20)", circuitPh: "Circuito (ej: Montmeló, Alcarràs, Castellolí...)", placePh: "Población o punto de encuentro (usará tu GPS)", tdUrlPh: "🔗 Enlace de inscripción e información (https://...)", evUrlPh: "🔗 Enlace web o inscripción (opcional)", tdDescPh: "Niveles, horarios, precios, servicio de neumáticos...", evDescPh: "Explicación del evento, horarios, programa...", saveBtn: "GUARDAR EN LA AGENDA", emptyTd: "Aún no hay trackdays publicados. ¡Publica el primero con su enlace de inscripción!", emptyEv: "Aún no hay eventos publicados en esta pestaña.", organizes: "Organiza:", defaultDesc: "Evento publicado por la comunidad RoadCrew.", signupBtn: "🔗 Inscripción e info", goBtn: "🧭 Ir allí" },
  en: { header: "📅 Motorsport Agenda", trackdays: "🏁 Trackdays", events: "🏍️ Events", portals: "🌐 Portals", searchPh: "Search track, city, organizer or date...", all: "All", motos: "🏍️ Bikes", cars: "🚗 Cars", mixed: "🏍️🚗 Mixed", cancel: "Cancel", pubTd: "+ POST TRACKDAY / OPEN PIT", pubEv: "+ POST EVENT", tdTitlePh: "Title (e.g. Open trackday by skill groups)", evTitlePh: "Event title", orgPh: "Organizer (e.g. Trackday Org, MotoClub...)", datePh: "Date (YYYY-MM-DD, e.g. 2026-12-20)", circuitPh: "Circuit (e.g. Barcelona, Mugello, Silverstone...)", placePh: "Town or meeting point (uses your GPS)", tdUrlPh: "🔗 Registration & info link (https://...)", evUrlPh: "🔗 Website or registration link (optional)", tdDescPh: "Groups, schedule, pricing, tire service...", evDescPh: "Event details, schedule, program...", saveBtn: "SAVE TO AGENDA", emptyTd: "No trackdays posted yet. Be the first to post one with its registration link!", emptyEv: "No events posted in this tab yet.", organizes: "Organizer:", defaultDesc: "Event shared by the RoadCrew community.", signupBtn: "🔗 Registration & info", goBtn: "🧭 Navigate there" },
  fr: { header: "📅 Agenda Moteur", trackdays: "🏁 Trackdays", events: "🏍️ Événements", portals: "🌐 Portails", searchPh: "Rechercher circuit, ville, organisateur ou date...", all: "Tous", motos: "🏍️ Motos", cars: "🚗 Voitures", mixed: "🏍️🚗 Mixte", cancel: "Annuler", pubTd: "+ PUBLIER TRACKDAY / ROULAGE", pubEv: "+ PUBLIER ÉVÉNEMENT", tdTitlePh: "Titre (ex: Roulage libre par niveaux)", evTitlePh: "Titre de l’événement", orgPh: "Organisateur (ex: MotoClub, TrackOrg...)", datePh: "Date (AAAA-MM-JJ, ex: 2026-12-20)", circuitPh: "Circuit (ex: Le Mans, Paul Ricard, Barcelone...)", placePh: "Ville ou point de rendez-vous (utilise votre GPS)", tdUrlPh: "🔗 Lien d’inscription et infos (https://...)", evUrlPh: "🔗 Lien web ou inscription (optionnel)", tdDescPh: "Niveaux, horaires, tarifs, service pneus...", evDescPh: "Détails de l’événement, horaires, programme...", saveBtn: "ENREGISTRER DANS L’AGENDA", emptyTd: "Aucun trackday publié pour le moment. Publiez le premier avec son lien d’inscription !", emptyEv: "Aucun événement publié dans cet onglet.", organizes: "Organisateur :", defaultDesc: "Événement publié par la communauté RoadCrew.", signupBtn: "🔗 Inscription et infos", goBtn: "🧭 Y aller" },
  de: { header: "📅 Motorsport-Kalender", trackdays: "🏁 Trackdays", events: "🏍️ Events", portals: "🌐 Portale", searchPh: "Strecke, Stadt, Veranstalter oder Datum suchen...", all: "Alle", motos: "🏍️ Motorräder", cars: "🚗 Autos", mixed: "🏍️🚗 Gemischt", cancel: "Abbrechen", pubTd: "+ TRACKDAY / FREIES FAHREN POSTEN", pubEv: "+ EVENT POSTEN", tdTitlePh: "Titel (z. B. Freies Fahren nach Gruppen)", evTitlePh: "Event-Titel", orgPh: "Veranstalter (z. B. MotoClub, TrackOrg...)", datePh: "Datum (JJJJ-MM-TT, z. B. 2026-12-20)", circuitPh: "Rennstrecke (z. B. Nürburgring, Hockenheim...)", placePh: "Ort oder Treffpunkt (nutzt dein GPS)", tdUrlPh: "🔗 Anmelde- und Info-Link (https://...)", evUrlPh: "🔗 Web- oder Anmeldelink (optional)", tdDescPh: "Gruppen, Zeitplan, Preise, Reifenservice...", evDescPh: "Event-Beschreibung, Zeitplan, Programm...", saveBtn: "IM KALENDER SPEICHERN", emptyTd: "Noch keine Trackdays veröffentlicht. Poste den ersten mit Anmeldelink!", emptyEv: "Noch keine Events in diesem Tab veröffentlicht.", organizes: "Veranstalter:", defaultDesc: "Von der RoadCrew-Community veröffentlichtes Event.", signupBtn: "🔗 Anmeldung & Infos", goBtn: "🧭 Dorthin navigieren" },
};
function localizeAgendaText(raw, lang) {
  let s = String(raw || "");
  if (!s || lang === "ca") return s;
  const map = {
    es: [["Jornada de tandes lliures per nivells", "Jornada de tandas libres por niveles"], ["Segona jornada del cap de setmana de tandes lliures per nivells", "Segunda jornada del fin de semana de tandas libres por niveles"], ["Jornada de tandes per a cotxes dividida per nivells amb briefing obligatori, cronometratge i segur inclòs.", "Jornada de tandas para coches dividida por niveles con briefing obligatorio, cronometraje y seguro incluido."], ["organitzada per ", "organizada por "], ["amb cronometratge i serveis en pista.", "con cronometraje y servicios en pista."], ["Curs de pilotatge i tandes", "Curso de pilotaje y tandas"], ["Jornada de tandes lliures", "Jornada de tandas libres"], ["Consulta nivells, preus i places al web oficial.", "Consulta niveles, precios y plazas en la web oficial."], ["Esdeveniment oficial verificat setmanalment.", "Evento oficial verificado semanalmente."], ["Ubicació GPS actual", "Ubicación GPS actual"]],
    en: [["Jornada de tandes lliures per nivells", "Open trackday session by skill groups"], ["Segona jornada del cap de setmana de tandes lliures per nivells", "Second day of open trackday weekend by skill groups"], ["Jornada de tandes per a cotxes dividida per nivells amb briefing obligatori, cronometratge i segur inclòs.", "Car trackday by skill groups with mandatory briefing, lap timing and insurance."], ["organitzada per ", "organized by "], ["amb cronometratge i serveis en pista.", "with lap timing and trackside services."], ["Curs de pilotatge i tandes", "Riding school and track sessions"], ["Jornada de tandes lliures", "Open trackday session"], ["Consulta nivells, preus i places al web oficial.", "Check groups, pricing and spots on the official website."], ["Esdeveniment oficial verificat setmanalment.", "Official event verified weekly."], ["Ubicació GPS actual", "Current GPS location"]],
    fr: [["Jornada de tandes lliures per nivells", "Journée de roulage libre par niveaux"], ["Segona jornada del cap de setmana de tandes lliures per nivells", "Deuxième journée du week-end de roulage libre par niveaux"], ["Jornada de tandes per a cotxes dividida per nivells amb briefing obligatori, cronometratge i segur inclòs.", "Journée circuit voitures par niveaux avec briefing, chronométrage et assurance."], ["organitzada per ", "organisée par "], ["amb cronometratge i serveis en pista.", "avec chronométrage et services sur piste."], ["Curs de pilotatge i tandes", "Stage de pilotage et roulage"], ["Jornada de tandes lliures", "Journée de roulage libre"], ["Consulta nivells, preus i places al web oficial.", "Consultez niveaux, tarifs et places sur le site officiel."], ["Esdeveniment oficial verificat setmanalment.", "Événement officiel vérifié chaque semaine."], ["Ubicació GPS actual", "Position GPS actuelle"]],
    de: [["Jornada de tandes lliures per nivells", "Freies Fahren nach Leistungsgruppen"], ["Segona jornada del cap de setmana de tandes lliures per nivells", "Zweiter Tag des Trackday-Wochenendes nach Gruppen"], ["Jornada de tandes per a cotxes dividida per nivells amb briefing obligatori, cronometratge i segur inclòs.", "Auto-Trackday nach Gruppen inkl. Briefing, Zeitnahme und Versicherung."], ["organitzada per ", "veranstaltet von "], ["amb cronometratge i serveis en pista.", "mit Zeitnahme und Streckenservice."], ["Curs de pilotatge i tandes", "Fahrtraining und Trackday-Sessions"], ["Jornada de tandes lliures", "Freies Fahren (Trackday)"], ["Consulta nivells, preus i places al web oficial.", "Gruppen, Preise und Plätze auf der offiziellen Website prüfen."], ["Esdeveniment oficial verificat setmanalment.", "Offizielles Event, wöchentlich verifiziert."], ["Ubicació GPS actual", "Aktueller GPS-Standort"]],
  };
  for (const [a, b] of (map[lang] || map.en)) s = s.split(a).join(b);
  return s;
}

export default function MotorAgendaModal({ visible, onClose, languageCode, motorEvents, refPt, onNavigateToPoint, onCreateEvent }) {
  const lang = AGENDA_I18N[languageCode] ? languageCode : 'ca';
  const tr = AGENDA_I18N[lang];
  const formatLocalDate = (isoStr) => {
    const s = String(isoStr || '').trim();
    const parts = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!parts) return s;
    const d = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const parseEventDateMs = (raw) => {
    const s = String(raw || "").trim();
    const ymd = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3])).getTime();
    const dmy = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (dmy) {
      let y = Number(dmy[3]);
      if (y < 100) y += 2000;
      return new Date(y, Number(dmy[2]) - 1, Number(dmy[1])).getTime();
    }
    return Number.MAX_SAFE_INTEGER;
  };

  const [activeTab, setActiveTab] = useState('trackday');
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('ALL');
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [title, setTitle] = useState('');
  const [vehicleType, setVehicleType] = useState('Motos');
  const [organizer, setOrganizer] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [locationName, setLocationName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (Array.isArray(motorEvents) ? motorEvents : []).filter((ev) => {
      const inTab = activeTab === 'trackday' ? ev.category === 'Trackday' : ev.category !== 'Trackday';
      if (!inTab) return false;
      if (vehicleFilter !== 'ALL') {
        const vt = ev.vehicleType || 'Motos';
        if (vt !== vehicleFilter && vt !== 'Mixt') return false;
      }
      if (!q) return true;
      const hay = `${ev.title || ''} ${ev.locationName || ''} ${ev.organizer || ''} ${ev.dateStr || ''}`.toLowerCase();
      return hay.includes(q);
    }).sort((a, b) => parseEventDateMs(a.dateStr) - parseEventDateMs(b.dateStr));
  }, [motorEvents, activeTab, searchQuery, vehicleFilter]);

  const handlePublish = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onCreateEvent({
        title: title.trim(),
        vehicleType,
        organizer: organizer.trim(),
        dateStr: dateStr.trim() || new Date().toISOString().slice(0, 10),
        locationName: locationName.trim() || (isEs ? 'Ubicación GPS actual' : 'Ubicació GPS actual'),
        description: description.trim(),
        url: url.trim(),
        latitude: refPt?.latitude || 0,
        longitude: refPt?.longitude || 0,
        category: activeTab === 'trackday' ? 'Trackday' : 'Event',
      });
      setTitle(''); setOrganizer(''); setDateStr(''); setLocationName(''); setDescription(''); setUrl(''); setCreating(false);
    } finally { setSaving(false); }
  };

  const renderVehicleBadge = (vType) => {
    if (vType === 'Cotxes') return tr.cars;
    if (vType === 'Mixt') return tr.mixed;
    return tr.motos;
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 46, paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>{tr.header}</Text>
          <TouchableOpacity onPress={onClose}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'trackday' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('trackday')}>
            <Text style={{ color: activeTab === 'trackday' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{tr.trackdays}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'events' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('events')}>
            <Text style={{ color: activeTab === 'events' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{tr.events}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'portals' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('portals')}>
            <Text style={{ color: activeTab === 'portals' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{tr.portals}</Text>
          </TouchableOpacity>
        </View>
        {activeTab === 'portals' && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingBottom: 30 }}>
            {[
              { name: "TuMotoWeb · Concentracions i Matinals", tag: "🏍️ Motos · Espanya", url: "https://tumotoweb.com" },
              { name: "TodoCircuito · Calendari Tandes i Cursos", tag: "🏁 Trackdays Moto", url: "https://todocircuito.com" },
              { name: "8000vueltas · Calendari Trackdays Cotxe", tag: "🚗 Trackdays Cotxe", url: "https://8000vueltas.com" },
              { name: "FIM Touring · Concentracions Internacionals", tag: "🌍 Europa Moto", url: "https://fim-moto.com" },
              { name: "MotoGP & WorldSBK · Calendari Oficial", tag: "🏆 Mundial Moto", url: "https://motogp.com" },
              { name: "RFEDA · Rallies i Circuits Espanya", tag: "🏎️ Automovilisme", url: "https://rfeda.es" },
              { name: "Formula 1 · Calendari Oficial Mundial", tag: "🏁 Mundial F1", url: "https://formula1.com" },
            ].map((p, i) => (
              <TouchableOpacity key={i} onPress={() => Linking.openURL(p.url)} style={{ backgroundColor: "#151921", borderWidth: 1, borderColor: "#252C3A", borderRadius: 12, padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 14 }}>{p.name}</Text>
                  <Text style={{ color: "#00E676", fontSize: 12, marginTop: 4 }}>{p.tag}</Text>
                </View>
                <Ionicons name="open-outline" size={20} color="#FF6600" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 10, marginBottom: 8 }}>
          <Ionicons name="search-outline" size={18} color="#8A94A6" />
          <TextInput
            style={{ flex: 1, color: '#FFFFFF', paddingVertical: 8, paddingHorizontal: 8, fontSize: 13 }}
            placeholder={tr.searchPh}
            placeholderTextColor="#8A94A6"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {!!searchQuery && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#8A94A6" />
            </TouchableOpacity>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
          {[
            { k: 'ALL', label: tr.all },
            { k: 'Motos', label: tr.motos },
            { k: 'Cotxes', label: tr.cars },
          ].map((f) => (
            <TouchableOpacity key={f.k} style={{ flex: 1, backgroundColor: vehicleFilter === f.k ? '#FF6600' : '#151921', borderRadius: 8, paddingVertical: 6, alignItems: 'center' }} onPress={() => setVehicleFilter(f.k)}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <ScrollView style={{ flex: 1 }}>
          <TouchableOpacity style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 12 }} onPress={() => setCreating((v) => !v)}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 12 }}>
              {creating ? tr.cancel : activeTab === 'trackday' ? tr.pubTd : tr.pubEv}
            </Text>
          </TouchableOpacity>
          {creating && (
            <View style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, padding: 12, marginBottom: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['Motos', 'Cotxes', 'Mixt'].map((vt) => (
                  <TouchableOpacity key={vt} style={{ flex: 1, backgroundColor: vehicleType === vt ? '#00E676' : '#0B0D10', borderRadius: 8, paddingVertical: 8, alignItems: 'center' }} onPress={() => setVehicleType(vt)}>
                    <Text style={{ color: vehicleType === vt ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{renderVehicleBadge(vt)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={activeTab === 'trackday' ? tr.tdTitlePh : tr.evTitlePh} placeholderTextColor="#8A94A6" value={title} onChangeText={setTitle} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={tr.orgPh} placeholderTextColor="#8A94A6" value={organizer} onChangeText={setOrganizer} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={tr.datePh} placeholderTextColor="#8A94A6" value={dateStr} onChangeText={setDateStr} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={activeTab === 'trackday' ? tr.circuitPh : tr.placePh} placeholderTextColor="#8A94A6" value={locationName} onChangeText={setLocationName} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, padding: 10, color: '#FFFFFF' }} autoCapitalize="none" keyboardType="url" placeholder={activeTab === 'trackday' ? tr.tdUrlPh : tr.evUrlPh} placeholderTextColor="#8A94A6" value={url} onChangeText={setUrl} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF', minHeight: 68, textAlignVertical: 'top' }} multiline placeholder={activeTab === 'trackday' ? tr.tdDescPh : tr.evDescPh} placeholderTextColor="#8A94A6" value={description} onChangeText={setDescription} />
              <TouchableOpacity disabled={saving} style={{ backgroundColor: '#00E676', borderRadius: 8, paddingVertical: 10, alignItems: 'center' }} onPress={handlePublish}>
                <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{saving ? '...' : tr.saveBtn}</Text>
              </TouchableOpacity>
            </View>
          )}
          {filteredEvents.length === 0 && (
            <Text style={{ color: '#8A94A6', textAlign: 'center', marginTop: 24, fontSize: 13 }}>
              {activeTab === 'trackday' ? tr.emptyTd : tr.emptyEv}
            </Text>
          )}
          {filteredEvents.map((ev) => {
            const isOpen = expandedId === ev.id;
            return (
              <TouchableOpacity key={`ev-${ev.id}`} activeOpacity={0.85} onPress={() => setExpandedId(isOpen ? null : ev.id)} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: isOpen ? '#00E676' : '#252C3A', borderRadius: 12, padding: 12, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '800' }}>📅 {formatLocalDate(ev.dateStr)} · {renderVehicleBadge(ev.vehicleType)}</Text>
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14, marginTop: 2 }}>{ev.title}</Text>
                    {!!ev.organizer && <Text style={{ color: '#FFD600', fontSize: 11, fontWeight: '700', marginTop: 2 }}>{tr.organizes} {ev.organizer}</Text>}
                    {!!ev.locationName && <Text style={{ color: '#8A94A6', fontSize: 12, marginTop: 2 }}>{ev.locationName}</Text>}
                  </View>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#00E676" />
                </View>
                {isOpen && (
                  <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#252C3A', gap: 8 }}>
                    <Text style={{ color: '#E2E8F0', fontSize: 13, lineHeight: 19 }}>
                      {ev.description ? localizeAgendaText(ev.description, lang) : tr.defaultDesc}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      {!!ev.url && (
                        <TouchableOpacity style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 8, paddingVertical: 9, alignItems: 'center' }} onPress={() => Linking.openURL(ev.url.startsWith('http') ? ev.url : `https://${ev.url}`).catch(() => {})}>
                          <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 12 }}>{tr.signupBtn}</Text>
                        </TouchableOpacity>
                      )}
                      {Number.isFinite(Number(ev.latitude)) && Number(ev.latitude) !== 0 && (
                        <TouchableOpacity style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingVertical: 9, alignItems: 'center' }} onPress={() => { onClose(); onNavigateToPoint({ latitude: Number(ev.latitude), longitude: Number(ev.longitude) }, ev.title); }}>
                          <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 12 }}>{tr.goBtn}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}
