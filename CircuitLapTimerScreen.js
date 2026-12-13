import React, { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelemetrySensorsPanel from './TelemetrySensorsPanel';
import ObdLivePanel from './ObdLivePanel';
import LapAnalysisCard from './LapAnalysisCard';
import PocketModeOverlay, { PocketLockShield } from './PocketModeOverlay';
import TrackNoticeButton from './TrackNoticeButton';
import { subscribeCollection } from './firestoreSocial';

function haversineM(a, b) {
  if (!a || !b) return 0;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(s)));
}

function computeTrackProgress(coords, pt, running, lapMs, refMs) {
  if (!running) return 0;
  if (Array.isArray(coords) && coords.length >= 4 && pt?.latitude) {
    let total = 0;
    const cum = new Array(1).fill(0);
    for (let i = 1; i < coords.length; i++) {
      total += haversineM(coords[i - 1], coords[i]);
      cum.push(total);
    }
    if (total > 150) {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < coords.length; i++) {
        const d = haversineM(coords[i], pt);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      if (bestD < 120) return Math.max(0.01, Math.min(0.99, cum[bestIdx] / total));
    }
  }
  if (refMs > 0) return Math.max(0.01, Math.min(0.99, (lapMs % refMs) / refMs));
  return Math.max(0.02, Math.min(0.95, (lapMs % 90000) / 90000));
}

const UI = {
  ca: { bestToday: 'MILLOR AVUI', recordsBtn: '📋 Voltes i Rànquing', tabToday: 'Avui', tabBest: 'Millor → Pitjor', tabRank: '🏆 Rànquing Avui', noToday: 'Encara no has fet cap volta avui en aquest circuit.', noRank: 'Encara no hi ha temps registrats avui en aquest circuit.' },
  es: { bestToday: 'MEJOR HOY', recordsBtn: '📋 Vueltas y Ranking', tabToday: 'Hoy', tabBest: 'Mejor → Peor', tabRank: '🏆 Ranking Hoy', noToday: 'Aún no has hecho ninguna vuelta hoy en este circuito.', noRank: 'Aún no hay tiempos registrados hoy en este circuito.' },
  en: { bestToday: 'BEST TODAY', recordsBtn: '📋 Laps & Ranking', tabToday: 'Today', tabBest: 'Best → Worst', tabRank: '🏆 Today Ranking', noToday: 'No laps recorded today at this track yet.', noRank: 'No lap times recorded today at this track yet.' },
  fr: { bestToday: 'MEILLEUR AUJ.', recordsBtn: '📋 Tours & Classement', tabToday: 'Aujourd’hui', tabBest: 'Meilleur → Pire', tabRank: '🏆 Classement Jour', noToday: 'Aucun tour effectué aujourd’hui sur ce circuit.', noRank: 'Aucun chrono enregistré aujourd’hui sur ce circuit.' },
  de: { bestToday: 'BESTZEIT HEUTE', recordsBtn: '📋 Runden & Ranking', tabToday: 'Heute', tabBest: 'Beste → Schlechteste', tabRank: '🏆 Tages-Ranking', noToday: 'Heute noch keine Runden auf dieser Strecke gefahren.', noRank: 'Heute noch keine Rundenzeiten auf dieser Strecke.' },
};

export default function CircuitLapTimerScreen({
  activeCircuit, isLandscape, t, styles, formatTime, languageCode = 'ca',
  circuitLapRunning, circuitLapPhase = 'waiting', circuitLapCount, currentCircuitLapMs,
  vehicleType, gpsHz, lapSensorResetKey,
  telemetrySensorsEnabled, onToggleTelemetrySensors, obdPanelEnabled = true, onToggleObdPanel, obdSelectedMetrics, obdUnits, onStatsChange,
  onExit, onStopLapTimer, onShareLap, currentCoords = null, circuitKey = '',
}) {
  const tr = UI[languageCode] || UI.en;
  const [pocketSelector, setPocketSelector] = useState(false);
  const [pocketMode, setPocketMode] = useState(null);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [modalTab, setModalTab] = useState('today');
  const [cloudRecords, setCloudRecords] = useState([]);

  useEffect(() => {
    if (!circuitKey) return undefined;
    let active = true;
    let unsub = null;
    Promise.resolve(subscribeCollection('circuit_lap_records', (rows) => { if (active) setCloudRecords(Array.isArray(rows) ? rows : []); }))
      .then((fn) => { if (typeof fn === 'function') { if (active) unsub = fn; else fn(); } })
      .catch(() => {});
    return () => { active = false; if (typeof unsub === 'function') unsub(); };
  }, [circuitKey]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const dayLeaderboard = useMemo(() => {
    const byDriver = new Map();
    cloudRecords.forEach((r) => {
      if (String(r.circuitKey || '') !== String(circuitKey)) return;
      if (!String(r.createdAtIso || '').startsWith(todayIso)) return;
      const ms = Number(r.timeMs);
      if (!Number.isFinite(ms) || ms <= 0) return;
      const key = r.driverId || r.driverName || r.id;
      const prev = byDriver.get(key);
      if (!prev || ms < prev.timeMs) byDriver.set(key, { ...r, timeMs: ms });
    });
    return Array.from(byDriver.values()).sort((a, b) => a.timeMs - b.timeMs);
  }, [cloudRecords, circuitKey, todayIso]);

  const allMyLaps = Array.isArray(activeCircuit?.allLaps) && activeCircuit.allLaps.length > 0 ? activeCircuit.allLaps : (activeCircuit?.topLaps || []);
  const myTodayLaps = useMemo(() => allMyLaps.filter((l) => String(l.createdAtIso || l.date || '').startsWith(todayIso) || !l.createdAtIso), [allMyLaps, todayIso]);
  const mySortedLaps = useMemo(() => [...allMyLaps].sort((a, b) => (Number(a.timeMs) || 0) - (Number(b.timeMs) || 0)), [allMyLaps]);
  const bestDayMs = useMemo(() => {
    const cands = [activeCircuit?.bestLapMs, dayLeaderboard[0]?.timeMs].filter((n) => Number.isFinite(n) && n > 0);
    return cands.length ? Math.min(...cands) : null;
  }, [activeCircuit?.bestLapMs, dayLeaderboard]);

  const progress = computeTrackProgress(activeCircuit?.coordinates, currentCoords, circuitLapRunning, currentCircuitLapMs, bestDayMs || 0);
  const expectedMs = bestDayMs ? bestDayMs * progress : null;
  const barColor = !circuitLapRunning || !expectedMs || progress < 0.03 ? '#00E5FF' : currentCircuitLapMs <= expectedMs ? '#00E676' : '#FF3B30';
  const isMoto = vehicleType !== 'cotxe';
  const lapNum = Math.max(1, circuitLapCount || (circuitLapRunning ? 1 : 0));
  const lapTag = languageCode === 'es' ? `VUELTA ${lapNum}` : languageCode === 'en' ? `LAP ${lapNum}` : `VOLTA ${lapNum}`;
  const hasTelemetry = (vehicleType === 'cotxe' && telemetrySensorsEnabled) || obdPanelEnabled;

  const renderChronoBox = () => (
    <View style={[styles.lapTimeCard, styles.currentLapCard, { paddingHorizontal: 8, paddingVertical: isLandscape ? 8 : 14, marginBottom: isLandscape ? 6 : 10, justifyContent: 'space-between' }, isLandscape && { flex: 1 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity onPress={onExit} style={{ padding: 2 }}><Ionicons name="arrow-back" size={20} color="#00E676" /></TouchableOpacity>
          <View style={{ backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 11 }}>{lapTag}</Text></View>
          <TouchableOpacity onPress={onStopLapTimer} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: circuitLapRunning ? '#FFB300' : '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name={circuitLapRunning ? 'pause' : 'play'} size={14} color={circuitLapRunning ? '#FFB300' : '#00E676'} />{!circuitLapRunning && <Text style={{ color: circuitLapPhase === 'paused' ? '#FFB300' : '#00E676', fontSize: 9.5, fontWeight: '900' }}>{circuitLapPhase === 'paused' ? 'EN BOX' : (languageCode === 'es' ? 'ESPERANDO META' : 'ESPERANT META')}</Text>}</TouchableOpacity>
          {isMoto && <TouchableOpacity onPress={() => setPocketSelector(true)} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><Ionicons name="eye-off-outline" size={14} color="#00E676" /></TouchableOpacity>}
          <TrackNoticeButton languageCode={languageCode} compact={true} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: '#8A94A6', fontSize: 9.5, fontWeight: '800' }}>{tr.bestToday}</Text>
          <Text style={{ color: '#00E676', fontSize: 13.5, fontWeight: '900', fontFamily: 'monospace' }}>{bestDayMs ? formatTime(bestDayMs) : '--:--.--'}</Text>
        </View>
      </View>
      <Text style={[styles.currentLapTime, { width: '100%', fontSize: isLandscape ? 68 : 108, lineHeight: isLandscape ? 72 : 114, textAlign: 'center', marginVertical: isLandscape ? 0 : 12 }]} numberOfLines={1} adjustsFontSizeToFit>{formatTime(currentCircuitLapMs)}</Text>
      <View style={{ width: '100%', height: isLandscape ? 18 : 24, backgroundColor: '#0B0D10', borderRadius: 10, borderWidth: 1.5, borderColor: '#252C3A', overflow: 'hidden', marginTop: isLandscape ? 4 : 6 }}><View style={{ width: `${Math.round(progress * 100)}%`, height: '100%', backgroundColor: barColor }} /></View>
    </View>
  );

  const renderRecordsBtn = () => (
    <TouchableOpacity onPress={() => setRecordsOpen(true)} style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 13.5 }}>{tr.recordsBtn}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: '#00E676', fontWeight: '900', fontSize: 12 }}>{allMyLaps.length} · 🏆 {dayLeaderboard.length}</Text><Ionicons name="chevron-forward" size={18} color="#00E676" /></View>
    </TouchableOpacity>
  );

  return (
    <Modal visible={true} statusBarTranslucent animationType="fade" onRequestClose={onExit}>
      <View style={[styles.circuitScreen, { flex: 1, backgroundColor: '#0B0D10' }]}>
        {isLandscape ? (
          <View style={{ flex: 1, flexDirection: 'row', paddingTop: 24, paddingHorizontal: 6, paddingBottom: 6, gap: 8 }}>
            <View style={{ flex: 0.88 }}>
              {renderChronoBox()}
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'stretch' }}>
                <TouchableOpacity onPress={() => setRecordsOpen(true)} style={{ width: 112, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12, textAlign: 'center' }} numberOfLines={2}>{tr.recordsBtn}</Text>
                  <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 12 }}>{allMyLaps.length} · 🏆 {dayLeaderboard.length}</Text>
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <TelemetrySensorsPanel vehicleType={vehicleType} active={circuitLapRunning} gpsHz={gpsHz} languageCode={languageCode} resetKey={lapSensorResetKey} enabled={telemetrySensorsEnabled} onToggleEnabled={onToggleTelemetrySensors} compact={true} onStatsChange={onStatsChange} />
                </View>
              </View>
            </View>
            {obdPanelEnabled && (
              <View style={{ flex: 1.12 }}>
                <ObdLivePanel obdData={null} languageCode={languageCode} enabled={obdPanelEnabled} onToggleEnabled={onToggleObdPanel} selectedMetrics={obdSelectedMetrics} obdUnits={obdUnits} />
              </View>
            )}
          </View>
        ) : (
          <View style={{ flex: 1, paddingTop: 38, paddingHorizontal: 6, paddingBottom: 16, justifyContent: 'space-between' }}><View>{renderChronoBox()}<TelemetrySensorsPanel vehicleType={vehicleType} active={circuitLapRunning} gpsHz={gpsHz} languageCode={languageCode} resetKey={lapSensorResetKey} enabled={telemetrySensorsEnabled} onToggleEnabled={onToggleTelemetrySensors} onStatsChange={onStatsChange} /></View><View style={{ flex: 1, marginBottom: 8 }}><ObdLivePanel obdData={null} languageCode={languageCode} enabled={obdPanelEnabled} onToggleEnabled={onToggleObdPanel} selectedMetrics={obdSelectedMetrics} obdUnits={obdUnits} /></View>{renderRecordsBtn()}</View>
        )}
        <Modal visible={recordsOpen} animationType="slide" onRequestClose={() => setRecordsOpen(false)}>
          <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 44, paddingHorizontal: 16, paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900' }}>{activeCircuit?.name || 'Circuit'}</Text><TouchableOpacity onPress={() => setRecordsOpen(false)}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity></View>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
              {[{ k: 'today', l: `${tr.tabToday} (${myTodayLaps.length})` }, { k: 'best', l: `${tr.tabBest} (${mySortedLaps.length})` }, { k: 'rank', l: `${tr.tabRank} (${dayLeaderboard.length})` }].map((tb) => (
                <TouchableOpacity key={tb.k} onPress={() => setModalTab(tb.k)} style={{ flex: 1, backgroundColor: modalTab === tb.k ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 4, alignItems: 'center' }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: modalTab === tb.k ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 11.5 }}>{tb.l}</Text></TouchableOpacity>
              ))}
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {modalTab === 'today' && (myTodayLaps.length === 0 ? <Text style={styles.emptyVehiclesText}>{tr.noToday}</Text> : myTodayLaps.map((lap, i) => <LapAnalysisCard key={lap.id || i} lap={lap} index={i} circuitName={activeCircuit.name} formatTime={formatTime} languageCode={languageCode} onShare={onShareLap} />))}
              {modalTab === 'best' && (mySortedLaps.length === 0 ? <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text> : mySortedLaps.map((lap, i) => <LapAnalysisCard key={lap.id || i} lap={lap} index={i} circuitName={activeCircuit.name} formatTime={formatTime} languageCode={languageCode} onShare={onShareLap} />))}
              {modalTab === 'rank' && (dayLeaderboard.length === 0 ? <Text style={{ color: '#8A94A6', textAlign: 'center', marginTop: 30, fontSize: 13 }}>{tr.noRank}</Text> : dayLeaderboard.map((rec, idx) => (
                <View key={rec.id || idx} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: idx === 0 ? '#00E676' : '#252C3A', padding: 12, marginBottom: 8, gap: 10 }}>
                  <Text style={{ color: idx === 0 ? '#00E676' : '#8A94A6', fontWeight: '900', fontSize: 15, width: 28 }}>#{idx + 1}</Text>
                  <View style={{ flex: 1 }}><Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>{rec.driverName || 'Pilot'}</Text><Text style={{ color: '#8A94A6', fontSize: 12 }}>{rec.vehicle || 'Moto'}</Text></View>
                  <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 15, fontFamily: 'monospace' }}>{formatTime(rec.timeMs)}</Text>
                </View>
              )))}
            </ScrollView>
          </View>
        </Modal>
        <PocketModeOverlay selectorVisible={pocketSelector} onCloseSelector={() => setPocketSelector(false)} languageCode={languageCode} onSelectMode={(m) => { setPocketSelector(false); setPocketMode(m); }} />
        <PocketLockShield mode={pocketMode} languageCode={languageCode} onUnlock={() => setPocketMode(null)} />
      </View>
    </Modal>
  );
}
