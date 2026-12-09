import React, { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Line, Polyline, Text as SvgText } from 'react-native-svg';

export const OBD_KEYS = ['speed', 'rpm', 'throttle', 'oilT', 'coolT', 'oilP', 'boost', 'fuel', 'volt'];
const DEFAULT_METRICS = ['oilT', 'coolT', 'oilP', 'boost', 'rpm'];
export const DEFAULT_OBD_UNITS = { speed: 'kmh', pressure: 'bar', temp: 'C', fuel: 'l100' };

export function convertObdValue(kind, raw, units = DEFAULT_OBD_UNITS) {
  if (raw == null || Number.isNaN(Number(raw))) return null;
  const v = Number(raw);
  if (kind === 'speed') return units.speed === 'mph' ? +(v * 0.621371).toFixed(1) : +v.toFixed(1);
  if (kind === 'pressure') return units.pressure === 'psi' ? +(v * 14.5038).toFixed(1) : units.pressure === 'kpa' ? Math.round(v * 100) : +v.toFixed(2);
  if (kind === 'temp') return units.temp === 'F' ? Math.round((v * 9) / 5 + 32) : Math.round(v);
  if (kind === 'fuel') return units.fuel === 'mpg' ? (v > 0 ? +(235.215 / v).toFixed(1) : 0) : +v.toFixed(1);
  return +v.toFixed(1);
}

export function getObdUnitLabel(kind, units = DEFAULT_OBD_UNITS) {
  if (kind === 'speed') return units.speed === 'mph' ? 'mph' : 'km/h';
  if (kind === 'pressure') return units.pressure === 'psi' ? 'psi' : units.pressure === 'kpa' ? 'kPa' : 'bar';
  if (kind === 'temp') return units.temp === 'F' ? '°F' : '°C';
  if (kind === 'fuel') return units.fuel === 'mpg' ? 'mpg' : 'L/100km';
  if (kind === 'rpm') return 'rpm';
  if (kind === 'pct') return '%';
  if (kind === 'volt') return 'V';
  return '';
}

const L = {
  ca: { title: 'TELEMETRIA OBD2', cfgTitle: 'Paràmetres i Unitats OBD2', done: 'Fet', unitsHdr: 'UNITATS DE MESURA', tapHint: 'Toca un indicador per veure la gràfica', noSamples: 'Encara no hi ha prou lectures d’aquest sensor. Es dibuixarà automàticament en circular.', speed: 'VELOCITAT', fuel: 'CONSUM', oilT: 'TEMP. OLI', coolT: 'TEMP. AIGUA', oilP: 'PRESS. OLI', boost: 'TURBO', rpm: 'RPM', throttle: 'GAS %', volt: 'BATERIA', wait: 'En espera OBD2', cur: 'Actual', max: 'Màx', avg: 'Mitj', clear: 'Netejar' },
  es: { title: 'TELEMETRÍA OBD2', cfgTitle: 'Parámetros y Unidades OBD2', done: 'Listo', unitsHdr: 'UNIDADES DE MEDIDA', tapHint: 'Toca un indicador para ver su gráfica', noSamples: 'Aún no hay suficientes lecturas de este sensor. Se dibujará automáticamente al circular.', speed: 'VELOCIDAD', fuel: 'CONSUMO', oilT: 'TEMP. ACEITE', coolT: 'TEMP. AGUA', oilP: 'PRES. ACEITE', boost: 'TURBO', rpm: 'RPM', throttle: 'GAS %', volt: 'BATERÍA', wait: 'En espera OBD2', cur: 'Actual', max: 'Máx', avg: 'Med', clear: 'Limpiar' },
  en: { title: 'OBD2 TELEMETRY', cfgTitle: 'OBD2 Parameters & Units', done: 'Done', unitsHdr: 'MEASUREMENT UNITS', tapHint: 'Tap any gauge to view its graph', noSamples: 'Not enough samples from this sensor yet. It will plot automatically while riding.', speed: 'SPEED', fuel: 'FUEL', oilT: 'OIL TEMP', coolT: 'COOLANT', oilP: 'OIL PRESS', boost: 'BOOST', rpm: 'RPM', throttle: 'THROTTLE %', volt: 'BATTERY', wait: 'Waiting OBD2', cur: 'Now', max: 'Max', avg: 'Avg', clear: 'Clear' },
  fr: { title: 'TÉLÉMÉTRIE OBD2', cfgTitle: 'Paramètres et Unités OBD2', done: 'OK', unitsHdr: 'UNITÉS DE MESURE', tapHint: 'Touchez un capteur pour voir le graphique', noSamples: 'Pas encore assez de mesures pour ce capteur.', speed: 'VITESSE', fuel: 'CONSO', oilT: 'TEMP. HUILE', coolT: 'TEMP. EAU', oilP: 'PRESS. HUILE', boost: 'TURBO', rpm: 'TR/MIN', throttle: 'GAZ %', volt: 'BATTERIE', wait: 'Attente OBD2', cur: 'Actuel', max: 'Max', avg: 'Moy', clear: 'Effacer' },
  de: { title: 'OBD2 TELEMETRIE', cfgTitle: 'OBD2-Werte & Einheiten', done: 'Fertig', unitsHdr: 'MASSEINHEITEN', tapHint: 'Anzeige antippen für Verlaufsdiagramm', noSamples: 'Noch nicht genügend Messwerte für diesen Sensor.', speed: 'TEMPO', fuel: 'VERBRAUCH', oilT: 'ÖLTEMP.', coolT: 'WASSER', oilP: 'ÖLDRUCK', boost: 'LADERDRUCK', rpm: 'U/MIN', throttle: 'GAS %', volt: 'BATTERIE', wait: 'Warte OBD2', cur: 'Aktuell', max: 'Max', avg: 'Ø', clear: 'Löschen' },
};

export function ObdConfigModal({ visible, onClose, languageCode = 'ca', selectedMetrics, onChangeMetrics, obdUnits, onChangeUnits }) {
  const T = L[languageCode] || L.en;
  const active = Array.isArray(selectedMetrics) ? selectedMetrics : DEFAULT_METRICS;
  const [localUnits, setLocalUnits] = useState(obdUnits || DEFAULT_OBD_UNITS);
  useEffect(() => {
    if (obdUnits) setLocalUnits(obdUnits);
    else AsyncStorage.getItem('roadcrew_obd_units').then((r) => { if (r) { try { setLocalUnits({ ...DEFAULT_OBD_UNITS, ...JSON.parse(r) }); } catch {} } }).catch(() => {});
  }, [obdUnits, visible]);

  const setUnit = (group, val) => {
    const next = { ...localUnits, [group]: val };
    setLocalUnits(next);
    AsyncStorage.setItem('roadcrew_obd_units', JSON.stringify(next)).catch(() => {});
    onChangeUnits?.(next);
  };
  const toggleKey = (k) => {
    const next = active.includes(k) ? active.filter((x) => x !== k) : [...active, k];
    const finalList = next.length > 0 ? next : [k];
    AsyncStorage.setItem('roadcrew_obd_metrics', JSON.stringify(finalList)).catch(() => {});
    onChangeMetrics?.(finalList);
  };
  const unitRows = [
    { g: 'speed', opts: [{ k: 'kmh', l: 'km/h' }, { k: 'mph', l: 'mph' }] },
    { g: 'pressure', opts: [{ k: 'bar', l: 'bar' }, { k: 'psi', l: 'psi' }, { k: 'kpa', l: 'kPa' }] },
    { g: 'temp', opts: [{ k: 'C', l: '°C' }, { k: 'F', l: '°F' }] },
    { g: 'fuel', opts: [{ k: 'l100', l: 'L/100km' }, { k: 'mpg', l: 'mpg' }] },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 18 }}>
        <View style={{ backgroundColor: '#151921', borderRadius: 16, borderWidth: 1.5, borderColor: '#00E676', padding: 16, maxHeight: '88%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 15 }}>🔌 {T.cfgTitle}</Text>
            <TouchableOpacity onPress={onClose}><Ionicons name="close" size={24} color="#A9B4C2" /></TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{ color: '#8A94A6', fontSize: 11, fontWeight: '900', marginBottom: 6 }}>{T.unitsHdr}</Text>
            {unitRows.map((row) => (
              <View key={row.g} style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                {row.opts.map((o) => {
                  const sel = localUnits[row.g] === o.k;
                  return (
                    <TouchableOpacity key={o.k} onPress={() => setUnit(row.g, o.k)} style={{ flex: 1, paddingVertical: 8, borderRadius: 9, backgroundColor: sel ? '#00E676' : '#0B0D10', borderWidth: 1, borderColor: sel ? '#00E676' : '#252C3A', alignItems: 'center' }}>
                      <Text style={{ color: sel ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 12.5 }}>{o.l}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
            <View style={{ height: 1, backgroundColor: '#252C3A', marginVertical: 8 }} />
            {OBD_KEYS.map((k) => {
              const on = active.includes(k);
              return (
                <TouchableOpacity key={k} onPress={() => toggleKey(k)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0B0D10', borderWidth: 1, borderColor: on ? '#00E676' : '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, marginBottom: 7 }}>
                  <Text style={{ color: on ? '#FFFFFF' : '#8A94A6', fontWeight: '800', fontSize: 13 }}>{T[k]}</Text>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? '#00E676' : '#6E7A8A'} />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity onPress={onClose} style={{ backgroundColor: '#00E676', borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 8 }}>
            <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{T.done}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const METRIC_META = {
  speed: { kind: 'speed', field: 'speedKmh', color: '#00E676' },
  rpm: { kind: 'rpm', field: 'rpm', color: '#FFD600' },
  throttle: { kind: 'pct', field: 'throttlePct', color: '#FF6D00' },
  oilT: { kind: 'temp', field: 'oilTempC', color: '#FF5252' },
  coolT: { kind: 'temp', field: 'coolantTempC', color: '#29B6F6' },
  oilP: { kind: 'pressure', field: 'oilPressBar', color: '#AB47BC' },
  boost: { kind: 'pressure', field: 'boostBar', color: '#00E5FF' },
  fuel: { kind: 'fuel', field: 'fuelL100', color: '#69F0AE' },
  volt: { kind: 'volt', field: 'voltage', color: '#FFA726' },
};

export default function ObdLivePanel({ obdData = null, languageCode = 'ca', enabled: extEnabled, selectedMetrics, obdUnits }) {
  const T = L[languageCode] || L.en;
  const [innerEnabled, setInnerEnabled] = useState(true);
  const [innerMetrics, setInnerMetrics] = useState(DEFAULT_METRICS);
  const [units, setUnits] = useState(obdUnits || DEFAULT_OBD_UNITS);
  const [inspectKey, setInspectKey] = useState(null);
  const samplesRef = useRef([]);
  const enabled = typeof extEnabled === 'boolean' ? extEnabled : innerEnabled;
  const metrics = Array.isArray(selectedMetrics) ? selectedMetrics : innerMetrics;
  const connected = Boolean(obdData?.connected);

  useEffect(() => {
    if (obdUnits) setUnits(obdUnits);
    else AsyncStorage.getItem('roadcrew_obd_units').then((r) => { if (r) { try { setUnits({ ...DEFAULT_OBD_UNITS, ...JSON.parse(r) }); } catch {} } }).catch(() => {});
    if (typeof extEnabled !== 'boolean') AsyncStorage.getItem('roadcrew_obd_panel_enabled').then((v) => { if (v === 'false') setInnerEnabled(false); }).catch(() => {});
    if (!Array.isArray(selectedMetrics)) AsyncStorage.getItem('roadcrew_obd_metrics').then((raw) => { if (raw) { try { setInnerMetrics(JSON.parse(raw)); } catch {} } }).catch(() => {});
  }, [extEnabled, selectedMetrics, obdUnits]);

  useEffect(() => {
    if (!obdData?.connected) return;
    samplesRef.current = [...samplesRef.current.slice(-239), { ...obdData, ts: Date.now() }];
  }, [obdData]);

  if (!enabled) return null;

  const formatMetric = (k) => {
    const meta = METRIC_META[k];
    if (!meta) return '--';
    const val = convertObdValue(meta.kind, obdData?.[meta.field], units);
    const u = getObdUnitLabel(meta.kind, units);
    return val != null ? `${val}${u ? ` ${u}` : ''}` : `--${u ? ` ${u}` : ''}`;
  };

  const activeMeta = inspectKey ? METRIC_META[inspectKey] : null;
  const activeUnit = activeMeta ? getObdUnitLabel(activeMeta.kind, units) : '';
  const series = activeMeta ? samplesRef.current.map((s) => convertObdValue(activeMeta.kind, s?.[activeMeta.field], units)).filter((n) => Number.isFinite(n)) : [];
  const W = 310;
  const H = 135;
  const minV = series.length ? Math.min(...series) : 0;
  const maxV = series.length ? Math.max(...series) : 0;
  const avgV = series.length ? +(series.reduce((a, b) => a + b, 0) / series.length).toFixed(1) : 0;
  const curV = series.length ? series[series.length - 1] : null;
  const pts = series.length >= 2 ? series.map((v, i) => `${(10 + (i / (series.length - 1)) * (W - 20)).toFixed(1)},${(H - 16 - ((v - minV) / Math.max(0.001, maxV - minV)) * (H - 32)).toFixed(1)}`).join(' ') : '';

  return (
    <View style={{ backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: connected ? '#00E676' : '#252C3A', padding: 6, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <Text style={{ color: connected ? '#00E676' : '#8A94A6', fontSize: 11, fontWeight: '900', flex: 1 }} numberOfLines={1}>🔌 {T.title}</Text>
        <Text style={{ color: connected ? '#00E676' : '#FFB300', fontSize: 9, fontWeight: '800' }}>{connected ? 'LIVE' : T.wait}</Text>
      </View>
      {(() => {
        const n = Math.max(1, metrics.length);
        const cols = n <= 2 ? 1 : n <= 6 ? 2 : 3;
        const rows = [];
        for (let i = 0; i < metrics.length; i += cols) rows.push(metrics.slice(i, i + cols));
        const valSize = n <= 2 ? 32 : n <= 4 ? 24 : n <= 6 ? 18 : 15;
        const lblSize = n <= 2 ? 12 : n <= 4 ? 10.5 : 9;
        return (
          <View style={{ flex: 1, gap: 6 }}>
            {rows.map((row, rIdx) => (
              <View key={`r-${rIdx}`} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
                {row.map((k) => (
                  <TouchableOpacity key={k} activeOpacity={0.75} onPress={() => setInspectKey(k)} style={{ flex: 1, backgroundColor: '#0B0D10', borderRadius: 10, borderWidth: 1, borderColor: '#1F2633', paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' }}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#8A94A6', fontSize: lblSize, fontWeight: '800' }}>{T[k]}</Text>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFFFFF', fontSize: valSize, fontWeight: '900', fontFamily: 'monospace', marginTop: 2 }}>{formatMetric(k)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        );
      })()}
      <Modal visible={inspectKey !== null} transparent animationType="fade" onRequestClose={() => setInspectKey(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.86)', justifyContent: 'center', padding: 18 }}>
          <View style={{ backgroundColor: '#151921', borderRadius: 16, borderWidth: 1.5, borderColor: activeMeta?.color || '#00E676', padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: activeMeta?.color || '#00E676', fontWeight: '900', fontSize: 16 }}>📊 {inspectKey ? T[inspectKey] : ''}</Text>
              <TouchableOpacity onPress={() => setInspectKey(null)}><Ionicons name="close" size={26} color="#FFFFFF" /></TouchableOpacity>
            </View>
            {series.length >= 2 ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#0B0D10', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{T.cur}: {curV} {activeUnit}</Text>
                  <Text style={{ color: activeMeta?.color || '#00E676', fontWeight: '900', fontSize: 12 }}>{T.max}: {maxV} {activeUnit}</Text>
                  <Text style={{ color: '#8A94A6', fontWeight: '800', fontSize: 12 }}>{T.avg}: {avgV} {activeUnit}</Text>
                </View>
                <View style={{ backgroundColor: '#0B0D10', borderRadius: 12, padding: 8 }}>
                  <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
                    <Line x1="10" y1={H - 16} x2={W - 10} y2={H - 16} stroke="#252C3A" strokeWidth="1" />
                    <Line x1="10" y1="16" x2={W - 10} y2="16" stroke="#1E2532" strokeWidth="1" strokeDasharray="3,3" />
                    <Polyline fill="none" stroke={activeMeta?.color || '#00E676'} strokeWidth="2.8" points={pts} />
                    <SvgText x="12" y="13" fill="#8A94A6" fontSize="10">{maxV} {activeUnit}</SvgText>
                    <SvgText x="12" y={H - 3} fill="#8A94A6" fontSize="10">{minV} {activeUnit}</SvgText>
                  </Svg>
                </View>
              </>
            ) : (
              <Text style={{ color: '#8A94A6', textAlign: 'center', paddingVertical: 26, fontSize: 13 }}>{T.noSamples}</Text>
            )}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity onPress={() => { samplesRef.current = []; setInspectKey(null); }} style={{ flex: 1, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }}>
                <Text style={{ color: '#8A94A6', fontWeight: '800', fontSize: 12.5 }}>{T.clear}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setInspectKey(null)} style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }}>
                <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 12.5 }}>{T.done}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
