import React, { useMemo, useState } from 'react';
import { Linking, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function MotorAgendaModal({ visible, onClose, languageCode, motorEvents, refPt, onNavigateToPoint, onCreateEvent }) {
  const isEs = languageCode === 'es';
  const formatLocalDate = (isoStr) => {
    const s = String(isoStr || '').trim();
    const parts = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!parts) return s;
    const d = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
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
    });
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
    if (vType === 'Cotxes') return isEs ? '🚗 Coches' : '🚗 Cotxes';
    if (vType === 'Mixt') return isEs ? '🏍️🚗 Mixto' : '🏍️🚗 Mixt';
    return '🏍️ Motos';
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 46, paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>📅 Agenda del Motor</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <TouchableOpacity onPress={() => { setActiveTab("events"); setCreating((v) => !v); }} style={{ backgroundColor: "#FF6600", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Ionicons name="add-circle" size={16} color="#FFF" />
              <Text style={{ color: "#FFF", fontWeight: "900", fontSize: 12 }}>{isEs ? "Añadir" : "Afegir"}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'trackday' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('trackday')}>
            <Text style={{ color: activeTab === 'trackday' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>🏁 Trackdays</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'events' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('events')}>
            <Text style={{ color: activeTab === 'events' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{isEs ? '🏍️ Eventos' : '🏍️ Events'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, backgroundColor: activeTab === 'portals' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setActiveTab('portals')}>
            <Text style={{ color: activeTab === 'portals' ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{isEs ? '🌐 Portales' : '🌐 Portals'}</Text>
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
            placeholder={isEs ? 'Buscar circuito, ciudad, organizador o fecha...' : 'Cercar circuit, ciutat, organitzador o data...'}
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
            { k: 'ALL', label: isEs ? 'Todos' : 'Tots' },
            { k: 'Motos', label: '🏍️ Motos' },
            { k: 'Cotxes', label: isEs ? '🚗 Coches' : '🚗 Cotxes' },
          ].map((f) => (
            <TouchableOpacity key={f.k} style={{ flex: 1, backgroundColor: vehicleFilter === f.k ? '#FF6600' : '#151921', borderRadius: 8, paddingVertical: 6, alignItems: 'center' }} onPress={() => setVehicleFilter(f.k)}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <ScrollView style={{ flex: 1 }}>
          <TouchableOpacity style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 12 }} onPress={() => setCreating((v) => !v)}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 12 }}>
              {creating ? (isEs ? 'Cancelar' : 'Cancel·lar') : activeTab === 'trackday' ? (isEs ? '+ PUBLICAR TRACKDAY / TANDAS' : '+ PUBLICAR TRACKDAY / TANDADES') : (isEs ? '+ PUBLICAR EVENTO' : '+ PUBLICAR EVENT')}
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
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={activeTab === 'trackday' ? (isEs ? 'Título (ej: Tandas libres por niveles)' : 'Títol (ex: Tandes lliures per nivells)') : (isEs ? 'Título del evento' : 'Títol de l’event')} placeholderTextColor="#8A94A6" value={title} onChangeText={setTitle} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={isEs ? 'Organizador (ej: Motor Extremo, Motoclub...)' : 'Organitzador (ex: Motor Extremo, Motoclub...)'} placeholderTextColor="#8A94A6" value={organizer} onChangeText={setOrganizer} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder="Data (AAAA-MM-DD, ex: 2026-12-20)" placeholderTextColor="#8A94A6" value={dateStr} onChangeText={setDateStr} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF' }} placeholder={activeTab === 'trackday' ? (isEs ? 'Circuito (ej: Montmeló, Alcarràs, Castellolí...)' : 'Circuit (ex: Montmeló, Alcarràs, Castellolí...)') : (isEs ? 'Población o punto de encuentro (usará tu GPS)' : 'Població o punt de trobada (farà servir el teu GPS)')} placeholderTextColor="#8A94A6" value={locationName} onChangeText={setLocationName} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, padding: 10, color: '#FFFFFF' }} autoCapitalize="none" keyboardType="url" placeholder={activeTab === 'trackday' ? (isEs ? '🔗 Enlace de inscripción e información (https://...)' : '🔗 Enllaç d’inscripció i informació (https://...)') : (isEs ? '🔗 Enlace web o inscripción (opcional)' : '🔗 Enllaç web o inscripció (opcional)')} placeholderTextColor="#8A94A6" value={url} onChangeText={setUrl} />
              <TextInput style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, padding: 10, color: '#FFFFFF', minHeight: 68, textAlignVertical: 'top' }} multiline placeholder={activeTab === 'trackday' ? (isEs ? 'Niveles, horarios, precios, servicio de neumáticos...' : 'Nivells, horaris, preus, servei de pneumàtics...') : (isEs ? 'Explicación del evento, horarios, programa...' : 'Explicació de l’event, horaris, programa...')} placeholderTextColor="#8A94A6" value={description} onChangeText={setDescription} />
              <TouchableOpacity disabled={saving} style={{ backgroundColor: '#00E676', borderRadius: 8, paddingVertical: 10, alignItems: 'center' }} onPress={handlePublish}>
                <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{saving ? '...' : (isEs ? 'GUARDAR EN LA AGENDA' : 'DESAR A L’AGENDA')}</Text>
              </TouchableOpacity>
            </View>
          )}
          {filteredEvents.length === 0 && (
            <Text style={{ color: '#8A94A6', textAlign: 'center', marginTop: 24, fontSize: 13 }}>
              {activeTab === 'trackday' ? (isEs ? 'Aún no hay trackdays publicados. ¡Publica el primero con su enlace de inscripción!' : 'Encara no hi ha trackdays publicats. Publica el primer amb el seu enllaç d’inscripció!') : (isEs ? 'Aún no hay eventos publicados en esta pestaña.' : 'Encara no hi ha events publicats en aquesta pestanya.')}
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
                    {!!ev.organizer && <Text style={{ color: '#FFD600', fontSize: 11, fontWeight: '700', marginTop: 2 }}>{isEs ? 'Organiza:' : 'Organitza:'} {ev.organizer}</Text>}
                    {!!ev.locationName && <Text style={{ color: '#8A94A6', fontSize: 12, marginTop: 2 }}>{ev.locationName}</Text>}
                  </View>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color="#00E676" />
                </View>
                {isOpen && (
                  <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#252C3A', gap: 8 }}>
                    <Text style={{ color: '#E2E8F0', fontSize: 13, lineHeight: 19 }}>
                      {ev.description || (isEs ? 'Evento publicado por la comunidad RoadCrew.' : 'Event publicat per la comunitat RoadCrew.')}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      {!!ev.url && (
                        <TouchableOpacity style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 8, paddingVertical: 9, alignItems: 'center' }} onPress={() => Linking.openURL(ev.url.startsWith('http') ? ev.url : `https://${ev.url}`).catch(() => {})}>
                          <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 12 }}>{isEs ? '🔗 Inscripción e info' : '🔗 Inscripció i info'}</Text>
                        </TouchableOpacity>
                      )}
                      {Number.isFinite(Number(ev.latitude)) && Number(ev.latitude) !== 0 && (
                        <TouchableOpacity style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingVertical: 9, alignItems: 'center' }} onPress={() => { onClose(); onNavigateToPoint({ latitude: Number(ev.latitude), longitude: Number(ev.longitude) }, ev.title); }}>
                          <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 12 }}>{isEs ? '🧭 Ir allí' : '🧭 Anar-hi'}</Text>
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
