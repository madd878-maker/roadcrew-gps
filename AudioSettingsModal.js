import React from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from './AppStyles';

export default function AudioSettingsModal({
  visible,
  onClose,
  t,
  languageCode,
  groupVolume,
  setGroupVolume,
  ttsVolume,
  setTtsVolume,
  enqueueSpeech,
  availableVoices,
  showAllVoices,
  setShowAllVoices,
  selectedTtsVoice,
  setSelectedTtsVoice,
  voiceChannel,
  setVoiceChannel,
}) {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.audioModalBackdrop}>
        <View style={styles.audioSettingsCard}>
          <View style={styles.audioSettingsHeader}>
            <Text style={styles.audioSettingsTitle}>{t.audioSettings}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.close} style={styles.audioCloseButton} onPress={onClose}>
              <Ionicons name="close-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.audioSettingLabel}>{t.groupVolume}</Text>
          <View style={styles.volumeControl}>
            <TouchableOpacity accessibilityLabel="-10%" style={styles.volumeButton} onPress={() => setGroupVolume((v) => Math.max(0, v - 10))}>
              <Ionicons name="remove" size={20} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.volumeValue}>{groupVolume}%</Text>
            <TouchableOpacity accessibilityLabel="+10%" style={styles.volumeButton} onPress={() => setGroupVolume((v) => Math.min(100, v + 10))}>
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={[styles.audioSettingLabel, { marginTop: 12 }]}>{{ ca: 'Volum Veu GPS', es: 'Volumen Voz GPS', en: 'GPS Voice Volume', fr: 'Volume Voix GPS', de: 'GPS-Stimmlautstärke' }[languageCode] || 'GPS Voice Volume'}</Text>
          <View style={styles.volumeControl}>
            <TouchableOpacity style={styles.volumeButton} onPress={() => { const v = Math.max(0, ttsVolume - 10); setTtsVolume(v); AsyncStorage.setItem('roadcrew_tts_volume', String(v / 100)).catch(() => {}); }}>
              <Ionicons name="remove" size={20} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.volumeValue}>{ttsVolume}%</Text>
            <TouchableOpacity style={styles.volumeButton} onPress={() => { const v = Math.min(100, ttsVolume + 10); setTtsVolume(v); AsyncStorage.setItem('roadcrew_tts_volume', String(v / 100)).catch(() => {}); }}>
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.channelButton, styles.channelButtonSelected, { marginLeft: 10, paddingHorizontal: 12 }]}
              onPress={() => enqueueSpeech({ ca: 'Atenció, radar fix a 300 metres.', es: 'Atención, radar fijo a 300 metros.', en: 'Caution, fixed speed camera in 300 meters.', fr: 'Attention, radar fixe à 300 mètres.', de: 'Achtung, fester Blitzer in 300 Metern.' }[languageCode] || 'GPS voice test', { interrupt: true })}
            >
              <Text style={styles.actionText}>🔊 {{ ca: 'Provar', es: 'Probar', en: 'Test', fr: 'Tester', de: 'Test' }[languageCode] || 'Test'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.audioSettingLabel, { marginTop: 12 }]}>{{ ca: 'Veu de navegació', es: 'Voz de navegación', en: 'Navigation voice', fr: 'Voix de navigation', de: 'Navigationsstimme' }[languageCode] || 'Navigation voice'}</Text>
          <ScrollView style={{ maxHeight: 150, marginBottom: 10 }} nestedScrollEnabled>
            {(() => {
              const langFiltered = availableVoices
                .filter((v) => String(v?.language || '').toLowerCase().startsWith(String(languageCode || 'es').toLowerCase().split('-')[0]))
                .sort((a, b) => (b.quality === 'Enhanced' ? 1 : 0) - (a.quality === 'Enhanced' ? 1 : 0));
              const visibleList = showAllVoices ? langFiltered : langFiltered.slice(0, 3);
              return [
                { identifier: '', name: { ca: 'Automàtica (Recomanada)', es: 'Automática (Recomendada)', en: 'Automatic (Recommended)', fr: 'Automatique (Recommandée)', de: 'Automatisch (Empfohlen)' }[languageCode] || 'Automatic', language: languageCode },
                ...visibleList,
              ];
            })().map((v, idx) => {
              const act = selectedTtsVoice === (v.identifier || '');
              return (
                <TouchableOpacity
                  key={v.identifier || `auto-${idx}`}
                  onPress={() => { const id = v.identifier || ''; setSelectedTtsVoice(id); AsyncStorage.setItem('roadcrew_tts_voice', id).catch(() => {}); }}
                  style={[styles.channelButton, act && styles.channelButtonSelected, { marginBottom: 6, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12 }]}
                >
                  <Text style={[styles.actionText, { flex: 1 }]} numberOfLines={1}>
                    {(() => {
                      const raw = String(v.name || v.identifier || '');
                      const isTechnical = /^[a-z]{2}-[a-z]{2}-/i.test(raw) || raw.includes('-x-') || raw.includes('_');
                      const voiceLabel = { ca: 'Veu', es: 'Voz', en: 'Voice', fr: 'Voix', de: 'Stimme' }[languageCode] || 'Voice';
                      const qualityTag = v.quality === 'Enhanced' || raw.toLowerCase().includes('network')
                        ? ({ ca: 'Alta qualitat (HD)', es: 'Alta calidad (HD)', en: 'High Quality (HD)', fr: 'Haute qualité (HD)', de: 'Hohe Qualität (HD)' }[languageCode] || 'HD')
                        : ({ ca: 'Estàndard (Offline)', es: 'Estándar (Offline)', en: 'Standard (Offline)', fr: 'Standard (Hors ligne)', de: 'Standard (Offline)' }[languageCode] || 'Offline');
                      return isTechnical ? `${voiceLabel} ${idx} · ${qualityTag}` : `${raw} · ${qualityTag}`;
                    })()}
                  </Text>
                  <Text style={{ color: '#8A94A6', fontSize: 11 }}>{v.language}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity onPress={() => setShowAllVoices((v) => !v)} style={{ alignSelf: 'center', paddingVertical: 6 }}>
              <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '800' }}>{showAllVoices ? '▲ Mostrar menys veus' : '▼ Mostrar totes les veus'}</Text>
            </TouchableOpacity>
          </ScrollView>
          <Text style={styles.audioSettingLabel}>{t.voiceChannel}</Text>
          <View style={styles.channelOptions}>
            {[{ id: 'group', label: t.groupChannel }, { id: 'riding', label: t.ridingChannel }].map((channel) => (
              <TouchableOpacity
                key={channel.id}
                accessibilityRole="button"
                accessibilityState={{ selected: voiceChannel === channel.id }}
                style={[styles.channelButton, voiceChannel === channel.id && styles.channelButtonSelected]}
                onPress={() => setVoiceChannel(channel.id)}
              >
                <Text style={styles.actionText}>{channel.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
