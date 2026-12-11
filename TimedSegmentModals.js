import React from 'react';
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './AppStyles';
import { formatTime, formatWeatherSummary } from './appHelpers';

export default function TimedSegmentModals({
  timedSegmentDetail,
  setTimedSegmentDetail,
  isLandscape,
  t,
  bestLocalTimedSegmentPosition,
  rankedTimedSegmentRecords,
  expandedSegmentRecordId,
  setExpandedSegmentRecordId,
  languageCode,
  handleRunTimedSegment,
  handleShareTimedSegment,
  pendingNewSegment,
  setPendingNewSegment,
  newSegmentName,
  setNewSegmentName,
  setPuntA,
  setPuntB,
  setRouteCoordinates,
  setTimedSegmentStatus,
  saveTimedSegments,
  timedSegmentsRef,
  timedSegmentTrackerRef,
  setActiveTimedSegmentId,
  setTimedSegmentTimeMs,
}) {
  return (
    <>
      <Modal visible={timedSegmentDetail !== null} animationType="slide" transparent onRequestClose={() => setTimedSegmentDetail(null)}>
        <View style={[styles.modalContainer, isLandscape && { padding: 0, backgroundColor: '#0B0D10' }]}>
          <View style={[styles.menuCard, isLandscape && { marginTop: 0, marginBottom: 0, borderRadius: 0, borderWidth: 0, paddingTop: 34, paddingBottom: 6 }]}>
            <View style={[styles.menuHeader, isLandscape && { marginBottom: 6, paddingBottom: 6 }]}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.menuTitle, { flex: 1 }]}>{timedSegmentDetail?.name}</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.close} style={styles.audioCloseButton} onPress={() => setTimedSegmentDetail(null)}>
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.menuContentContainer}>
              <Text style={styles.rankPrivacyNotice}>{t.timedSegmentRankingLocal}</Text>
              <View style={styles.lapTimeCard}>
                <Text style={styles.lapTimeLabel}>{t.timedSegmentRanking}</Text>
                <Text style={styles.bestLapTime}>{timedSegmentDetail ? `${Number(timedSegmentDetail.distanceKm).toFixed(2)} km` : '--'}</Text>
              </View>
              {bestLocalTimedSegmentPosition > 0 && <Text style={styles.localPositionText}>{t.localPosition}: #{bestLocalTimedSegmentPosition}</Text>}
              {rankedTimedSegmentRecords.length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                rankedTimedSegmentRecords.map((record, index) => {
                  const isExpanded = expandedSegmentRecordId === record.id;
                  const formattedDate = record.createdAt ? new Date(record.createdAt).toLocaleString(typeof languageCode === 'string' && languageCode.length > 0 ? languageCode : 'ca-ES') : '--';
                  return (
                    <View key={record.id}>
                      <TouchableOpacity activeOpacity={0.75} style={[styles.rankRow, isExpanded && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderColor: '#00E676' }]} onPress={() => setExpandedSegmentRecordId(isExpanded ? null : record.id)}>
                        <Text style={styles.rankPosition}>{index + 1}</Text>
                        <View style={styles.rankDriverDetails}>
                          <Text style={styles.rankVehicleName}>{record.vehicle}</Text>
                          {record.isLocal && <Text style={styles.localTimeLabel}>{t.myTime}</Text>}
                        </View>
                        <Text style={styles.rankLapTime}>{formatTime(record.timeMs)}</Text>
                        <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color="#8A94A6" style={{ marginLeft: 8 }} />
                      </TouchableOpacity>
                      {isExpanded && (
                        <View style={styles.rankTelemetryCard}>
                          <View style={styles.rankTelemetryRow}>
                            <View style={styles.rankTelemetryItem}><Ionicons name="calendar-outline" size={15} color="#00E676" /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Fecha' : 'Data'}</Text><Text style={styles.rankTelemetryValue}>{formattedDate}</Text></View></View>
                            <View style={styles.rankTelemetryItem}><Ionicons name="partly-sunny-outline" size={15} color="#00E676" /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Meteo' : 'Temps'}</Text><Text style={styles.rankTelemetryValue}>{formatWeatherSummary(record.weatherCode, record.temperatureC, languageCode, t)}</Text></View></View>
                          </View>
                          <View style={styles.rankTelemetryRow}>
                            <View style={styles.rankTelemetryItem}><Ionicons name="speedometer-outline" size={15} color="#00E676" /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Máxima' : 'Vel. Màxima'}</Text><Text style={styles.rankTelemetryValue}>{record.maxSpeedKmh ? `${record.maxSpeedKmh} km/h` : '--'}</Text></View></View>
                            <View style={styles.rankTelemetryItem}><Ionicons name="analytics-outline" size={15} color="#00E676" /><View><Text style={styles.rankTelemetryLabel}>{languageCode === 'es' ? 'Vel. Media' : 'Vel. Mitjana'}</Text><Text style={styles.rankTelemetryValue}>{record.avgSpeedKmh ? `${record.avgSpeedKmh} km/h` : '--'}</Text></View></View>
                          </View>
                        </View>
                      )}
                    </View>
                  );
                })
              )}
              {timedSegmentDetail && (
                <TouchableOpacity accessibilityRole="button" style={[styles.menuMasterButton, styles.menuMasterButtonAccent]} onPress={() => handleRunTimedSegment(timedSegmentDetail)}>
                  <Text style={styles.menuMasterButtonText}>{t.runTimedSegment} ▶</Text>
                </TouchableOpacity>
              )}
              {timedSegmentDetail && (
                <TouchableOpacity accessibilityRole="button" style={[styles.menuOptionItem, { marginTop: 10 }]} onPress={() => handleShareTimedSegment(timedSegmentDetail)}>
                  <Ionicons name="share-social-outline" size={22} color="#00E676" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{t.shareTimedSegment}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(pendingNewSegment)} transparent animationType="fade" onRequestClose={() => setPendingNewSegment(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#151921', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#252C3A' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginBottom: 6 }}>{languageCode === 'es' ? 'Nombre del tramo' : 'Nom del tram'}</Text>
            <Text style={{ color: '#8A94A6', fontSize: 13, marginBottom: 12 }}>{pendingNewSegment ? `${Number(pendingNewSegment.distanceKm).toFixed(2)} km` : ''}</Text>
            <TextInput
              style={{ backgroundColor: '#0B0D10', color: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#252C3A', paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, marginBottom: 14 }}
              placeholder={{ ca: 'Nom del tram', es: 'Nombre del tramo', en: 'Segment name', fr: 'Nom du tronçon', it: 'Nome del tratto', de: 'Streckenname', pt: 'Nome do trecho' }[languageCode] || 'Segment name'}
              placeholderTextColor="#666"
              value={newSegmentName}
              onChangeText={setNewSegmentName}
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={{ flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: '#252C3A', alignItems: 'center' }} onPress={() => { setPendingNewSegment(null); setPuntA(null); setPuntB(null); setRouteCoordinates([]); setTimedSegmentStatus('select-start'); }}>
                <Text style={{ color: '#B0BEC5', fontWeight: '700' }}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: '#00E676', alignItems: 'center' }}
                onPress={() => {
                  if (!pendingNewSegment) return;
                  const finalName = newSegmentName.trim() || pendingNewSegment.name;
                  const savedSeg = { ...pendingNewSegment, name: finalName };
                  saveTimedSegments([...timedSegmentsRef.current, savedSeg]);
                  timedSegmentTrackerRef.current = { phase: 'waiting', segmentId: savedSeg.id, startPoint: savedSeg.startPoint, endPoint: savedSeg.endPoint, hasLeftStart: true, startedAt: 0 };
                  setActiveTimedSegmentId(savedSeg.id);
                  setTimedSegmentStatus('waiting');
                  setTimedSegmentTimeMs(0);
                  setPendingNewSegment(null);
                }}
              >
                <Text style={{ color: '#0B0D10', fontWeight: '800' }}>{languageCode === 'es' ? 'Guardar' : 'Desar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
