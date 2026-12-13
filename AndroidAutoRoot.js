import React, { useEffect, useState } from 'react';
import { Image, LogBox, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Polyline, Text as SvgText } from 'react-native-svg';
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

const AA_I18N = {
  ca: { freeGps: 'On vols anar?', trackMode: 'MODE CIRCUIT', mapBtn: 'MAPA', lap: 'VOLTA', onTrack: 'EN PISTA', pits: 'BOXES', inBox: 'EN BOX', waitStart: 'ESPERANT META', bestToday: 'MILLOR AVUI', crossFinish: 'Creua meta per referència', gCar: 'FORCES G COTXE', gBike: 'FORCES G · INCLIN.', lat: 'LATERAL', brake: 'FRENADA', accel: 'ACCEL', lean: 'INCLIN.', obdTitle: 'TELEMETRIA OBD2', obdWait: 'En espera OBD2', oilT: 'TEMP. OLI', coolT: 'TEMP. AIGUA', oilP: 'PRESS. OLI', boost: 'TURBO', volt: 'BATERIA', gas: 'GAS %' },
  es: { freeGps: '¿Dónde quieres ir?', trackMode: 'MODO CIRCUITO', mapBtn: 'MAPA', lap: 'VUELTA', onTrack: 'EN PISTA', pits: 'BOXES', inBox: 'EN BOX', waitStart: 'ESPERANDO META', bestToday: 'MEJOR HOY', crossFinish: 'Cruza meta para referencia', gCar: 'FUERZAS G COCHE', gBike: 'FUERZAS G · INCLIN.', lat: 'LATERAL', brake: 'FRENADA', accel: 'ACEL', lean: 'INCLIN.', obdTitle: 'TELEMETRÍA OBD2', obdWait: 'En espera OBD2', oilT: 'TEMP. ACEITE', coolT: 'TEMP. AGUA', oilP: 'PRES. ACEITE', boost: 'TURBO', volt: 'BATERÍA', gas: 'GAS %' },
  en: { freeGps: 'Where do you want to go?', trackMode: 'TRACK MODE', mapBtn: 'MAP', lap: 'LAP', onTrack: 'ON TRACK', pits: 'PITS', inBox: 'IN PITS', waitStart: 'WAITING START', bestToday: 'BEST TODAY', crossFinish: 'Cross finish for baseline', gCar: 'CAR G-FORCES', gBike: 'G-FORCES · LEAN', lat: 'LATERAL', brake: 'BRAKING', accel: 'ACCEL', lean: 'LEAN', obdTitle: 'OBD2 TELEMETRY', obdWait: 'Waiting OBD2', oilT: 'OIL TEMP', coolT: 'COOLANT', oilP: 'OIL PRESS', boost: 'BOOST', volt: 'BATTERY', gas: 'THROTTLE %' },
  fr: { freeGps: 'Où voulez-vous aller ?', trackMode: 'MODE CIRCUIT', mapBtn: 'CARTE', lap: 'TOUR', onTrack: 'EN PISTE', pits: 'STANDS', inBox: 'AUX STANDS', waitStart: 'ATTENTE DÉPART', bestToday: 'MEILLEUR JOUR', crossFinish: 'Passez la ligne pour réf.', gCar: 'FORCES G AUTO', gBike: 'FORCES G · ANGLE', lat: 'LATÉRAL', brake: 'FREINAGE', accel: 'ACCÉL', lean: 'ANGLE', obdTitle: 'TÉLÉMÉTRIE OBD2', obdWait: 'Attente OBD2', oilT: 'TEMP. HUILE', coolT: 'TEMP. EAU', oilP: 'PRESS. HUILE', boost: 'TURBO', volt: 'BATTERIE', gas: 'GAZ %' },
  de: { freeGps: 'Wohin möchtest du fahren?', trackMode: 'RENNSTRECKENMODUS', mapBtn: 'KARTE', lap: 'RUNDE', onTrack: 'AUF STRECKE', pits: 'BOX', inBox: 'IN DER BOX', waitStart: 'WARTE AUF START', bestToday: 'HEUTE BESTE', crossFinish: 'Ziellinie für Referenz', gCar: 'G-KRÄFTE AUTO', gBike: 'G-KRÄFTE · SCHRÄG', lat: 'SEITLICH', brake: 'BREMSEN', accel: 'BESCHL.', lean: 'SCHRÄGL.', obdTitle: 'OBD2 TELEMETRIE', obdWait: 'Warte OBD2', oilT: 'ÖLTEMP.', coolT: 'WASSER', oilP: 'ÖLDRUCK', boost: 'LADERDRUCK', volt: 'BATTERIE', gas: 'GAS %' },
};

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
  const txL = AA_I18N[lang] || AA_I18N.ca;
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
    return <HudManeuverPointerView styleType={ptr === 'hud_road' ? 'road' : 'neon'} iconName={st.stepIcon || 'navigation'} distanceM={distM} hasRoute={hasActiveRoute} heading={0} speedKmh={spd} speedLimitKmh={limit || null} size={58} />;
  };

  const hasActiveRoute = Boolean(st.destinationLabel) || route.length > 1;
  let routeBearing = Number(loc.heading) || 0;
  if (hasActiveRoute && (!Number.isFinite(Number(loc.heading)) || Number(loc.heading) === 0) && route.length >= 2) {
    const p1 = route[0], p2 = route[1];
    const dLon = ((p2.longitude - p1.longitude) * Math.PI) / 180;
    const lat1 = (p1.latitude * Math.PI) / 180, lat2 = (p2.latitude * Math.PI) / 180;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    routeBearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }
  const mapRotateDeg = hasActiveRoute ? -routeBearing : 0;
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
          <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${mapRotateDeg}deg` }] }]}>
            {[-1, 0, 1].map((dy) => [-1, 0, 1].map((dx) => {
              const tx = baseTx + dx, ty = baseTy + dy;
              return (
                <React.Fragment key={`${tx}_${ty}`}>
                  <Image source={{ uri: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${zoom}/${ty}/${tx}`, headers: { 'User-Agent': 'RoadCrewApp/1.0' } }}
                    style={{ position: 'absolute', width: 256, height: 256, left: 266 - offX + dx * 256, top: 133 - offY + dy * 256, opacity: 0.96 }} />
                  <Image source={{ uri: `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/${zoom}/${ty}/${tx}`, headers: { 'User-Agent': 'RoadCrewApp/1.0' } }}
                    style={{ position: 'absolute', width: 256, height: 256, left: 266 - offX + dx * 256, top: 133 - offY + dy * 256, opacity: 0.92 }} />
                </React.Fragment>
              );
            }))}
            <Svg width={533} height={266} style={StyleSheet.absoluteFill}>
              {route.length > 1 && st.location && <Polyline points={route.slice(0, 80).map((p) => { const pt = projectPt(p.latitude, p.longitude); return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`; }).join(' ')} fill="none" stroke="#00E676" strokeWidth="5" strokeLinecap="round" />}
              {(Array.isArray(st.nearbyRadars) ? st.nearbyRadars : []).map((r, i) => {
                if (!Number.isFinite(r?.latitude) || !st.location) return null;
                const pt = projectPt(r.latitude, r.longitude);
                return (
                  <React.Fragment key={r.id || `rad-${i}`}>
                    <Circle cx={pt.x} cy={pt.y} r="10" fill="#FFFFFF" stroke="#E53935" strokeWidth="3" />
                    {r.limit ? <SvgText x={pt.x} y={pt.y + 3} fill="#111111" fontSize="8" fontWeight="bold" textAnchor="middle">{String(r.limit)}</SvgText> : null}
                  </React.Fragment>
                );
              })}
              {(Array.isArray(st.groupRiders) ? st.groupRiders : []).map((gr, i) => {
                if (!Number.isFinite(gr?.latitude) || !st.location) return null;
                const pt = projectPt(gr.latitude, gr.longitude);
                return (
                  <React.Fragment key={gr.id || `gr-${i}`}>
                    <Circle cx={pt.x} cy={pt.y} r="8" fill="#00E5FF" stroke="#0B0D10" strokeWidth="2.5" />
                    {gr.name ? <SvgText x={pt.x} y={pt.y - 11} fill="#00E5FF" fontSize="9" fontWeight="bold" textAnchor="middle">{gr.name}</SvgText> : null}
                  </React.Fragment>
                );
              })}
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
            {st.intercomAvailable && (
              <TouchableOpacity onPress={() => fire('toggleMic')} style={[s.sqBtn, { borderColor: st.intercomMuted ? '#FF5252' : '#00E676', backgroundColor: st.intercomMuted ? 'rgba(15,19,26,0.92)' : 'rgba(0,230,118,0.22)' }]}>
                <Ionicons name={st.intercomMuted ? 'mic-off' : 'mic'} size={17} color={st.intercomMuted ? '#FF5252' : '#00E676'} />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => setManualMode('circuit')} style={[s.sqBtn, { borderColor: '#00E676' }]}><Ionicons name="stopwatch-outline" size={17} color="#00E676" /></TouchableOpacity>
          </View>

          {st.sectionRadarStatus ? (
            <View style={[s.navBox, { borderColor: '#FF5252', backgroundColor: 'rgba(26,12,16,0.96)', justifyContent: 'space-between' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                <MaterialCommunityIcons name="radar" size={22} color="#FF5252" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FF5252', fontSize: 10, fontWeight: '900' }} numberOfLines={1}>⚠️ {st.sectionRadarStatus.road || 'RADAR TRAM'}</Text>
                  <Text style={{ color: '#CBD5E1', fontSize: 11, fontWeight: '800' }}>
                    {Number(st.sectionRadarStatus.remainingKm) > 1
                      ? `${Number(st.sectionRadarStatus.remainingKm).toFixed(2)} km`
                      : `${Math.round((Number(st.sectionRadarStatus.remainingKm) || 0) * 1000)} m`}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: (Number(st.sectionRadarStatus.averageKmh) > Number(st.sectionRadarStatus.limit)) ? '#FF5252' : '#00E676', fontSize: 16, fontWeight: '900', fontFamily: 'monospace' }}>
                  {st.sectionRadarStatus.averageKmh ?? 0} <Text style={{ fontSize: 10 }}>km/h</Text>
                </Text>
              </View>
            </View>
          ) : (st.radarAlert || st.nextInstruction) ? (
            <View style={s.navBox}>
              <MaterialCommunityIcons name={st.radarAlert ? 'radar' : (st.stepIcon || 'navigation')} size={22} color={st.radarAlert ? '#FF5252' : '#00E676'} />
              <Text style={s.navTxt} numberOfLines={3}>{st.radarAlert || `${distTxt ? `${distTxt} · ` : ''}${st.nextInstruction}`}</Text>
            </View>
          ) : null}

          <View style={s.speedBottomLeft}>
            {limit > 0 && <View style={s.limitSign}><Text style={s.limitTxt}>{limit}</Text></View>}
            <View style={[s.spd, overLimit && { borderColor: '#FF3B30' }]}><Text style={[s.spdV, overLimit && { color: '#FF5252' }]}>{spd}</Text><Text style={s.spdU}>KM/H</Text></View>
          </View>

          <View style={[s.searchBottomBar, { right: 62 }]}>
            <Ionicons name={st.destinationLabel ? 'navigate' : 'search'} size={17} color="#00E676" />
            <Text style={s.searchTxt} numberOfLines={1}>{st.destinationLabel || txL.freeGps}</Text>
            <View style={s.northBadge}><Text style={s.northTxt}>{hasActiveRoute ? 'HUD' : 'N ↑'}</Text></View>
          </View>
          <TouchableOpacity onPress={() => setManualMode('circuit')} style={s.circuitCornerBtn}>
            <Ionicons name="stopwatch-outline" size={21} color="#00E676" />
          </TouchableOpacity>
        </>
      ) : (
        <View style={s.cBox}>
          <View style={s.row}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Text style={s.w}>ROAD<Text style={s.g}>CREW</Text></Text>
              <Text style={{ color: st.activeCircuitName ? '#00E676' : '#FFB300', fontSize: 11, fontWeight: '900', flex: 1 }} numberOfLines={1}>· 🏁 {st.activeCircuitName || txL.trackMode}</Text>
            </View>
            <TouchableOpacity onPress={() => setManualMode('gps')} style={s.pill}><Text style={s.pillT}>🗺️ {txL.mapBtn}</Text></TouchableOpacity>
          </View>

          <View style={{ flex: 1, flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={{ flex: 1.05, gap: 6 }}>
              <View style={[s.lapCard, { flex: 1, borderColor: '#00E676', paddingVertical: 8, paddingHorizontal: 10 }]}>
                <View style={s.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={{ backgroundColor: '#00E676', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                      <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 10 }}>{txL.lap} {Math.max(1, st.circuitLapCount || (st.circuitLapRunning ? 1 : 0))}</Text>
                    </View>
                    <TouchableOpacity onPress={() => fire('toggleLapTimer')} style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: st.circuitLapRunning ? '#FFB300' : '#00E676', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                      <Text style={{ color: st.circuitLapRunning ? '#FFB300' : '#00E676', fontSize: 9.5, fontWeight: '900' }}>{st.circuitLapRunning ? `⏸ ${txL.onTrack}` : st.circuitLapPhase === 'paused' ? `▶ ${txL.inBox}` : `▶ ${txL.waitStart}`}</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#8A94A6', fontSize: 8.5, fontWeight: '800' }}>{txL.bestToday}</Text>
                    <Text style={{ color: '#00E676', fontSize: 11.5, fontWeight: '900', fontFamily: 'monospace' }}>{bestMs > 0 ? fmtLap(bestMs) : '--:--.--'}</Text>
                  </View>
                </View>

                <Text style={[s.bigT, { color: '#00E676', textAlign: 'center', fontSize: 40 }]} numberOfLines={1} adjustsFontSizeToFit>{fmtLap(curMs)}</Text>

                {(() => {
                  const prog = bestMs > 0 && curMs > 0 ? Math.min(1, curMs / bestMs) : (st.circuitLapRunning ? 0.35 : 0);
                  const barCol = !st.circuitLapRunning || bestMs <= 0 ? '#00E5FF' : curMs <= bestMs ? '#00E676' : '#FF3B30';
                  return (
                    <View style={{ width: '100%', height: 12, backgroundColor: '#0B0D10', borderRadius: 7, borderWidth: 1, borderColor: '#252C3A', overflow: 'hidden' }}>
                      <View style={{ width: `${Math.round(prog * 100)}%`, height: '100%', backgroundColor: barCol }} />
                    </View>
                  );
                })()}
              </View>

              <View style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                  <Text style={{ color: '#00E676', fontSize: 9, fontWeight: '900' }}>{(st.vehicleType === 'cotxe' || st.vehicleType === 'car') ? `🏎️ ${txL.gCar}` : `🏍️ ${txL.gBike}`}</Text>
                  <Text style={{ color: '#CBD5E1', fontSize: 8.5, fontWeight: '800' }}>🛰️ GPS {st.gpsHz || 1} Hz</Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                  <View style={{ alignItems: 'center' }}><Text style={{ color: '#8A94A6', fontSize: 8, fontWeight: '800' }}>{txL.lat}</Text><Text style={{ color: '#00E676', fontSize: 13, fontWeight: '900', fontFamily: 'monospace' }}>{Number(gSt.lateralG ?? 0).toFixed(2)}G</Text></View>
                  <View style={{ alignItems: 'center' }}><Text style={{ color: '#8A94A6', fontSize: 8, fontWeight: '800' }}>{txL.brake}</Text><Text style={{ color: '#00E676', fontSize: 13, fontWeight: '900', fontFamily: 'monospace' }}>{Math.max(0, -(Number(gSt.longitudinalG) || 0)).toFixed(2)}G</Text></View>
                  <View style={{ alignItems: 'center' }}><Text style={{ color: '#8A94A6', fontSize: 8, fontWeight: '800' }}>{(st.vehicleType === 'cotxe' || st.vehicleType === 'car') ? txL.accel : txL.lean}</Text><Text style={{ color: '#00E676', fontSize: 13, fontWeight: '900', fontFamily: 'monospace' }}>{(st.vehicleType === 'cotxe' || st.vehicleType === 'car') ? `${Math.max(0, Number(gSt.longitudinalG) || 0).toFixed(2)}G` : `${leanDeg}°`}</Text></View>
                </View>
              </View>
            </View>
            <View style={{ flex: 1.08, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#252C3A', borderRadius: 14, padding: 8, justifyContent: 'space-between' }}>
              <View style={s.row}><Text style={{ color: '#CBD5E1', fontSize: 9.5, fontWeight: '900' }}>🔌 {txL.obdTitle}</Text><Text style={{ color: '#FFB300', fontSize: 8.5, fontWeight: '800' }}>{txL.obdWait}</Text></View>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
                {[{ l: txL.oilT, v: st.obdLive?.oilT ?? '--', u: '°C' }, { l: txL.coolT, v: st.obdLive?.coolT ?? '--', u: '°C' }, { l: txL.oilP, v: st.obdLive?.oilP ?? '--', u: 'bar' }, { l: 'TURBO', v: st.obdLive?.boost ?? '--', u: 'bar' }, { l: txL.volt, v: st.obdLive?.volt ?? '--', u: 'V' }, { l: txL.gas, v: st.obdLive?.throttle ?? '--', u: '%' }].map((it, idx) => (
                  <View key={idx} style={{ width: '48%', height: '30%', backgroundColor: '#0E1218', borderWidth: 1, borderColor: '#252C3A', borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#8A94A6', fontSize: 7.5, fontWeight: '800' }}>{it.l}</Text>
                    <Text style={{ color: '#CBD5E1', fontSize: 13, fontWeight: '900', fontFamily: 'monospace' }}>{it.v} <Text style={{ fontSize: 9.5, color: '#94A3B8' }}>{it.u}</Text></Text>
                  </View>
                ))}
              </View>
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
  circuitCornerBtn: { position: 'absolute', bottom: 10, right: 12, width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(15,19,26,0.96)', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' },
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
