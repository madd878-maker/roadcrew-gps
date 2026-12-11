import React from 'react';
import { Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './AppStyles';
import { getDistanceKm } from './appHelpers';
import { CIRCUIT_COUNTRIES } from './RanquingsCircuitsComponent';

export default function CircuitSaveModals({
  circuitSaveVisible,
  handleDiscardCircuit,
  t,
  languageCode,
  setCircuitSaveVisible,
  setAdjustingFinishLine,
  circuitTrack,
  mapRef,
  circuitSaveName,
  setCircuitSaveName,
  circuitCountryCode,
  setCircuitCountryCode,
  circuitVisibility,
  setCircuitVisibility,
  circuitSaving,
  circuitHistoryReady,
  handleSaveCircuit,
  selectedPublicCircuit,
  setSelectedPublicCircuit,
  handleOpenPublicCircuit,
}) {
  return (
    <>
      <Modal visible={circuitSaveVisible} animationType="fade" transparent onRequestClose={handleDiscardCircuit}>
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{t.saveCircuitTitle}</Text>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#1E2631', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 10 }}
              onPress={() => {
                setCircuitSaveVisible(false);
                setAdjustingFinishLine(true);
                if (circuitTrack[0]) {
                  mapRef.current?.animateToRegion({ ...circuitTrack[0], latitudeDelta: 0.0025, longitudeDelta: 0.0025 }, 400);
                }
              }}
            >
              <Ionicons name="locate" size={16} color="#00E676" />
              <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 12 }}>
                {languageCode === 'es' ? 'Ajustar línea de meta en el mapa' : 'Ajustar línia de meta al mapa'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.circuitDistanceText}>
              {circuitTrack.slice(1).reduce((total, point, index) => total + getDistanceKm(circuitTrack[index], point), 0).toFixed(2)} km
            </Text>
            <TextInput
              accessibilityLabel={t.circuitName}
              style={styles.menuInput}
              value={circuitSaveName}
              onChangeText={setCircuitSaveName}
              placeholder={t.circuitName}
              placeholderTextColor="#999"
              maxLength={60}
              autoFocus
            />
            <Text style={styles.visibilityLabel}>{t.circuitCountryLabel}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {CIRCUIT_COUNTRIES.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  style={[styles.visibilityOption, { paddingHorizontal: 8, paddingVertical: 5, minWidth: 0 }, circuitCountryCode === c.code && styles.visibilityOptionSelected]}
                  onPress={() => setCircuitCountryCode(c.code)}
                >
                  <Text style={styles.actionText}>{c.flag} {c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.visibilityLabel}>{t.circuitVisibility}</Text>
            <View style={styles.visibilitySelector}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'private' }}
                style={[styles.visibilityOption, circuitVisibility === 'private' && styles.visibilityOptionSelected]}
                onPress={() => setCircuitVisibility('private')}
              >
                <Ionicons name="lock-closed-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.privateCircuit}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'public' }}
                style={[styles.visibilityOption, circuitVisibility === 'public' && styles.visibilityPublicSelected]}
                onPress={() => setCircuitVisibility('public')}
              >
                <Ionicons name="globe-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.publicCircuit}</Text>
              </TouchableOpacity>
            </View>
            {circuitVisibility === 'public' && <Text style={styles.publicLocalNotice}>{t.localPublicNotice}</Text>}
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity accessibilityRole="button" style={styles.circuitCancelButton} onPress={handleDiscardCircuit} disabled={circuitSaving}>
                <Text style={styles.actionText}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.circuitConfirmButton, (!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving) && styles.circuitConfirmButtonDisabled]}
                onPress={handleSaveCircuit}
                disabled={!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving}
              >
                <Text style={styles.actionText}>{t.saveCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={selectedPublicCircuit !== null} animationType="fade" transparent onRequestClose={() => setSelectedPublicCircuit(null)}>
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{selectedPublicCircuit?.name}</Text>
            <Text style={styles.circuitDistanceText}>
              {selectedPublicCircuit ? `${Number(selectedPublicCircuit.distanceKm).toFixed(2)} km · ${t.localCircuit}` : t.localCircuit}
            </Text>
            <Text style={styles.publicLocalNotice}>{t.publicCircuitsLocalOnly}</Text>
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity accessibilityRole="button" style={styles.circuitCancelButton} onPress={() => setSelectedPublicCircuit(null)}>
                <Text style={styles.actionText}>{t.close}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.circuitConfirmButton} onPress={handleOpenPublicCircuit}>
                <Text style={styles.actionText}>{t.openCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
