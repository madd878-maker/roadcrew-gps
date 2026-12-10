import React, { useEffect, useState } from 'react';
import { LogBox, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Polygon, Polyline, Stop } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CatPointerView, ComicMissileView, DogPointerView, HudManeuverPointerView, MotoRiderPointerView, PacRiderPointerView, RallyDriftPointerView, UfoPointerView } from './AnimatedPointers';

function fmtLap(ms) {
  const s = Math.max(0, Number(ms) || 0);
  const m = Math.floor(s / 60000), sec = Math.floor((s % 60000) / 1000), cs = Math.floor((s % 1000) / 10);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export default function AndroidAutoRoot() {
  const bridge = global.__ROADCREW_AUTO__;
  const [st, setSt] = useState(() => bridge?.getAutoState?.() || {});
  const [manualMode, setManualMode] = useState(null);

  useEffect(() => {
    try { LogBox.ignoreAllLogs(true); } catch {}
    if (!bridge?.subscribeAutoState) return;
    setSt(bridge.getAutoState());
    return bridge.subscribeAutoState(setSt);
  }, []);

  useEffect(() => {
    if (st.activeCircuitName) setManualMode('circuit');
    else if (manualMode === 'circuit') setManualMode(null);
  }, [st.activeCircuitName]);

  const mode = manualMode || (st.activeCircuitName ? 'circuit' : 'gps');
  const loc = st.location || { latitude: 41.3851, longitude: 2.1734, heading: 0 };
  const route = Array.isArray(st.routeCoordinates) ? st.routeCoordinates : [];
  const hazards = Array.isArray(st.dangerMarkers) ? st.dangerMarkers.slice(0, 20) : [];
  const distM = Math.round(st.nextStepDistanceM || 0);
  const distTxt = distM >= 1000 ? `${(distM / 1000).toFixed(1)} km` : distM > 0 ? `${distM} m` : '';
  const spd = Math.round(st.speedKmh || 0);
  const limit = Number(st.speedLimitKmh) || 0;
  const overLimit = limit > 0 && spd > limit;
  const ptr = st.pointerIcon || 'hud_neon';
  const fire = (id) => bridge?.triggerAutoAction?.(id);
  const bestMs = Number(st.bestCircuitLapMs) || 0, curMs = Number(st.currentCircuitLapMs) || 0;
  const delta = bestMs > 0 && curMs > 0 ? curMs - bestMs : 0;

  const renderPointer = () => {
    if (ptr === 'moto_rider') return <MotoRiderPointerView speedKmh={spd} size={56} />;
    if (ptr === 'rally_drift') return <RallyDriftPointerView speedKmh={spd} size={56} />;
    if (ptr === 'ufo_beam') return <UfoPointerView speedKmh={spd} size={56} />;
    if (ptr === 'pac_rider') return <PacRiderPointerView speedKmh={spd} size={54} />;
    if (ptr === 'cat') return <CatPointerView speedKmh={spd} size={54} />;
    if (ptr === 'dog') return <DogPointerView speedKmh={spd} size={54} />;
    if (ptr.startsWith('missile')) return <ComicMissileView speedKmh={spd} size={56} variant={ptr} />;
    return <HudManeuverPointerView styleType={ptr === 'hud_road' ? 'road' : 'neon'} iconName={st.stepIcon || 'navigation'} distanceM={distM} hasRoute={Boolean(st.destinationLabel)} heading={loc.heading || 0} speedKmh={spd} speedLimitKmh={limit || null} size={60} />;
  };

  const projectPt = (lat, lon) => {
    const hRad = ((loc.heading || 0) * Math.PI) / 180;
    const dy = (lat - loc.latitude) * 111320;
    const dx = (lon - loc.longitude) * 111320 * Math.cos((loc.latitude * Math.PI) / 180);
    const rx = dx * Math.cos(-hRad) - dy * Math.sin(-hRad);
    const ry = dx * Math.sin(-hRad) + dy * Math.cos(-hRad);
    return { x: 266 + Math.max(-235, Math.min(235, rx * 0.35)), y: 148 - Math.max(-115, Math.min(100, ry * 0.35)) };
  };

  return (
    <View style={s.box}>
      {mode === 'gps' ? (
        <>
          <View style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%" viewBox="0 0 533 266">
              <Defs>
                <LinearGradient id="roadGlow" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#00E676" stopOpacity="0.04" />
                  <Stop offset="1" stopColor="#00E676" stopOpacity="0.26" />
                </LinearGradient>
              </Defs>
              <Circle cx="266" cy="148" r="56" stroke="#1E2634" strokeWidth="1.2" fill="none" />
              <Circle cx="266" cy="148" r="108" stroke="#19202C" strokeWidth="1.2" strokeDasharray="5,5" fill="none" />
              <Circle cx="266" cy="148" r="160" stroke="#151B26" strokeWidth="1" fill="none" />
              <Line x1="266" y1="0" x2="266" y2="266" stroke="#18202C" strokeWidth="1" />
              <Line x1="0" y1="148" x2="533" y2="148" stroke="#18202C" strokeWidth="1" />
              <Polygon points="216,266 250,72 282,72 316,266" fill="url(#roadGlow)" />
              <Line x1="250" y1="72" x2="216" y2="266" stroke="#253042" strokeWidth="2" />
              <Line x1="282" y1="72" x2="316" y2="266" stroke="#253042" strokeWidth="2" />
              {route.length > 1 && st.location && <Polyline points={route.slice(0, 60).map((p) => { const pt = projectPt(p.latitude, p.longitude); return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`; }).join(' ')} fill="none" stroke="#00E676" strokeWidth="5" strokeLinecap="round" />}
              {hazards.map((h, i) => {
                if (!Number.isFinite(h?.latitude) || !st.location) return null;
                const pt = projectPt(h.latitude, h.longitude);
                const c = h.hazardType === 'police' ? '#38BDF8' : h.hazardType === 'roadwork' ? '#FF9100' : '#FFD600';
                return <Circle key={h.id || i} cx={pt.x} cy={pt.y} r="7" fill={c} stroke="#0B0D10" strokeWidth="2" />;
              })}
            </Svg>
            <View style={{ position: 'absolute', left: '50%', top: 118, marginLeft: -28 }} pointerEvents="none">{renderPointer()}</View>
          </View>
          <View style={s.navCard}>
            <View style={s.navIconBox}><MaterialCommunityIcons name={st.radarAlert ? 'radar' : (st.stepIcon || 'navigation')} size={24} color={st.radarAlert ? '#FF5252' : '#00E676'} /></View>
            <View style={{ flex: 1 }}>
              <View style={s.row}><Text style={s.w}>ROAD<Text style={s.g}>CREW</Text></Text><Text style={s.sub} numberOfLines={1}>{st.destinationLabel ? ` · ${st.destinationLabel}` : ' · GPS LLIURE'}</Text></View>
              {st.radarAlert ? <Text style={s.rad} numberOfLines={1}>{st.radarAlert}</Text>
                : st.nextInstruction ? <Text style={s.ins} numberOfLines={1}>{distTxt ? `${distTxt} · ` : ''}{st.nextInstruction}</Text>
                : <Text style={s.idle} numberOfLines={1}>Radar i avisos comunitaris actius</Text>}
            </View>
          </View>
          <View style={s.hudRight}>
            {limit > 0 && <View style={s.limitSign}><Text style={s.limitTxt}>{limit}</Text></View>}
            <View style={[s.spd, overLimit && { borderColor: '#FF3B30' }]}><Text style={[s.spdV, overLimit && { color: '#FF5252' }]}>{spd}</Text><Text style={s.spdU}>KM/H</Text></View>
          </View>
          <View style={s.bar}>
            <TouchableOpacity onPress={() => fire('police')} style={[s.btn, { borderColor: '#38BDF8' }]}><MaterialCommunityIcons name="shield-alert" size={17} color="#38BDF8" /><Text style={[s.btnT, { color: '#38BDF8' }]}>Policia</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => fire('roadwork')} style={[s.btn, { borderColor: '#FF9100' }]}><MaterialCommunityIcons name="cone" size={17} color="#FF9100" /><Text style={[s.btnT, { color: '#FF9100' }]}>Obres</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => fire('hazard')} style={[s.btn, { borderColor: '#FFD600' }]}><Ionicons name="warning" size={17} color="#FFD600" /><Text style={[s.btnT, { color: '#FFD600' }]}>Grava</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setManualMode('circuit')} style={[s.btn, { borderColor: '#00E676' }]}><Ionicons name="stopwatch" size={17} color="#00E676" /><Text style={[s.btnT, { color: '#00E676' }]}>Circuit</Text></TouchableOpacity>
          </View>
        </>
      ) : (
        <View style={s.cBox}>
          <View style={s.row}><Text style={s.w}>ROAD<Text style={s.g}>CREW</Text> · 🏁 {st.activeCircuitName || 'MODE CIRCUIT'}</Text><TouchableOpacity onPress={() => setManualMode('gps')} style={s.pill}><Text style={s.pillT}>🗺️ MAPA</Text></TouchableOpacity></View>
          <View style={{ flex: 1, flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <View style={s.lapCard}>
              <View style={s.row}><Text style={s.sub}>VOLTA {st.circuitLapCount || 1}</Text><Text style={{ color: st.circuitLapRunning ? '#00E676' : '#FFD600', fontWeight: '900', fontSize: 12 }}>{st.circuitLapRunning ? '● EN PISTA' : '⏸️ BOXES'}</Text></View>
              <Text style={s.bigT}>{fmtLap(curMs)}</Text>
              <View style={[s.deltaStrip, { backgroundColor: delta <= 0 ? 'rgba(0,230,118,0.18)' : 'rgba(255,59,48,0.2)', borderColor: delta <= 0 ? '#00E676' : '#FF3B30' }]}>
                <Text style={{ color: delta <= 0 ? '#00E676' : '#FF5252', fontWeight: '900', fontSize: 13 }}>{bestMs > 0 ? `${delta <= 0 ? '-' : '+'}${(Math.abs(delta) / 1000).toFixed(2)}s vs Millor (${fmtLap(bestMs)})` : 'Creua meta per marcar referència'}</Text>
              </View>
            </View>
            <View style={{ width: 112, gap: 8 }}>
              <View style={[s.lapCard, { alignItems: 'center', borderColor: '#00E676' }]}><Text style={s.spdV}>{spd}</Text><Text style={s.spdU}>KM/H</Text></View>
              {st.activeCircuitName ? <TouchableOpacity onPress={() => fire('toggleLapTimer')} style={[s.btn, { borderColor: st.circuitLapRunning ? '#FFD600' : '#00E676' }]}><Text style={[s.btnT, { color: st.circuitLapRunning ? '#FFD600' : '#00E676' }]}>{st.circuitLapRunning ? '⏸️ BOXES' : '▶️ PISTA'}</Text></TouchableOpacity> : null}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flex: 1, backgroundColor: '#0B0D10' },
  navCard: { position: 'absolute', top: 10, left: 12, right: 205, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(21,25,33,0.95)', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  navIconBox: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  w: { color: '#FFF', fontSize: 12, fontWeight: '900' }, g: { color: '#00E676', fontWeight: '900' },
  sub: { color: '#A9B4C2', fontSize: 11, fontWeight: '700', flex: 1 },
  rad: { color: '#FF5252', fontSize: 14, fontWeight: '900', marginTop: 2 },
  ins: { color: '#FFF', fontSize: 14, fontWeight: '800', marginTop: 2 },
  idle: { color: '#8A94A6', fontSize: 12, fontWeight: '700', marginTop: 2 },
  hudRight: { position: 'absolute', top: 10, right: 54, flexDirection: 'row', alignItems: 'center', gap: 8 },
  limitSign: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFF', borderWidth: 4, borderColor: '#E53935', alignItems: 'center', justifyContent: 'center' },
  limitTxt: { color: '#111', fontSize: 16, fontWeight: '900' },
  spd: { width: 84, backgroundColor: 'rgba(21,25,33,0.95)', borderWidth: 2, borderColor: '#00E676', borderRadius: 12, paddingVertical: 5, alignItems: 'center' },
  spdV: { color: '#FFF', fontSize: 25, fontWeight: '900', fontFamily: 'monospace' },
  spdU: { color: '#00E676', fontSize: 9, fontWeight: '900' },
  bar: { position: 'absolute', bottom: 10, left: 12, right: 12, flexDirection: 'row', gap: 8 },
  btn: { flex: 1, flexDirection: 'row', gap: 6, backgroundColor: 'rgba(21,25,33,0.95)', borderWidth: 1.5, borderRadius: 11, paddingVertical: 9, alignItems: 'center', justifyContent: 'center' },
  btnT: { fontSize: 13, fontWeight: '900' },
  pill: { backgroundColor: '#1E2532', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  pillT: { color: '#00E676', fontSize: 11, fontWeight: '900' },
  cBox: { flex: 1, backgroundColor: '#0B0D10', padding: 12, paddingRight: 54 },
  lapCard: { flex: 1, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 14, padding: 12, justifyContent: 'space-between' },
  bigT: { color: '#FFF', fontSize: 44, fontWeight: '900', fontFamily: 'monospace' },
  deltaStrip: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
});
