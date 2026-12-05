import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Animated, AppState, Platform, ScrollView, Share, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { connectIntercom } from './intercomService';
import { createIntercomAudio, intercomNativeAvailable } from './intercomAudio';

const translations = {
  ca: { title: 'Intercomunicador de Grup', create: 'Crear sala', join: 'Unir-se', code: 'Codi de 4 caràcters', preview: 'Mode vista prèvia: cal Development Build per a veu en viu.', privacy: 'Sala de prova: no és privada. Sense TURN, algunes xarxes no es connectaran.', open: 'Mans lliures / Sala oberta', ptt: 'Push-to-Talk', mute: 'Silenciar micròfon', unmute: 'Activar micròfon', talk: 'Prem per parlar', leave: 'Sortir de la sala', error: 'Error de l’intercomunicador', connecting: 'Connectant...', participants: 'Pilots connectats', mic: 'Micròfon actiu', speak: 'Parlant', close: 'Tancar', indicator: 'En mode obert, l’indicador depèn de la detecció d’àudio del dispositiu.' },
  es: { title: 'Intercomunicador de Grupo', create: 'Crear sala', join: 'Unirse', code: 'Código de 4 caracteres', preview: 'Modo vista previa: se necesita Development Build para voz en directo.', privacy: 'Sala de prueba: no es privada. Sin TURN algunas redes no conectarán.', open: 'Manos libres / Sala abierta', ptt: 'Push-to-Talk', mute: 'Silenciar micrófono', unmute: 'Activar micrófono', talk: 'Pulsa para hablar', leave: 'Salir de la sala', error: 'Error del intercomunicador', connecting: 'Conectando...', participants: 'Pilotos conectados', mic: 'Micrófono activo', speak: 'Hablando', close: 'Cerrar', indicator: 'En modo abierto, el indicador depende de la detección de audio del dispositivo.' },
  en: { title: 'Group Intercom', create: 'Create room', join: 'Join room', code: '4-character code', preview: 'Preview mode: a Development Build is required for live voice.', privacy: 'Test room: not private. Without TURN some networks cannot connect.', open: 'Hands-free / Open room', ptt: 'Push-to-Talk', mute: 'Mute microphone', unmute: 'Enable microphone', talk: 'Hold to talk', leave: 'Leave room', error: 'Intercom error', connecting: 'Connecting...', participants: 'Connected riders', mic: 'Microphone active', speak: 'Speaking', close: 'Close', indicator: 'In open mode, the indicator depends on device audio-level detection.' },
  fr: { title: 'Intercom de groupe', create: 'Créer une salle', join: 'Rejoindre', code: 'Code à 4 caractères', preview: 'Aperçu : une Development Build est nécessaire pour la voix.', privacy: 'Salle de test non privée. Sans TURN, certaines connexions échoueront.', open: 'Mains libres / Salle ouverte', ptt: 'Push-to-Talk', mute: 'Couper le micro', unmute: 'Activer le micro', talk: 'Maintenir pour parler', leave: 'Quitter la salle', error: 'Erreur intercom', connecting: 'Connexion...', participants: 'Pilotes connectés', mic: 'Micro actif', speak: 'Parle', close: 'Fermer', indicator: 'En mode ouvert, l’indicateur dépend de la détection audio.' },
  de: { title: 'Gruppenintercom', create: 'Raum erstellen', join: 'Beitreten', code: 'Vierstelliger Code', preview: 'Vorschau: Für Live-Sprache ist ein Development Build erforderlich.', privacy: 'Testraum: nicht privat. Ohne TURN scheitern manche Verbindungen.', open: 'Freisprechen / Offener Raum', ptt: 'Push-to-Talk', mute: 'Mikrofon stummschalten', unmute: 'Mikrofon einschalten', talk: 'Zum Sprechen halten', leave: 'Raum verlassen', error: 'Intercom-Fehler', connecting: 'Verbindung...', participants: 'Verbundene Fahrer', mic: 'Mikrofon aktiv', speak: 'Spricht', close: 'Schließen', indicator: 'Im offenen Modus hängt die Anzeige von der Audioerkennung ab.' },
};

const compactTexts = {
  ca: { title: 'ÀUDIO I INTERCOM', handsFree: 'MANS LLIURES', ptt: 'PTT', headset: '🎧 CASC', speaker: '🔊 ALTAVEU', btReady: '🎙️ BT CASC OK', noBt: '⚠️ SENSE BT', unknownBt: 'BT NO DISPONIBLE', sync: 'Resincronitzar Bluetooth', unavailable: 'La selecció i detecció Bluetooth només estan disponibles a Android durant una sala de veu.', audioOpen: 'Àudio obert', audioClosed: 'Àudio tancat', unknownAudio: 'Estat d’àudio desconegut' },
  es: { title: 'ÀUDIO I INTERCOM', handsFree: 'MANOS LIBRES', ptt: 'PTT', headset: '🎧 CASCO', speaker: '🔊 ALTAVOZ', btReady: '🎙️ BT CASCO OK', noBt: '⚠️ SIN BT', unknownBt: 'BT NO DISPONIBLE', sync: 'Resincronizar Bluetooth', unavailable: 'La selección y detección Bluetooth solo están disponibles en Android durante una sala de voz.', audioOpen: 'Audio abierto', audioClosed: 'Audio cerrado', unknownAudio: 'Estado de audio desconocido' },
  en: { title: 'AUDIO & INTERCOM', handsFree: 'HANDS FREE', ptt: 'PTT', headset: '🎧 HEADSET', speaker: '🔊 SPEAKER', btReady: '🎙️ BT HEADSET OK', noBt: '⚠️ NO BT', unknownBt: 'BT UNAVAILABLE', sync: 'Resync Bluetooth', unavailable: 'Bluetooth detection and routing are available only on Android during a voice room.', audioOpen: 'Audio open', audioClosed: 'Audio closed', unknownAudio: 'Audio status unknown' },
  fr: { title: 'AUDIO & INTERCOM', handsFree: 'MAINS LIBRES', ptt: 'PTT', headset: '🎧 CASQUE', speaker: '🔊 HAUT-PARLEUR', btReady: '🎙️ CASQUE BT OK', noBt: '⚠️ SANS BT', unknownBt: 'BT INDISPONIBLE', sync: 'Resynchroniser Bluetooth', unavailable: 'La détection et la sélection Bluetooth sont disponibles uniquement sur Android dans une salle vocale.', audioOpen: 'Audio ouvert', audioClosed: 'Audio fermé', unknownAudio: 'État audio inconnu' },
  de: { title: 'AUDIO & INTERCOM', handsFree: 'FREISPRECHEN', ptt: 'PTT', headset: '🎧 HELM', speaker: '🔊 LAUTSPRECHER', btReady: '🎙️ BT HELM OK', noBt: '⚠️ KEIN BT', unknownBt: 'BT NICHT VERFÜGBAR', sync: 'Bluetooth neu synchronisieren', unavailable: 'Bluetooth-Erkennung und -Auswahl sind nur auf Android in einem Sprachraum verfügbar.', audioOpen: 'Audio offen', audioClosed: 'Audio geschlossen', unknownAudio: 'Audiostatus unbekannt' },
};

function PilotRow({ person, text, compact }) {
  const [pulse] = useState(() => new Animated.Value(0.35));
  useEffect(() => {
    if (!person.isSpeaking) {
      pulse.setValue(0);
      return;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.35, duration: 600, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [person.isSpeaking, pulse]);
  const status = person.isAudioOpen === true ? compact.audioOpen
    : person.isAudioOpen === false ? compact.audioClosed : compact.unknownAudio;
  return (
    <View style={styles.person} accessibilityLabel={`${person.name}, ${status}${person.isSpeaking ? `, ${text.speak}` : ''}`}>
      {person.isSpeaking && <Animated.View pointerEvents="none" style={[styles.personPulse, { opacity: pulse }]} />}
      <View style={[styles.statusDot, person.isAudioOpen === true ? styles.statusOpen : person.isAudioOpen === false ? styles.statusClosed : styles.statusUnknown]} />
      <Text style={styles.pilotText}>{person.name}{person.isSpeaking ? ` · ${text.speak}` : ''}{!person.live ? ' · Preview' : ''}</Text>
    </View>
  );
}

export default function IntercomScreen({ ref, language, driverName, onClose, onControlChange, groupIntercomCode, groupMembersIntercomStatus }) {
  const text = translations[language] ?? translations.en;
  const compact = compactTexts[language] ?? compactTexts.en;
  const [code, setCode] = useState('');
  const [room, setRoom] = useState(null);
  const [participants, setParticipants] = useState({});
  const [mode, setMode] = useState('ptt');
  const [muted, setMuted] = useState(true);
  const [pressed, setPressed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [route, setRoute] = useState(null);
  const [routeBusy, setRouteBusy] = useState(false);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  const [crewVolume, setCrewVolume] = useState(80);
  const [gpsVoiceVolume, setGpsVoiceVolume] = useState(1.0);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState('');
  const [windFilter, setWindFilter] = useState(true);
  const [autoReconnect, setAutoReconnect] = useState(true);
  const [voxSensitivity, setVoxSensitivity] = useState('medium'); // 'low' | 'medium' | 'high'

  useEffect(() => {
    (async () => {
      try {
        const savedVol = await AsyncStorage.getItem('roadcrew_tts_volume');
        if (savedVol !== null) setGpsVoiceVolume(Number(savedVol));
        const savedVoice = await AsyncStorage.getItem('roadcrew_tts_voice');
        if (savedVoice) setSelectedVoiceId(savedVoice);
        const voices = await Speech.getAvailableVoicesAsync();
        const langPrefix = String(language || 'ca').slice(0, 2).toLowerCase();
        const matching = (voices || []).filter((v) => String(v.language || '').toLowerCase().startsWith(langPrefix));
        setAvailableVoices((matching.length > 0 ? matching : (voices || [])).slice(0, 8));
      } catch {}
    })();
  }, [language]);

  // Auto-join group intercom if code is provided
  useEffect(() => {
    if (!groupIntercomCode || room) return; // Already in a room or no code
    
    // Auto-join the group intercom room
    const autoJoin = async () => {
      setCode(groupIntercomCode);
      await new Promise(resolve => setTimeout(resolve, 300)); // Small delay to ensure state is updated
    };
    
    autoJoin();
  }, [groupIntercomCode, room]);

  const updateGpsVolume = async (val) => {
    setGpsVoiceVolume(val);
    try { await AsyncStorage.setItem('roadcrew_tts_volume', String(val)); } catch {}
  };

  const updateGpsVoice = async (voiceId) => {
    setSelectedVoiceId(voiceId);
    try { await AsyncStorage.setItem('roadcrew_tts_voice', voiceId); } catch {}
  };

  const testGpsVoice = () => {
    Speech.stop();
    const phrase = language === 'es' ? 'A 300 metros, rotonda, salida 2' : language === 'en' ? 'In 300 meters, roundabout, exit 2' : 'A 300 metres, rotonda, sortida 2';
    Speech.speak(phrase, {
      language,
      volume: gpsVoiceVolume,
      rate: 1.05,
      ...(selectedVoiceId ? { voice: selectedVoiceId } : {}),
    });
  };

  const shareRoomInvite = async (roomCodeToShare) => {
    const isEs = language === 'es';
    const msg = isEs
      ? `🎙️ Únete a mi sala de voz en RoadCrew\n🔑 Código de sala: *${roomCodeToShare}*`
      : `🎙️ Uneix-te a la meva sala de veu a RoadCrew\n🔑 Codi de sala: *${roomCodeToShare}*`;
    try { await Share.share({ message: msg }); } catch {}
  };

  const joinPresetChannel = async (channelCode) => {
    setCode(channelCode);
    await join(false, channelCode);
  };
  const roomRef = useRef(null);
  const audioRef = useRef(null);
  const mounted = useRef(true);
  const joinLock = useRef(false);
  const control = useRef({ mode: 'ptt', muted: true, pressed: false, foreground: true });
  const live = intercomNativeAvailable();

  const report = useCallback((error) => {
    console.error('Intercom failed:', error);
    control.current.muted = true;
    control.current.pressed = false;
    audioRef.current?.setEnabled(false);
    roomRef.current?.setSpeaking(false).catch((updateError) => console.error('Intercom speaking update failed:', updateError));
    roomRef.current?.setAudioOpen(false).catch((updateError) => console.error('Intercom audio status update failed:', updateError));
    if (mounted.current) {
      setMuted(true);
      setPressed(false);
      setErrorText(error?.message ?? String(error));
    }
  }, []);
  const reportRoute = useCallback((error) => {
    console.error('Intercom audio routing failed:', error);
    if (mounted.current) setErrorText(error?.message ?? String(error));
  }, []);
  const applyControl = useCallback(() => {
    const state = control.current;
    const enabled = state.foreground && !state.muted && (state.mode === 'open' || state.pressed);
    audioRef.current?.setEnabled(enabled);
    roomRef.current?.setAudioOpen(enabled).catch(report);
    if (!enabled || state.mode === 'ptt') {
      roomRef.current?.setSpeaking(enabled && state.mode === 'ptt').catch(report);
    }
  }, [report]);
  const toggleMute = useCallback(() => {
    if (!roomRef.current || !audioRef.current || busy) return;
    control.current.muted = !control.current.muted;
    control.current.pressed = false;
    setMuted(control.current.muted);
    setPressed(false);
    applyControl();
  }, [applyControl, busy]);
  useImperativeHandle(ref, () => ({ toggleMute }), [toggleMute]);
  useEffect(() => {
    onControlChange({ muted, available: Boolean(room && live && !busy) });
  }, [onControlChange, muted, room, live, busy]);
  const cleanup = useCallback(async () => {
    control.current.muted = true;
    control.current.pressed = false;
    audioRef.current?.setEnabled(false);
    const audio = audioRef.current;
    const session = roomRef.current;
    audioRef.current = null;
    roomRef.current = null;
    try { audio?.close(); }
    finally { if (session) await session.leave(); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', (state) => {
      control.current.foreground = state === 'active';
      if (state !== 'active') {
        control.current.pressed = false;
        if (mounted.current) setPressed(false);
      }
      applyControl();
    });
    const timer = setInterval(async () => {
      const state = control.current;
      if (!roomRef.current || !audioRef.current || state.mode !== 'open' || state.muted || !state.foreground) return;
      try {
        const level = await audioRef.current.audioLevel();
        const stillOpen = state.mode === 'open' && !state.muted && state.foreground;
        await roomRef.current?.setSpeaking(stillOpen && level !== null && level > 0.02);
      } catch (error) { report(error); }
    }, 1500);
    return () => {
      mounted.current = false;
      subscription.remove();
      clearInterval(timer);
      cleanup().catch((error) => console.error('Intercom cleanup failed:', error));
    };
  }, [applyControl, cleanup, report]);

  const join = async (create, overrideCode) => {
    if (joinLock.current) return;
    joinLock.current = true;
    setBusy(true);
    setErrorText('');
    let audio;
    let session;
    let attached = false;
    let pendingMembers = {};
    const pendingSignals = [];
    try {
      if (live) audio = await createIntercomAudio(report, (value) => {
        if (mounted.current) setRoute(value);
      }, reportRoute);
      session = await connectIntercom({
        code: overrideCode || code, create, name: driverName, live,
        onParticipants: (value) => {
          pendingMembers = value;
          if (mounted.current) setParticipants(value);
          audio?.updateMembers(value);
        },
        onSignal: async (value) => {
          if (!audio) return;
          if (!attached) { pendingSignals.push(value); return; }
          await audio.signal(value);
        },
        onError: report,
      });
      if (!mounted.current) {
        audio?.close();
        await session.leave();
        return;
      }
      roomRef.current = session;
      audioRef.current = audio;
      if (audio && Platform.OS === 'android') {
        try { await audio.refreshAudioRoute(); } catch (error) { reportRoute(error); }
      }
      audio?.attach(session);
      attached = true;
      audio?.updateMembers(pendingMembers);
      for (const signal of pendingSignals) await audio?.signal(signal);
      setRoom(session.roomCode);
    } catch (error) {
      audio?.close();
      if (session) {
        try { await session.leave(); } catch (cleanupError) { console.error('Intercom cleanup failed:', cleanupError); }
      }
      roomRef.current = null;
      audioRef.current = null;
      if (mounted.current) setRoute(null);
      report(error);
    } finally {
      joinLock.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const leave = async () => {
    setBusy(true);
    try {
      await cleanup();
    } catch (error) { report(error); }
    finally {
      if (mounted.current) {
        setRoom(null);
        setParticipants({});
        setMuted(true);
        setPressed(false);
        setMode('ptt');
        setRoute(null);
        setBusy(false);
      }
      control.current = { ...control.current, mode: 'ptt', muted: true, pressed: false };
    }
  };
  const changeMode = (value) => {
    control.current.mode = value;
    control.current.pressed = false;
    setMode(value);
    setPressed(false);
    applyControl();
  };
  const changePressed = (value) => {
    control.current.pressed = value;
    setPressed(value);
    applyControl();
  };
  const changeRoute = async (target) => {
    const audio = audioRef.current;
    if (!audio || routeBusy) return;
    setRouteBusy(true);
    setErrorText('');
    try {
      const current = await audio.refreshAudioRoute();
      if (audioRef.current !== audio) return;
      if (target === 'BLUETOOTH' && !current.bluetoothAvailable) {
        throw new Error(compact.noBt);
      }
      await audio.selectAudioRoute(target);
    } catch (error) {
      reportRoute(error);
    } finally {
      if (mounted.current) setRouteBusy(false);
    }
  };
  const routeAvailable = Boolean(room && live && Platform.OS === 'android' && !busy);
  const isEs = language === 'es';
  const presetRooms = [
    { code: 'CREW', name: 'Canal General Crew', desc: isEs ? 'Sala abierta para pilotos activos' : 'Sala oberta per a pilots actius' },
    { code: 'RUTA', name: isEs ? 'Sala Ruta en Curso' : 'Sala Ruta en Curs', desc: isEs ? 'Coordinación en carretera' : 'Coordinació a la carretera' },
    { code: 'TRAM', name: isEs ? 'Sala Curvas & Tramos' : 'Sala Corbes & Trams', desc: isEs ? 'Avisos de asfalto y ritmo' : 'Avisos d’asfalt i ritme' },
  ];
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Ionicons name="radio" size={22} color="#00E676" />
          <Text style={styles.title}>{compact.title}</Text>
        </View>
        <TouchableOpacity style={[styles.iconBtn, showAudioSettings && styles.iconBtnActive]} onPress={() => setShowAudioSettings((v) => !v)}>
          <Ionicons name="settings-outline" size={20} color={showAudioSettings ? '#0B0D10' : '#00E676'} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.iconBtn} onPress={() => { changePressed(false); onClose(); }}>
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <View style={styles.statusCard}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: room ? '#00E676' : '#FF5252' }} />
          <Text style={styles.pilotText}>
            {room
              ? `${isEs ? 'Conectado · Sala' : 'Connectat · Sala'} ${room} (${Object.keys(participants).length})`
              : (isEs ? 'Desconectado' : 'Desconnectat')}
          </Text>
        </View>
        <View style={styles.row}>
          {[['BLUETOOTH', compact.headset], ['SPEAKER_PHONE', compact.speaker]].map(([value, label]) => (
            <TouchableOpacity key={value} style={[styles.mode, route?.selected === value && styles.modeActive]} disabled={!routeAvailable || routeBusy} onPress={() => changeRoute(value)}>
              <Text style={[styles.buttonText, route?.selected === value && { color: '#00E676' }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      {showAudioSettings && (
        <View style={styles.statusCard}>
          <Text style={styles.sectionLabel}>{isEs ? 'AJUSTES DE AUDIO Y CASCO' : 'AJUSTOS D’ÀUDIO I CASC'}</Text>
          <TouchableOpacity style={[styles.mode, { flexDirection: 'row', gap: 8, marginBottom: 10, borderColor: '#00E676' }]} disabled={!routeAvailable || routeBusy} onPress={() => changeRoute('BLUETOOTH')}><MaterialCommunityIcons name="bluetooth-connect" size={18} color="#00E676" /><Text style={[styles.buttonText, { color: '#00E676' }]}>{isEs ? 'Resincronizar casco Bluetooth' : 'Resincronitzar casc Bluetooth'}</Text></TouchableOpacity>
          <View style={styles.settingRow}>
            <Text style={styles.pilotText}>{isEs ? 'Volumen de grupo' : 'Volum de grup'}: {crewVolume}%</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setCrewVolume((v) => Math.max(10, v - 10))}><Text style={styles.buttonText}>-10</Text></TouchableOpacity>
              <TouchableOpacity style={styles.stepBtn} onPress={() => setCrewVolume((v) => Math.min(100, v + 10))}><Text style={styles.buttonText}>+10</Text></TouchableOpacity>
            </View>
          </View>
          <View style={styles.settingRow}>
            <Text style={styles.pilotText}>{isEs ? 'Volumen indicaciones GPS' : 'Volum indicacions GPS'}: {Math.round(gpsVoiceVolume * 100)}%</Text>
          </View>
          <View style={[styles.row, { marginBottom: 10 }]}>
            {[[0, isEs ? '🔇 Silencio' : '🔇 Silenci'], [0.5, '50%'], [0.75, '75%'], [1.0, '100%']].map(([v, lbl]) => (
              <TouchableOpacity key={String(v)} style={[styles.mode, gpsVoiceVolume === v && styles.modeActive]} onPress={() => updateGpsVolume(v)}>
                <Text style={[styles.buttonText, gpsVoiceVolume === v && { color: '#00E676' }]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {availableVoices.length > 0 && (
            <View style={{ marginBottom: 10 }}>
              <Text style={[styles.subText, { marginBottom: 6 }]}>{isEs ? 'Voz de navegación:' : 'Veu de navegació:'}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <TouchableOpacity style={[styles.mode, !selectedVoiceId && styles.modeActive]} onPress={() => updateGpsVoice('')}>
                  <Text style={[styles.buttonText, !selectedVoiceId && { color: '#00E676' }]}>{isEs ? 'Predeterminada' : 'Per defecte'}</Text>
                </TouchableOpacity>
                {availableVoices.map((v, i) => (
                  <TouchableOpacity key={v.identifier} style={[styles.mode, selectedVoiceId === v.identifier && styles.modeActive]} onPress={() => updateGpsVoice(v.identifier)}>
                    <Text style={[styles.buttonText, selectedVoiceId === v.identifier && { color: '#00E676' }]}>{`${isEs ? 'Voz' : 'Veu'} ${i + 1}`}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          <TouchableOpacity style={[styles.mode, { flexDirection: 'row', gap: 8, marginBottom: 10, borderColor: '#FF6600' }]} onPress={testGpsVoice}>
            <Ionicons name="volume-high" size={18} color="#FF6600" />
            <Text style={[styles.buttonText, { color: '#FF6600' }]}>{isEs ? 'Probar voz GPS' : 'Provar veu GPS'}</Text>
          </TouchableOpacity>
          <View style={styles.settingRow}>
            <Text style={[styles.pilotText, { flex: 1 }]}>{isEs ? 'Filtro de viento en moto' : 'Filtre de vent en moto'}</Text>
            <Switch value={windFilter} onValueChange={setWindFilter} trackColor={{ false: '#252C3A', true: '#00C853' }} />
          </View>
          <View style={styles.settingRow}>
            <Text style={[styles.pilotText, { flex: 1 }]}>{isEs ? 'Reconexión automática' : 'Reconnexió automàtica'}</Text>
            <Switch value={autoReconnect} onValueChange={setAutoReconnect} trackColor={{ false: '#252C3A', true: '#00C853' }} />
          </View>
          <View style={[styles.row, { marginTop: 8 }]}>
            {[['low', isEs ? 'VOX Baja' : 'VOX Baixa'], ['medium', isEs ? 'VOX Media' : 'VOX Mitjana'], ['high', 'VOX Alta']].map(([lvl, lbl]) => (
              <TouchableOpacity key={lvl} style={[styles.mode, voxSensitivity === lvl && styles.modeActive]} onPress={() => setVoxSensitivity(lvl)}>
                <Text style={[styles.buttonText, voxSensitivity === lvl && { color: '#00E676' }]}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
      {!live && <Text style={styles.previewBanner}>{text.preview}</Text>}
      {!!errorText && <Text style={styles.error}>{text.error}: {errorText}</Text>}
      {!room ? (<>
        <View style={styles.statusCard}>
          <Text style={styles.sectionLabel}>{isEs ? 'SALA PRIVADA POR CÓDIGO' : 'SALA PRIVADA PER CODI'}</Text>
          <TouchableOpacity style={styles.primaryButton} disabled={busy} onPress={() => join(true)}>
            <Ionicons name="add-circle-outline" size={20} color="#00E676" /><Text style={styles.primaryButtonText}>{busy ? text.connecting : text.create}</Text>
          </TouchableOpacity>
          <View style={[styles.row, { marginTop: 10 }]}>
            <TextInput value={code} onChangeText={(v) => setCode(v.toUpperCase())} maxLength={4} autoCapitalize="characters" placeholder={text.code} placeholderTextColor="#64748B" style={[styles.input, { flex: 1 }]} />
            <TouchableOpacity style={[styles.primaryButton, { paddingHorizontal: 18 }]} disabled={busy || code.length < 4} onPress={() => join(false)}><Text style={styles.primaryButtonText}>{text.join}</Text></TouchableOpacity>
          </View>
        </View>
        <Text style={styles.sectionLabel}>{isEs ? 'SALAS DE VOZ DE GRUPO' : 'SALES DE VEU DE GRUP'}</Text>
        {presetRooms.map((preset) => (
          <TouchableOpacity key={preset.code} style={styles.presetCard} disabled={busy} onPress={() => joinPresetChannel(preset.code)}>
            <View style={styles.presetBadge}><Text style={styles.presetBadgeText}>{preset.code}</Text></View>
            <View style={{ flex: 1 }}><Text style={styles.pilotText}>{preset.name}</Text><Text style={styles.subText}>{preset.desc}</Text></View>
            <Ionicons name="enter-outline" size={22} color="#00E676" />
          </TouchableOpacity>
        ))}
      </>) : (<>
        <View style={styles.roomActiveCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View><Text style={styles.sectionLabel}>{isEs ? 'SALA CONECTADA' : 'SALA CONNECTADA'}</Text><Text style={styles.roomCodeBig}>{room}</Text></View>
            <TouchableOpacity style={styles.smallPillBtn} onPress={() => shareRoomInvite(room)}><Ionicons name="share-social-outline" size={16} color="#00E676" /><Text style={styles.smallPillText}>{isEs ? 'Invitar' : 'Convidar'}</Text></TouchableOpacity>
          </View>
          <View style={[styles.row, { marginTop: 12 }]}>
            {[['open', compact.handsFree], ['ptt', compact.ptt]].map(([value, label]) => (
              <TouchableOpacity key={value} style={[styles.mode, mode === value && styles.modeActive]} disabled={!live || busy} onPress={() => changeMode(value)}><Text style={[styles.buttonText, mode === value && { color: '#00E676' }]}>{label}</Text></TouchableOpacity>
            ))}
          </View>
        </View>
        <Text style={styles.sectionLabel}>{text.participants} ({Object.keys(participants).length}/8)</Text>
        {Object.entries(participants).map(([id, person]) => (<PilotRow key={id} person={person} text={text} compact={compact} />))}
        <TouchableOpacity style={[styles.primaryButton, muted && { backgroundColor: '#252C3A' }]} disabled={!live} onPress={toggleMute}>
          <Ionicons name={muted ? 'mic-off' : 'mic'} size={20} color={muted ? '#FFFFFF' : '#0B0D10'} />
          <Text style={[styles.primaryButtonText, muted && { color: '#FFFFFF' }]}>{muted ? text.unmute : text.mute}</Text>
        </TouchableOpacity>
        {mode === 'ptt' && (<TouchableOpacity style={[styles.talkBtn, pressed && styles.talkBtnActive]} disabled={!live || muted} onPressIn={() => changePressed(true)} onPressOut={() => changePressed(false)}><Ionicons name="mic" size={28} color={pressed ? '#0B0D10' : '#00E676'} /><Text style={[styles.primaryButtonText, { color: pressed ? '#0B0D10' : '#FFFFFF', fontSize: 16 }]}>{text.talk}</Text></TouchableOpacity>)}
        <TouchableOpacity style={styles.leaveButton} disabled={busy} onPress={leave}><Ionicons name="exit-outline" size={20} color="#FF5252" /><Text style={styles.leaveButtonText}>{text.leave}</Text></TouchableOpacity>
      </>)}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0D10' }, content: { padding: 16, gap: 12, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }, title: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', flexShrink: 1 },
  iconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', alignItems: 'center', justifyContent: 'center' },
  iconBtnActive: { backgroundColor: '#00E676', borderColor: '#00E676' },
  statusCard: { backgroundColor: '#151921', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#252C3A' },
  roomActiveCard: { backgroundColor: '#151921', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#00E676' },
  sectionLabel: { color: '#8A94A6', fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginBottom: 6 },
  roomCodeBig: { color: '#00E676', fontSize: 28, fontWeight: '900', letterSpacing: 4 }, subText: { color: '#8A94A6', fontSize: 12 },
  previewBanner: { color: '#FFB300', backgroundColor: '#261E10', borderColor: '#FFB300', borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 12 },
  error: { color: '#FF5252', fontSize: 13 },
  input: { height: 48, backgroundColor: '#0B0D10', borderColor: '#252C3A', borderWidth: 1, borderRadius: 10, color: '#FFFFFF', paddingHorizontal: 14, fontWeight: '700', letterSpacing: 2 },
  primaryButton: { minHeight: 48, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', borderRadius: 12, paddingHorizontal: 14, gap: 8 },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  smallPillBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#0B0D10', borderColor: '#00E676', borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  smallPillText: { color: '#00E676', fontSize: 12, fontWeight: '700' },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#252C3A', gap: 10 },
  stepBtn: { backgroundColor: '#0B0D10', borderColor: '#252C3A', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  presetCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#151921', borderColor: '#252C3A', borderWidth: 1, borderRadius: 12, padding: 12, gap: 12 },
  presetBadge: { backgroundColor: '#0B0D10', borderColor: '#00E676', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  presetBadgeText: { color: '#00E676', fontWeight: '900', fontSize: 13, letterSpacing: 1 },
  person: { minHeight: 48, padding: 12, backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  personPulse: { ...StyleSheet.absoluteFillObject, backgroundColor: '#00E676' },
  pilotText: { color: '#FFFFFF', fontWeight: '700', flexShrink: 1 }, statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  statusOpen: { backgroundColor: '#00E676' }, statusClosed: { backgroundColor: '#FFB300' }, statusUnknown: { backgroundColor: '#8A94A6' },
  speaking: { borderWidth: 2, borderColor: '#00E676' }, row: { flexDirection: 'row', gap: 8 },
  mode: { flex: 1, minHeight: 44, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', justifyContent: 'center', alignItems: 'center', borderRadius: 10, padding: 6 },
  modeActive: { borderColor: '#00E676', backgroundColor: '#10241B' }, buttonText: { color: '#FFFFFF', fontWeight: '700', textAlign: 'center', fontSize: 13 },
  talkBtn: { height: 82, backgroundColor: '#151921', borderColor: '#00E676', borderWidth: 2, borderRadius: 16, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 10 },
  talkBtnActive: { backgroundColor: '#00E676' },
  leaveButton: { minHeight: 48, backgroundColor: '#151921', borderColor: '#FF5252', borderWidth: 1, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  leaveButtonText: { color: '#FF5252', fontWeight: '800', fontSize: 14 },
});
