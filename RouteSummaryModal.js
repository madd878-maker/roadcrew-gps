import React from 'react';
import { Modal, Share, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { buildGpxString } from './gpxTools';

const L = {
  ca: { title: 'Resum de Ruta', dist: 'Distància', time: 'Durada', avg: 'Vel. Mitjana', turns: 'Revolts', exportGpx: 'Exportar GPX', done: 'Fet 🏁' },
  es: { title: 'Resumen de Ruta', dist: 'Distancia', time: 'Duración', avg: 'Vel. Media', turns: 'Curvas', exportGpx: 'Exportar GPX', done: 'Listo 🏁' },
  en: { title: 'Route Summary', dist: 'Distance', time: 'Duration', avg: 'Avg Speed', turns: 'Corners', exportGpx: 'Export GPX', done: 'Done 🏁' },
  fr: { title: 'Résumé d’Itinéraire', dist: 'Distance', time: 'Durée', avg: 'Vit. Moyenne', turns: 'Virages', exportGpx: 'Exporter GPX', done: 'Terminé 🏁' },
  de: { title: 'Routenübersicht', dist: 'Distanz', time: 'Dauer', avg: 'Ø Tempo', turns: 'Kurven', exportGpx: 'GPX Export', done: 'Fertig 🏁' },
};

function countTurns(coords = []) {
  if (!Array.isArray(coords) || coords.length < 3) return 0;
  let turns = 0;
  for (let i = 1; i < coords.length - 1; i++) {
    const a1 = Math.atan2(coords[i].longitude - coords[i - 1].longitude, coords[i].latitude - coords[i - 1].latitude);
    const a2 = Math.atan2(coords[i + 1].longitude - coords[i].longitude, coords[i + 1].latitude - coords[i].latitude);
    let diff = Math.abs((a2 - a1) * (180 / Math.PI));
    if (diff > 180) diff = 360 - diff;
    if (diff >= 28 && diff <= 165) turns += 1;
  }
  return turns;
}

export default function RouteSummaryModal({ route, languageCode = 'ca', onClose }) {
  if (!route) return null;
  const T = L[languageCode] || L.en;
  const distKm = Number(route.distanceKm) || 0;
  const durMs = Math.max(0, (Number(route.endedAt) || 0) - (Number(route.startedAt) || 0));
  const mins = Math.max(1, Math.round(durMs / 60000));
  const avgKmh = durMs > 10000 ? Math.round((distKm / (durMs / 3600000))) : 0;
  const turns = countTurns(route.coordinates);

  const handleExportGpx = () => {
    const gpx = buildGpxString(route.name || 'RoadCrew Route', route.coordinates || []);
    Share.share({ title: `${route.name || 'Route'}.gpx`, message: gpx }).catch(() => {});
  };

  return (
    <Modal visible={Boolean(route)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.84)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: '#151921', borderRadius: 18, borderWidth: 1.5, borderColor: '#00E676', padding: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 16 }}>🏁 {T.title}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color="#A9B4C2" /></TouchableOpacity>
          </View>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 13, marginBottom: 14 }} numberOfLines={2}>{route.name}</Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <Box label={T.dist} val={`${distKm.toFixed(1)} km`} />
            <Box label={T.time} val={mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`} />
            <Box label={T.avg} val={`${avgKmh} km/h`} />
            <Box label={T.turns} val={`${turns}`} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity onPress={handleExportGpx} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 12, paddingVertical: 12 }}>
              <Ionicons name="share-outline" size={18} color="#00E676" />
              <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 13 }}>{T.exportGpx}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{T.done}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Box({ label, val }) {
  return (
    <View style={{ width: '48%', backgroundColor: '#0B0D10', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 10, alignItems: 'center' }}>
      <Text style={{ color: '#8A94A6', fontSize: 10, fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: '#00E676', fontSize: 17, fontWeight: '900', fontFamily: 'monospace', marginTop: 2 }}>{val}</Text>
    </View>
  );
}
