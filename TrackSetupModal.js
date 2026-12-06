import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const TEXTS = {
  ca: { title: 'Setup i Pneumàtics · Pre-Tanda', tireSec: 'PNEUMÀTICS I PRESSIONS', tireModel: 'Model / Compost (ex. Supercorsa SC2)', tireSizes: 'Mides (ex. 120/70 · 200/55)', frontPress: 'Pressió Davant (bar)', rearPress: 'Pressió Darrere (bar)', geomSec: 'GEOMETRIA I SUSPENSIONS', camber: 'Caigudes / Camber (ex. -2.5° / -1.8°)', toe: 'Convergència / Toe (ex. +0.10° / +0.20°)', caster: 'Avanç / Suspensió (ex. Fork +2 clicks)', notes: 'Observacions (ex. asfalt humit, canvi de pastilles...)', skip: 'Saltar ⏭️', saveGo: 'Desar i Correr 🏁' },
  es: { title: 'Setup y Neumáticos · Pre-Tanda', tireSec: 'NEUMÁTICOS Y PRESIONES', tireModel: 'Modelo / Compuesto (ej. Supercorsa SC2)', tireSizes: 'Medidas (ej. 120/70 · 200/55)', frontPress: 'Presión Delantera (bar)', rearPress: 'Presión Trasera (bar)', geomSec: 'GEOMETRÍA Y SUSPENSIONES', camber: 'Caídas / Camber (ej. -2.5° / -1.8°)', toe: 'Convergencia / Toe (ej. +0.10° / +0.20°)', caster: 'Avance / Suspensión (ej. Horquilla +2 clicks)', notes: 'Observaciones (ej. asfalto húmedo, pastillas nuevas...)', skip: 'Saltar ⏭️', saveGo: 'Guardar y Correr 🏁' },
  en: { title: 'Setup & Tires · Pre-Session', tireSec: 'TIRES & PRESSURES', tireModel: 'Model / Compound (e.g. Supercorsa SC2)', tireSizes: 'Sizes (e.g. 120/70 · 200/55)', frontPress: 'Front Pressure (bar)', rearPress: 'Rear Pressure (bar)', geomSec: 'GEOMETRY & SUSPENSION', camber: 'Camber (e.g. -2.5° / -1.8°)', toe: 'Toe (e.g. +0.10° / +0.20°)', caster: 'Caster / Suspension (e.g. Fork +2 clicks)', notes: 'Notes / Observations (e.g. damp track, new brake pads...)', skip: 'Skip ⏭️', saveGo: 'Save & Race 🏁' },
  fr: { title: 'Réglages & Pneus · Pré-Session', tireSec: 'PNEUS ET PRESSIONS', tireModel: 'Modèle / Gomme (ex. Supercorsa SC2)', tireSizes: 'Dimensions (ex. 120/70 · 200/55)', frontPress: 'Pression Avant (bar)', rearPress: 'Pression Arrière (bar)', geomSec: 'GÉOMÉTRIE & SUSPENSIONS', camber: 'Carrossage / Camber (ex. -2.5°)', toe: 'Parallélisme / Toe (ex. +0.10°)', caster: 'Chasse / Suspension (ex. Fourche +2)', notes: 'Observations (ex. piste humide, plaquettes neuves...)', skip: 'Passer ⏭️', saveGo: 'Enregistrer & Rouler 🏁' },
  de: { title: 'Setup & Reifen · Vor dem Turn', tireSec: 'REIFEN & LUFTDRUCK', tireModel: 'Modell / Mischung (z.B. Supercorsa SC2)', tireSizes: 'Größen (z.B. 120/70 · 200/55)', frontPress: 'Druck Vorne (bar)', rearPress: 'Druck Hinten (bar)', geomSec: 'GEOMETRIE & FAHRWERK', camber: 'Sturz / Camber (z.B. -2.5°)', toe: 'Spur / Toe (z.B. +0.10°)', caster: 'Nachlauf / Fahrwerk (z.B. Gabel +2)', notes: 'Notizen / Beobachtungen (z.B. feuchte Strecke...)', skip: 'Überspringen ⏭️', saveGo: 'Speichern & Fahren 🏁' },
};

export default function TrackSetupModal({ visible, vehicle, circuitName, weatherTempC, languageCode = 'ca', onSkip, onConfirm }) {
  const L = TEXTS[languageCode] || TEXTS.en;
  const vKey = `roadcrew_track_setup_${vehicle?.id || 'default'}`;
  const [setup, setSetup] = useState({ tireModel: '', tireSizes: '', frontPress: '', rearPress: '', camber: '', toe: '', caster: '', notes: '' });

  useEffect(() => {
    if (!visible) return;
    AsyncStorage.getItem(vKey).then((raw) => {
      if (raw) { try { setSetup((prev) => ({ ...prev, ...JSON.parse(raw) })); } catch {} }
    }).catch(() => {});
  }, [visible, vKey]);

  const handleSave = () => {
    const payload = { ...setup, weatherTempC: weatherTempC ?? null, savedAt: new Date().toISOString() };
    AsyncStorage.setItem(vKey, JSON.stringify(payload)).catch(() => {});
    onConfirm?.(payload);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onSkip}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: '#151921', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: '#00E676', padding: 16, maxHeight: '88%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 15 }}>🔧 {L.title}</Text>
            <TouchableOpacity onPress={onSkip}><Ionicons name="close" size={24} color="#A9B4C2" /></TouchableOpacity>
          </View>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 13, marginBottom: 10 }}>
            🏁 {circuitName || 'Circuit'} · 🏍️ {vehicle?.name || 'Vehicle'}{typeof weatherTempC === 'number' ? ` · 🌡️ ${weatherTempC.toFixed(1)}°C` : ''}
          </Text>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '900', marginBottom: 6 }}>{L.tireSec}</Text>
            <TextInput style={inp} placeholder={L.tireModel} placeholderTextColor="#6E7A8A" value={setup.tireModel} onChangeText={(v) => setSetup({ ...setup, tireModel: v })} />
            <TextInput style={inp} placeholder={L.tireSizes} placeholderTextColor="#6E7A8A" value={setup.tireSizes} onChangeText={(v) => setSetup({ ...setup, tireSizes: v })} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[inp, { flex: 1 }]} placeholder={L.frontPress} placeholderTextColor="#6E7A8A" keyboardType="decimal-pad" value={setup.frontPress} onChangeText={(v) => setSetup({ ...setup, frontPress: v })} />
              <TextInput style={[inp, { flex: 1 }]} placeholder={L.rearPress} placeholderTextColor="#6E7A8A" keyboardType="decimal-pad" value={setup.rearPress} onChangeText={(v) => setSetup({ ...setup, rearPress: v })} />
            </View>
            <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '900', marginTop: 8, marginBottom: 6 }}>{L.geomSec}</Text>
            <TextInput style={inp} placeholder={L.camber} placeholderTextColor="#6E7A8A" value={setup.camber} onChangeText={(v) => setSetup({ ...setup, camber: v })} />
            <TextInput style={inp} placeholder={L.toe} placeholderTextColor="#6E7A8A" value={setup.toe} onChangeText={(v) => setSetup({ ...setup, toe: v })} />
            <TextInput style={inp} placeholder={L.caster} placeholderTextColor="#6E7A8A" value={setup.caster} onChangeText={(v) => setSetup({ ...setup, caster: v })} />
            <TextInput style={[inp, { minHeight: 62, textAlignVertical: 'top' }]} multiline placeholder={L.notes} placeholderTextColor="#6E7A8A" value={setup.notes} onChangeText={(v) => setSetup({ ...setup, notes: v })} />
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity onPress={onSkip} style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#3A4454', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#A9B4C2', fontWeight: '900', fontSize: 13 }}>{L.skip}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={{ flex: 1.4, backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }}>
              <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{L.saveGo}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const inp = { backgroundColor: '#0B0D10', color: '#FFFFFF', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, marginBottom: 8 };
