import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const TEXTS = {
  ca: { title: 'Setup i Pneumàtics · Pre-Tanda', tireSec: 'PNEUMÀTICS I PRESSIONS', lblModel: 'Model / Compost', tireModel: 'ex. Supercorsa SC2', lblSizes: 'Mides', tireSizes: 'ex. 120/70 · 200/55', lblFront: 'Pressió Davant (bar)', frontPress: 'ex. 2.1', lblRear: 'Pressió Darrere (bar)', rearPress: 'ex. 1.7', geomSec: 'GEOMETRIA I SUSPENSIONS', lblCamber: 'Caigudes / Camber', camber: 'ex. -2.5° / -1.8°', lblToe: 'Convergència / Toe', toe: 'ex. +0.10° / +0.20°', lblCaster: 'Avanç / Suspensió', caster: 'ex. Fork +2 clicks', lblNotes: 'Observacions', notes: 'ex. asfalt humit, canvi de pastilles...', skip: 'Saltar ⏭️', saveGo: 'Desar i Correr 🏁' },
  es: { title: 'Setup y Neumáticos · Pre-Tanda', tireSec: 'NEUMÁTICOS Y PRESIONES', lblModel: 'Modelo / Compuesto', tireModel: 'ej. Supercorsa SC2', lblSizes: 'Medidas', tireSizes: 'ej. 120/70 · 200/55', lblFront: 'Presión Delantera (bar)', frontPress: 'ej. 2.1', lblRear: 'Presión Trasera (bar)', rearPress: 'ej. 1.7', geomSec: 'GEOMETRÍA Y SUSPENSIONES', lblCamber: 'Caídas / Camber', camber: 'ej. -2.5° / -1.8°', lblToe: 'Convergencia / Toe', toe: 'ej. +0.10° / +0.20°', lblCaster: 'Avance / Suspensión', caster: 'ej. Horquilla +2 clicks', lblNotes: 'Observaciones', notes: 'ej. asfalto húmedo, pastillas nuevas...', skip: 'Saltar ⏭️', saveGo: 'Guardar y Correr 🏁' },
  en: { title: 'Setup & Tires · Pre-Session', tireSec: 'TIRES & PRESSURES', lblModel: 'Model / Compound', tireModel: 'e.g. Supercorsa SC2', lblSizes: 'Sizes', tireSizes: 'e.g. 120/70 · 200/55', lblFront: 'Front Pressure (bar)', frontPress: 'e.g. 2.1', lblRear: 'Rear Pressure (bar)', rearPress: 'e.g. 1.7', geomSec: 'GEOMETRY & SUSPENSION', lblCamber: 'Camber', camber: 'e.g. -2.5° / -1.8°', lblToe: 'Toe', toe: 'e.g. +0.10° / +0.20°', lblCaster: 'Caster / Suspension', caster: 'e.g. Fork +2 clicks', lblNotes: 'Notes / Observations', notes: 'e.g. damp track, new brake pads...', skip: 'Skip ⏭️', saveGo: 'Save & Race 🏁' },
  fr: { title: 'Réglages & Pneus · Pré-Session', tireSec: 'PNEUS ET PRESSIONS', lblModel: 'Modèle / Gomme', tireModel: 'ex. Supercorsa SC2', lblSizes: 'Dimensions', tireSizes: 'ex. 120/70 · 200/55', lblFront: 'Pression Avant (bar)', frontPress: 'ex. 2.1', lblRear: 'Pression Arrière (bar)', rearPress: 'ex. 1.7', geomSec: 'GÉOMÉTRIE & SUSPENSIONS', lblCamber: 'Carrossage / Camber', camber: 'ex. -2.5°', lblToe: 'Parallélisme / Toe', toe: 'ex. +0.10°', lblCaster: 'Chasse / Suspension', caster: 'ex. Fourche +2', lblNotes: 'Observations', notes: 'ex. piste humide, plaquettes neuves...', skip: 'Passer ⏭️', saveGo: 'Enregistrer & Rouler 🏁' },
  de: { title: 'Setup & Reifen · Vor dem Turn', tireSec: 'REIFEN & LUFTDRUCK', lblModel: 'Modell / Mischung', tireModel: 'z.B. Supercorsa SC2', lblSizes: 'Größen', tireSizes: 'z.B. 120/70 · 200/55', lblFront: 'Druck Vorne (bar)', frontPress: 'z.B. 2.1', lblRear: 'Druck Hinten (bar)', rearPress: 'z.B. 1.7', geomSec: 'GEOMETRIE & FAHRWERK', lblCamber: 'Sturz / Camber', camber: 'z.B. -2.5°', lblToe: 'Spur / Toe', toe: 'z.B. +0.10°', lblCaster: 'Nachlauf / Fahrwerk', caster: 'z.B. Gabel +2', lblNotes: 'Notizen / Beobachtungen', notes: 'z.B. feuchte Strecke...', skip: 'Überspringen ⏭️', saveGo: 'Speichern & Fahren 🏁' },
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
            <Text style={lbl}>{L.lblModel}</Text>
            <TextInput style={inp} placeholder={L.tireModel} placeholderTextColor="#6E7A8A" value={setup.tireModel} onChangeText={(v) => setSetup({ ...setup, tireModel: v })} />
            <Text style={lbl}>{L.lblSizes}</Text>
            <TextInput style={inp} placeholder={L.tireSizes} placeholderTextColor="#6E7A8A" value={setup.tireSizes} onChangeText={(v) => setSetup({ ...setup, tireSizes: v })} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Text style={lbl}>{L.lblFront}</Text><TextInput style={inp} placeholder={L.frontPress} placeholderTextColor="#6E7A8A" keyboardType="decimal-pad" value={setup.frontPress} onChangeText={(v) => setSetup({ ...setup, frontPress: v })} /></View>
              <View style={{ flex: 1 }}><Text style={lbl}>{L.lblRear}</Text><TextInput style={inp} placeholder={L.rearPress} placeholderTextColor="#6E7A8A" keyboardType="decimal-pad" value={setup.rearPress} onChangeText={(v) => setSetup({ ...setup, rearPress: v })} /></View>
            </View>
            <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '900', marginTop: 6, marginBottom: 6 }}>{L.geomSec}</Text>
            <Text style={lbl}>{L.lblCamber}</Text>
            <TextInput style={inp} placeholder={L.camber} placeholderTextColor="#6E7A8A" value={setup.camber} onChangeText={(v) => setSetup({ ...setup, camber: v })} />
            <Text style={lbl}>{L.lblToe}</Text>
            <TextInput style={inp} placeholder={L.toe} placeholderTextColor="#6E7A8A" value={setup.toe} onChangeText={(v) => setSetup({ ...setup, toe: v })} />
            <Text style={lbl}>{L.lblCaster}</Text>
            <TextInput style={inp} placeholder={L.caster} placeholderTextColor="#6E7A8A" value={setup.caster} onChangeText={(v) => setSetup({ ...setup, caster: v })} />
            <Text style={lbl}>{L.lblNotes}</Text>
            <TextInput style={[inp, { minHeight: 58, textAlignVertical: 'top' }]} multiline placeholder={L.notes} placeholderTextColor="#6E7A8A" value={setup.notes} onChangeText={(v) => setSetup({ ...setup, notes: v })} />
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

const lbl = { color: '#A9B4C2', fontSize: 10, fontWeight: '700', marginBottom: 3, marginLeft: 2 };
const inp = { backgroundColor: '#0B0D10', color: '#FFFFFF', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13, marginBottom: 8 };
