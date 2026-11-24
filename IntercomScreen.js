import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Animated, AppState, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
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
  ca: { title: 'INTERCOM DE RUTA', handsFree: 'MANS LLIURES', ptt: 'PTT', headset: '🎧 CASC', speaker: '🔊 ALTAVEU', btReady: '🎙️ BT CASC OK', noBt: '⚠️ SENSE BT', unknownBt: 'BT NO DISPONIBLE', sync: 'Resincronitzar Bluetooth', unavailable: 'La selecció i detecció Bluetooth només estan disponibles a Android durant una sala de veu.', audioOpen: 'Àudio obert', audioClosed: 'Àudio tancat', unknownAudio: 'Estat d’àudio desconegut' },
  es: { title: 'INTERCOM DE RUTA', handsFree: 'MANOS LIBRES', ptt: 'PTT', headset: '🎧 CASCO', speaker: '🔊 ALTAVOZ', btReady: '🎙️ BT CASCO OK', noBt: '⚠️ SIN BT', unknownBt: 'BT NO DISPONIBLE', sync: 'Resincronizar Bluetooth', unavailable: 'La selección y detección Bluetooth solo están disponibles en Android durante una sala de voz.', audioOpen: 'Audio abierto', audioClosed: 'Audio cerrado', unknownAudio: 'Estado de audio desconocido' },
  en: { title: 'ROUTE INTERCOM', handsFree: 'HANDS FREE', ptt: 'PTT', headset: '🎧 HEADSET', speaker: '🔊 SPEAKER', btReady: '🎙️ BT HEADSET OK', noBt: '⚠️ NO BT', unknownBt: 'BT UNAVAILABLE', sync: 'Resync Bluetooth', unavailable: 'Bluetooth detection and routing are available only on Android during a voice room.', audioOpen: 'Audio open', audioClosed: 'Audio closed', unknownAudio: 'Audio status unknown' },
  fr: { title: 'INTERCOM DE ROUTE', handsFree: 'MAINS LIBRES', ptt: 'PTT', headset: '🎧 CASQUE', speaker: '🔊 HAUT-PARLEUR', btReady: '🎙️ CASQUE BT OK', noBt: '⚠️ SANS BT', unknownBt: 'BT INDISPONIBLE', sync: 'Resynchroniser Bluetooth', unavailable: 'La détection et la sélection Bluetooth sont disponibles uniquement sur Android dans une salle vocale.', audioOpen: 'Audio ouvert', audioClosed: 'Audio fermé', unknownAudio: 'État audio inconnu' },
  de: { title: 'ROUTEN-INTERCOM', handsFree: 'FREISPRECHEN', ptt: 'PTT', headset: '🎧 HELM', speaker: '🔊 LAUTSPRECHER', btReady: '🎙️ BT HELM OK', noBt: '⚠️ KEIN BT', unknownBt: 'BT NICHT VERFÜGBAR', sync: 'Bluetooth neu synchronisieren', unavailable: 'Bluetooth-Erkennung und -Auswahl sind nur auf Android in einem Sprachraum verfügbar.', audioOpen: 'Audio offen', audioClosed: 'Audio geschlossen', unknownAudio: 'Audiostatus unbekannt' },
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

export default function IntercomScreen({ ref, language, driverName, onClose, onControlChange }) {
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

  const join = async (create) => {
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
        code, create, name: driverName, live,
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
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.title}>{compact.title}</Text>
        <Text style={[styles.badge, route?.bluetoothAvailable && styles.badgeReady]}>
          {!routeAvailable || !route ? compact.unknownBt : route.bluetoothAvailable ? compact.btReady : compact.noBt}
        </Text>
      </View>
      <View style={styles.row}>
        {[['open', compact.handsFree], ['ptt', compact.ptt]].map(([value, label]) => (
          <TouchableOpacity key={value} style={[styles.mode, mode === value && styles.speaking]}
            accessibilityRole="button" accessibilityState={{ selected: mode === value, disabled: !room || !live || busy }}
            disabled={!room || !live || busy} onPress={() => changeMode(value)}><Text style={styles.buttonText}>{label}</Text></TouchableOpacity>
        ))}
      </View>
      <View style={styles.row}>
        {[['BLUETOOTH', compact.headset], ['SPEAKER_PHONE', compact.speaker]].map(([value, label]) => (
          <TouchableOpacity key={value} style={[styles.mode, route?.selected === value && styles.speaking]}
            accessibilityRole="button" accessibilityState={{ selected: route?.selected === value, disabled: !routeAvailable || routeBusy }}
            disabled={!routeAvailable || routeBusy} onPress={() => changeRoute(value)}><Text style={styles.buttonText}>{label}</Text></TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.resync} accessibilityRole="button" accessibilityLabel={compact.sync}
          accessibilityState={{ disabled: !routeAvailable || routeBusy }} disabled={!routeAvailable || routeBusy}
          onPress={() => changeRoute('BLUETOOTH')}><Text style={styles.buttonText}>🔄</Text></TouchableOpacity>
      </View>
      {!routeAvailable && <Text style={styles.notice}>{compact.unavailable}</Text>}
      <Text style={styles.notice}>{text.privacy}</Text>
      {!live && <Text style={styles.notice}>{text.preview}</Text>}
      {!!errorText && <Text accessibilityRole="alert" style={styles.error}>{text.error}: {errorText}</Text>}
      {!room ? <>
        <TextInput value={code} onChangeText={(value) => setCode(value.toUpperCase())} maxLength={4}
          autoCapitalize="characters" placeholder={text.code} placeholderTextColor="#999" accessibilityLabel={text.code} style={styles.input} />
        <TouchableOpacity style={styles.button} disabled={busy} onPress={() => join(true)} accessibilityRole="button">
          <Text style={styles.buttonText}>{busy ? text.connecting : text.create}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} disabled={busy} onPress={() => join(false)} accessibilityRole="button">
          <Text style={styles.buttonText}>{text.join}</Text>
        </TouchableOpacity>
      </> : <>
        <Text style={styles.title}>{room}</Text>
        <Text style={styles.notice}>{text.participants} ({Object.keys(participants).length}/8)</Text>
        {Object.entries(participants).map(([id, person]) => (
          <PilotRow key={id} person={person} text={text} compact={compact} />
        ))}
        <Text style={styles.notice}>{text.indicator}</Text>
        <TouchableOpacity style={[styles.button, styles.mute]} disabled={!live} accessibilityRole="button"
          accessibilityState={{ disabled: !live, selected: muted }} onPress={toggleMute}>
          <Text style={styles.buttonText}>{muted ? text.unmute : text.mute}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.talk, pressed && styles.speaking]}
          disabled={!live || muted || mode !== 'ptt'} accessibilityRole="button"
          accessibilityState={{ disabled: !live || muted || mode !== 'ptt', pressed }}
          onPressIn={() => changePressed(true)} onPressOut={() => changePressed(false)}>
          <Text style={styles.buttonText}>{text.talk}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondary} disabled={busy} onPress={leave} accessibilityRole="button">
          <Text style={styles.buttonText}>{text.leave}</Text>
        </TouchableOpacity>
      </>}
      <TouchableOpacity style={styles.secondary} disabled={busy} onPress={() => { changePressed(false); onClose(); }} accessibilityRole="button">
        <Text style={styles.buttonText}>{text.close}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#171717' },
  content: { padding: 18, gap: 10, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { color: '#fff', fontSize: 18, fontWeight: 'bold', flexShrink: 1 },
  badge: { color: '#ffb86b', backgroundColor: '#35291f', borderRadius: 8, padding: 8, fontSize: 11, fontWeight: 'bold', flexShrink: 1 },
  badgeReady: { color: '#84db9e', backgroundColor: '#1e3526' },
  notice: { color: '#bbb', lineHeight: 20 },
  error: { color: '#ff9999' },
  input: { height: 48, borderColor: '#555', borderWidth: 1, borderRadius: 8, color: '#fff', paddingHorizontal: 12 },
  button: { minHeight: 48, backgroundColor: '#FF6600', justifyContent: 'center', alignItems: 'center', borderRadius: 8, padding: 8 },
  buttonText: { color: '#fff', fontWeight: 'bold', textAlign: 'center' },
  secondary: { minHeight: 48, backgroundColor: '#333', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  person: { minHeight: 48, padding: 12, borderWidth: 1, borderColor: '#444', borderRadius: 8, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  personPulse: { ...StyleSheet.absoluteFillObject, backgroundColor: '#FF6600' },
  pilotText: { color: '#fff', fontWeight: 'bold', flexShrink: 1 },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  statusOpen: { backgroundColor: '#38c96b' },
  statusClosed: { backgroundColor: '#FF6600' },
  statusUnknown: { backgroundColor: '#888' },
  speaking: { borderWidth: 2, borderColor: '#FF6600' },
  row: { flexDirection: 'row', gap: 8 },
  mode: { flex: 1, height: 48, backgroundColor: '#333', justifyContent: 'center', borderRadius: 8, padding: 6 },
  resync: { width: 48, height: 48, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  mute: { height: 56 },
  talk: { height: 76, backgroundColor: '#8b3800' },
});
