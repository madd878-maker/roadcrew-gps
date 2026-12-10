import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  Vibration,
  Dimensions,
  View,
} from 'react-native';
import { AudioModule, RecordingPresets, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from 'expo-audio';
import * as Contacts from 'expo-contacts/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import {
  addGroupMembers,
  addOnlineFriend,
  blockOnlineUser,
  respondFriendRequest,
  setProfilePrivacy,
  toggleCloseFriend,
  unblockOnlineUser,
  approveMeetupRequest,
  createComment,
  createOnlineMeetup,
  deleteOnlineMeetup,
  createWallPost,
  clearOnlineChatMessages,
  deleteOnlineChat,
  purgeExpiredChatMessages,
  purgeExpiredWallPosts,
  deleteWallPost,
  ensureOnlineChat,
  joinOnlineMeetup,
  leaveOnlineChat,
  leaveOnlineMeetup,
  normalizePhoneDigits,
  promoteGroupAdmin,
  removeGroupMember,
  rejectMeetupRequest,
  removeOnlineFriend,
  markOnlineChatRead,
  sendOnlineChatMessage,
  setWallLike,
  subscribeCollection,
  syncUserProfile,
  uploadChatAttachment,
} from './firestoreSocial';
import { ensureFirebaseUser } from './firebaseAuth';
import { dispararNotificacioLocal } from './pushNotifications';

function ChatAudioBubble({ audio }) {
  const player = useAudioPlayer(audio?.url ? { uri: audio.url } : null);
  const status = useAudioPlayerStatus(player);
  const isPlaying = Boolean(status?.playing);
  const toggle = () => {
    if (!audio?.url) return;
    if (isPlaying) player.pause();
    else {
      if (status?.didJustFinish) player.seekTo(0);
      player.play();
    }
  };
  const secs = Math.max(1, Math.round((audio?.durationMs || 0) / 1000));
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, marginTop: 4 }}
      onPress={toggle}
    >
      <Ionicons name={isPlaying ? 'pause-circle' : 'play-circle'} size={28} color="#00E676" />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>🎤 Nota de veu ({secs}s)</Text>
        <Text style={{ color: '#8A94A6', fontSize: 11 }}>{isPlaying ? 'Reproduint...' : 'Toca per escoltar'}</Text>
      </View>
    </TouchableOpacity>
  );
}

const MAX_POST_LENGTH = 280;

const uiTexts = {
  ca: {
    mur: 'Mur',
    xats: 'Xats',
    quedades: 'Sortides',
    amics: 'Amics',
    newPost: 'QUÈ ESTÀ PASSANT A LA CARRETERA?',
    createTitle: 'Nova publicació',
    message: 'Text de la publicació',
    placeholder: 'Estat de l’asfalt, controls, meteorologia o simplement gas!...',
    publish: 'PUBLICAR AL MUR',
    remaining: 'caràcters restants',
    attachCircuit: 'Adjuntar circuit oficial',
    attachLap: 'Adjuntar un temps de circuit',
    selectLap: 'Selecciona un temps de circuit',
    noLapTimes: 'Encara no hi ha temps de circuit desats.',
    sharedLap: 'Temps de circuit',
    shareLapToWall: 'Publicar al mur',
    shareLapToChat: 'Enviar a un xat',
    removeLap: 'Treure el temps',
    selectCircuit: 'Selecciona un circuit oficial',
    noCircuits: 'No hi ha circuits oficials disponibles.',
    back: 'Tornar',
    removeCircuit: 'Treure el circuit',
    attachedCircuit: 'Circuit oficial',
    selectedCircuit: 'Circuit adjuntat',
    close: 'Tancar',
    required: 'Afegeix text o una imatge o vídeo.',
    addMedia: 'Afegir foto o vídeo',
    camera: 'Càmera',
    cameraDenied: 'Cal permís de càmera.',
    playVideo: 'Reproduir vídeo',
    mediaError: 'No s’ha pogut obrir el fitxer multimèdia.',
    now: 'Ara mateix',
    comments: 'Comentar',
    commentPlaceholder: 'Escriu un comentari...',
    sendComment: 'Enviar',
    noComments: 'Encara no hi ha comentaris.',
    sharePost: 'Compartir',
    forwardPost: 'Reenviar a un xat',
    deletePost: 'Eliminar publicació',
    deletePostConfirm: 'Vols eliminar aquesta publicació?',
    cancel: 'Cancel·lar',
    chooseChat: 'Tria un xat',
    forwardedPost: 'Publicació reenviada',
    loading: 'Connectant en temps real...',
    error: 'Error de connexió amb RoadCrew Cloud.',
    retry: 'Torna-ho a provar',
    myCode: 'El teu codi de pilot',
    searchRiders: 'Cerca pilots per nom o codi...',
    myFriends: 'Els teus amics',
    allRiders: 'Pilots de RoadCrew',
    noRiders: 'Encara no hi ha altres pilots connectats.',
    addFriend: 'Afegir amic',
    removeFriend: 'Treure amic',
    openChat: 'Obrir xat',
    newGroup: 'NOU GRUP',
    groupName: 'Nom del grup',
    groupPlaceholder: 'Ex.: Ruta Montseny Dissabte',
    createGroup: 'CREAR GRUP',
    noChats: 'Encara no tens cap xat actiu.',
    emptyChat: 'Xat en directe. Envia el primer missatge!',
    msgPlaceholder: 'Escriu un missatge...',
    organizeRide: 'ORGANITZAR SORTIDA',
    searchRides: 'Cerca sortides per zona o lloc...',
    noRides: 'No hi ha sortides actives ara mateix.',
    zone: 'Zona o ruta',
    zonePlaceholder: 'Ex.: Collada de Toses, Montseny...',
    meetingPoint: 'Punt de trobada',
    meetingPlaceholder: 'Ex.: Benzinera Repsol AP-7',
    time: 'Data i hora',
    timePlaceholder: 'Ex.: Diumenge a les 08:30',
    limit: 'Límit del grup',
    motorcycles: 'Motos',
    cars: 'Cotxes',
    organizer: 'Organitza',
    joinRide: 'APUNTAR-ME A LA SORTIDA',
    requestRide: 'SOL·LICITAR PLAÇA',
    pendingRide: 'SOL·LICITUD PENDENT',
    fullRide: 'SORTIDA COMPLETA',
    openRideChat: 'OBRIR XAT DE LA SORTIDA',
    approval: 'Requereix aprovació',
    freeAccess: 'Accés lliure',
    createRide: 'PUBLICAR SORTIDA',
  },
  es: {
    mur: 'Muro',
    xats: 'Chats',
    quedades: 'Salidas',
    amics: 'Amigos',
    newPost: '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?',
    createTitle: 'Nueva publicación',
    message: 'Texto de la publicación',
    placeholder: 'Estado del asfalto, controles, meteorología o gas...',
    publish: 'PUBLICAR EN EL MURO',
    remaining: 'caracteres restantes',
    attachCircuit: 'Adjuntar circuito oficial',
    attachLap: 'Adjuntar tiempo de circuito',
    selectLap: 'Selecciona un tiempo de circuito',
    noLapTimes: 'Todavía no hay tiempos guardados.',
    sharedLap: 'Tiempo de circuito',
    shareLapToWall: 'Publicar en el muro',
    shareLapToChat: 'Enviar a un chat',
    removeLap: 'Quitar tiempo',
    selectCircuit: 'Selecciona un circuito oficial',
    noCircuits: 'No hay circuitos disponibles.',
    back: 'Volver',
    removeCircuit: 'Quitar circuito',
    attachedCircuit: 'Circuito oficial',
    selectedCircuit: 'Circuito adjuntado',
    close: 'Cerrar',
    required: 'Añade texto, imagen o vídeo.',
    addMedia: 'Añadir foto o vídeo',
    camera: 'Cámara',
    cameraDenied: 'Se necesita permiso de cámara.',
    playVideo: 'Reproducir vídeo',
    mediaError: 'No se pudo abrir el archivo.',
    now: 'Ahora mismo',
    comments: 'Comentar',
    commentPlaceholder: 'Escribe un comentario...',
    sendComment: 'Enviar',
    noComments: 'Sin comentarios todavía.',
    sharePost: 'Compartir',
    forwardPost: 'Reenviar a un chat',
    deletePost: 'Eliminar publicación',
    deletePostConfirm: '¿Eliminar esta publicación?',
    cancel: 'Cancelar',
    chooseChat: 'Elige un chat',
    forwardedPost: 'Publicación reenviada',
    loading: 'Conectando en tiempo real...',
    error: 'Error de conexión con RoadCrew Cloud.',
    retry: 'Reintentar',
    myCode: 'Tu código de piloto',
    searchRiders: 'Buscar pilotos por nombre o código...',
    myFriends: 'Tus amigos',
    allRiders: 'Pilotos de RoadCrew',
    noRiders: 'Aún no hay otros pilotos conectados.',
    addFriend: 'Añadir amigo',
    removeFriend: 'Quitar amigo',
    openChat: 'Abrir chat',
    newGroup: 'NUEVO GRUPO',
    groupName: 'Nombre del grupo',
    groupPlaceholder: 'Ej.: Ruta Montseny Sábado',
    createGroup: 'CREAR GRUPO',
    noChats: 'Todavía no tienes chats activos.',
    emptyChat: 'Chat en directo. ¡Envía el primer mensaje!',
    msgPlaceholder: 'Escribe un mensaje...',
    organizeRide: 'ORGANIZAR SALIDA',
    searchRides: 'Buscar salidas por zona o punto...',
    noRides: 'No hay salidas activas ahora mismo.',
    zone: 'Zona o ruta',
    zonePlaceholder: 'Ej.: Collada de Toses, Montseny...',
    meetingPoint: 'Punto de encuentro',
    meetingPlaceholder: 'Ej.: Gasolinera Repsol AP-7',
    time: 'Fecha y hora',
    timePlaceholder: 'Ej.: Domingo a las 08:30',
    limit: 'Límite del grupo',
    motorcycles: 'Motos',
    cars: 'Coches',
    organizer: 'Organiza',
    joinRide: 'APUNTARME A LA SALIDA',
    requestRide: 'SOLICITAR PLAZA',
    pendingRide: 'SOLICITUD PENDIENTE',
    fullRide: 'SALIDA COMPLETA',
    openRideChat: 'ABRIR CHAT DE LA SALIDA',
    approval: 'Requiere aprobación',
    freeAccess: 'Acceso libre',
    createRide: 'PUBLICAR SALIDA',
  },
};

export function getShareableCircuitLaps(savedCircuits) {
  return savedCircuits
    .flatMap((circuit) =>
      (circuit.topLaps ?? [])
        .filter((lap) => Number.isFinite(lap?.timeMs) && lap.timeMs > 0)
        .map((lap, index) => ({
          id: `${circuit.id}-${lap.id ?? `${lap.createdAt ?? 'lap'}-${index}`}`,
          circuitName: circuit.name,
          timeMs: lap.timeMs,
          driverName: lap.driverName,
          vehicle: lap.vehicle,
          createdAt: lap.createdAt,
        })),
    )
    .sort((a, b) => a.timeMs - b.timeMs);
}

function formatCircuitLapTime(milliseconds) {
  const safeTime = Math.max(0, milliseconds);
  const minutes = Math.floor(safeTime / 60000);
  const seconds = Math.floor((safeTime % 60000) / 1000);
  const centiseconds = Math.floor((safeTime % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

function CircuitLapSummary({ lap, label }) {
  return (
    <View style={styles.circuitLapSummary}>
      <Ionicons name="timer-outline" size={18} color="#00E676" />
      <View style={styles.circuitLapSummaryDetails}>
        <Text style={styles.circuitLapSummaryTitle}>{label}: {lap.circuitName}</Text>
        <Text style={styles.circuitLapSummaryMeta}>{lap.driverName} · {lap.vehicle}</Text>
      </View>
      <Text style={styles.circuitLapSummaryTime}>{formatCircuitLapTime(lap.timeMs)}</Text>
    </View>
  );
}

function WallVideo({ uri, errorMessage, preview }) {
  const player = useVideoPlayer(uri);
  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ error }) => {
      if (error) Alert.alert(errorMessage);
    });
    return () => subscription.remove();
  }, [player, errorMessage]);
  return (
    <VideoView
      style={[styles.wallMedia, preview ? styles.wallPreviewSize : styles.wallPostMedia]}
      player={player}
      nativeControls
      contentFit="contain"
    />
  );
}

function normalizeChatUrl(raw) {
  const u = String(raw || "").trim();
  if (!u) return "";
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}
function renderChatTextWithLinks(text, onMentionPress) {
  const parts = String(text || "").split(/(https?:\/\/[^\s]+|www\.[^\s]+|(?:maps\.app\.goo\.gl|goo\.gl\/maps|wikiloc\.com|youtube\.com|youtu\.be)\/[^\s]+|@[A-Za-zÀ-ÿ0-9_.-]{2,30})/gi);
  return parts.map((part, idx) => {
    if (/^(https?:\/\/|www\.|maps\.app\.goo\.gl\/|goo\.gl\/maps\/|wikiloc\.com\/|youtube\.com\/|youtu\.be\/)/i.test(part)) {
      return (
        <Text key={idx} style={{ color: "#00E676", textDecorationLine: "underline", fontWeight: "700" }} onPress={() => Linking.openURL(normalizeChatUrl(part)).catch(() => {})}>
          {part}
        </Text>
      );
    }
    if (/^@[A-Za-zÀ-ÿ0-9_.-]{2,30}$/.test(part)) {
      return (
        <Text key={idx} style={{ color: "#00E676", fontWeight: "900" }} onPress={() => onMentionPress?.(part.slice(1))}>
          {part}
        </Text>
      );
    }
    return <Text key={idx}>{part}</Text>;
  });
}
function WallMedia({ media, labels, preview = false, mediaList = null, initialIndex = 0 }) {
  const [playing, setPlaying] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(initialIndex);
  const [mediaBoxW, setMediaBoxW] = useState(320);
  const { width: winW } = useWindowDimensions();
  const src = media.uri || media.url;
  const gallery = useMemo(() => {
    const raw = Array.isArray(mediaList) && mediaList.length > 0 ? mediaList : [media];
    return raw.filter((m) => m && m.type === "image" && (m.uri || m.url));
  }, [media, mediaList]);
  if (media.type === 'image') {
    const currentItem = gallery[activeIdx] || media;
    const currentSrc = currentItem?.uri || currentItem?.url || src;
    return (
      <>
        <TouchableOpacity activeOpacity={0.9} onLayout={(e) => { const w = e.nativeEvent.layout.width; if (w > 20) setMediaBoxW(w); }}
        style={[styles.wallMedia, preview ? styles.wallPreviewSize : styles.wallPostMedia, { overflow: 'hidden', position: 'relative' }, media.filter === 'neon' && { borderWidth: 2, borderColor: '#00E676' }]} onPress={() => { if (src) { const start = Math.max(0, gallery.findIndex((g) => (g.uri || g.url) === src)); setActiveIdx(start); setViewerOpen(true); } }}>
          <Image
            source={{ uri: src }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
            onError={() => Alert.alert(labels.mediaError)}
          />
          {media.filter === 'neon' && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2, backgroundColor: 'rgba(0, 230, 118, 0.32)' }} />}
          {media.filter === 'warm' && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2, backgroundColor: 'rgba(255, 115, 0, 0.34)' }} />}
          {media.filter === 'bw' && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2, backgroundColor: 'rgba(15, 20, 28, 0.62)' }} />}
          {media.filter === 'cinema' && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2, backgroundColor: 'rgba(0, 145, 255, 0.32)' }} />}
          {media.filter === 'telemetry' && (
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 3, borderWidth: 3, borderColor: '#00E676', justifyContent: 'space-between', padding: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ backgroundColor: 'rgba(11,13,16,0.78)', color: '#FF3B30', fontWeight: '900', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>● REC ONBOARD</Text>
                <Text style={{ backgroundColor: 'rgba(11,13,16,0.78)', color: '#00E676', fontWeight: '900', fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>54° LEAN · GP HUD</Text>
              </View>
              <Text style={{ alignSelf: 'flex-end', backgroundColor: 'rgba(11,13,16,0.78)', color: '#FFFFFF', fontWeight: '800', fontSize: 10, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>ROADCREW TELEMETRY</Text>
            </View>
          )}
          {media.filter === 'retro' && (
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 3, backgroundColor: 'rgba(255, 214, 150, 0.22)', borderWidth: 10, borderBottomWidth: 26, borderColor: '#F8FAFC', justifyContent: 'flex-end' }}>
              <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 11, textAlign: 'center', marginBottom: -20 }}>📸 ROADCREW VINTAGE EDITION</Text>
            </View>
          )}
          {media.filter === 'wanted' && (
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 3, backgroundColor: 'rgba(180, 120, 40, 0.25)', borderWidth: 5, borderColor: '#D97706', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 }}>
              <Text style={{ backgroundColor: '#78350F', color: '#FEF3C7', fontWeight: '900', fontSize: 13, letterSpacing: 2, paddingHorizontal: 14, paddingVertical: 3, borderRadius: 4 }}>⚠️ WANTED · RIDER ⚠️</Text>
              <Text style={{ backgroundColor: '#78350F', color: '#FDE68A', fontWeight: '800', fontSize: 11, paddingHorizontal: 12, paddingVertical: 2, borderRadius: 4 }}>FULL GAS · NO LIMITS</Text>
            </View>
          )}
          {!!media.sticker && (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: `${Math.max(4, Math.min(82, Math.round((media.stickerX ?? 0.72) * 100)))}%`,
                top: `${Math.max(4, Math.min(82, Math.round((media.stickerY ?? 0.68) * 100)))}%`,
                zIndex: 4,
              }}
            >
              <Text style={{ fontSize: Math.max(16, Math.round(mediaBoxW * (media.stickerScale || 0.14))), textShadowColor: 'rgba(0,0,0,0.75)', textShadowOffset: { width: 1, height: 2 }, textShadowRadius: 4 }}>
                {media.sticker}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <Modal visible={viewerOpen} transparent animationType="fade" onRequestClose={() => setViewerOpen(false)}>
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.96)", justifyContent: "center", alignItems: "center" }}>
            <View style={{ position: "absolute", top: 44, right: 16, left: 16, zIndex: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <TouchableOpacity
                style={{ backgroundColor: "#151921", borderWidth: 1, borderColor: "#00E676", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 }}
                onPress={() => Share.share({ message: currentSrc, url: currentSrc }).catch(() => {})}
              >
                <Ionicons name="download-outline" size={20} color="#00E676" />
                <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>Guardar / Compartir</Text>
              </TouchableOpacity>
              {gallery.length > 1 && (
                <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 14 }}>
                  {activeIdx + 1} / {gallery.length}
                </Text>
              )}
              <TouchableOpacity
                style={{ backgroundColor: "#151921", borderWidth: 1, borderColor: "#252C3A", borderRadius: 22, width: 42, height: 42, alignItems: "center", justifyContent: "center" }}
                onPress={() => setViewerOpen(false)}
              >
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={gallery}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              initialScrollIndex={activeIdx}
              getItemLayout={(_, index) => ({ length: winW, offset: winW * index, index })}
              keyExtractor={(_, i) => `zoom-${i}`}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, winW));
                if (idx >= 0 && idx < gallery.length) setActiveIdx(idx);
              }}
              renderItem={({ item }) => (
                <View style={{ width: winW, justifyContent: "center", alignItems: "center" }}>
                  <Image source={{ uri: item.uri || item.url }} style={{ width: winW, height: "80%" }} resizeMode="contain" />
                </View>
              )}
            />
          </View>
        </Modal>
      </>
    );
  }
  const isReel = Boolean(media.isReel);
  if (playing || isReel) {
    return (
      <View style={{ position: 'relative' }}>
        <WallVideo uri={media.uri || media.url} errorMessage={labels.mediaError} preview={preview} />
        {isReel && (
          <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(11,13,16,0.82)', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="film-outline" size={13} color="#00E676" />
            <Text style={{ color: '#00E676', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.6 }}>REEL</Text>
          </View>
        )}
      </View>
    );
  }
  return (
    <TouchableOpacity
      style={[styles.wallVideoButton, preview ? styles.wallPreviewSize : styles.wallPostMedia]}
      onPress={() => setPlaying(true)}
    >
      <Ionicons name="play-circle-outline" size={40} color="#00E676" />
      <Text style={styles.wallVideoButtonText}>{labels.playVideo}</Text>
    </TouchableOpacity>
  );
}

function parseMeetupExpirationMs(q) {
  const dateStr = String(q?.dataSortida || "").trim();
  const timeStr = String(q?.hora || "").trim();
  const tm = timeStr.match(/(\d{1,2})[:.](\d{2})/);
  const hh = tm ? Math.min(23, parseInt(tm[1], 10)) : 23;
  const mm = tm ? Math.min(59, parseInt(tm[2], 10)) : 59;
  const ymdFirst = dateStr.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (ymdFirst) {
    const dt = new Date(parseInt(ymdFirst[1], 10), parseInt(ymdFirst[2], 10) - 1, parseInt(ymdFirst[3], 10), hh, mm, 0);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  const dmy = dateStr.match(/(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10) - 1;
    let year = dmy[3] ? parseInt(dmy[3], 10) : new Date().getFullYear();
    if (year < 100) year += 2000;
    const dt = new Date(year, month, day, hh, mm, 0);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  const ymd = dateStr.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (ymd) {
    const dt = new Date(parseInt(ymd[1], 10), parseInt(ymd[2], 10) - 1, parseInt(ymd[3], 10), hh, mm, 0);
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }
  const createdMs = q?.createdAt?.toMillis?.();
  if (createdMs && tm) {
    const base = new Date(createdMs);
    base.setHours(hh, mm, 0, 0);
    if (base.getTime() < createdMs) base.setDate(base.getDate() + 1);
    return base.getTime();
  }
  return null;
}

function RiderAvatar({ uri, size = 38, isGroup = false }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri && !isGroup ? (
        <Image source={{ uri }} style={{ width: size, height: size }} />
      ) : (
        <Ionicons name={isGroup ? 'people' : 'person'} size={Math.round(size * 0.5)} color="#00E676" />
      )}

    </View>
  );
}

export default function ModulSocialRoadCrew({
  idioma = 'ca',
  initialTab = 'mur',
  onOpenAgenda,
  pendingOpenChatId,
  onPendingChatOpened,
  currentCoords = null,
  driverName = 'Rider',
  avatarUrl = '',
  vehicleName = 'RoadCrew Rider',
  officialCircuits = [],
  savedCircuits = [],
  pendingLapShare = null,
  onLapShareHandled,
  pendingRouteShare = null,
  onRouteShareHandled,
  onLoadSharedRoute,
  savedRoutes = [],
}) {
  const t = uiTexts[idioma] ?? uiTexts.ca;
  const nomConductor = driverName.trim() || 'Rider';
  const nomVehicle = vehicleName.trim() || 'RoadCrew Rider';
  const availableCircuitLaps = getShareableCircuitLaps(savedCircuits);

  const { width: winW, height: winH } = useWindowDimensions();
  const isLandscape = winW > winH;
  const [currentUser, setCurrentUser] = useState(null);
  const [pestanyaActiva, setPestanyaActiva] = useState(initialTab || 'mur');

  // --- ESTAT MUR ---
  const [postsDelMur, setPostsDelMur] = useState([]);
  const [wallStatus, setWallStatus] = useState('loading');
  const [wallRefreshing, setWallRefreshing] = useState(false);
  const [wallSubKey, setWallSubKey] = useState(0);
  const [wallComments, setWallComments] = useState(null);
  const [postCommentsOpenId, setPostCommentsOpenId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [wallSaving, setWallSaving] = useState(false);
  const wallPublishLock = useRef(false);
  const [modalPostVisible, setModalPostVisible] = useState(false);
  const [nouPostText, setNouPostText] = useState('');
  const [multimediaAdjuntat, setMultimediaAdjuntat] = useState(null);
  const [postFilter, setPostFilter] = useState('none');
  const [postSticker, setPostSticker] = useState('');
  const [stickerPos, setStickerPos] = useState({ x: 0.68, y: 0.64 });
  const [stickerSize, setStickerSize] = useState(48);
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false);
  const [editorBox, setEditorBox] = useState({ w: 320, h: 320 });
  const [postLocationTag, setPostLocationTag] = useState('');
  const [postPhotoTags, setPostPhotoTags] = useState([]);
  const [tagDraft, setTagDraft] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [mostrarCircuits, setMostrarCircuits] = useState(false);
  const [circuitAdjuntat, setCircuitAdjuntat] = useState(null);
  const [mostrarTempsCircuit, setMostrarTempsCircuit] = useState(false);
  const [circuitLapAdjuntat, setCircuitLapAdjuntat] = useState(null);
  const [postMenuId, setPostMenuId] = useState(null);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [carouselIdxByPost, setCarouselIdxByPost] = useState({});
  const [wallFeedWidth, setWallFeedWidth] = useState(0);
  const [postToForward, setPostToForward] = useState(null);
  const [pendingLapChatShare, setPendingLapChatShare] = useState(null);

  // --- ESTAT AMICS & USUARIS ---
  const [allUsers, setAllUsers] = useState([]);
  const [myFriends, setMyFriends] = useState([]);
  const [friendSearch, setFriendSearch] = useState('');
  const [myProfilePrivate, setMyProfilePrivate] = useState(false);
  const [friendRequests, setFriendRequests] = useState([]);
  const [closeFriendIds, setCloseFriendIds] = useState(new Set());
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [selectedPilotCard, setSelectedPilotCard] = useState(null);
  const [garageViewer, setGarageViewer] = useState(null);

  // --- ESTAT QUEDADES ---
  const [quedades, setQuedades] = useState([]);
  const [rideSearch, setRideSearch] = useState('');
  const [rideVehicleFilter, setRideVehicleFilter] = useState('all');
  const [rideModalVisible, setRideModalVisible] = useState(false);
  const meetupDelPair = useState(null);
  const meetupDeleteTarget = meetupDelPair.at(0);
  const setMeetupDeleteTarget = meetupDelPair.at(1);
  const [zona, setZona] = useState('');
  const [llocSortida, setLlocSortida] = useState('');
  const [dataSortida, setDataSortida] = useState('');
  const [hora, setHora] = useState('');
  const [descripcioSortida, setDescripcioSortida] = useState('');
  const [pickingRideRoute, setPickingRideRoute] = useState(false);
  const [tipusVehicle, setTipusVehicle] = useState('moto');
  const [limitAssistents, setLimitAssistents] = useState(10);
  const [requereixAprovacio, setRequereixAprovacio] = useState(false);
  const [rideSaving, setRideSaving] = useState(false);
  const [meetupRouteData, setMeetupRouteData] = useState(null);
  const [meetupPosterMedia, setMeetupPosterMedia] = useState(null);

  // --- ESTAT XATS ---
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const chatListRef = useRef(null);
  const [nouMissatge, setNouMissatge] = useState('');
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  useEffect(() => {
    if (!pendingOpenChatId || chats.length === 0) return;
    const found = chats.find((c) => String(c.id) === String(pendingOpenChatId));
    if (found) {
      setPestanyaActiva('xats');
      setActiveChat(found);
      onPendingChatOpened?.();
    }
  }, [pendingOpenChatId, chats, onPendingChatOpened]);

  useEffect(() => {
    if (!pendingRouteShare) return;
    if (pendingRouteShare.mode === 'chat') setPestanyaActiva('xats');
    else if (pendingRouteShare.mode === 'meetup') {
      setPestanyaActiva('rutes'); setZona(pendingRouteShare.summaryTitle || '');
      setLlocSortida(pendingRouteShare.startLabel || ''); setMeetupRouteData(pendingRouteShare.routeData || null); setMeetupPosterMedia(pendingRouteShare.snapshotMedia || null); setRideModalVisible(true); onRouteShareHandled?.();
    }
  }, [pendingRouteShare, onRouteShareHandled]);
  // 1. Sincronitzar perfil de l'usuari actual a Firestore
  useEffect(() => {
    let active = true;
    syncUserProfile({ name: nomConductor, vehicle: nomVehicle })
      .then((profile) => {
        if (active) setCurrentUser(profile);
      })
      .catch((err) => console.warn('Error perfil social:', err));
    return () => { active = false; };
  }, [nomConductor, nomVehicle]);

  // 2. Subscripció al Mur
  useEffect(() => {
    let active = true;
    let unsub;
    subscribeCollection(
      ['wall_posts'],
      (items) => {
        if (!active) return;
        const cutoff = Date.now() - 30 * 86400000;
        const fresh = items.filter((p) => { const ms = p.createdAt?.toMillis?.() ?? 0; return ms === 0 || ms >= cutoff; });
        setPostsDelMur(fresh.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
        setWallStatus('ready');
        void purgeExpiredWallPosts(30);
      },
      () => { if (active) setWallStatus('error'); },
    ).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [wallSubKey]);

  // 3. Subscripció als comentaris d'un post obert
  useEffect(() => {
    if (!postCommentsOpenId) return undefined;
    let active = true;
    let unsub;
    subscribeCollection(
      ['wall_posts', postCommentsOpenId, 'comments'],
      (items) => {
        if (active) setWallComments(items.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)));
      },
      () => {},
    ).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [postCommentsOpenId]);

  // 4. Subscripció a Usuaris i Amics en temps real
  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    let active = true;
    let unsubUsers;
    let unsubFriends;
    subscribeCollection(['users'], (items) => {
      if (!active) return;
      const me = items.find((u) => u.uid === currentUser.uid);
      if (me && typeof me.isPrivate === 'boolean') setMyProfilePrivate(me.isPrivate);
      setAllUsers(items.filter((u) => u.uid !== currentUser.uid));
    }).then((stop) => { if (active) unsubUsers = stop; else stop(); });
    let prevFriendCount = null;
    subscribeCollection(['users', currentUser.uid, 'friends'], (items) => {
      if (!active) return;
      if (prevFriendCount !== null && items.length > prevFriendCount) {
        const newest = items[items.length - 1];
        void dispararNotificacioLocal({
          title: "🏍️ Nou amic a RoadCrew",
          body: `${newest?.name || "Un pilot"} ara et segueix i sou amics.`,
        });
      }
      prevFriendCount = items.length;
      setMyFriends(items);
    }).then((stop) => { if (active) unsubFriends = stop; else stop(); });
    subscribeCollection(['users', currentUser.uid, 'friend_requests'], (items) => { if (active) setFriendRequests(items); }).catch(() => {});
    subscribeCollection(['users', currentUser.uid, 'close_friends'], (items) => { if (active) setCloseFriendIds(new Set(items.filter((x) => x.active).map((x) => x.uid))); }).catch(() => {});
    subscribeCollection(['users', currentUser.uid, 'blocked_users'], (items) => { if (active) setBlockedUsers(items); }).catch(() => {});
    return () => { active = false; unsubUsers?.(); unsubFriends?.(); };
  }, [currentUser?.uid]);

  // 5. Subscripció a Quedades (Sortides) en temps real
  useEffect(() => {
    let active = true;
    let unsub;
    subscribeCollection(['meetups'], (items) => {
      if (!active) return;
      setQuedades(items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, []);

  // 6. Subscripció als Xats de l'usuari en temps real
  useEffect(() => {
    if (!currentUser?.uid) return undefined;
    let active = true;
    let unsub;
    const lastSeenChatMs = {};
    let chatsInitialized = false;
    subscribeCollection(['chats'], (items) => {
      if (!active) return;
      const mine = items
        .filter((c) => Array.isArray(c.memberIds) && c.memberIds.includes(currentUser.uid))
        .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      mine.forEach((c) => {
        const ms = c.updatedAt?.toMillis?.() ?? 0;
        const isFromMe = c.lastSenderId && c.lastSenderId === currentUser.uid;
        const isChatOpen = activeChatIdRef.current === c.id;
        if (chatsInitialized && ms > (lastSeenChatMs[c.id] || 0) && c.lastMessage && !isFromMe && !isChatOpen) {
          void dispararNotificacioLocal({
            title: `💬 ${c.name || "Xat RoadCrew"}`,
            body: c.lastMessage,
          });
        }
        lastSeenChatMs[c.id] = ms;
      });
      chatsInitialized = true;
      setChats(mine);
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [currentUser?.uid]);

  const fmtTime = (ts) => { const ms = ts?.toMillis?.() ?? 0; return ms ? new Date(ms).toLocaleTimeString(idioma === "es" ? "es-ES" : "ca-ES", { hour: "2-digit", minute: "2-digit" }) : ""; };
  const fmtDay = (ts) => { const ms = ts?.toMillis?.() ?? 0; if (!ms) return ""; const d = new Date(ms), now = new Date(), td = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), dy = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); return dy === td ? (idioma === "es" ? "Hoy" : "Avui") : dy === td - 86400000 ? (idioma === "es" ? "Ayer" : "Ahir") : d.toLocaleDateString(idioma === "es" ? "es-ES" : "ca-ES"); };
  const isUnread = (c) => Boolean(c && currentUser?.uid && c.lastSenderId && c.lastSenderId !== currentUser.uid && (c.updatedAt?.toMillis?.() ?? 0) > (c.readBy?.[currentUser.uid]?.toMillis?.() ?? 0));
  const unreadCount = chats.filter(isUnread).length;
  // Fix 4: Mejorar markOnlineChatRead con debounce (evita spam de writes a Firestore)
  useEffect(() => {
    if (!activeChat?.id || !currentUser?.uid) return;
    
    // Marcar como leído después de 1 segundo
    const timer = setTimeout(() => {
      void markOnlineChatRead(activeChat.id);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [activeChat?.id, currentUser?.uid]);
  const activeChatIdRef = React.useRef(null);
  useEffect(() => { activeChatIdRef.current = activeChat?.id || null; }, [activeChat?.id]);

  // 7. Subscripció als missatges del xat obert
  useEffect(() => {
    if (!activeChat?.id) {
      setChatMessages([]);
      return undefined;
    }
    let active = true;
    let unsub;
    void purgeExpiredChatMessages(activeChat.id, 30);
    subscribeCollection(['chats', activeChat.id, 'messages'], (items) => {
      if (!active) return;
      const cutoff = Date.now() - 30 * 86400000;
      const fresh = items.filter((msg) => { const ms = msg.createdAt?.toMillis?.() ?? 0; return ms === 0 || ms >= cutoff; });
      setChatMessages(fresh.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)));
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [activeChat?.id]);

  // --- ACCIONS MUR ---
  // Fix 2: Agregar validación de media adjuntos (tamaño y duración)
  const seleccionarMultimedia = async (source) => {
    try {
      if (source === 'camera' && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(t.createTitle, t.cameraDenied);
          return;
        }
      }
      const options = { mediaTypes: ['images', 'videos'], quality: 0.8, allowsMultipleSelection: source !== 'camera', selectionLimit: 10 };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      
      // ✅ Validar archivos
      const validAssets = (result.assets || [])
        .filter((a) => {
          // Validar tipo de archivo
          if (!a?.uri || !['image', 'video'].includes(a.type)) return false;
          
          // Validar tamaño de archivo (máx 50MB)
          if (a.fileSize && a.fileSize > 50 * 1024 * 1024) {
            Alert.alert(
              t.error,
              `${idioma === 'es' ? 'Archivo muy grande' : 'Fitxer massa gran'}: ${(a.fileSize / 1024 / 1024).toFixed(1)}MB (máx 50MB)`
            );
            return false;
          }
          
          // Validar duración de vídeo (máx 2 minutos)
          if (a.type === 'video' && a.duration && a.duration > 120000) {
            Alert.alert(
              t.error,
              `${idioma === 'es' ? 'Vídeo muy largo' : 'Vídeo massa llarg'}: ${(a.duration / 1000 / 60).toFixed(0)}min (máx 2min)`
            );
            return false;
          }
          
          return true;
        })
        .map((a) => ({ uri: a.uri, type: a.type, mimeType: a.mimeType }));
      
      if (validAssets.length > 0) {
        setMultimediaAdjuntat(validAssets.length === 1 ? validAssets[0] : validAssets);
      }
    } catch {
      Alert.alert(t.createTitle, t.mediaError);
    }
  };

  const seleccionarReel = async (fromCam = true) => {
    try {
      if (fromCam && Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { Alert.alert(t.createTitle, t.cameraDenied); return; }
      }
      const opts = { mediaTypes: ['videos'], videoMaxDuration: 45, quality: 0.85 };
      const res = fromCam ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const a = res.assets[0];
      setMultimediaAdjuntat({ uri: a.uri, type: 'video', mimeType: a.mimeType || 'video/mp4', isReel: true, filter: postFilter, ...(postSticker ? { sticker: postSticker, stickerX: stickerPos.x, stickerY: stickerPos.y, stickerScale: Number((stickerSize / Math.max(1, editorBox.w)).toFixed(4)) } : {}) });
    } catch { Alert.alert(t.createTitle, t.mediaError); }
  };

  const detectarUbicacioPost = async () => {
    setLocLoading(true);
    try {
      let coords = currentCoords?.latitude ? currentCoords : null;
      if (!coords) {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') { Alert.alert(t.createTitle, 'Permís GPS denegat'); return; }
        const pos = (await Location.getLastKnownPositionAsync().catch(() => null))
          || (await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000)),
          ]).catch(() => null));
        coords = pos?.coords || null;
      }
      if (!coords?.latitude) { Alert.alert(t.createTitle, 'No s’ha pogut detectar la ubicació'); return; }
      let label = '';
      try {
        const geo = await Location.reverseGeocodeAsync(coords);
        const g = geo?.[0];
        label = [g?.city || g?.subregion || g?.district, g?.street || g?.region].filter(Boolean).join(', ');
      } catch {}
      if (!label) {
        try {
          const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=${idioma || 'ca'}`);
          const j = await r.json();
          label = [j?.city || j?.locality, j?.principalSubdivision].filter(Boolean).join(', ');
        } catch {}
      }
      setPostLocationTag(label || `${Number(coords.latitude).toFixed(4)}, ${Number(coords.longitude).toFixed(4)}`);
    } catch {
      Alert.alert(t.createTitle, 'No s’ha pogut detectar la ubicació');
    } finally { setLocLoading(false); }
  };

  // Fix 3: Resetear wallPublishLock SIEMPRE (incluso si falla) + resetear estado visual
  const handleCrearPublicacio = async () => {
    const message = nouPostText.trim();
    if (!message && !circuitLapAdjuntat && !multimediaAdjuntat) {
      Alert.alert(t.createTitle, t.required);
      return;
    }
    if (wallSaving || wallPublishLock.current) return;
    wallPublishLock.current = true;
    setWallSaving(true);
    try {
      await createWallPost({
        text: message,
        authorName: nomConductor,
        vehicleName: nomVehicle,
        circuitOficial: circuitAdjuntat?.name,
        circuitLap: circuitLapAdjuntat,
        locationTag: postLocationTag.trim() || undefined,
        photoTags: (() => {
          const extra = tagDraft.trim().replace(/\s+/g, '');
          const normExtra = extra ? (extra.startsWith('#') ? extra : `#${extra}`) : '';
          const merged = normExtra && !postPhotoTags.includes(normExtra) ? [...postPhotoTags, normExtra] : postPhotoTags;
          return merged.length > 0 ? merged : undefined;
        })(),
        multimedia: (() => {
          const m = Array.isArray(multimediaAdjuntat) ? multimediaAdjuntat[0] : multimediaAdjuntat;
          return m ? { ...m, filter: postFilter, sticker: postSticker || null, stickerX: stickerPos.x, stickerY: stickerPos.y, stickerScale: Number((stickerSize / Math.max(1, editorBox.w)).toFixed(4)) } : null;
        })(),
        multimediaList: (() => {
          const arr = Array.isArray(multimediaAdjuntat) ? multimediaAdjuntat : (multimediaAdjuntat ? [multimediaAdjuntat] : []);
          return arr.map((m, idx) => ({ ...m, filter: postFilter, ...(idx === 0 && postSticker ? { sticker: postSticker, stickerX: stickerPos.x, stickerY: stickerPos.y, stickerScale: Number((stickerSize / Math.max(1, editorBox.w)).toFixed(4)) } : {}) }));
        })(),
        visibility: postVisibility,
      });
      Vibration.vibrate(50);
      setNouPostText('');
      setPostLocationTag('');
      setPostPhotoTags([]);
      setTagDraft('');
      setPostFilter('none'); setPostSticker(''); setStickerPos({ x: 0.68, y: 0.64 }); setStickerSize(48);
      setCircuitAdjuntat(null);
      setCircuitLapAdjuntat(null);
      setMultimediaAdjuntat(null);
      setMostrarCircuits(false);
      setMostrarTempsCircuit(false);
      setModalPostVisible(false);
      setWallSubKey((p) => p + 1); // Refrescar lista de posts
    } catch (error) {
      Alert.alert(t.error, error?.message ?? String(error));
    } finally {
      // ✅ CRÍTICO: Resetear SIEMPRE, incluso si falla
      wallPublishLock.current = false;
      setWallSaving(false);
    }
  };

  const enviarComentari = async (postId) => {
    const commentText = commentDraft.trim();
    if (!commentText || wallSaving) return;
    setWallSaving(true);
    try {
      await createComment('wall_posts', postId, commentText, nomConductor);
      setCommentDraft('');
      Vibration.vibrate(35);
    } catch {
      Alert.alert(t.error);
    } finally {
      setWallSaving(false);
    }
  };

  const compartirPublicacio = async (post) => {
    setPostMenuId(null);
    const details = [
      post.text,
      post.circuitOficial && `${t.attachedCircuit}: ${post.circuitOficial}`,
      post.circuitLap && `${t.sharedLap}: ${post.circuitLap.circuitName} · ${formatCircuitLapTime(post.circuitLap.timeMs)}`,
    ].filter(Boolean);
    try {
      await Share.share({ message: `${post.authorName} · ${post.vehicleName}\n\n${details.join('\n')}` });
    } catch {}
  };

  // --- ACCIONS AMICS & CONTACTES ---
  const [wallFilter, setWallFilter] = useState('all');
  const [postVisibility, setPostVisibility] = useState('public');
  const [contactMatches, setContactMatches] = useState([]);
  const [inviteContacts, setInviteContacts] = useState([]);
  const [contactsScanned, setContactsScanned] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [myPhoneInput, setMyPhoneInput] = useState('');
  const [friendFeedback, setFriendFeedback] = useState('');

  const friendIds = useMemo(() => new Set(myFriends.map((f) => f.uid)), [myFriends]);
  const blockedIds = useMemo(() => new Set(blockedUsers.map((b) => b.uid)), [blockedUsers]);
  const filteredUsers = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return allUsers;
    return allUsers.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.vehicle?.toLowerCase().includes(q) ||
        u.friendCode?.toLowerCase().includes(q),
    );
  }, [allUsers, friendSearch]);

  const buscarContactesTelefon = async () => {
    if (contactsLoading) return;
    setContactsLoading(true);
    setFriendFeedback('');
    try {
      const perm = await Contacts.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        setFriendFeedback(idioma === 'es' ? 'Activa el permiso de contactos en Ajustes del móvil.' : 'Activa el permís de contactes als Ajustos del mòbil.');
        return;
      }
      const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers] });
      const cleanContacts = (data || [])
        .map((c, idx) => ({
          id: c.id || `c-${idx}`,
          name: (c.name || '').trim(),
          phone: c.phoneNumbers?.[0]?.number || '',
        }))
        .filter((c) => c.name.length >= 2);
      const matches = allUsers.filter((u) => {
        const uName = (u.name || '').trim().toLowerCase();
        return uName.length >= 3 && cleanContacts.some((cc) => {
          const cn = cc.name.toLowerCase();
          return cn.includes(uName) || uName.includes(cn);
        });
      });
      const matchedNames = new Set(matches.map((m) => (m.name || '').trim().toLowerCase()));
      const toInvite = cleanContacts
        .filter((cc) => !matchedNames.has(cc.name.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));
      setContactMatches(matches);
      setInviteContacts(toInvite);
      setContactsScanned(true);
    } catch (e) {
      setFriendFeedback(e?.message || "Error contactes");
    } finally {
      setContactsLoading(false);
    }
  };

  const desarMeuTelefon = async () => {
    const norm = normalizePhoneDigits(myPhoneInput);
    if (norm.length < 9) {
      setFriendFeedback(idioma === 'es' ? 'Introduce un teléfono válido (mín. 9 cifras).' : 'Introdueix un telèfon vàlid (mín. 9 xifres).');
      return;
    }
    try {
      const updated = await syncUserProfile({ name: nomConductor, vehicle: nomVehicle, phone: norm });
      setCurrentUser((prev) => ({ ...(prev || {}), ...updated }));
      setFriendFeedback(idioma === 'es' ? 'Teléfono vinculado: tus contactos ya pueden encontrarte.' : 'Telèfon vinculat: els teus contactes ja et poden trobar.');
    } catch (e) {
      setFriendFeedback(e?.message || 'Error desant telèfon');
    }
  };

  const convidarContacteWhatsApp = async (contacte) => {
    const isEs = idioma === "es";
    const msg = isEs
      ? `¡Ey ${contacte.name}! Únete a RoadCrew, la app GPS y red social para petrolheads y rutas. ¡Nos vemos en la carretera! 🏎️🏍️🔥`
      : `Ei ${contacte.name}! Uneix-te a RoadCrew, l'app GPS i xarxa social per a petrolheads i rutes. Ens veiem a la carretera! 🏎️🏍️🔥`;
    const digits = String(contacte.phone || "").replace(/\D/g, "");
    const intl = digits.length === 9 ? `34${digits}` : digits;
    if (intl.length >= 9) {
      const appUrl = `whatsapp://send?phone=${intl}&text=${encodeURIComponent(msg)}`;
      try {
        await Linking.openURL(appUrl);
        return;
      } catch {}
    }
    await Share.share({ message: msg }).catch(() => {});
  };

  const handleToggleFriend = async (pilot) => {
    if (!pilot?.uid) return;
    setFriendFeedback('');
    try {
      if (friendIds.has(pilot.uid)) {
        await removeOnlineFriend(pilot.uid);
      } else {
        const res = await addOnlineFriend(pilot, { name: nomConductor, vehicle: nomVehicle });
        if (res?.requested) setFriendFeedback(idioma === 'es' ? `⏳ Solicitud enviada a ${pilot.name}` : `⏳ Sol·licitud enviada a ${pilot.name}`);
      }
    } catch (e) {
      setFriendFeedback(e?.message || 'Error actualitzant amic');
    }
  };


  const [directChatPickerOpen, setDirectChatPickerOpen] = useState(false);

  const obrirXatAmbPilot = async (pilot) => {
    if (!currentUser?.uid || !pilot?.uid) return;
    try {
      const pair = [currentUser.uid, pilot.uid].sort();
      const directChatId = `dm_${pair[0]}_${pair[1]}`;
      await ensureOnlineChat({
        chatId: directChatId,
        name: `${nomConductor} & ${pilot.name}`,
        isGroup: false,
        memberIds: pair,
      });
      setDirectChatPickerOpen(false);
      setActiveChat({ id: directChatId, name: pilot.name, isGroup: false });
      setPestanyaActiva('xats');
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error obrint xat");
    }
  };

  // --- ACCIONS QUEDADES ---
  const handleCrearQuedada = async () => {
    if (!zona.trim() || !llocSortida.trim() || !hora.trim() || rideSaving) return;
    setRideSaving(true);
    try {
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataSortida.trim()) || !/^\d{2}:\d{2}$/.test(hora.trim())) { Alert.alert(t.organizeRide, idioma === "es" ? "Introduce una fecha válida (DD/MM/AAAA) y hora (HH:MM)." : "Introdueix una data vàlida (DD/MM/AAAA) i hora (HH:MM)."); return; }
      const cleanZona = zona.trim();
      const docRef = await createOnlineMeetup(
        {
          zona: cleanZona,
          llocSortida: llocSortida.trim(),
          dataSortida: dataSortida.trim(),
          hora: hora.trim(),
          descripcio: descripcioSortida.trim(),
          tipusVehicle,
          limitAssistents,
          requereixAprovacio,
          ...(meetupRouteData ? { sharedRoute: meetupRouteData } : {}),
        },
        nomConductor,
      );
      if (docRef?.id) {
        await ensureOnlineChat({
          chatId: `meetup_${docRef.id}`,
          name: `${tipusVehicle === "cotxe" ? "🏎️" : "🏍️"} ${cleanZona}`,
          isGroup: true,
          memberIds: [currentUser?.uid].filter(Boolean),
        }).catch(() => {});
      }
      const wallText = idioma === "es"
        ? `🏁 Nueva salida organizada: ${cleanZona}\n📍 ${llocSortida.trim()}${dataSortida.trim() ? ` · 📅 ${dataSortida.trim()}` : ""} · 🕒 ${hora.trim()}${descripcioSortida.trim() ? `\n${descripcioSortida.trim()}` : ""}`
        : `🏁 Nova sortida organitzada: ${cleanZona}\n📍 ${llocSortida.trim()}${dataSortida.trim() ? ` · 📅 ${dataSortida.trim()}` : ""} · 🕒 ${hora.trim()}${descripcioSortida.trim() ? `\n${descripcioSortida.trim()}` : ""}`;
      await createWallPost({
        text: wallText,
        authorName: nomConductor,
        vehicleName: nomVehicle,
        ...(docRef?.id ? { meetupId: docRef.id } : {}),
        ...(meetupRouteData ? { sharedRoute: meetupRouteData } : {}),
        ...(meetupPosterMedia ? { multimedia: meetupPosterMedia, multimediaList: [meetupPosterMedia] } : {}),
      }).catch(() => {});
      setMeetupPosterMedia(null);
      setZona('');
      setLlocSortida('');
      setDataSortida('');
      setHora('');
      setDescripcioSortida('');
      setMeetupRouteData(null);
      setPickingRideRoute(false);
      setRideModalVisible(false);
      Vibration.vibrate(50);
    } catch {
      Alert.alert(t.error);
    } finally {
      setRideSaving(false);
    }
  };

  const obrirXatQuedada = async (quedada) => {
    const chatId = `meetup_${quedada.id}`;
    const memberIds = (quedada.attendees ?? []).map((a) => a.uid);
    await ensureOnlineChat({
      chatId,
      name: `🏍️ ${quedada.zona}`,
      isGroup: true,
      memberIds,
    });
    setActiveChat({ id: chatId, name: `🏍️ ${quedada.zona}`, isGroup: true });
    setPestanyaActiva('xats');
  };

  const handleApuntarseQuedada = async (quedada) => {
    const attendees = quedada.attendees ?? [];
    if (attendees.some((a) => a.uid === currentUser?.uid)) {
      await obrirXatQuedada(quedada);
      return;
    }
    if (attendees.length >= (quedada.limitAssistents || 10)) return;
    await joinOnlineMeetup(quedada, nomConductor);
    if (!quedada.requereixAprovacio) {
      await obrirXatQuedada({ ...quedada, attendees: [...attendees, { uid: currentUser?.uid }] });
    }
  };

  // --- ACCIONS XATS ---
  const handleCrearGrupXat = async () => {
    if (!newGroupName.trim()) return;
    try {
      const groupTitle = newGroupName.trim();
      const chatId = await ensureOnlineChat({
        name: groupTitle,
        isGroup: true,
        memberIds: selectedMemberIds,
      });
      setNewGroupName('');
      setSelectedMemberIds([]);
      setGroupModalVisible(false);
      setActiveChat({ id: chatId, name: groupTitle, isGroup: true });
    } catch (e) {
      Alert.alert(t.newGroup, e?.message || "Error creant grup");
    }
  };

  const enviarMissatgeXat = async () => {
    if (!nouMissatge.trim() || !activeChat?.id) return;
    const textToSend = nouMissatge.trim();
    setNouMissatge('');
    try {
      await sendOnlineChatMessage(activeChat.id, textToSend, nomConductor);
    } catch (e) {
      setNouMissatge(textToSend);
      Alert.alert(t.xats, e?.message || "Error enviant missatge");
    }
  };

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const audioStartMsRef = useRef(0);
  const [chatAttachMenuOpen, setChatAttachMenuOpen] = useState(false);
  const [chatDocModalOpen, setChatDocModalOpen] = useState(false);
  const [docTitleInput, setDocTitleInput] = useState('');
  const [docUrlInput, setDocUrlInput] = useState('');
  const [groupInfoModalOpen, setGroupInfoModalOpen] = useState(false);
  const [chatRowMenuTarget, setChatRowMenuTarget] = useState(null);
  const [addMemberIds, setAddMemberIds] = useState([]);
  const [chatUploading, setChatUploading] = useState(false);

  const currentChatObj = useMemo(
    () => chats.find((c) => c.id === activeChat?.id) || activeChat,
    [chats, activeChat],
  );
  const isChatAdmin = Boolean(
    currentChatObj?.isGroup &&
    (!currentChatObj.adminId || currentChatObj.adminId === currentUser?.uid),
  );

  const iniciarGravacioAudio = async () => {
    if (recordingAudio || !activeChat?.id) return;
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t.xats, idioma === "es" ? "Permiso de micrófono denegado." : "Permís de micròfon denegat.");
        return;
      }
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      audioStartMsRef.current = Date.now();
      setRecordingAudio(true);
      Vibration.vibrate(40);
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error micròfon");
    }
  };

  const cancelarGravacioAudio = async () => {
    if (!recordingAudio) return;
    try { await audioRecorder.stop(); } catch {}
    setRecordingAudio(false);
  };

  const aturarIEnviarAudio = async () => {
    if (!recordingAudio || !activeChat?.id) return;
    setRecordingAudio(false);
    setChatUploading(true);
    try {
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      const durationMs = Math.max(1000, Date.now() - audioStartMsRef.current);
      if (!uri) return;
      const url = await uploadChatAttachment(activeChat.id, uri, "audio", "audio/m4a");
      await sendOnlineChatMessage(activeChat.id, "", nomConductor, { audio: { url, durationMs } });
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error enviant nota de veu");
    } finally {
      setChatUploading(false);
    }
  };

  const enviarMultimediaXat = async (source) => {
    if (!activeChat?.id || chatUploading) return;
    setChatAttachMenuOpen(false);
    try {
      const options = { mediaTypes: ["images", "videos"], quality: 0.75, allowsMultipleSelection: source !== "camera", selectionLimit: 10 };
      const res = source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      const assets = (res.assets || []).filter((a) => a?.uri);
      if (res.canceled || assets.length === 0) return;
      setChatUploading(true);
      for (const asset of assets) {
        const url = await uploadChatAttachment(activeChat.id, asset.uri, asset.type || "image", asset.mimeType || "");
        await sendOnlineChatMessage(activeChat.id, "", nomConductor, {
          media: { url, uri: url, type: asset.type === "video" ? "video" : "image" },
        });
      }
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error enviant arxiu");
    } finally {
      setChatUploading(false);
    }
  };

  const enviarDocumentXat = async () => {
    if (!activeChat?.id || !docTitleInput.trim()) return;
    const title = docTitleInput.trim();
    const rawUrl = docUrlInput.trim() || (/^(https?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,})/i.test(title) ? title : ""); const url = normalizeChatUrl(rawUrl);
    setDocTitleInput("");
    setDocUrlInput("");
    setChatDocModalOpen(false);
    try {
      await sendOnlineChatMessage(activeChat.id, "", nomConductor, {
        document: { name: title, url },
      });
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error enviant document");
    }
  };

  const handleSortirXat = async () => {
    if (!activeChat?.id) return;
    const id = activeChat.id;
    setGroupInfoModalOpen(false);
    setActiveChat(null);
    try { await leaveOnlineChat(id); } catch {}
  };

  const handleEsborrarXat = async () => {
    if (!activeChat?.id) return;
    const id = activeChat.id;
    setGroupInfoModalOpen(false);
    setActiveChat(null);
    try { await deleteOnlineChat(id); } catch {}
  };

  const visiblePosts = postsDelMur
    .filter((post) => {
      if (blockedIds.has(post.authorId)) return false;
      const isMine = post.authorId === currentUser?.uid;
      const isFriend = friendIds.has(post.authorId);
      if (post.visibility === 'friends' && !isMine && !isFriend) return false;
      return wallFilter === 'all' || isMine || isFriend;
    })
    .map((post) => ({
    ...post,
    usuari: post.authorName,
    moto: post.vehicleName,
    data: post.createdAt?.toDate?.().toLocaleString(idioma) ?? t.now,
    isOwn: post.authorId === currentUser?.uid,
    meAgrada: Array.isArray(post.likedBy) && post.likedBy.includes(currentUser?.uid),
    likes: Array.isArray(post.likedBy) ? post.likedBy.length : 0,
    comments: post.id === postCommentsOpenId ? (wallComments ?? []) : [],
  }));

  useEffect(() => {
    if (!currentUser?.uid || !quedades.length) return;
    const now = Date.now();
    quedades.forEach((q) => {
      const exp = parseMeetupExpirationMs(q);
      if (exp && now > exp && q.organizerId === currentUser.uid) {
        deleteOnlineMeetup(q.id).catch(() => {});
      }
    });
  }, [quedades, currentUser?.uid]);

  const filteredRides = quedades.filter((q) => {
    const exp = parseMeetupExpirationMs(q);
    if (exp && Date.now() > exp) return false;
    if (rideVehicleFilter !== "all" && (q.tipusVehicle || "moto") !== rideVehicleFilter) return false;
    const s = rideSearch.trim().toLowerCase();
    if (!s) return true;
    return [q.zona, q.llocSortida, q.descripcio, q.dataSortida, q.organizerName].some((f) => String(f || "").toLowerCase().includes(s));
  });

  return (
    <View style={styles.contenidorSocial}>
      {initialTab !== 'amics' && pestanyaActiva !== 'mur' && !(pestanyaActiva === 'xats' && activeChat) && (
      <View style={[styles.tabsWrapper, isLandscape && { paddingVertical: 4, marginBottom: 4 }]}>
        {[
          { key: 'mur', label: t.mur, icon: 'newspaper-outline', activeIcon: 'newspaper' },
          { key: 'xats', label: t.xats, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
          { key: 'rutes', label: t.quedades, icon: 'flag-outline', activeIcon: 'flag' },
          { key: 'amics', label: idioma === 'es' ? 'Pilotos' : 'Pilots', icon: 'people-outline', activeIcon: 'people' },
          { key: 'agenda', label: 'Agenda', icon: 'calendar-outline', activeIcon: 'calendar' },
        ].map((tab) => {
          const isActive = pestanyaActiva === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isLandscape && { height: 48, flexDirection: 'row', gap: 8, paddingVertical: 6 }, isActive && styles.tabItemActive]}
              onPress={() => {
                if (tab.key === 'agenda') { onOpenAgenda?.(); return; } setPestanyaActiva(tab.key);
                if (tab.key === 'xats') setActiveChat(null);
              }}
            >
              <View><Ionicons name={isActive ? tab.activeIcon : tab.icon} size={isLandscape ? 20 : 23} color={isActive ? '#00E676' : '#B0BEC5'} />{tab.key === "xats" && unreadCount > 0 && <View style={{ position: "absolute", top: -4, right: -8, backgroundColor: "#00E676", borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }}><Text style={{ color: "#0B0D10", fontSize: 10, fontWeight: "900" }}>{unreadCount}</Text></View>}</View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      )}
      <View style={{ flex: 1, paddingHorizontal: pestanyaActiva === 'mur' ? 0 : 12 }}>
        {/* 1. PESTANYA MUR */}
        {pestanyaActiva === 'mur' && (
          <View style={{ flex: 1 }}>
            <FlatList
              ListHeaderComponent={
                <View style={{ paddingBottom: 6 }}>
                  <View style={[styles.tabsWrapper, { marginHorizontal: 8 }, isLandscape && { paddingVertical: 4, marginBottom: 6 }]}>
                    {[
                      { key: 'mur', label: t.mur, icon: 'newspaper-outline', activeIcon: 'newspaper' },
                      { key: 'xats', label: t.xats, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
                      { key: 'rutes', label: t.quedades, icon: 'flag-outline', activeIcon: 'flag' },
          { key: 'amics', label: idioma === 'es' ? 'Pilotos' : 'Pilots', icon: 'people-outline', activeIcon: 'people' },
                      { key: 'agenda', label: 'Agenda', icon: 'calendar-outline', activeIcon: 'calendar' },
                    ].map((tab) => {
                      const isActive = pestanyaActiva === tab.key;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          style={[styles.tabItem, isLandscape && { height: 48, flexDirection: 'row', gap: 8, paddingVertical: 6 }, isActive && styles.tabItemActive]}
                          onPress={() => {
                            if (tab.key === 'agenda') { onOpenAgenda?.(); return; } setPestanyaActiva(tab.key);
                            if (tab.key === 'xats') setActiveChat(null);
                          }}
                        >
                          <Ionicons name={isActive ? tab.activeIcon : tab.icon} size={isLandscape ? 20 : 23} color={isActive ? '#00E676' : '#B0BEC5'} />
                          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, isActive && styles.tabTextActive]}>
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', backgroundColor: '#0E1218', borderRadius: 12, padding: 3, borderWidth: 1, borderColor: '#252C3A', marginBottom: 10 }}>
                    {['friends', 'all'].map((k) => {
                      const sel = wallFilter === k;
                      return (
                        <TouchableOpacity key={k} style={{ flex: 1, paddingVertical: isLandscape ? 6 : 8, borderRadius: 9, backgroundColor: sel ? '#00E676' : 'transparent', alignItems: 'center' }} onPress={() => setWallFilter(k)}>
                          <Text style={{ fontSize: 12.5, fontWeight: '800', color: sel ? '#0B0D10' : '#94A3B8' }}>
                            {k === 'friends' ? (idioma === 'es' ? `Amigos y yo (${myFriends.length})` : `Amics i jo (${myFriends.length})`) : (idioma === 'es' ? 'Comunidad (Todos)' : 'Comunitat (Tots)')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <TouchableOpacity activeOpacity={0.85} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#151921', borderRadius: 14, paddingHorizontal: 12, paddingVertical: isLandscape ? 7 : 10, borderWidth: 1, borderColor: '#252C3A', marginBottom: 10 }} onPress={() => setModalPostVisible(true)}>
                    <RiderAvatar uri={avatarUrl} size={34} />
                    <Text style={{ flex: 1, color: '#8A94A6', fontSize: 13.5, fontWeight: '600' }} numberOfLines={1}>{t.newPost}...</Text>
                    <View style={{ backgroundColor: 'rgba(0,230,118,0.14)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons name="camera-outline" size={17} color="#00E676" />
                      <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '800' }}>Publicar</Text>
                    </View>
                  </TouchableOpacity>
                  {(() => {
                    const myNameHandle = (nomConductor || '').trim().toLowerCase().replace(/\s+/g, '');
                    const activityItems = [];
                    postsDelMur.forEach((p) => {
                      const isMine = p.authorId === currentUser?.uid;
                      if (isMine && Array.isArray(p.likedBy)) {
                        p.likedBy.filter((uid) => uid !== currentUser?.uid).forEach((uid) => {
                          const who = allUsers.find((u) => u.uid === uid)?.name || 'Un pilot';
                          activityItems.push({ id: `lk-${p.id}-${uid}`, icon: 'heart', color: '#FF3333', text: `${who} ha fet M'agrada a la teva publicació` });
                        });
                      }
                      if (myNameHandle && (p.text || '').toLowerCase().replace(/\s+/g, '').includes(`@${myNameHandle}`)) {
                        activityItems.push({ id: `mn-${p.id}`, icon: 'at', color: '#00E676', text: `${p.authorName || 'Un pilot'} t'ha mencionat en una publicació` });
                      }
                    });
                    friendRequests.forEach((req) => {
                      activityItems.push({ id: `fr-${req.uid || req.id}`, icon: 'person-add', color: '#00E676', text: `${req.name || 'Pilot'} vol connectar amb tu` });
                    });
                    return (
                      <>
                        <TouchableOpacity
                          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#151921', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: activityItems.length > 0 ? '#00E676' : '#252C3A', marginBottom: 10 }}
                          onPress={() => setActivityModalOpen((v) => !v)}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name={activityItems.length > 0 ? 'notifications' : 'notifications-outline'} size={18} color="#00E676" />
                            <Text style={{ color: '#FFF', fontSize: 12.5, fontWeight: '800' }}>
                              {idioma === 'es' ? `Actividad y menciones (${activityItems.length})` : `Activitat i mencions (${activityItems.length})`}
                            </Text>
                          </View>
                          <Ionicons name={activityModalOpen ? 'chevron-up' : 'chevron-down'} size={17} color="#8A94A6" />
                        </TouchableOpacity>
                        {activityModalOpen && (
                          <View style={{ backgroundColor: '#151921', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#252C3A', marginBottom: 10, gap: 6 }}>
                            {activityItems.length === 0 ? (
                              <Text style={{ color: '#8A94A6', fontSize: 12 }}>{idioma === 'es' ? 'Sin notificaciones nuevas.' : 'Sense notificacions noves.'}</Text>
                            ) : activityItems.slice(0, 8).map((act) => (
                              <View key={act.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                                <Ionicons name={act.icon} size={15} color={act.color} />
                                <Text style={{ color: '#E2E8F0', fontSize: 12, flex: 1 }}>{act.text}</Text>
                              </View>
                            ))}
                          </View>
                        )}
                      </>
                    );
                  })()}</View>
              }
              refreshControl={
                <RefreshControl
                  refreshing={wallRefreshing}
                  tintColor="#00E676"
                  colors={["#00E676"]}
                  onRefresh={() => {
                    setWallRefreshing(true);
                    setWallSubKey((k) => k + 1);
                    setTimeout(() => setWallRefreshing(false), 600);
                  }}
                />
              }
              data={visiblePosts}
              keyExtractor={(post) => post.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 30 }}
              ListEmptyComponent={<Text style={styles.emptyText}>{wallStatus === 'loading' ? t.loading : t.noComments}</Text>}
              renderItem={({ item: post }) => (
                <View style={[styles.card, { borderRadius: 0, borderLeftWidth: 0, borderRightWidth: 0, borderColor: '#232A38', paddingTop: 12, paddingBottom: 10, marginBottom: 10 }]}>
                  <View style={[styles.cardHeader, { gap: 10, paddingHorizontal: 12, marginBottom: 10 }]}>
                    <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }} disabled={!post.authorId} onPress={() => setSelectedPilotCard(allUsers.find((u) => u.uid === post.authorId) || { uid: post.authorId, name: post.usuari, vehicle: post.moto, photoURL: post.authorPhotoURL })}>
                      <View style={{ padding: 2, borderRadius: 24, borderWidth: 2, borderColor: friendIds.has(post.authorId) ? '#00E676' : '#FF6600' }}>
                        <RiderAvatar uri={post.authorId === currentUser?.uid ? (avatarUrl || post.authorPhotoURL) : (allUsers.find((u) => u.uid === post.authorId)?.photoURL || post.authorPhotoURL)} size={40} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.cardAuthor, { fontSize: 15 }]} numberOfLines={1}>{post.usuari}</Text>
                          {friendIds.has(post.authorId) && (
                            <View style={{ backgroundColor: 'rgba(0,230,118,0.14)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                              <Text style={{ color: '#00E676', fontSize: 10, fontWeight: '800' }}>{idioma === 'es' ? 'AMIGO' : 'AMIC'}</Text>
                            </View>
                          )}
                          {post.visibility === 'friends' && <Ionicons name="star" size={12} color="#FFD600" />}
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          {!!post.moto && (
                            <View style={{ backgroundColor: '#0B0D10', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: '#252C3A' }}>
                              <Text style={{ color: '#CBD5E1', fontSize: 10.5, fontWeight: '700' }} numberOfLines={1}>🏍️ {post.moto}</Text>
                            </View>
                          )}
                          <Text style={[styles.cardSub, { fontSize: 11 }]} numberOfLines={1}>{post.data}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={{ padding: 6, backgroundColor: '#0E1218', borderRadius: 10 }} onPress={() => setPostMenuId(post.id)}>
                      <Ionicons name="ellipsis-horizontal" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>

                  {post.multimedia && post.sharedRoute ? (
                    <TouchableOpacity activeOpacity={0.92} style={{ width: '100%', backgroundColor: '#151921' }} onPress={() => onLoadSharedRoute?.(post.sharedRoute)}>
                      <Image source={{ uri: post.multimedia.uri || post.multimedia.url }} style={{ width: '100%', height: 310 }} resizeMode="cover" />
                      <View style={{ position: 'absolute', bottom: 12, left: 12, right: 12, backgroundColor: 'rgba(11,13,16,0.9)', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#00E676' }}>
                        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 12 }}>{idioma === 'es' ? '🧭 TOCA LA FOTO PARA ABRIR RUTA EN GPS' : '🧭 TOCA LA FOTO PER OBRIR RUTA AL GPS'}</Text>
                        <Ionicons name="navigate" size={16} color="#00E676" />
                      </View>
                    </TouchableOpacity>
                  ) : Array.isArray(post.multimediaList) && post.multimediaList.length > 1 ? (
                    <View style={{ width: '100%', position: 'relative' }} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0 && w !== wallFeedWidth) setWallFeedWidth(w); }}>
                      <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        style={{ width: '100%' }}
                        onMomentumScrollEnd={(e) => {
                          const w = e.nativeEvent.layoutMeasurement.width || wallFeedWidth || Math.round(Dimensions.get('window').width);
                          const idx = Math.round(e.nativeEvent.contentOffset.x / w);
                          setCarouselIdxByPost((prev) => ({ ...prev, [post.id]: idx }));
                        }}
                      >
                        {post.multimediaList.map((mItem, idx) => (
                          <View key={`wm-${post.id}-${idx}`} style={{ width: wallFeedWidth || Math.round(Dimensions.get('window').width) }}>
                            <WallMedia media={mItem} labels={t} mediaList={post.multimediaList} initialIndex={idx} />
                          </View>
                        ))}
                      </ScrollView>
                      <View style={{ position: 'absolute', top: 10, right: 12, backgroundColor: 'rgba(11,13,16,0.78)', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }}>
                        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
                          {Math.min(post.multimediaList.length, (carouselIdxByPost[post.id] ?? 0) + 1)}/{post.multimediaList.length}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    post.multimedia && <View style={{ width: '100%' }}><WallMedia media={post.multimedia} labels={t} /></View>
                  )}

                  {!!post.locationTag && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingTop: 8 }}>
                      <Ionicons name="location-sharp" size={14} color="#00E676" />
                      <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '700' }}>{post.locationTag}</Text>
                    </View>
                  )}
                  {!!post.text && (
                    <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
                      <Text style={styles.cardBody}><Text style={{ fontWeight: '900', color: '#FFFFFF' }}>{post.usuari}  </Text>{renderChatTextWithLinks(post.text, (handle) => { const found = allUsers.find((u) => (u.name || '').toLowerCase().replace(/\s+/g, '') === handle.toLowerCase() || (u.name || '').toLowerCase().startsWith(handle.toLowerCase())); if (found) setSelectedPilotCard(found); })}</Text>
                    </View>
                  )}
                  {Array.isArray(post.photoTags) && post.photoTags.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12, paddingTop: 4 }}>
                      {post.photoTags.map((tg, i) => (
                        <View key={`ptg-${post.id}-${i}`} style={{ backgroundColor: 'rgba(0,230,118,0.12)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: 'rgba(0,230,118,0.35)' }}>
                          <Text style={{ color: '#00E676', fontSize: 11.5, fontWeight: '700' }}>{tg.startsWith('#') ? tg : `#${tg}`}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {post.circuitOficial && (
                    <View style={styles.tagRow}>
                      <Ionicons name="flag-outline" size={16} color="#00E676" />
                      <Text style={styles.tagText}>{t.attachedCircuit}: {post.circuitOficial}</Text>
                    </View>
                  )}
                  {post.circuitLap && <CircuitLapSummary lap={post.circuitLap} label={t.sharedLap} />}
                  {Array.isArray(post.participants) && post.participants.length > 0 && (
                    <View style={styles.tagRow}>
                      <Ionicons name="people-outline" size={16} color="#00E676" />
                      <Text style={styles.tagText}>
                        {idioma === 'es' ? 'Con: ' : 'Amb: '}{post.participants.join(', ')}
                      </Text>
                    </View>
                  )}
                  {post.sharedRoute && !post.multimedia && (
                    <TouchableOpacity
                      style={{ marginTop: 8, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                      onPress={() => onLoadSharedRoute?.(post.sharedRoute)}
                    >
                      <Ionicons name="navigate" size={16} color="#00E676" />
                      <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                        {idioma === 'es' ? 'VER / CARGAR RUTA EN EL MAPA' : 'VEURE / CARREGAR RUTA AL MAPA'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {post.meetupId && (() => {
                    const linkedRide = quedades.find((q) => q.id === post.meetupId);
                    return (
                      <TouchableOpacity
                        style={{ marginTop: 8, backgroundColor: '#00E676', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                        onPress={() => {
                          setRideSearch(linkedRide?.zona || "");
                          setPestanyaActiva("rutes");
                        }}
                      >
                        <Ionicons name="flag" size={16} color="#0B0D10" />
                        <Text style={{ color: '#0B0D10', fontWeight: '800', fontSize: 12 }}>
                          {idioma === 'es' ? 'VER SALIDA Y APUNTARSE' : 'VEURE SORTIDA I APUNTAR-SE'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })()}

                  <View style={[styles.actionsRow, { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', marginTop: 10, paddingHorizontal: 12, paddingTop: 8, gap: 10 }]}>
                    <TouchableOpacity style={[styles.actionPill, post.meAgrada && { backgroundColor: 'rgba(255,51,51,0.14)', borderColor: 'rgba(255,51,51,0.4)', borderWidth: 1 }]} onPress={() => setWallLike(post.id, !post.meAgrada)}>
                      <Ionicons name={post.meAgrada ? 'heart' : 'heart-outline'} size={18} color={post.meAgrada ? '#FF3333' : '#00E676'} />
                      <Text style={[styles.actionPillText, post.meAgrada && { color: '#FF6B6B', fontWeight: '800' }]}>{post.likes || 0}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.actionPill, postCommentsOpenId === post.id && { borderColor: '#00E676', borderWidth: 1 }]} onPress={() => { setWallComments(null); setPostCommentsOpenId((prev) => (prev === post.id ? null : post.id)); }}>
                      <Ionicons name="chatbubble-outline" size={17} color="#00E676" />
                      <Text style={styles.actionPillText}>{(() => { const n = Math.max(Number(post.commentsCount) || 0, Array.isArray(post.comments) ? post.comments.length : 0); return n > 0 ? `${n} · ${t.comments}` : t.comments; })()}</Text>
                    </TouchableOpacity>
                  </View>

                  {postCommentsOpenId === post.id && (
                    <View style={styles.commentsBox}>
                      {post.comments.map((c) => (
                        <View key={c.id} style={styles.commentItem}>
                          <Text style={styles.commentAuthor}>{c.authorName}</Text>
                          <Text style={styles.commentText}>{c.text}</Text>
                        </View>
                      ))}
                      <View style={styles.inputRow}>
                        <TextInput
                          style={styles.chatInput}
                          placeholder={t.commentPlaceholder}
                          placeholderTextColor="#666"
                          value={commentDraft}
                          onChangeText={setCommentDraft}
                        />
                        <TouchableOpacity style={styles.sendBtn} onPress={() => enviarComentari(post.id)}>
                          <Ionicons name="send" size={18} color="#00E676" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              )}
            />
          </View>
        )}

        {/* 2. PESTANYA XATS EN TEMPS REAL */}
        {pestanyaActiva === 'xats' && (
          <View style={{ flex: 1 }}>
            {!activeChat ? (
              <>
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                  <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginBottom: 0 }]} onPress={() => setDirectChatPickerOpen((v) => !v)}>
                    <Ionicons name="chatbubble-ellipses-outline" size={18} color="#00E676" />
                    <Text style={styles.primaryBtnText}>{idioma === "es" ? "NUEVO CHAT" : "NOU XAT"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, borderColor: "#00E676" }]} onPress={() => setGroupModalVisible(true)}>
                    <Ionicons name="people-outline" size={18} color="#00E676" />
                    <Text style={[styles.secondaryBtnText, { color: "#00E676" }]}>{t.newGroup}</Text>
                  </TouchableOpacity>
                </View>
                {directChatPickerOpen && (
                  <View style={[styles.card, { marginBottom: 12 }]}>
                    <Text style={[styles.cardSub, { color: "#00E676", fontWeight: "700", marginBottom: 8 }]}>
                      {idioma === "es" ? "SELECCIONA UN PILOTO PARA CHATEAR:" : "TRIA UN PILOT PER XATEJAR:"}
                    </Text>
                    {allUsers.length === 0 ? (
                      <Text style={styles.emptyText}>{t.noRiders}</Text>
                    ) : allUsers.map((pilot) => (
                      <TouchableOpacity key={`pick-${pilot.uid}`} style={styles.chatRow} onPress={() => obrirXatAmbPilot(pilot)}>
                        <RiderAvatar uri={pilot.photoURL} size={38} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardAuthor}>{pilot.name}</Text>
                          <Text style={styles.cardSub}>{pilot.vehicle || "Rider"}</Text>
                        </View>
                        <Ionicons name="send" size={16} color="#00E676" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                <FlatList
                  data={chats}
                  keyExtractor={(c) => c.id}
                  ListEmptyComponent={<Text style={styles.emptyText}>{t.noChats}</Text>}
                  renderItem={({ item: chat }) => (
                    <View style={styles.chatRow}>
                      <TouchableOpacity style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }} onPress={() => { void markOnlineChatRead(chat.id); setActiveChat(chat); }}>
                        <RiderAvatar
                          isGroup={Boolean(chat.isGroup)}
                          uri={!chat.isGroup ? allUsers.find((u) => Array.isArray(chat.memberIds) && chat.memberIds.includes(u.uid))?.photoURL : ''}
                          size={40}
                        />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={[styles.cardAuthor, isUnread(chat) && { color: "#00E676" }]}>{chat.name}</Text><Text style={{ color: isUnread(chat) ? "#00E676" : "#8A94A6", fontSize: 11 }}>{fmtTime(chat.updatedAt)}</Text></View>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Text numberOfLines={1} style={[styles.cardSub, { flex: 1 }, isUnread(chat) && { color: "#FFFFFF", fontWeight: "700" }]}>{chat.lastMessage || t.emptyChat}</Text>{isUnread(chat) && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: "#00E676" }} />}</View>
                        </View>
                      </TouchableOpacity>
                      <TouchableOpacity style={{ padding: 10 }} onPress={() => setChatRowMenuTarget(chat)}>
                        <Ionicons name="ellipsis-vertical" size={20} color="#00E676" />
                      </TouchableOpacity>
                    </View>
                  )}
                />
              </>
            ) : null}
            <Modal visible={Boolean(activeChat)} animationType="slide" onRequestClose={() => { setActiveChat(null); setChatAttachMenuOpen(false); }}>
              <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24} style={[styles.modalScreen, { paddingTop: Platform.OS === "ios" ? 50 : 18, paddingHorizontal: 14, paddingBottom: 12 }]}>
                <View style={[styles.chatHeader, { paddingTop: 4 }]}>
                  <TouchableOpacity onPress={() => { setActiveChat(null); setChatAttachMenuOpen(false); }} style={{ padding: 6 }}>
                    <Ionicons name="arrow-back" size={24} color="#FFF" />
                  </TouchableOpacity>
                  <TouchableOpacity style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }} onPress={() => setGroupInfoModalOpen(true)}>
                    <RiderAvatar
                      isGroup={Boolean(currentChatObj?.isGroup || activeChat?.isGroup)}
                      uri={!(currentChatObj?.isGroup || activeChat?.isGroup) ? allUsers.find((u) => Array.isArray((currentChatObj || activeChat)?.memberIds) && (currentChatObj || activeChat).memberIds.includes(u.uid))?.photoURL : ""}
                      size={32}
                    />
                    <Text numberOfLines={1} style={[styles.chatHeaderTitle, { flex: 0 }]}>{currentChatObj?.name || activeChat?.name || ""}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      if (!activeChat?.id) return;
                      Alert.alert(
                        idioma === "es" ? "Vaciar chat" : "Buidar xat",
                        idioma === "es" ? "¿Borrar todos los mensajes de este chat? La conversación se mantendrá abierta." : "Vols esborrar tots els missatges d’aquest xat? La conversa es mantindrà oberta.",
                        [
                          { text: idioma === "es" ? "Cancelar" : "Cancel·lar", style: "cancel" },
                          { text: idioma === "es" ? "Vaciar" : "Buidar", style: "destructive", onPress: () => { void clearOnlineChatMessages(activeChat.id); } },
                        ],
                      );
                    }}
                    style={{ padding: 6 }}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF5252" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setActiveChat(null); setChatAttachMenuOpen(false); }} style={{ padding: 6 }}>
                    <Ionicons name="close" size={24} color="#FFF" />
                  </TouchableOpacity>
                </View>
                <FlatList
                  ref={chatListRef}
                  onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: false })}
                  onLayout={() => chatListRef.current?.scrollToEnd({ animated: false })}
                  style={{ flex: 1 }}
                  data={chatMessages}
                  keyExtractor={(m) => m.id}
                  ListEmptyComponent={<Text style={styles.emptyText}>{t.emptyChat}</Text>}
                  renderItem={({ item: msg, index }) => {
                    const dayLbl = fmtDay(msg.createdAt), prevDay = index > 0 ? fmtDay(chatMessages[index - 1]?.createdAt) : "";
                    const msgMs = msg.createdAt?.toMillis?.() ?? 0;
                    const isRead = msg.senderId === currentUser?.uid && msgMs > 0 && Object.entries(currentChatObj?.readBy || {}).some(([u, ts]) => u !== currentUser?.uid && (ts?.toMillis?.() ?? 0) >= msgMs);
                    const isMe = msg.senderId === currentUser?.uid;
                    const senderPhoto = isMe ? avatarUrl : allUsers.find((u) => u.uid === msg.senderId)?.photoURL;
                    return (
                      <View>{Boolean(dayLbl && dayLbl !== prevDay) && <View style={{ alignSelf: "center", backgroundColor: "#151921", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, marginVertical: 8 }}><Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700" }}>{dayLbl}</Text></View>}<View style={{ flexDirection: isMe ? "row-reverse" : "row", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
                        <RiderAvatar uri={senderPhoto} size={28} />
                        <View style={[styles.msgBubble, isMe && styles.msgBubbleMine, { marginBottom: 0 }]}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                            <Text style={styles.commentAuthor}>{msg.usuari}</Text>
                            <TouchableOpacity
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              onPress={() => {
                                const fwdText = msg.text || (msg.media ? '📷 Foto/Vídeo' : msg.audio ? '🎤 Nota de veu' : msg.document ? `📄 ${msg.document.name}` : msg.sharedRoute ? `🧭 ${msg.sharedRoute.name || 'Ruta'}` : 'Missatge');
                                setPostToForward({ authorName: msg.usuari || msg.senderName || 'Rider', text: fwdText });
                              }}
                            >
                              <Ionicons name="arrow-redo-outline" size={14} color="#8A94A6" />
                            </TouchableOpacity>
                          </View>
                          {!!msg.text && <Text style={styles.cardBody}>{renderChatTextWithLinks(msg.text)}</Text>}
                          {msg.media && <View style={{ width: 220, marginTop: 6 }}><WallMedia media={msg.media} labels={t} preview /></View>}
                          {msg.audio && <ChatAudioBubble audio={msg.audio} />}
                          {msg.document && (
                          <TouchableOpacity
                            style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", borderRadius: 8, padding: 8 }}
                            onPress={() => { const target = normalizeChatUrl(msg.document.url || msg.document.name); if (target) Linking.openURL(target).catch(() => {}); }}
                          >
                            <Ionicons name="document-text-outline" size={20} color="#00E676" />
                            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700", flex: 1 }}>{msg.document.name}</Text>
                          </TouchableOpacity>
                        )}
                        {msg.circuitLap && <CircuitLapSummary lap={msg.circuitLap} label={t.sharedLap} />}
                        {msg.sharedRoute && (
                          <TouchableOpacity
                            style={{ marginTop: 8, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                            onPress={() => onLoadSharedRoute?.(msg.sharedRoute)}
                          >
                            <Ionicons name="navigate" size={16} color="#00E676" />
                            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                              {idioma === 'es' ? 'CARGAR RUTA EN EL MAPA' : 'CARREGAR RUTA AL MAPA'}
                            </Text>
                          </TouchableOpacity>
                        )}
                        {msg.forwardedPost && (
                          <View style={styles.forwardedBox}>
                            <Text style={styles.commentAuthor}>{msg.forwardedPost.authorName}</Text>
                            <Text style={styles.cardSub}>{msg.forwardedPost.text}</Text>
                          </View>
                        )}
                        <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 4, marginTop: 4 }}><Text style={{ color: "#8A94A6", fontSize: 10 }}>{fmtTime(msg.createdAt)}</Text>{isMe && <Ionicons name={msgMs > 0 ? "checkmark-done" : "checkmark"} size={14} color={isRead ? "#00E676" : "#8A94A6"} />}</View></View>
                      </View></View>
                    );
                  }}
                />
                {chatAttachMenuOpen && (
                  <View style={{ flexDirection: "row", gap: 8, paddingVertical: 8, paddingHorizontal: 4 }}>
                    <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, borderColor: "#00E676" }]} onPress={() => enviarMultimediaXat("library")}>
                      <Ionicons name="images-outline" size={18} color="#00E676" />
                      <Text style={styles.secondaryBtnText}>{idioma === "es" ? "Foto/Vídeo" : "Foto/Vídeo"}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, borderColor: "#00E676" }]} onPress={() => enviarMultimediaXat("camera")}>
                      <Ionicons name="camera-outline" size={18} color="#00E676" />
                      <Text style={styles.secondaryBtnText}>{t.camera}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, borderColor: "#00E676" }]} onPress={() => { setChatAttachMenuOpen(false); setChatDocModalOpen(true); }}>
                      <Ionicons name="document-text-outline" size={18} color="#00E676" />
                      <Text style={styles.secondaryBtnText}>Doc</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {chatUploading && (
                  <Text style={{ color: "#00E676", fontSize: 12, textAlign: "center", marginBottom: 4 }}>
                    {idioma === "es" ? "Enviando archivo..." : "Enviant arxiu..."}
                  </Text>
                )}
                <View style={styles.inputRow}>
                  {recordingAudio ? (
                    <>
                      <TouchableOpacity style={[styles.sendBtn, { borderColor: "#FF3B30" }]} onPress={cancelarGravacioAudio}>
                        <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                      </TouchableOpacity>
                      <Text style={{ flex: 1, color: "#FF3B30", fontWeight: "700", textAlign: "center" }}>
                        ● {idioma === "es" ? "Grabando nota de voz..." : "Gravant nota de veu..."}
                      </Text>
                      <TouchableOpacity style={styles.sendBtn} onPress={aturarIEnviarAudio}>
                        <Ionicons name="send" size={18} color="#00E676" />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <TouchableOpacity style={styles.sendBtn} onPress={() => setChatAttachMenuOpen((v) => !v)}>
                        <Ionicons name={chatAttachMenuOpen ? "close" : "add"} size={20} color="#00E676" />
                      </TouchableOpacity>
                      <TextInput
                        style={[styles.chatInput, { color: "#FFFFFF" }]}
                        selectionColor="#00E676"
                        cursorColor="#00E676"
                        placeholder={t.msgPlaceholder}
                        placeholderTextColor="#666"
                        value={nouMissatge}
                        onChangeText={setNouMissatge}
                        returnKeyType="send"
                        onSubmitEditing={enviarMissatgeXat}
                      />
                      {nouMissatge.trim() ? (
                        <TouchableOpacity style={styles.sendBtn} onPress={enviarMissatgeXat}>
                          <Ionicons name="send" size={18} color="#00E676" />
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity style={styles.sendBtn} onPress={iniciarGravacioAudio}>
                          <Ionicons name="mic-outline" size={20} color="#00E676" />
                        </TouchableOpacity>
                      )}
                    </>
                  )}
                </View>
              </KeyboardAvoidingView>
            </Modal>
          </View>
        )}

        {/* 3. PESTANYA SORTIDES / QUEDADES */}
{pestanyaActiva === 'rutes' && (
          <View style={{ flex: 1 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setRideModalVisible(true)}><Ionicons name="add-circle-outline" size={20} color="#00E676" /><Text style={styles.primaryBtnText}>{t.organizeRide}</Text></TouchableOpacity>
            <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#151921", borderRadius: 10, borderWidth: 1, borderColor: "#252C3A", paddingHorizontal: 12, marginBottom: 8 }}>
              <Ionicons name="search" size={18} color="#8A94A6" />
              <TextInput
                style={{ flex: 1, color: "#FFFFFF", paddingVertical: 11, paddingHorizontal: 8, fontSize: 15 }}
                placeholder={idioma === "es" ? "Zona, punto, fecha, organizador..." : "Zona, punt, data, organitzador..."}
                placeholderTextColor="#8A94A6"
                value={rideSearch}
                onChangeText={setRideSearch}
              />
              {!!rideSearch && (
                <TouchableOpacity onPress={() => setRideSearch("")} style={{ padding: 4 }}>
                  <Ionicons name="close-circle" size={18} color="#8A94A6" />
                </TouchableOpacity>
              )}
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
              {[
                { key: "all", label: idioma === "es" ? "Todas" : "Totes", icon: null },
                { key: "moto", label: t.motorcycles, icon: "motorcycle" },
                { key: "cotxe", label: t.cars, icon: "car" },
              ].map((opt) => {
                const active = rideVehicleFilter === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.secondaryBtn, { minHeight: 38, paddingVertical: 6, borderColor: active ? "#00E676" : "#252C3A", backgroundColor: active ? "#11221B" : "#151921" }]}
                    onPress={() => setRideVehicleFilter(opt.key)}
                  >
                    {opt.icon && <FontAwesome5 name={opt.icon} size={13} color={active ? "#00E676" : "#8A94A6"} />}
                    <Text style={[styles.secondaryBtnText, { color: active ? "#00E676" : "#B0BEC5" }]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <FlatList data={filteredRides} keyExtractor={(r) => r.id} contentContainerStyle={{ paddingBottom: 30 }} ListEmptyComponent={<Text style={styles.emptyText}>{t.noRides}</Text>} renderItem={({ item: q }) => {
              const attendees = q.attendees ?? [];
              const pending = q.pendingRequests ?? [];
              const isOrg = q.organizerId === currentUser?.uid;
              const isJoined = attendees.some((a) => a.uid === currentUser?.uid);
              const isPending = pending.some((p) => p.uid === currentUser?.uid);
              const limit = q.limitAssistents || 10;
              const isFull = attendees.length >= limit;
              return (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.rideTitle, { flex: 1, marginBottom: 0 }]}>{q.zona}</Text>
                    <FontAwesome5 name={q.tipusVehicle === "cotxe" ? "car" : "motorcycle"} size={16} color="#00E676" />
                    {isOrg && <TouchableOpacity style={{ marginLeft: 10, padding: 8 }} onPress={() => setMeetupDeleteTarget(q)}><Ionicons name="trash-outline" size={18} color="#FF3B30" /></TouchableOpacity>}
                  </View>
                  <Text style={styles.cardSub}>📍 {q.llocSortida} · {q.dataSortida ? `📅 ${q.dataSortida} · ` : ""}🕒 {q.hora}</Text>
                  {!!q.descripcio && <Text style={[styles.cardBody, { marginTop: 6 }]}>{renderChatTextWithLinks(q.descripcio)}</Text>}
                  <Text style={[styles.cardSub, { marginTop: 4 }]}>{t.organizer}: {q.organizerName} · 👥 {attendees.length}/{limit}</Text>
                  {isOrg && pending.map((req) => (
                    <View key={req.uid} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6, backgroundColor: "#0B0D10", padding: 8, borderRadius: 8 }}>
                      <Text style={styles.cardAuthor}>{req.name}</Text>
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        <TouchableOpacity style={styles.iconPill} onPress={() => approveMeetupRequest(q, req)}><Ionicons name="checkmark" size={18} color="#00E676" /></TouchableOpacity>
                        <TouchableOpacity style={styles.iconPill} onPress={() => rejectMeetupRequest(q, req.uid)}><Ionicons name="close" size={18} color="#FF3B30" /></TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  {q.sharedRoute && (<TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10, borderColor: "#00E676" }]} onPress={() => onLoadSharedRoute?.(q.sharedRoute)}><Ionicons name="navigate" size={16} color="#00E676" /><Text style={[styles.secondaryBtnText, { color: "#00E676" }]}>{idioma === "es" ? "CARGAR RUTA AL MAPA" : "CARREGAR RUTA AL MAPA"}</Text></TouchableOpacity>)}
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                    <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginBottom: 0 }, isJoined && { backgroundColor: "#1E3A2B" }]} disabled={!isJoined && (isFull || isPending)} onPress={() => handleApuntarseQuedada(q)}>
                      <Text style={[styles.primaryBtnText, { color: "#FFF" }]}>{isJoined ? t.openRideChat : isPending ? "PENDENT" : isFull ? t.fullRide : q.requereixAprovacio ? t.requestRide : t.joinRide}</Text>
                    </TouchableOpacity>
                    {isJoined && !isOrg && <TouchableOpacity style={[styles.secondaryBtn, { borderColor: "#FF3B30", paddingHorizontal: 12 }]} onPress={() => leaveOnlineMeetup(q)}><Ionicons name="exit-outline" size={18} color="#FF3B30" /></TouchableOpacity>}
                  </View>
                </View>
              );
            }} />
          </View>
        )}
{pestanyaActiva === 'amics' && (<ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
            <TouchableOpacity style={styles.primaryBtn} onPress={buscarContactesTelefon} disabled={contactsLoading}>
              <Ionicons name="people-circle-outline" size={20} color="#00E676" />
              <Text style={styles.primaryBtnText}>{contactsLoading ? '...' : (idioma === 'es' ? 'BUSCAR AMIGOS EN MIS CONTACTOS' : 'CERCAR AMICS ALS MEUS CONTACTES')}</Text>
            </TouchableOpacity>
            <View style={[styles.chatRow, { marginBottom: 10, justifyContent: 'space-between' }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardAuthor}>{myProfilePrivate ? (idioma === 'es' ? '🔒 Perfil Privado' : '🔒 Perfil Privat') : (idioma === 'es' ? '🌐 Perfil Público' : '🌐 Perfil Públic')}</Text>
                <Text style={styles.cardSub}>{myProfilePrivate ? (idioma === 'es' ? 'Apruebas cada seguidor' : 'Aproves cada seguidor') : (idioma === 'es' ? 'Abierto · Usa ⭐ para íntimos' : 'Obert · Fes servir ⭐ per a íntims')}</Text>
              </View>
              <Switch value={myProfilePrivate} onValueChange={(v) => { setMyProfilePrivate(v); void setProfilePrivacy(v); }} trackColor={{ false: '#252C3A', true: '#00C853' }} />
            </View>
            {friendRequests.map((req) => (
              <View key={`req-${req.uid}`} style={[styles.chatRow, { borderColor: '#FFD600', borderWidth: 1 }]}>
                <View style={{ flex: 1 }}><Text style={styles.cardAuthor}>🔒 {req.name || 'Rider'}</Text><Text style={styles.cardSub}>{req.vehicle || 'Rider'}</Text></View>
                <TouchableOpacity style={styles.iconPill} onPress={() => void respondFriendRequest(req, true, { name: nomConductor, vehicle: nomVehicle })}><Ionicons name='checkmark' size={18} color='#00E676' /></TouchableOpacity>
                <TouchableOpacity style={styles.iconPill} onPress={() => void respondFriendRequest(req, false)}><Ionicons name='close' size={18} color='#FF5252' /></TouchableOpacity>
              </View>
            ))}
            {!!friendFeedback && <Text style={{ color: '#FFD600', fontSize: 12, marginBottom: 10, textAlign: 'center' }}>{friendFeedback}</Text>}
            {contactsScanned && (
              <View style={{ marginBottom: 10 }}>
                <Text style={[styles.cardSub, { color: "#00E676", fontWeight: "700", marginBottom: 6 }]}>
                  {idioma === "es" ? `CONTACTOS EN ROADCREW (${contactMatches.length})` : `CONTACTES A ROADCREW (${contactMatches.length})`}
                </Text>
                {contactMatches.map((pilot) => (
                  <View key={`cm-${pilot.uid}`} style={styles.chatRow}>
                    <RiderAvatar uri={pilot.photoURL} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardAuthor}>{pilot.name}</Text>
                      <Text style={styles.cardSub}>{pilot.vehicle || "Rider"}</Text>
                    </View>
                    <TouchableOpacity style={[styles.iconPill, friendIds.has(pilot.uid) && { borderColor: "#00E676", borderWidth: 1 }]} onPress={() => handleToggleFriend(pilot)}>
                      <Ionicons name={friendIds.has(pilot.uid) ? "checkmark" : "person-add-outline"} size={20} color={friendIds.has(pilot.uid) ? "#00E676" : "#FFF"} />
                    </TouchableOpacity>
                  </View>
                ))}
                <Text style={[styles.cardSub, { color: "#00E676", fontWeight: "700", marginTop: 12, marginBottom: 6 }]}>
                  {idioma === "es" ? `INVITAR A ROADCREW (${inviteContacts.filter((c) => !friendSearch.trim() || c.name.toLowerCase().includes(friendSearch.trim().toLowerCase())).length})` : `CONVIDAR A ROADCREW (${inviteContacts.filter((c) => !friendSearch.trim() || c.name.toLowerCase().includes(friendSearch.trim().toLowerCase())).length})`}
                </Text>
                {inviteContacts
                  .filter((c) => !friendSearch.trim() || c.name.toLowerCase().includes(friendSearch.trim().toLowerCase()))
                  .map((c) => (
                    <View key={c.id} style={styles.chatRow}>
                      <View style={styles.avatarCircle}><Ionicons name="person-outline" size={20} color="#8A94A6" /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardAuthor}>{c.name}</Text>
                        {!!c.phone && <Text style={styles.cardSub}>{c.phone}</Text>}
                      </View>
                      <TouchableOpacity style={[styles.secondaryBtn, { borderColor: "#25D366", paddingHorizontal: 10, paddingVertical: 6 }]} onPress={() => convidarContacteWhatsApp(c)}>
                        <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
                        <Text style={[styles.secondaryBtnText, { color: "#25D366", fontSize: 12 }]}>{idioma === "es" ? "Invitar" : "Convidar"}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
              </View>
            )}
            <TextInput style={styles.searchInput} placeholder={idioma === "es" ? "Buscar pilotos..." : "Cercar pilots..."} placeholderTextColor="#8A94A6" value={friendSearch} onChangeText={setFriendSearch} />
{filteredUsers.length === 0 ? <Text style={styles.emptyText}>{t.noRiders}</Text> : filteredUsers.map((pilot) => { const isFriend = friendIds.has(pilot.uid); return (<View key={pilot.uid} style={styles.chatRow}><RiderAvatar uri={pilot.photoURL} size={40} /><View style={{ flex: 1 }}><Text style={styles.cardAuthor}>{pilot.name}</Text><Text style={styles.cardSub}>{pilot.vehicle || 'Rider'} {pilot.friendCode ? `· #${pilot.friendCode}` : ''}</Text></View><TouchableOpacity style={styles.iconPill} onPress={() => obrirXatAmbPilot(pilot)}><Ionicons name='chatbubble-outline' size={18} color='#00E676' /></TouchableOpacity><TouchableOpacity style={[styles.iconPill, isFriend && { borderColor: '#00E676', borderWidth: 1 }]} onPress={() => handleToggleFriend(pilot)}><Ionicons name={isFriend ? 'checkmark' : 'person-add-outline'} size={20} color={isFriend ? '#00E676' : '#FFF'} /></TouchableOpacity></View>); })}
</ScrollView>)}
</View>
      <Modal visible={selectedPilotCard !== null} transparent animationType="slide" onRequestClose={() => { setGarageViewer(null); setSelectedPilotCard(null); }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', justifyContent: 'flex-end' }}>
          {selectedPilotCard && (() => {
            const pilotObj = allUsers.find((u) => u.uid === selectedPilotCard.uid) || selectedPilotCard;
            const isSelf = pilotObj.uid === currentUser?.uid;
            const rawGarage = Array.isArray(pilotObj.vehicles) && pilotObj.vehicles.length > 0 ? pilotObj.vehicles : (pilotObj.vehicle ? [{ id: 1, type: 'moto', name: pilotObj.vehicle, coverPhoto: '', photos: [], mods: '', visibleOnWall: true }] : []);
            const garageList = isSelf ? rawGarage : rawGarage.filter((v) => v.visibleOnWall !== false);
            const pilotRoutes = postsDelMur.filter((p) => p.authorId === pilotObj.uid && p.sharedRoute);
            return (
              <View style={{ maxHeight: '90%', backgroundColor: '#12161E', borderTopWidth: 2, borderColor: '#00E676', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <View style={{ padding: 2, borderRadius: 30, borderWidth: 2, borderColor: '#00E676' }}><RiderAvatar uri={pilotObj.photoURL} size={52} /></View>
                  <View style={{ flex: 1 }}><Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900' }}>{pilotObj.name}</Text><Text style={{ color: '#8A94A6', fontSize: 12.5 }}>{pilotObj.vehicle || 'Rider'}{pilotObj.friendCode ? ` · #${pilotObj.friendCode}` : ''}</Text></View>
                  <TouchableOpacity style={{ backgroundColor: '#1B212D', borderRadius: 18, padding: 6 }} onPress={() => { setGarageViewer(null); setSelectedPilotCard(null); }}><Ionicons name="close" size={22} color="#FFF" /></TouchableOpacity>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
                  {!isSelf && (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TouchableOpacity style={[styles.primaryBtn, { flex: 1, marginBottom: 0 }]} onPress={() => { void handleToggleFriend(pilotObj); setSelectedPilotCard(null); }}>
                        <Text style={styles.primaryBtnText}>{friendIds.has(pilotObj.uid) ? (idioma === 'es' ? '✓ Amigo' : '✓ Amic') : (idioma === 'es' ? '➕ Seguir' : '➕ Seguir')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, justifyContent: 'center' }]} onPress={() => { setSelectedPilotCard(null); void obrirXatAmbPilot(pilotObj); }}>
                        <Ionicons name="chatbubble-outline" size={17} color="#00E676" /><Text style={styles.secondaryBtnText}>{idioma === 'es' ? 'Mensaje' : 'Missatge'}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 }}>🏍️ {idioma === 'es' ? `GARAJE (${garageList.length})` : `GARATGE (${garageList.length})`}</Text>
                  {garageList.map((v, vIdx) => {
                    const photos = Array.isArray(v.photos) && v.photos.length > 0 ? v.photos : (v.coverPhoto ? [v.coverPhoto] : []);
                    const cover = v.coverPhoto || photos[0] || '';
                    return (
                      <View key={`pg-${v.id || vIdx}`} style={{ backgroundColor: '#181E29', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#252C3A', gap: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <MaterialCommunityIcons name={v.type === 'car' || v.type === 'cotxe' ? 'car-outline' : 'motorbike'} size={22} color="#00E676" />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: '#FFF', fontSize: 15.5, fontWeight: '900' }}>{(v.alias || '').trim() || v.name || `Vehicle ${vIdx + 1}`}</Text>
                            {!!((v.alias && v.name) || v.specs) && <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 1 }}>{[(v.alias ? v.name : ''), v.specs].filter(Boolean).join(' · ')}</Text>}
                          </View>
                        </View>
                        {cover ? (
                          <TouchableOpacity activeOpacity={0.9} onPress={() => setGarageViewer({ photos, index: Math.max(0, photos.indexOf(cover)), title: (v.alias || '').trim() || v.name || 'Galeria' })} style={{ width: '100%', height: 190, borderRadius: 12, overflow: 'hidden', backgroundColor: '#0E1218' }}>
                            <Image source={{ uri: cover }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                            <View style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(11,13,16,0.85)', borderWidth: 1, borderColor: '#00E676', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Ionicons name="images-outline" size={13} color="#00E676" />
                              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>{photos.length > 1 ? `1 / ${photos.length} · Obrir galeria` : 'Obrir foto'}</Text>
                            </View>
                          </TouchableOpacity>
                        ) : null}
                        {photos.length > 1 && (
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                            {photos.map((pUrl, pI) => (
                              <TouchableOpacity key={`gt-${vIdx}-${pI}`} activeOpacity={0.85} onPress={() => setGarageViewer({ photos, index: pI, title: (v.alias || '').trim() || v.name || 'Galeria' })} style={{ width: 64, height: 64, borderRadius: 8, overflow: 'hidden', borderWidth: 1.5, borderColor: pUrl === cover ? '#00E676' : '#2C3545' }}>
                                <Image source={{ uri: pUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        )}
                        {!!v.mods && (
                          <View style={{ backgroundColor: '#0E1218', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#252C3A' }}>
                            <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '800', marginBottom: 4 }}>🔧 {idioma === 'es' ? 'PREPARACIONES' : 'PREPARACIONS'}</Text>
                            <Text style={{ color: '#CBD5E1', fontSize: 13, lineHeight: 19 }}>{v.mods}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                  {pilotRoutes.length > 0 && (
                    <>
                      <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 }}>🧭 {idioma === 'es' ? `RUTAS COMPARTIDAS (${pilotRoutes.length})` : `RUTES COMPARTIDES (${pilotRoutes.length})`}</Text>
                      {pilotRoutes.map((rp) => (
                        <TouchableOpacity key={`pr-${rp.id}`} style={{ backgroundColor: '#181E29', borderRadius: 12, padding: 11, borderWidth: 1, borderColor: '#252C3A', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }} onPress={() => { setSelectedPilotCard(null); onLoadSharedRoute?.(rp.sharedRoute); }}>
                          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13.5, flex: 1 }} numberOfLines={1}>{rp.sharedRoute?.name || rp.text || 'Ruta'}</Text>
                          <Ionicons name="navigate" size={18} color="#00E676" />
                        </TouchableOpacity>
                      ))}
                    </>
                  )}
                  {!isSelf && !myProfilePrivate && friendIds.has(pilotObj.uid) && (
                    <TouchableOpacity style={[styles.secondaryBtn, { justifyContent: 'center', borderColor: '#FFD600' }]} onPress={() => void toggleCloseFriend(pilotObj.uid, !closeFriendIds.has(pilotObj.uid))}>
                      <Ionicons name={closeFriendIds.has(pilotObj.uid) ? 'star' : 'star-outline'} size={17} color="#FFD600" />
                      <Text style={[styles.secondaryBtnText, { color: '#FFD600' }]}>{closeFriendIds.has(pilotObj.uid) ? (idioma === 'es' ? 'Quitar Amigo íntimo' : 'Treure Amic proper') : (idioma === 'es' ? 'Añadir Amigo íntimo ⭐' : 'Afegir Amic proper ⭐')}</Text>
                    </TouchableOpacity>
                  )}
                  {!isSelf && (
                    <TouchableOpacity style={[styles.secondaryBtn, { justifyContent: 'center', borderColor: '#FF5252' }]} onPress={() => { setSelectedPilotCard(null); void blockOnlineUser(pilotObj); }}>
                      <Ionicons name="ban-outline" size={17} color="#FF5252" />
                      <Text style={[styles.secondaryBtnText, { color: '#FF5252' }]}>{idioma === 'es' ? 'Bloquear usuario' : 'Bloquejar usuari'}</Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            );
          })()}
          {garageViewer && Array.isArray(garageViewer.photos) && garageViewer.photos.length > 0 && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(6,8,12,0.98)', zIndex: 999, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
              <View style={{ position: 'absolute', top: 44, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
                <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 14, flex: 1 }} numberOfLines={1}>{garageViewer.title} ({garageViewer.index + 1}/{garageViewer.photos.length})</Text>
                <TouchableOpacity onPress={() => setGarageViewer(null)} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 18, padding: 6 }}>
                  <Ionicons name="close" size={24} color="#00E676" />
                </TouchableOpacity>
              </View>
              <Image source={{ uri: garageViewer.photos[garageViewer.index] }} style={{ width: '100%', height: '74%' }} resizeMode="contain" />
              {garageViewer.photos.length > 1 && (
                <View style={{ position: 'absolute', bottom: 36, flexDirection: 'row', gap: 24, alignItems: 'center' }}>
                  <TouchableOpacity onPress={() => setGarageViewer((g) => ({ ...g, index: (g.index - 1 + g.photos.length) % g.photos.length }))} style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 24, padding: 12 }}>
                    <Ionicons name="chevron-back" size={24} color="#00E676" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setGarageViewer((g) => ({ ...g, index: (g.index + 1) % g.photos.length }))} style={{ backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 24, padding: 12 }}>
                    <Ionicons name="chevron-forward" size={24} color="#00E676" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      </Modal>
<Modal animationType='slide' visible={modalPostVisible} onRequestClose={() => setModalPostVisible(false)}>{mostrarTempsCircuit ? (<View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => setMostrarTempsCircuit(false)}><Ionicons name='arrow-back' size={26} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.selectLap}</Text><View style={{ width: 26 }} /></View><FlatList data={availableCircuitLaps} keyExtractor={(lap) => lap.id} ListEmptyComponent={<Text style={styles.emptyText}>{t.noLapTimes}</Text>} renderItem={({ item: lap }) => (<TouchableOpacity style={styles.chatRow} onPress={() => { setCircuitLapAdjuntat(lap); setMostrarTempsCircuit(false); }}><Text style={[styles.cardAuthor, { flex: 1 }]}>{lap.circuitName}</Text><Text style={styles.circuitLapSummaryTime}>{formatCircuitLapTime(lap.timeMs)}</Text></TouchableOpacity>)} /></View>) : mostrarCircuits ? (<View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => setMostrarCircuits(false)}><Ionicons name='arrow-back' size={26} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.selectCircuit}</Text><View style={{ width: 26 }} /></View><FlatList data={officialCircuits} keyExtractor={(c) => c.name} ListEmptyComponent={<Text style={styles.emptyText}>{t.noCircuits}</Text>} renderItem={({ item: c }) => (<TouchableOpacity style={styles.chatRow} onPress={() => { setCircuitAdjuntat(c); setMostrarCircuits(false); }}><Text style={styles.cardAuthor}>{c.name}</Text></TouchableOpacity>)} /></View>) : (<ScrollView style={styles.modalScreen} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps='handled'><View style={styles.modalHeader}><TouchableOpacity onPress={() => setModalPostVisible(false)}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.createTitle}</Text><TouchableOpacity disabled={wallSaving} onPress={handleCrearPublicacio} style={{ backgroundColor: '#00E676', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }}><Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 12.5 }}>{wallSaving ? '...' : t.publish}</Text></TouchableOpacity></View><TextInput style={[styles.searchInput, { minHeight: 110, textAlignVertical: 'top' }]} placeholder={t.placeholder} placeholderTextColor='#666' value={nouPostText} onChangeText={setNouPostText} multiline maxLength={MAX_POST_LENGTH} /><Text style={styles.charCount}>{MAX_POST_LENGTH - nouPostText.length} {t.remaining}</Text>{multimediaAdjuntat && (
  <View style={{ marginBottom: 12 }}>
    <TouchableOpacity activeOpacity={0.9} onPress={() => setPhotoEditorOpen(true)}>
      <WallMedia media={Array.isArray(multimediaAdjuntat) ? { ...multimediaAdjuntat[0], filter: postFilter, sticker: postSticker, stickerX: stickerPos.x, stickerY: stickerPos.y, stickerScale: Number((stickerSize / Math.max(1, editorBox.w)).toFixed(4)) } : { ...multimediaAdjuntat, filter: postFilter, sticker: postSticker, stickerX: stickerPos.x, stickerY: stickerPos.y, stickerScale: Number((stickerSize / Math.max(1, editorBox.w)).toFixed(4)) }} labels={t} preview />
      <View style={{ position: 'absolute', bottom: 10, left: 10, backgroundColor: 'rgba(11,13,16,0.84)', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Ionicons name='color-wand-outline' size={15} color='#00E676' />
        <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 12 }}>Filtres i Stickers</Text>
      </View>
    </TouchableOpacity>
    <TouchableOpacity style={styles.removeBtn} onPress={() => { setMultimediaAdjuntat(null); setPostFilter('none'); setPostSticker(''); }}>
      <Ionicons name='close-circle' size={26} color='#FF3B30' />
    </TouchableOpacity>
  </View>
)}
<View style={[styles.actionsRow, { borderTopWidth: 0, marginBottom: 10, gap: 6 }]}>
  <TouchableOpacity style={styles.secondaryBtn} onPress={() => seleccionarMultimedia('library')}><Ionicons name='images-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{t.addMedia}</Text></TouchableOpacity>
  <TouchableOpacity style={styles.secondaryBtn} onPress={() => seleccionarMultimedia('camera')}><Ionicons name='camera-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{t.camera}</Text></TouchableOpacity>
  <TouchableOpacity style={[styles.secondaryBtn, { borderColor: '#00E676' }]} onPress={() => seleccionarReel(true)}><Ionicons name='film-outline' size={18} color='#00E676' /><Text style={[styles.secondaryBtnText, { color: '#00E676' }]}>Reel</Text></TouchableOpacity>
</View>
<View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
  <TextInput style={[styles.searchInput, { flex: 1, marginBottom: 0, paddingVertical: 9, fontSize: 13 }]} placeholder={({ ca: '📍 Afegir ubicació o port...', es: '📍 Añadir ubicación o puerto...', en: '📍 Add location or mountain pass...', fr: '📍 Ajouter un lieu ou un col...', de: '📍 Ort oder Gebirgspass hinzufügen...' }[idioma] || '📍 Add location...')} placeholderTextColor='#666' value={postLocationTag} onChangeText={setPostLocationTag} />
  <TouchableOpacity style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' }} onPress={detectarUbicacioPost} disabled={locLoading}>
    <Ionicons name='locate' size={20} color='#00E676' />
  </TouchableOpacity>
</View>
<View style={{ marginBottom: 10 }}>
  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
    <TextInput
      style={[styles.searchInput, { flex: 1, marginBottom: 0, paddingVertical: 8, fontSize: 13 }]}
      placeholder={({ ca: '🏷️ Afegir etiqueta (ex. #Revolts)...', es: '🏷️ Añadir etiqueta (ej. #Curvas)...', en: '🏷️ Add tag (e.g. #Twisties)...', fr: '🏷️ Ajouter un tag (ex. #Virages)...', de: '🏷️ Tag hinzufügen (z. B. #Kurven)...' }[idioma] || '🏷️ Add tag...')}
      placeholderTextColor='#666'
      value={tagDraft}
      onChangeText={setTagDraft}
      onSubmitEditing={() => {
        const parts = tagDraft.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).map((s) => (s.startsWith('#') ? s : `#${s}`));
        if (parts.length > 0) setPostPhotoTags((p) => [...p, ...parts.filter((c) => !p.includes(c))]);
        setTagDraft('');
      }}
    />
    <TouchableOpacity
      style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingHorizontal: 12, justifyContent: 'center' }}
      onPress={() => {
        const parts = tagDraft.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).map((s) => (s.startsWith('#') ? s : `#${s}`));
        if (parts.length > 0) setPostPhotoTags((p) => [...p, ...parts.filter((c) => !p.includes(c))]);
        setTagDraft('');
      }}
    >
      <Ionicons name='add' size={20} color='#00E676' />
    </TouchableOpacity>
  </View>
  {postPhotoTags.length > 0 && (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
      {postPhotoTags.map((tg) => (
        <TouchableOpacity key={`sel-${tg}`} onPress={() => setPostPhotoTags((p) => p.filter((x) => x !== tg))} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 }}>
          <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#0B0D10' }}>{tg}</Text>
          <Ionicons name='close' size={13} color='#0B0D10' />
        </TouchableOpacity>
      ))}
    </View>
  )}
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
    {['#RutaMatinal', '#Revolts', '#Circuit', '#Esmorzar', '#NightRide'].map((preset) => {
      const active = postPhotoTags.includes(preset);
      return (
        <TouchableOpacity key={preset} onPress={() => setPostPhotoTags((p) => active ? p.filter((x) => x !== preset) : [...p, preset])} style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, backgroundColor: active ? 'rgba(0,230,118,0.2)' : '#151921', borderWidth: 1, borderColor: active ? '#00E676' : '#252C3A' }}>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#00E676' : '#8A94A6' }}>{preset}</Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
</View><TouchableOpacity style={styles.secondaryBtn} onPress={() => setMostrarCircuits(true)}><Ionicons name='flag-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{circuitAdjuntat ? `${t.selectedCircuit}: ${circuitAdjuntat.name}` : t.attachCircuit}</Text></TouchableOpacity><TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={() => setMostrarTempsCircuit(true)}><Ionicons name='timer-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{circuitLapAdjuntat ? `${t.sharedLap}: ${circuitLapAdjuntat.circuitName}` : t.attachLap}</Text></TouchableOpacity><View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
  <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, justifyContent: 'center', borderColor: postVisibility === 'public' ? '#00E676' : '#252C3A' }]} onPress={() => setPostVisibility('public')}>
    <Ionicons name='globe-outline' size={18} color={postVisibility === 'public' ? '#00E676' : '#8A94A6'} />
    <Text style={[styles.secondaryBtnText, { color: postVisibility === 'public' ? '#00E676' : '#8A94A6' }]}>{{ ca: 'Públic', es: 'Público', en: 'Public', fr: 'Public', de: 'Öffentlich' }[idioma] || 'Public'}</Text>
  </TouchableOpacity>
  <TouchableOpacity style={[styles.secondaryBtn, { flex: 1, justifyContent: 'center', borderColor: postVisibility === 'friends' ? '#00E676' : '#252C3A' }]} onPress={() => setPostVisibility('friends')}>
    <Ionicons name='people-outline' size={18} color={postVisibility === 'friends' ? '#00E676' : '#8A94A6'} />
    <Text style={[styles.secondaryBtnText, { color: postVisibility === 'friends' ? '#00E676' : '#8A94A6' }]}>{{ ca: 'Només amics', es: 'Solo amigos', en: 'Friends only', fr: 'Amis uniquement', de: 'Nur Freunde' }[idioma] || 'Friends'}</Text>
  </TouchableOpacity>
</View>
<TouchableOpacity style={[styles.primaryBtn, { marginTop: 14, backgroundColor: '#00E676', borderColor: '#00E676' }]} disabled={wallSaving} onPress={handleCrearPublicacio}><Text style={[styles.primaryBtnText, { color: '#0B0D10', fontWeight: '900' }]}>{wallSaving ? '...' : t.publish}</Text></TouchableOpacity></ScrollView>)}</Modal>
<Modal visible={photoEditorOpen} animationType='fade' onRequestClose={() => setPhotoEditorOpen(false)}>
  <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 42, paddingHorizontal: 14, paddingBottom: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <TouchableOpacity onPress={() => setPhotoEditorOpen(false)}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity>
      <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 16 }}>Filtres i Stickers</Text>
      <TouchableOpacity onPress={() => setPhotoEditorOpen(false)} style={{ backgroundColor: '#00E676', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 }}>
        <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>OK</Text>
      </TouchableOpacity>
    </View>
    <View style={{ flex: 1, justifyContent: 'center' }}>
    <View
      onLayout={(e) => setEditorBox({ w: e.nativeEvent.layout.width || 320, h: e.nativeEvent.layout.height || 240 })}
      style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A' }}
    >
      {multimediaAdjuntat && (
        <Image source={{ uri: (Array.isArray(multimediaAdjuntat) ? multimediaAdjuntat[0] : multimediaAdjuntat)?.uri }} style={{ width: '100%', height: '100%' }} resizeMode='cover' />
      )}
      {postFilter === 'neon' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,230,118,0.32)' }} />}
      {postFilter === 'warm' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,115,0,0.34)' }} />}
      {postFilter === 'bw' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,20,28,0.62)' }} />}
      {postFilter === 'cinema' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,145,255,0.32)' }} />}
      {postFilter === 'telemetry' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 3, borderColor: '#00E676', justifyContent: 'space-between', padding: 12 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ backgroundColor: 'rgba(11,13,16,0.8)', color: '#FF3B30', fontWeight: '900', fontSize: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>● REC ONBOARD</Text><Text style={{ backgroundColor: 'rgba(11,13,16,0.8)', color: '#00E676', fontWeight: '900', fontSize: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>54° LEAN · GP HUD</Text></View></View>}
      {postFilter === 'retro' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,214,150,0.22)', borderWidth: 12, borderBottomWidth: 30, borderColor: '#F8FAFC' }} />}
      {postFilter === 'wanted' && <View pointerEvents='none' style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(180,120,40,0.25)', borderWidth: 5, borderColor: '#D97706', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 }}><Text style={{ backgroundColor: '#78350F', color: '#FEF3C7', fontWeight: '900', fontSize: 14, paddingHorizontal: 14, paddingVertical: 3 }}>⚠️ WANTED · RIDER ⚠️</Text></View>}
      {!!postSticker && (
        <View
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderMove={(e) => {
            const nx = Math.max(0.04, Math.min(0.84, (e.nativeEvent.pageX - 14 - stickerSize * 0.5) / Math.max(1, editorBox.w)));
            const ny = Math.max(0.04, Math.min(0.84, (e.nativeEvent.pageY - 92 - stickerSize * 0.5) / Math.max(1, editorBox.h)));
            setStickerPos({ x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) });
          }}
          style={{ position: 'absolute', left: `${Math.round(stickerPos.x * 100)}%`, top: `${Math.round(stickerPos.y * 100)}%`, padding: 6 }}
        >
          <Text style={{ fontSize: stickerSize }}>{postSticker}</Text>
        </View>
      )}
    </View>
    </View>
    {!!postSticker && (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 10 }}>
        <Text style={{ color: '#8A94A6', fontSize: 12 }}>Arrossega el sticker · Mida:</Text>
        <TouchableOpacity onPress={() => setStickerSize((s) => Math.max(24, s - 8))} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4 }}><Text style={{ color: '#00E676', fontWeight: '900', fontSize: 16 }}>−</Text></TouchableOpacity>
        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 13 }}>{stickerSize}px</Text>
        <TouchableOpacity onPress={() => setStickerSize((s) => Math.min(110, s + 8))} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4 }}><Text style={{ color: '#00E676', fontWeight: '900', fontSize: 16 }}>+</Text></TouchableOpacity>
      </View>
    )}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 40, marginTop: 10 }} contentContainerStyle={{ gap: 6 }}>
      {[{ id: 'none', l: 'Original' }, { id: 'telemetry', l: '🏁 GP HUD' }, { id: 'retro', l: '🎞️ Polaroid' }, { id: 'wanted', l: '🤠 Wanted' }, { id: 'neon', l: '🌃 Nit Neó' }, { id: 'warm', l: '🔥 Full Gas' }, { id: 'bw', l: '⚫ B/N' }, { id: 'cinema', l: '🎬 Cinema' }].map((f) => (
        <TouchableOpacity key={f.id} onPress={() => setPostFilter(f.id)} style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, backgroundColor: postFilter === f.id ? '#00E676' : '#151921', borderWidth: 1, borderColor: postFilter === f.id ? '#00E676' : '#252C3A' }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: postFilter === f.id ? '#0B0D10' : '#CBD5E1' }}>{f.l}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 46, marginTop: 8 }} contentContainerStyle={{ gap: 6 }}>
      {['', '🕶️', '🏍️💨', '🔥', '🏁', '👑', '⚡', '🤘', '🏆', '🪖', '💨', '❤️‍🔥', '💀', '🦅', '⚙️', '⛽', '🎯', '🚀', '😎', '🤙', '🍻'].map((st) => (
        <TouchableOpacity key={`ed-${st || "no"}`} onPress={() => setPostSticker(st)} style={{ paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, backgroundColor: postSticker === st ? '#00E676' : '#151921', borderWidth: 1, borderColor: postSticker === st ? '#00E676' : '#252C3A' }}>
          <Text style={{ fontSize: 18 }}>{st || '🚫'}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
</Modal>
{postMenuId !== null && (
        <View style={[styles.backdrop, { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999 }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setPostMenuId(null)} />
          <View style={styles.bottomSheet}>
            <TouchableOpacity style={styles.sheetOption} onPress={() => { const post = visiblePosts.find((p) => p.id === postMenuId); if (post) void compartirPublicacio(post); else setPostMenuId(null); }}>
              <Ionicons name="share-outline" size={20} color="#00E676" />
              <Text style={styles.cardAuthor}>{t.sharePost}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => { const post = visiblePosts.find((p) => p.id === postMenuId); setPostMenuId(null); setPostToForward(post ?? null); }}>
              <Ionicons name="arrow-redo-outline" size={20} color="#00E676" />
              <Text style={styles.cardAuthor}>{t.forwardPost}</Text>
            </TouchableOpacity>
            {visiblePosts.find((p) => p.id === postMenuId)?.isOwn && (
              <TouchableOpacity style={[styles.sheetOption, { borderBottomWidth: 0 }]} onPress={() => { const post = visiblePosts.find((p) => p.id === postMenuId); setPostMenuId(null); if (post) { Alert.alert(t.deletePost, t.deletePostConfirm, [{ text: t.cancel, style: "cancel" }, { text: t.deletePost, style: "destructive", onPress: () => void deleteWallPost(post.id) }]); } }}>
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                <Text style={[styles.cardAuthor, { color: "#FF3B30" }]}>{t.deletePost}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}<Modal animationType='slide' visible={postToForward !== null || pendingLapChatShare !== null} onRequestClose={() => { setPostToForward(null); setPendingLapChatShare(null); }}><View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => { setPostToForward(null); setPendingLapChatShare(null); }}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.chooseChat}</Text><View style={{ width: 28 }} /></View><FlatList data={chats} keyExtractor={(c) => c.id} ListEmptyComponent={<Text style={styles.emptyText}>{t.noChats}</Text>} renderItem={({ item: chat }) => (<TouchableOpacity style={styles.chatRow} onPress={async () => { if (postToForward) { await sendOnlineChatMessage(chat.id, '', nomConductor, { forwardedPost: { authorName: postToForward.authorName, text: postToForward.text } }); setPostToForward(null); } else if (pendingLapChatShare) { await sendOnlineChatMessage(chat.id, '', nomConductor, { circuitLap: pendingLapChatShare }); setPendingLapChatShare(null); } setActiveChat(chat); setPestanyaActiva('xats'); }}><Text style={styles.cardAuthor}>{chat.name}</Text></TouchableOpacity>)} /></View></Modal><Modal animationType='slide' visible={groupModalVisible} onRequestClose={() => setGroupModalVisible(false)}><View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => setGroupModalVisible(false)}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.newGroup}</Text><View style={{ width: 28 }} /></View><TextInput style={styles.searchInput} placeholder={t.groupPlaceholder} placeholderTextColor='#666' value={newGroupName} onChangeText={setNewGroupName} /><FlatList data={allUsers} keyExtractor={(u) => u.uid} ListEmptyComponent={<Text style={styles.emptyText}>{idioma === "es" ? "Aún no hay otros pilotos registrados. Puedes crear el grupo ahora y añadir miembros más tarde." : "Encara no hi ha altres pilots registrats. Pots crear el grup ara i afegir membres més tard."}</Text>} renderItem={({ item: u }) => { const selected = selectedMemberIds.includes(u.uid); return (<TouchableOpacity style={styles.chatRow} onPress={() => setSelectedMemberIds((prev) => (prev.includes(u.uid) ? prev.filter((id) => id !== u.uid) : [...prev, u.uid]))}><Ionicons name={selected ? 'checkmark-circle' : 'add-circle-outline'} size={24} color='#00E676' /><Text style={[styles.cardAuthor, { flex: 1 }]}>{u.name}</Text></TouchableOpacity>); }} /><TouchableOpacity style={styles.primaryBtn} onPress={handleCrearGrupXat}><Text style={styles.primaryBtnText}>{t.createGroup}</Text></TouchableOpacity></View></Modal><Modal animationType="slide" visible={rideModalVisible} onRequestClose={() => setRideModalVisible(false)}>
        <ScrollView style={[styles.modalScreen, { paddingHorizontal: 14, paddingTop: Platform.OS === "android" ? 42 : 52 }]} contentContainerStyle={{ paddingBottom: 110 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.modalHeader, { marginBottom: 12 }]}>
            <TouchableOpacity onPress={() => setRideModalVisible(false)}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
            <Text style={styles.modalTitle}>{t.organizeRide}</Text>
            <View style={{ width: 28 }} />
          </View>
          <Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 }}>{t.zone}</Text>
          <TextInput style={styles.searchInput} placeholder={t.zonePlaceholder} placeholderTextColor="#666" value={zona} onChangeText={setZona} />
          <Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 }}>{t.meetingPoint}</Text>
          <TextInput style={styles.searchInput} placeholder={t.meetingPlaceholder} placeholderTextColor="#666" value={llocSortida} onChangeText={setLlocSortida} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 }}>{{ca:"Data",es:"Fecha",en:"Date",fr:"Date",de:"Datum"}[idioma] || "Date"}</Text>
              <TextInput
                style={styles.searchInput}
                keyboardType="number-pad"
                maxLength={10}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#666"
                value={dataSortida}
                onChangeText={(txt) => {
                  const d = txt.replace(/\D/g, "").slice(0, 8);
                  setDataSortida(d.length > 4 ? `${d.slice(0,2)}/${d.slice(2,4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0,2)}/${d.slice(2)}` : d);
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 }}>{{ca:"Hora",es:"Hora",en:"Time",fr:"Heure",de:"Uhrzeit"}[idioma] || "Time"}</Text>
              <TextInput
                style={styles.searchInput}
                keyboardType="number-pad"
                maxLength={5}
                placeholder="HH:MM (09:30)"
                placeholderTextColor="#666"
                value={hora}
                onChangeText={(txt) => {
                  const d = txt.replace(/\D/g, "").slice(0, 4);
                  setHora(d.length > 2 ? `${d.slice(0,2)}:${d.slice(2)}` : d);
                }}
              />
            </View>
          </View>
          <Text style={{ color: "#8A94A6", fontSize: 11, fontWeight: "700", textTransform: "uppercase", marginBottom: 4 }}>{{ca:"Descripció i ritme",es:"Descripción y ritmo",en:"Description & pace",fr:"Description et rythme",de:"Beschreibung & Tempo"}[idioma] || "Description"}</Text>
          <TextInput style={[styles.searchInput, { minHeight: 65, textAlignVertical: "top" }]} multiline placeholder={{ca:"Descripció, ritme...",es:"Descripción, ritmo...",en:"Description, pace...",fr:"Description, rythme...",de:"Beschreibung, Tempo..."}[idioma] || "Description..."} placeholderTextColor="#666" value={descripcioSortida} onChangeText={setDescripcioSortida} />
          <View style={[styles.actionsRow, { borderTopWidth: 0 }]}>
            {["moto", "cotxe"].map((v) => (
              <TouchableOpacity key={v} style={[styles.secondaryBtn, tipusVehicle === v && { borderColor: "#00E676" }]} onPress={() => setTipusVehicle(v)}>
                <FontAwesome5 name={v === "cotxe" ? "car" : "motorcycle"} size={16} color="#00E676" />
                <Text style={styles.secondaryBtnText}>{v === "cotxe" ? t.cars : t.motorcycles}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10, marginBottom: 10 }}>
            {[5, 10, 20, 50].map((lim) => (
              <TouchableOpacity key={lim} style={[styles.secondaryBtn, { flex: 1 }, limitAssistents === lim && { borderColor: "#00E676" }]} onPress={() => setLimitAssistents(lim)}>
                <Text style={[styles.secondaryBtnText, limitAssistents === lim && { color: "#00E676" }]}>{lim} pax</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={[styles.secondaryBtn, { borderColor: meetupPosterMedia ? "#00E676" : "#252C3A", marginBottom: 8 }]}
            onPress={async () => {
              const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
              const asset = res.assets?.[0];
              if (!res.canceled && asset?.uri) setMeetupPosterMedia({ uri: asset.uri, type: "image", mimeType: asset.mimeType || "image/jpeg" });
            }}
          >
            <Ionicons name="image-outline" size={18} color="#00E676" />
            <Text style={styles.secondaryBtnText}>{meetupPosterMedia ? (idioma === "es" ? "Cartel adjuntado ✓" : "Cartell adjuntat ✓") : (idioma === "es" ? "Añadir cartel / póster" : "Afegir cartell / pòster")}</Text>
          </TouchableOpacity>
          {meetupPosterMedia?.uri && (
            <View style={{ marginBottom: 10, borderRadius: 12, overflow: "hidden" }}>
              <Image source={{ uri: meetupPosterMedia.uri }} style={{ width: "100%", height: 180 }} resizeMode="cover" />
              <TouchableOpacity style={styles.removeBtn} onPress={() => setMeetupPosterMedia(null)}><Ionicons name="close-circle" size={24} color="#FF3B30" /></TouchableOpacity>
            </View>
          )}
          <TouchableOpacity style={[styles.secondaryBtn, { borderColor: meetupRouteData ? "#00E676" : "#252C3A", marginBottom: 8 }]} onPress={() => setPickingRideRoute((v) => !v)}>
            <Ionicons name="map-outline" size={18} color="#00E676" />
            <Text style={styles.secondaryBtnText}>{meetupRouteData ? meetupRouteData.name : (idioma === "es" ? "Adjuntar ruta de Mis rutas" : "Adjuntar ruta de Les meves rutes")}</Text>
          </TouchableOpacity>
          {pickingRideRoute && (savedRoutes.length === 0 ? <Text style={[styles.emptyText, { marginVertical: 6 }]}>{idioma === "es" ? "No tienes rutas guardadas todavía." : "Encara no tens rutes desades."}</Text> : savedRoutes.map((r) => (
            <TouchableOpacity key={r.id} style={styles.chatRow} onPress={() => { setMeetupRouteData({ name: r.name, coordinates: r.coordinates, distanceKm: r.summary?.distanceKm ?? 0, durationMin: r.summary?.durationMin ?? 0 }); setPickingRideRoute(false); }}>
              <Ionicons name="navigate" size={16} color="#00E676" />
              <Text style={[styles.cardAuthor, { flex: 1 }]}>{r.name}</Text>
            </TouchableOpacity>
          )))}
          <View style={[styles.chatRow, { marginTop: 6 }]}>
            <Text style={[styles.cardAuthor, { flex: 1 }]}>{t.approval}</Text>
            <Switch value={requereixAprovacio} onValueChange={setRequereixAprovacio} trackColor={{ false: "#333", true: "#00E676" }} />
          </View>
          <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} disabled={rideSaving} onPress={handleCrearQuedada}>
            <Text style={styles.primaryBtnText}>{t.createRide}</Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal><Modal
        animationType='slide'
        visible={pendingRouteShare?.mode === 'chat'}
        onRequestClose={onRouteShareHandled}
      >
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onRouteShareHandled}>
              <Ionicons name='close' size={28} color='#FFF' />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{t.chooseChat}</Text>
            <View style={{ width: 28 }} />
          </View>
          <FlatList
            data={chats}
            keyExtractor={(c) => c.id}
            ListEmptyComponent={<Text style={styles.emptyText}>{t.noChats}</Text>}
            renderItem={({ item: chat }) => (
              <TouchableOpacity
                style={styles.chatRow}
                onPress={async () => {
                  await sendOnlineChatMessage(
                    chat.id,
                    pendingRouteShare.messageText,
                    nomConductor,
                  );
                  onRouteShareHandled?.();
                  setActiveChat(chat);
                  setPestanyaActiva('xats');
                }}
              >
                <Text style={styles.cardAuthor}>{chat.name}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
      <Modal animationType='slide' visible={pendingRouteShare?.mode === 'chat'} onRequestClose={onRouteShareHandled}><View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={onRouteShareHandled}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.chooseChat}</Text><View style={{ width: 28 }} /></View><FlatList data={chats} keyExtractor={(c) => c.id} ListEmptyComponent={<Text style={styles.emptyText}>{t.noChats}</Text>} renderItem={({ item: chat }) => (<TouchableOpacity style={styles.chatRow} onPress={async () => { await sendOnlineChatMessage(chat.id, pendingRouteShare.messageText, nomConductor, { sharedRoute: pendingRouteShare.routeData }); onRouteShareHandled?.(); setActiveChat(chat); setPestanyaActiva('xats'); }}><Text style={styles.cardAuthor}>{chat.name}</Text></TouchableOpacity>)} /></View></Modal>
<Modal animationType='fade' transparent visible={pendingLapShare !== null} onRequestClose={onLapShareHandled}><View style={styles.backdrop}><TouchableOpacity style={{ flex: 1 }} onPress={onLapShareHandled} /><View style={styles.bottomSheet}><TouchableOpacity style={styles.sheetOption} onPress={() => { if (!pendingLapShare) return; setCircuitLapAdjuntat(pendingLapShare); setPestanyaActiva('mur'); setModalPostVisible(true); onLapShareHandled?.(); }}><Ionicons name='newspaper-outline' size={20} color='#00E676' /><Text style={styles.cardAuthor}>{t.shareLapToWall}</Text></TouchableOpacity><TouchableOpacity style={styles.sheetOption} onPress={() => { setPendingLapChatShare(pendingLapShare); onLapShareHandled?.(); }}><Ionicons name='chatbubbles-outline' size={20} color='#00E676' /><Text style={styles.cardAuthor}>{t.shareLapToChat}</Text></TouchableOpacity></View></View></Modal>
      {chatRowMenuTarget !== null && (
        <View style={[styles.backdrop, { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999 }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setChatRowMenuTarget(null)} />
          <View style={styles.bottomSheet}>
            <Text style={[styles.cardAuthor, { marginBottom: 10, textAlign: "center" }]}>{chatRowMenuTarget?.name}</Text>
            <TouchableOpacity style={styles.sheetOption} onPress={() => { const c = chatRowMenuTarget; setChatRowMenuTarget(null); if (c) { setActiveChat(c); setGroupInfoModalOpen(true); } }}>
              <Ionicons name="people-outline" size={20} color="#00E676" />
              <Text style={styles.cardAuthor}>{idioma === "es" ? "Gestionar miembros / info" : "Gestionar membres / info"}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => { const c = chatRowMenuTarget; setChatRowMenuTarget(null); if (c) leaveOnlineChat(c.id); }}>
              <Ionicons name="exit-outline" size={20} color="#FFB300" />
              <Text style={[styles.cardAuthor, { color: "#FFB300" }]}>{idioma === "es" ? "Salir del chat" : "Sortir del xat"}</Text>
            </TouchableOpacity>
            {(!chatRowMenuTarget?.isGroup || !chatRowMenuTarget?.adminId || chatRowMenuTarget?.adminId === currentUser?.uid) && (
              <TouchableOpacity style={[styles.sheetOption, { borderBottomWidth: 0 }]} onPress={() => { const c = chatRowMenuTarget; setChatRowMenuTarget(null); if (c) deleteOnlineChat(c.id); }}>
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                <Text style={[styles.cardAuthor, { color: "#FF3B30" }]}>{idioma === "es" ? "Eliminar chat" : "Esborrar xat"}</Text>
              </TouchableOpacity>
            )}
          </View>

    </View>
      )}
      {Boolean(meetupDeleteTarget) && (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#151921", borderRadius: 16, padding: 20, borderWidth: 1.5, borderColor: "#00E676" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <Ionicons name="alert-circle-outline" size={24} color="#00E676" />
              <Text style={{ color: "#FFFFFF", fontSize: 17, fontWeight: "800", flex: 1 }}>
                {idioma === "es" ? "Eliminar salida" : "Eliminar sortida"}
              </Text>
            </View>
            <Text style={{ color: "#E0E6ED", fontSize: 14, lineHeight: 20, marginBottom: 18 }}>
              {idioma === "es"
                ? `¿Qué quieres hacer con el chat del grupo de "${meetupDeleteTarget?.zona || ""}"?`
                : `Què vols fer amb el xat del grup de "${meetupDeleteTarget?.zona || ""}"?`}
            </Text>
            <View style={{ gap: 10 }}>
              <TouchableOpacity
                style={{ minHeight: 46, borderRadius: 12, backgroundColor: "#0B0D10", borderWidth: 1.5, borderColor: "#00E676", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 }}
                onPress={async () => {
                  const target = meetupDeleteTarget;
                  setMeetupDeleteTarget(null);
                  if (target?.id) await deleteOnlineMeetup(target.id).catch(() => {});
                }}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 14 }}>
                  {idioma === "es" ? "Eliminar salida y mantener chat" : "Eliminar sortida i mantenir xat"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ minHeight: 46, borderRadius: 12, backgroundColor: "#0B0D10", borderWidth: 1.5, borderColor: "#00E676", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 }}
                onPress={async () => {
                  const target = meetupDeleteTarget;
                  setMeetupDeleteTarget(null);
                  if (target?.id) {
                    await deleteOnlineMeetup(target.id).catch(() => {});
                    await deleteOnlineChat(`meetup_${target.id}`).catch(() => {});
                  }
                }}
              >
                <Text style={{ color: "#00E676", fontWeight: "800", fontSize: 14 }}>
                  {idioma === "es" ? "Eliminar salida y también el chat" : "Eliminar sortida i també el xat"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ minHeight: 46, borderRadius: 12, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", alignItems: "center", justifyContent: "center" }}
                onPress={() => setMeetupDeleteTarget(null)}
              >
                <Text style={{ color: "#8A94A6", fontWeight: "700", fontSize: 14 }}>{t.cancel}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
</View>
  );
}

const styles = StyleSheet.create({
contenidorSocial: { flex: 1, backgroundColor: "#0B0D10" },
tabsWrapper: { flexDirection: "row", backgroundColor: "#151921", borderRadius: 12, padding: 4, marginHorizontal: 12, marginTop: 8, marginBottom: 12, borderWidth: 1, borderColor: "#252C3A", gap: 4 },
tabItem: { flex: 1, height: 64, flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 10, paddingHorizontal: 4, gap: 4 },
tabItemActive: { backgroundColor: "#1E2631", borderWidth: 1, borderColor: "#00E676" },
tabText: { flexShrink: 1, color: "#B0BEC5", fontSize: 13, fontWeight: "700" },
tabTextActive: { color: "#FFFFFF", fontWeight: "700" },
primaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676", borderRadius: 12, minHeight: 46, paddingHorizontal: 14, marginBottom: 12, gap: 8 },
primaryBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "bold", letterSpacing: 0.4 },
secondaryBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#151921", borderRadius: 10, minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderColor: "#252C3A", gap: 6 },
secondaryBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
searchInput: { backgroundColor: "#151921", color: "#FFFFFF", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12, fontSize: 15, borderWidth: 1, borderColor: "#252C3A" },
card: { backgroundColor: "#0B0D10", paddingTop: 10, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: "#2D3748", marginBottom: 6 },
cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
cardAuthor: { color: "#FFFFFF", fontWeight: "bold", fontSize: 15 },
cardSub: { color: "#8A94A6", fontSize: 12, marginTop: 2 },
cardBody: { color: "#E5E5EA", fontSize: 14, lineHeight: 20, marginBottom: 10 },
rideTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "bold", marginBottom: 6 },
tagRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
tagText: { color: "#00E676", fontSize: 12, fontWeight: "bold" },
actionsRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#252C3A" },
actionPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "transparent", paddingVertical: 6, paddingHorizontal: 8, borderRadius: 12 },
actionPillText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
commentsBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#252C3A" },
commentItem: { backgroundColor: "#0B0D10", borderRadius: 8, padding: 8, marginBottom: 6 },
commentAuthor: { color: "#00E676", fontSize: 12, fontWeight: "bold", marginBottom: 2 },
commentText: { color: "#E5E5EA", fontSize: 13 },
inputRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, marginBottom: 8 },
chatInput: { flex: 1, backgroundColor: "#151921", color: "#FFFFFF", fontSize: 15, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, minHeight: 44, borderWidth: 1, borderColor: "#252C3A" },
sendBtn: { width: 44, height: 44, borderRadius: 10, backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676", alignItems: "center", justifyContent: "center" },
chatRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#151921", padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: "#252C3A", gap: 10 },
avatarCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#1E2631", alignItems: "center", justifyContent: "center" },
iconPill: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#1E2430", alignItems: "center", justifyContent: "center" },
chatHeader: { flexDirection: "row", alignItems: "center", paddingBottom: 8, marginBottom: 8, borderBottomWidth: 1, borderBottomColor: "#252C3A" },
chatHeaderTitle: { flex: 1, color: "#FFFFFF", fontSize: 16, fontWeight: "bold", textAlign: "center" },
msgBubble: { backgroundColor: "#151921", padding: 10, borderRadius: 10, marginBottom: 8, maxWidth: "85%", alignSelf: "flex-start", borderWidth: 1, borderColor: "#252C3A" },
msgBubbleMine: { alignSelf: "flex-end", backgroundColor: "#10241B", borderColor: "#00E676" },
forwardedBox: { borderLeftWidth: 2, borderLeftColor: "#00E676", paddingLeft: 8, marginTop: 4 },
codeCard: { backgroundColor: "#151921", borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: "#00E676", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
codeValue: { color: "#00E676", fontSize: 18, fontWeight: "bold", letterSpacing: 2 },
emptyText: { color: "#8A94A6", fontSize: 13, textAlign: "center", marginTop: 28 },
modalScreen: { flex: 1, backgroundColor: "#0B0D10", padding: 18, paddingTop: Platform.OS === "ios" ? 54 : 24 },
modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
modalTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "bold" },
charCount: { color: "#8A94A6", fontSize: 11, textAlign: "right", marginBottom: 12 },
removeBtn: { position: "absolute", top: 6, right: 6, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 20, padding: 4 },
backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
bottomSheet: { backgroundColor: "#151921", borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, borderTopWidth: 1, borderColor: "#252C3A" },
sheetOption: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#252C3A" },
circuitLapSummary: { flexDirection: "row", alignItems: "center", backgroundColor: "#0B0D10", borderRadius: 8, borderWidth: 1, borderColor: "#252C3A", padding: 10, marginVertical: 6 },
circuitLapSummaryDetails: { flex: 1, marginHorizontal: 8 },
circuitLapSummaryTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "bold" },
circuitLapSummaryMeta: { color: "#8A94A6", fontSize: 11, marginTop: 2 },
circuitLapSummaryTime: { color: "#00E676", fontSize: 15, fontWeight: "bold" },
wallMedia: { width: "100%", backgroundColor: "#0B0D10", borderRadius: 8 },
wallPreviewSize: { height: 180 },
wallPostMedia: { height: 340, borderRadius: 0 },
wallVideoButton: { alignItems: "center", justifyContent: "center", backgroundColor: "#0B0D10", borderRadius: 8, borderWidth: 1, borderColor: "#252C3A" },
wallVideoButtonText: { color: "#8A94A6", marginTop: 4, fontSize: 13, fontWeight: "bold" },
});
