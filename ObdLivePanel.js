import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Switch, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

export const OBD_KEYS = ['oilT', 'coolT', 'oilP', 'boost', 'rpm', 'throttle', 'volt'];
const DEFAULT_METRICS = ['oilT', 'coolT', 'oilP', 'boost', 'rpm'];

const L = {
  ca: { title: 'TELEMETRIA OBD2', cfgTitle: 'Paràmetres OBD2 a pantalla', done: 'Fet', oilT: 'TEMP. OLI', coolT: 'TEMP. AIGUA', oilP: 'PRESS. OLI', boost: 'TURBO', rpm: 'RPM', throttle: 'ACCEL %', volt: 'BATERIA', wait: 'En espera OBD2' },
  es: { title: 'TELEMETRÍA OBD2', cfgTitle: 'Parámetros OBD2 en pantalla', done: 'Listo', oilT: 'TEMP. ACEITE', coolT: 'TEMP. AGUA', oilP: 'PRES. ACEITE', boost: 'TURBO', rpm: 'RPM', throttle: 'ACEL %', volt: 'BATERÍA', wait: 'En espera OBD2' },
  en: { title: 'OBD2 TELEMETRY', cfgTitle: 'OBD2 Screen Parameters', done: 'Done', oilT: 'OIL TEMP', coolT: 'COOLANT', oilP: 'OIL PRESS', boost: 'BOOST', rpm: 'RPM', throttle: 'THROTTLE %', volt: 'BATTERY', wait: 'Waiting OBD2' },
  fr: { title: 'TÉLÉMÉTRIE OBD2', cfgTitle: 'Paramètres OBD2 à l’écran', done: 'OK', oilT: 'TEMP. HUILE', coolT: 'TEMP. EAU', oilP: 'PRESS. HUILE', boost: 'TURBO', rpm: 'TR/MIN', throttle: 'ACCÉL %', volt: 'BATTERIE', wait: 'Attente OBD2' },
  de: { title: 'OBD2 TELEMETRIE', cfgTitle: 'OBD2-Anzeigewerte', done: 'Fertig', oilT: 'ÖLTEMP.', coolT: 'WASSER', oilP: 'ÖLDRUCK', boost: 'LADERDRUCK', rpm: 'U/MIN', throttle: 'GAS %', volt: 'BATTERIE', wait: 'Warte OBD2' },
};

export function ObdConfigModal({ visible, onClose, languageCode = 'ca', selectedMetrics, onChangeMetrics }) {
  const T = L[languageCode] || L.en;
  const active = Array.isArray(selectedMetrics) ? selectedMetrics : DEFAULT_METRICS;
  const toggleKey = (k) => {
    const next = active.includes(k) ? active.filter((x) => x !== k) : [...active, k];
    const finalList = next.length > 0 ? next : [k];
    AsyncStorage.setItem('roadcrew_obd_metrics', JSON.stringify(finalList)).catch(() => {});
    onChangeMetrics?.(finalList);
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: '#151921', borderRadius: 16, borderWidth: 1, borderColor: '#00E676', padding: 16, maxHeight: '80%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 15 }}>🔌 {T.cfgTitle}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color="#A9B4C2" /></TouchableOpacity>
          </View>
          <ScrollView>
            {OBD_KEYS.map((k) => {
              const on = active.includes(k);
              return (
                <TouchableOpacity key={k} onPress={() => toggleKey(k)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0B0D10', borderWidth: 1, borderColor: on ? '#00E676' : '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 8 }}>
                  <Text style={{ color: on ? '#FFFFFF' : '#8A94A6', fontWeight: '800', fontSize: 13 }}>{T[k]}</Text>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? '#00E676' : '#6E7A8A'} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity onPress={onClose} style={{ backgroundColor: '#00E676', borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 6 }}>
            <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{T.done}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function ObdLivePanel({ obdData = null, languageCode = 'ca', enabled: extEnabled, onToggleEnabled, selectedMetrics }) {
  const T = L[languageCode] || L.en;
  const [innerEnabled, setInnerEnabled] = useState(true);
  const [innerMetrics, setInnerMetrics] = useState(DEFAULT_METRICS);
  const enabled = typeof extEnabled === 'boolean' ? extEnabled : innerEnabled;
  const metrics = Array.isArray(selectedMetrics) ? selectedMetrics : innerMetrics;
  const connected = Boolean(obdData?.connected);

  useEffect(() => {
    if (typeof extEnabled !== 'boolean') {
      AsyncStorage.getItem('roadcrew_obd_panel_enabled').then((v) => { if (v === 'false') setInnerEnabled(false); }).catch(() => {});
    }
    if (!Array.isArray(selectedMetrics)) {
      AsyncStorage.getItem('roadcrew_obd_metrics').then((raw) => { if (raw) { try { setInnerMetrics(JSON.parse(raw)); } catch {} } }).catch(() => {});
    }
  }, [extEnabled, selectedMetrics]);

  const handleToggle = (val) => {
    setInnerEnabled(val);
    AsyncStorage.setItem('roadcrew_obd_panel_enabled', String(val)).catch(() => {});
    onToggleEnabled?.(val);
  };

  if (!enabled) return null;

  const vals = {
    oilT: obdData?.oilTempC != null ? `${obdData.oilTempC}°C` : '--°C',
    coolT: obdData?.coolantTempC != null ? `${obdData.coolantTempC}°C` : '--°C',
    oilP: obdData?.oilPressBar != null ? `${obdData.oilPressBar} bar` : '-- bar',
    boost: obdData?.boostBar != null ? `${obdData.boostBar} bar` : '-- bar',
    rpm: obdData?.rpm != null ? `${obdData.rpm}` : '----',
    throttle: obdData?.throttlePct != null ? `${obdData.throttlePct}%` : '--%',
    volt: obdData?.voltage != null ? `${obdData.voltage}V` : '--.-V',
  };

  return (
    <View style={{ backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: connected ? '#00E676' : '#252C3A', padding: 8, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <Text style={{ color: connected ? '#00E676' : '#8A94A6', fontSize: 11, fontWeight: '900', flex: 1 }} numberOfLines={1}>🔌 {T.title}</Text>
        <Text style={{ color: connected ? '#00E676' : '#FFB300', fontSize: 9, fontWeight: '800', marginRight: 4 }}>{connected ? 'LIVE' : T.wait}</Text>
        <Switch value={enabled} onValueChange={handleToggle} trackColor={{ false: '#252C3A', true: '#00E676' }} thumbColor={enabled ? '#0B0D10' : '#8A94A6'} style={{ transform: [{ scaleX: 0.78 }, { scaleY: 0.78 }] }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {metrics.map((k) => (
          <View key={k} style={{ width: '48%', backgroundColor: '#0B0D10', borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8, alignItems: 'center' }}>
            <Text style={{ color: '#8A94A6', fontSize: 9, fontWeight: '800' }}>{T[k]}</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900', fontFamily: 'monospace', marginTop: 1 }}>{vals[k]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
