import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TelemetrySensorsPanel from './TelemetrySensorsPanel';
import ObdLivePanel from './ObdLivePanel';
import LapAnalysisCard from './LapAnalysisCard';
import PocketModeOverlay, { PocketLockShield } from './PocketModeOverlay';

export default function CircuitLapTimerScreen({
  activeCircuit, isLandscape, t, styles, formatTime, languageCode,
  circuitLapRunning, circuitLapCount, currentCircuitLapMs, currentCircuitSplits,
  activeSplitIndex, splitCount, vehicleType, gpsHz, lapSensorResetKey,
  telemetrySensorsEnabled, onToggleTelemetrySensors, obdPanelEnabled = true, onToggleObdPanel, obdSelectedMetrics, onStatsChange,
  lapListTab, setLapListTab, onExit, onShareLap,
}) {
  const deltaBadge = circuitLapRunning && currentCircuitSplits.length > 0 && Array.isArray(activeCircuit.bestSplitsMs) && activeCircuit.bestSplitsMs.length >= currentCircuitSplits.length ? (() => {
    const deltaSec = (currentCircuitSplits.reduce((a, b) => a + b, 0) - activeCircuit.bestSplitsMs.slice(0, currentCircuitSplits.length).reduce((a, b) => a + b, 0)) / 1000;
    const faster = deltaSec <= 0;
    return (
      <View style={{ backgroundColor: faster ? 'rgba(0,230,118,0.2)' : 'rgba(255,59,48,0.25)', borderWidth: 1, borderColor: faster ? '#00E676' : '#FF3B30', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 1 }}>
        <Text style={{ color: faster ? '#00E676' : '#FF5252', fontWeight: '900', fontSize: 11, fontFamily: 'monospace' }}>{`${faster ? '' : '+'}${deltaSec.toFixed(2)}s`}</Text>
      </View>
    );
  })() : null;

  const [pocketSelector, setPocketSelector] = React.useState(false);
  const [pocketMode, setPocketMode] = React.useState(null);
  const isMoto = vehicleType !== 'cotxe';
  const lapNum = Math.max(1, circuitLapCount || (circuitLapRunning ? 1 : 0));
  const lapTag = languageCode === 'es' ? `VUELTA ${lapNum}` : `VOLTA ${lapNum}`;

  const renderSplits = (compact) => (
    <View style={[styles.circuitSplitsPanel, compact && { padding: 8, marginBottom: 0 }]}>
      <View style={styles.circuitSplitHeader}>
        <Text style={styles.circuitSplitHeaderSpacer} />
        <Text style={styles.circuitSplitHeaderCurrent}>{t.currentSegment}</Text>
        <Text style={styles.circuitSplitHeaderBest}>{t.bestSplit}</Text>
      </View>
      {Array.from({ length: splitCount }, (_, i) => {
        const best = activeCircuit.bestSplitsMs?.[i];
        let cur = circuitLapRunning ? currentCircuitSplits[i] ?? null : activeCircuit.lastSplitsMs?.[i] ?? null;
        if (circuitLapRunning && i === activeSplitIndex) cur = Math.max(0, currentCircuitLapMs - currentCircuitSplits.reduce((a, b) => a + b, 0));
        else if (circuitLapRunning && i > activeSplitIndex) cur = null;
        const col = cur === null || !Number.isFinite(best) ? '#ddd' : cur <= best ? '#39d98a' : '#ff5b5b';
        return (
          <View key={`sp-${i}`} style={[styles.circuitSplitRow, compact && { paddingVertical: 3 }]}>
            <Text style={styles.circuitSplitLabel}>{t.split} {i + 1}</Text>
            <Text style={[styles.circuitSplitTime, { color: col }]}>{cur === null ? '--:--.--' : formatTime(cur)}</Text>
            <Text style={styles.circuitSplitBest}>{best ? formatTime(best) : '--:--.--'}</Text>
          </View>
        );
      })}
    </View>
  );

  const laps = (lapListTab === 'all' ? (activeCircuit.allLaps ?? activeCircuit.topLaps) : activeCircuit.topLaps) ?? [];
  const hasRightTelemetry = (vehicleType === 'cotxe' && telemetrySensorsEnabled) || obdPanelEnabled;
  const renderRankings = () => (
    <View style={[styles.circuitRankPanel, isLandscape && { marginTop: 0, flex: 1 }]}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        <TouchableOpacity onPress={() => setLapListTab('all')} style={{ flex: 1, backgroundColor: lapListTab === 'all' ? '#00E676' : '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 7, alignItems: 'center' }}>
          <Text style={{ color: lapListTab === 'all' ? '#0B0D10' : '#00E676', fontWeight: '900', fontSize: 11 }}>{(languageCode === 'es' ? 'Todas las vueltas' : languageCode === 'en' ? 'All laps' : languageCode === 'fr' ? 'Tous les tours' : languageCode === 'de' ? 'Alle Runden' : 'Totes les voltes')} ({(activeCircuit.allLaps ?? activeCircuit.topLaps ?? []).length})</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setLapListTab('top10')} style={{ flex: 1, backgroundColor: lapListTab === 'top10' ? '#00E676' : '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 7, alignItems: 'center' }}>
          <Text style={{ color: lapListTab === 'top10' ? '#0B0D10' : '#00E676', fontWeight: '900', fontSize: 11 }}>{languageCode === 'es' ? 'Top 10 mejores' : languageCode === 'en' ? 'Top 10 best' : languageCode === 'fr' ? 'Top 10 meilleurs' : languageCode === 'de' ? 'Top 10 beste' : 'Top 10 millors'}</Text>
        </TouchableOpacity>
      </View>
      {laps.length === 0 ? <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text> : laps.map((lap, i) => <LapAnalysisCard key={lap.id || i} lap={lap} index={i} circuitName={activeCircuit.name} formatTime={formatTime} languageCode={languageCode} onShare={onShareLap} />)}
    </View>
  );

  return (
    <Modal visible={true} statusBarTranslucent animationType="fade" onRequestClose={onExit}>
      <View style={[styles.circuitScreen, { flex: 1, backgroundColor: '#0B0D10' }]}>
        {isLandscape ? (
          <View style={{ flex: 1, flexDirection: 'row', paddingTop: 24, paddingHorizontal: 8, paddingBottom: 4, gap: 10 }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
              <View style={[styles.lapTimeCard, styles.currentLapCard, { padding: 10, marginBottom: 8 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><TouchableOpacity onPress={onExit} style={{ padding: 2 }}><Ionicons name="arrow-back" size={18} color="#00E676" /></TouchableOpacity><Text style={styles.lapTimeLabel}>{t.currentLap}</Text></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{isMoto && (<TouchableOpacity onPress={() => setPocketSelector(true)} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><Ionicons name="eye-off-outline" size={14} color="#00E676" /></TouchableOpacity>)}{deltaBadge}<View style={{ backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 11 }}>{lapTag}</Text></View></View>
                </View>
                <Text style={[styles.currentLapTime, { fontSize: 30 }]}>{formatTime(currentCircuitLapMs)}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                <View style={[styles.lapTimeCard, { flex: 1, padding: 8, marginBottom: 0 }]}><Text style={[styles.lapTimeLabel, { fontSize: 10 }]}>{t.bestLap}</Text><Text style={[styles.bestLapTime, { fontSize: 16 }]}>{activeCircuit.bestLapMs ? formatTime(activeCircuit.bestLapMs) : '--:--.--'}</Text></View>
                <View style={[styles.lapTimeCard, { flex: 1, padding: 8, marginBottom: 0 }]}><Text style={[styles.lapTimeLabel, { fontSize: 10 }]}>{t.lastLap}</Text><Text style={[styles.lastLapTime, { fontSize: 16 }]}>{activeCircuit.lastLapMs ? formatTime(activeCircuit.lastLapMs) : '--:--.--'}</Text></View>
              </View>
              {renderSplits(true)}
            </ScrollView>
            <View style={{ flex: 1 }}>
              {hasRightTelemetry ? (
                <>
                  <TelemetrySensorsPanel vehicleType={vehicleType} active={circuitLapRunning} gpsHz={gpsHz} languageCode={languageCode} resetKey={lapSensorResetKey} enabled={telemetrySensorsEnabled} onToggleEnabled={onToggleTelemetrySensors} compact={true} onStatsChange={onStatsChange} />
                  <ObdLivePanel obdData={null} languageCode={languageCode} enabled={obdPanelEnabled} onToggleEnabled={onToggleObdPanel} selectedMetrics={obdSelectedMetrics} />
                </>
              ) : (
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>{renderRankings()}</ScrollView>
              )}
            </View>
          </View>
        ) : (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 36, paddingHorizontal: 14, paddingBottom: 110 }} showsVerticalScrollIndicator={true}>
            <TelemetrySensorsPanel vehicleType={vehicleType} active={circuitLapRunning} gpsHz={gpsHz} languageCode={languageCode} resetKey={lapSensorResetKey} enabled={telemetrySensorsEnabled} onToggleEnabled={onToggleTelemetrySensors} onStatsChange={onStatsChange} />
            <View style={styles.lapTimeCard}><Text style={styles.lapTimeLabel}>{t.bestLap}</Text><Text style={styles.bestLapTime}>{activeCircuit.bestLapMs ? formatTime(activeCircuit.bestLapMs) : '--:--.--'}</Text></View>
            <View style={styles.lapTimeCard}><Text style={styles.lapTimeLabel}>{t.lastLap}</Text><Text style={styles.lastLapTime}>{activeCircuit.lastLapMs ? formatTime(activeCircuit.lastLapMs) : '--:--.--'}</Text></View>
            <View style={[styles.lapTimeCard, styles.currentLapCard]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><TouchableOpacity onPress={onExit} style={{ padding: 2 }}><Ionicons name="arrow-back" size={18} color="#00E676" /></TouchableOpacity><Text style={styles.lapTimeLabel}>{t.currentLap}</Text></View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{isMoto && (<TouchableOpacity onPress={() => setPocketSelector(true)} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}><Ionicons name="eye-off-outline" size={14} color="#00E676" /></TouchableOpacity>)}{deltaBadge}<View style={{ backgroundColor: '#00E676', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 12 }}>{lapTag}</Text></View></View>
              </View>
              <Text style={styles.currentLapTime}>{formatTime(currentCircuitLapMs)}</Text>
            </View>
            {renderSplits(false)}
            <View style={styles.circuitRankPanel}>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                <TouchableOpacity onPress={() => setLapListTab('all')} style={{ flex: 1, backgroundColor: lapListTab === 'all' ? '#00E676' : '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, alignItems: 'center' }}>
                  <Text style={{ color: lapListTab === 'all' ? '#0B0D10' : '#00E676', fontWeight: '900', fontSize: 12 }}>{(languageCode === 'es' ? 'Todas las vueltas' : languageCode === 'en' ? 'All laps' : languageCode === 'fr' ? 'Tous les tours' : languageCode === 'de' ? 'Alle Runden' : 'Totes les voltes')} ({(activeCircuit.allLaps ?? activeCircuit.topLaps ?? []).length})</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setLapListTab('top10')} style={{ flex: 1, backgroundColor: lapListTab === 'top10' ? '#00E676' : '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, alignItems: 'center' }}>
                  <Text style={{ color: lapListTab === 'top10' ? '#0B0D10' : '#00E676', fontWeight: '900', fontSize: 12 }}>{languageCode === 'es' ? 'Top 10 mejores' : languageCode === 'en' ? 'Top 10 best' : languageCode === 'fr' ? 'Top 10 meilleurs' : languageCode === 'de' ? 'Top 10 beste' : 'Top 10 millors'}</Text>
                </TouchableOpacity>
              </View>
              {laps.length === 0 ? <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text> : laps.map((lap, i) => <LapAnalysisCard key={lap.id || i} lap={lap} index={i} circuitName={activeCircuit.name} formatTime={formatTime} languageCode={languageCode} onShare={onShareLap} />)}
            </View>
          </ScrollView>
        )}
        <PocketModeOverlay selectorVisible={pocketSelector} onCloseSelector={() => setPocketSelector(false)} languageCode={languageCode} onSelectMode={(m) => { setPocketSelector(false); setPocketMode(m); }} />
        <PocketLockShield mode={pocketMode} languageCode={languageCode} onUnlock={() => setPocketMode(null)} />
      </View>
    </Modal>
  );
}
