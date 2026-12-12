import React, { useEffect, useState } from 'react';
import { Image, LogBox, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CatPointerView, ComicMissileView, DogPointerView, HudManeuverPointerView, MotoRiderPointerView, PacRiderPointerView, RallyDriftPointerView, UfoPointerView } from './AnimatedPointers';

function fmtLap(ms) {
  const s = Math.max(0, Number(ms) || 0);
  const m = Math.floor(s / 60000), sec = Math.floor((s % 60000) / 1000), cs = Math.floor((s % 1000) / 10);
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function latLonToTile(lat, lon, z) {
  const n = Math.pow(2, z);
  const x = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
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

  useEffect(() => {
    if (global.__ROADCREW_AUTO__) {
      global.__ROADCREW_AUTO__.toggleMode = () => setManualMode((m) => (m === 'circuit' ? 'gps' : 'circuit'));
      global.__ROADCREW_AUTO__.getMode = () => manualMode || (st.activeCircuitName ? 'circuit' : 'gps');
    }
  }, [manualMode, st.activeCircuitName]);

  const lang = st.languageCode || 'ca';
  const txL = lang === 'es'
    ? { freeGps: 'GPS Libre · ROADCREW', trackMode: 'MODO CIRCUITO', mapBtn: 'MAPA', lap: 'VUELTA', onTrack: 'EN PISTA', pits: 'BOXES', crossFinish: 'Cruza meta para referencia', peakG: 'PICO G' }
    : lang === 'en'
      ? { freeGps: 'Free GPS · ROADCREW', trackMode: 'TRACK MODE', mapBtn: 'MAP', lap: 'LAP', onTrack: 'ON TRACK', pits: 'PITS', crossFinish: 'Cross finish for baseline', peakG: 'PEAK G' }
      : { freeGps: txL.freeGps, trackMode: txL.trackMode, mapBtn: 'MAPA', lap: 'VOLTA', onTrack: 'EN PISTA', pits: 'BOXES', crossFinish: 'Creua meta per referència', peakG: 'PIC G' };
  const gSt = st.sensorStats || {};
  const peakG = Number(gSt.peakTotalG ?? gSt.maxG ?? 0).toFixed(2);
  const leanDeg = Math.round(Math.abs(Number(gSt.maxLeanDeg ?? gSt.leanAngleDeg ?? 0)));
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
    return <HudManeuverPointerView styleType={ptr === 'hud_road' ? 'road' : 'neon'} iconName={st.stepIcon || 'navigation'} distanceM={distM} hasRoute={Boolean(st.destinationLabel)} heading={loc.heading || 0} speedKmh={spd} speedLimitKmh={limit || null} size={58} />;
  };

  const zoom = 15;
  const centerTile = latLonToTile(loc.latitude, loc.longitude, zoom);
  const baseTx = Math.floor(centerTile.x), baseTy = Math.floor(centerTile.y);
  const offX = (centerTile.x - baseTx) * 256, offY = (centerTile.y - baseTy) * 256;
  const projectPt = (lat, lon) => {
    const t = latLonToTile(lat, lon, zoom);
    return { x: 266 + (t.x - centerTile.x) * 256, y: 133 + (t.y - centerTile.y) * 256 };
  };

  return (
    <View style={s.box}>
      {mode === 'gps' ? (
        <>
          <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${(Boolean(st.destinationLabel) || route.length > 1) ? -(loc.heading || 0) : 0}deg` }] }]}>
            {[-1, 0, 1].map((dy) => [-1, 0, 1].map((dx) => {
              const tx = baseTx + dx, ty = baseTy + dy;
              return (
                <Image key={`${tx}_${ty}`} source={{ uri: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${ty}/${tx}`, headers: { 'User-Agent': 'RoadCrewApp/1.0' } }}
                  style={{ position: 'absolute', width: 256, height: 256, left: 266 - offX + dx * 256, top: 133 - offY + dy * 256, opacity: 0.85 }} />
              );
            }))}
            <Svg width={533} height={266} style={StyleSheet.absoluteFill}>
              {route.length > 1 && st.location && <Polyline points={route.slice(0, 80).map((p) => { const pt = projectPt(p.latitude, p.longitude); return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`; }).join(' ')} fill="none" stroke="#00E676" strokeWidth="5" strokeLinecap="round" />}
              {hazards.map((h, i) => {
                if (!Number.isFinite(h?.latitude) || !st.location) return null;
                const pt = projectPt(h.latitude, h.longitude);
                const c = h.hazardType === 'police' ? '#38BDF8' : h.hazardType === 'roadwork' ? '#FF9100' : '#FFD600';
                return <Circle key={h.id || i} cx={pt.x} cy={pt.y} r="7" fill={c} stroke="#0B0D10" strokeWidth="2" />;
              })}
            </Svg>
          </View>
          <View style={{ position: 'absolute', left: 266 - 28, top: 133 - 28 }} pointerEvents="none">{renderPointer()}</View>

          <View style={s.topLeftBar}>
            <TouchableOpacity onPress={() => fire('police')} style={[s.sqBtn, { borderColor: '#38BDF8' }]}><Ionicons name="shield-checkmark-outline" size={17} color="#38BDF8" /></TouchableOpacity>
            <TouchableOpacity onPress={() => fire('roadwork')} style={[s.sqBtn, { borderColor: '#FF9100' }]}><Ionicons name="construct-outline" size={17} color="#FF9100" /></TouchableOpacity>
            <TouchableOpacity onPress={() => fire('hazard')} style={[s.sqBtn, { borderColor: '#FFD600' }]}><Ionicons name="warning-outline" size={17} color="#FFD600" /></TouchableOpacity>
            <TouchableOpacity onPress={() => setManualMode('circuit')} style={[s.sqBtn, { borderColor: '#00E676' }]}><Ionicons name="stopwatch-outline" size={17} color="#00E676" /></TouchableOpacity>
          </View>

          {(st.radarAlert || st.nextInstruction) && (
            <View style={s.navBox}>
              <MaterialCommunityIcons name={st.radarAlert ? 'radar' : (st.stepIcon || 'navigation')} size={22} color={st.radarAlert ? '#FF5252' : '#00E676'} />
              <Text style={st.navTxt} numberOfLines={3}>{st.radarAlert || `${distTxt ? `${distTxt} · ` : ''}${st.nextInstruction}`}</Text>
            </View>
          )}

          <View style={s.speedBottomLeft}>
            {limit > 0 && <View style={s.limitSign}><Text style={s.limitTxt}>{limit}</Text></View>}
            <View style={[s.spd, overLimit && { borderColor: '#FF3B30' }]}><Text style={[s.spdV, overLimit && { color: '#FF5252' }]}>{spd}</Text><Text style={s.spdU}>KM/H</Text></View>
          </View>

          <View style={s.searchBottomBar}>
            <Ionicons name={st.destinationLabel ? 'navigate' : 'search'} size={17} color="#00E676" />
            <Text style={s.searchTxt} numberOfLines={1}>{st.destinationLabel || txL.freeGps}</Text>
          </View>
        </>
      ) : (
        <View style={s.cBox}>
          <View style={s.row}><Text style={s.w}>ROAD<Text style={s.g}>CREW</Text> · 🏁 {st.activeCircuitName || txL.trackMode}</Text><TouchableOpacity onPress={() => setManualMode('gps')} style={s.pill}><Text style={s.pillT}>🗺️ {txL.mapBtn}</Text></TouchableOpacity></View>
          <View style={{ flex: 1, flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <View style={s.lapCard}>
              <View style={s.row}><Text style={s.sub}>{txL.lap} {st.circuitLapCount || 1}</Text><Text style={{ color: st.circuitLapRunning ? '#00E676' : '#FFD600', fontWeight: '900', fontSize: 12 }}>{st.circuitLapRunning ? `● ${txL.onTrack}` : `⏸️ ${txL.pits}`}</Text></View>
              <Text style={s.bigT}>{fmtLap(curMs)}</Text>
              <View style={[s.deltaStrip, { backgroundColor: delta <= 0 ? 'rgba(0,230,118,0.18)' : 'rgba(255,59,48,0.2)', borderColor: delta <= 0 ? '#00E676' : '#FF3B30' }]}>
                <Text style={{ color: delta <= 0 ? '#00E676' : '#FF5252', fontWeight: '900', fontSize: 13 }}>{bestMs > 0 ? `${delta <= 0 ? '-' : '+'}${(Math.abs(delta) / 1000).toFixed(2)}s vs Millor (${fmtLap(bestMs)})` : txL.crossFinish}</Text>
              </View>
            </View>
            <View style={{ width: 112, gap: 8 }}>
              <View style={[s.lapCard, { alignItems: 'center', borderColor: '#00E676', paddingVertical: 6 }]}><Text style={s.spdV}>{spd}</Text><Text style={s.spdU}>KM/H</Text><Text style={{ color: '#00E676', fontSize: 10, fontWeight: '900', marginTop: 4 }}>{txL.peakG} {peakG}G · {leanDeg}°</Text></View>
              {st.activeCircuitName ? <TouchableOpacity onPress={() => fire('toggleLapTimer')} style={[s.sqBtn, { width: '100%', borderColor: st.circuitLapRunning ? '#FFD600' : '#00E676' }]}><Text style={{ color: st.circuitLapRunning ? '#FFD600' : '#00E676', fontWeight: '900', fontSize: 12 }}>{st.circuitLapRunning ? '⏸️ BOXES' : '▶️ PISTA'}</Text></TouchableOpacity> : null}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flex: 1, backgroundColor: '#0B0D10', overflow: 'hidden' },
  topLeftBar: { position: 'absolute', top: 10, left: 12, flexDirection: 'column', gap: 5 },
  sqBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(21,25,33,0.96)', borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  navBox: { position: 'absolute', top: 10, left: 56, right: 56, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(21,25,33,0.95)', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7, gap: 8 },
  navTxt: { color: '#FFF', fontSize: 13, fontWeight: '800', flex: 1 },
  speedBottomLeft: { position: 'absolute', bottom: 10, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  limitSign: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFF', borderWidth: 3.5, borderColor: '#E53935', alignItems: 'center', justifyContent: 'center' },
  limitTxt: { color: '#111', fontSize: 13, fontWeight: '900' },
  spd: { width: 66, height: 42, backgroundColor: 'rgba(21,25,33,0.96)', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  spdV: { color: '#FFF', fontSize: 19, fontWeight: '900', fontFamily: 'monospace' },
  spdU: { color: '#00E676', fontSize: 8, fontWeight: '900' },
  searchBottomBar: { position: 'absolute', bottom: 10, left: 86, right: 12, height: 42, backgroundColor: 'rgba(21,25,33,0.96)', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchTxt: { color: '#FFF', fontSize: 13, fontWeight: '700', flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  w: { color: '#FFF', fontSize: 12, fontWeight: '900' }, g: { color: '#00E676', fontWeight: '900' },
  sub: { color: '#A9B4C2', fontSize: 11, fontWeight: '700', flex: 1 },
  pill: { backgroundColor: '#1E2532', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  pillT: { color: '#00E676', fontSize: 11, fontWeight: '900' },
  cBox: { flex: 1, backgroundColor: '#0B0D10', padding: 12, paddingRight: 54 },
  lapCard: { flex: 1, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 14, padding: 12, justifyContent: 'space-between' },
  bigT: { color: '#FFF', fontSize: 44, fontWeight: '900', fontFamily: 'monospace' },
  deltaStrip: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
});
