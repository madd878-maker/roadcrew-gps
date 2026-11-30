import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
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
  approveMeetupRequest,
  createComment,
  createOnlineMeetup,
  deleteOnlineMeetup,
  createWallPost,
  deleteOnlineChat,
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
      <Modal animationType="slide" visible={chatDocModalOpen} onRequestClose={() => setChatDocModalOpen(false)}>
        <View style={styles.modalScreen}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setChatDocModalOpen(false)}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
            <Text style={styles.modalTitle}>{idioma === "es" ? "Compartir documento" : "Compartir document"}</Text>
            <View style={{ width: 28 }} />
          </View>
          <TextInput style={styles.searchInput} placeholder={idioma === "es" ? "Nombre del documento o ruta GPX..." : "Nom del document o ruta GPX..."} placeholderTextColor="#666" value={docTitleInput} onChangeText={setDocTitleInput} />
          <TextInput style={styles.searchInput} placeholder="https://... (opcional)" placeholderTextColor="#666" autoCapitalize="none" value={docUrlInput} onChangeText={setDocUrlInput} />
          <TouchableOpacity style={styles.primaryBtn} onPress={enviarDocumentXat}>
            <Text style={styles.primaryBtnText}>{idioma === "es" ? "ENVIAR AL CHAT" : "ENVIAR AL XAT"}</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal animationType="slide" visible={groupInfoModalOpen} onRequestClose={() => setGroupInfoModalOpen(false)}>
        <ScrollView style={styles.modalScreen} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setGroupInfoModalOpen(false)}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
            <Text style={styles.modalTitle}>{currentChatObj?.isGroup ? (idioma === "es" ? "Gestión del grupo" : "Gestió del grup") : (idioma === "es" ? "Opciones del chat" : "Opcions del xat")}</Text>
            <View style={{ width: 28 }} />
          </View>
          {currentChatObj?.isGroup && (
            <>
              <Text style={[styles.cardSub, { color: "#00E676", fontWeight: "700", marginBottom: 8 }]}>
                {idioma === "es" ? "MIEMBROS ACTUALES" : "MEMBRES ACTUALS"} ({(currentChatObj.memberIds || []).length})
              </Text>
              {(currentChatObj.memberIds || []).map((uid) => {
                const isMe = uid === currentUser?.uid;
                const uObj = isMe ? { name: nomConductor, vehicle: nomVehicle } : allUsers.find((u) => u.uid === uid) || { name: uid.slice(0, 8) };
                const memberIsAdmin = currentChatObj.adminId === uid || (!currentChatObj.adminId && isMe);
                return (
                  <View key={`gm-${uid}`} style={styles.chatRow}>
                    <RiderAvatar uri={isMe ? avatarUrl : uObj.photoURL} size={38} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardAuthor}>{uObj.name} {isMe ? (idioma === "es" ? "(Tú)" : "(Tu)") : ""}</Text>
                      {memberIsAdmin && <Text style={{ color: "#00E676", fontSize: 11, fontWeight: "700" }}>★ ADMIN</Text>}
                    </View>
                    {isChatAdmin && !isMe && (
                      <View style={{ flexDirection: "row", gap: 6 }}>
                        <TouchableOpacity style={[styles.iconPill, { borderColor: "#00E676", borderWidth: 1 }]} onPress={() => promoteGroupAdmin(currentChatObj.id, uid)}>
                          <Ionicons name="shield-checkmark-outline" size={18} color="#00E676" />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.iconPill, { borderColor: "#FF3B30", borderWidth: 1 }]} onPress={() => removeGroupMember(currentChatObj.id, uid)}>
                          <Ionicons name="person-remove-outline" size={18} color="#FF3B30" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}

              <Text style={[styles.cardSub, { color: "#00E676", fontWeight: "700", marginTop: 14, marginBottom: 8 }]}>
                {idioma === "es" ? "AÑADIR MIEMBROS AL GRUPO" : "AFEGIR MEMBRES AL GRUP"}
              </Text>
              {allUsers.filter((u) => !(currentChatObj.memberIds || []).includes(u.uid)).length === 0 ? (
                <Text style={styles.emptyText}>{idioma === "es" ? "No hay más pilotos disponibles para añadir." : "No hi ha més pilots disponibles per afegir."}</Text>
              ) : (
                allUsers
                  .filter((u) => !(currentChatObj.memberIds || []).includes(u.uid))
                  .map((u) => (
                    <TouchableOpacity key={`addm-${u.uid}`} style={styles.chatRow} onPress={() => addGroupMembers(currentChatObj.id, [u.uid])}>
                      <Ionicons name="add-circle-outline" size={22} color="#00E676" />
                      <Text style={[styles.cardAuthor, { flex: 1 }]}>{u.name}</Text>
                      <Text style={{ color: "#00E676", fontSize: 12, fontWeight: "700" }}>{idioma === "es" ? "Añadir" : "Afegir"}</Text>
                    </TouchableOpacity>
                  ))
              )}
            </>
          )}

          <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 20, borderColor: "#FFB300" }]} onPress={handleSortirXat}>
            <Ionicons name="exit-outline" size={18} color="#FFB300" />
            <Text style={[styles.secondaryBtnText, { color: "#FFB300" }]}>{idioma === "es" ? "Salir del chat" : "Sortir del xat"}</Text>
          </TouchableOpacity>
          {(!currentChatObj?.isGroup || isChatAdmin) && (
            <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10, borderColor: "#FF3B30" }]} onPress={handleEsborrarXat}>
              <Ionicons name="trash-outline" size={18} color="#FF3B30" />
              <Text style={[styles.secondaryBtnText, { color: "#FF3B30" }]}>{idioma === "es" ? "Eliminar chat" : "Esborrar xat"}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </Modal>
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

function WallMedia({ media, labels, preview = false }) {
  const [playing, setPlaying] = useState(false);
  if (media.type === 'image') {
    return (
      <Image
        source={{ uri: media.uri }}
        style={[styles.wallMedia, preview ? styles.wallPreviewSize : styles.wallPostMedia]}
        resizeMode="cover"
        onError={() => Alert.alert(labels.mediaError)}
      />
    );
  }
  if (playing) return <WallVideo uri={media.uri} errorMessage={labels.mediaError} preview={preview} />;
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
  const [pestanyaActiva, setPestanyaActiva] = useState('mur');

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
  const [mostrarCircuits, setMostrarCircuits] = useState(false);
  const [circuitAdjuntat, setCircuitAdjuntat] = useState(null);
  const [mostrarTempsCircuit, setMostrarTempsCircuit] = useState(false);
  const [circuitLapAdjuntat, setCircuitLapAdjuntat] = useState(null);
  const [postMenuId, setPostMenuId] = useState(null);
  const [postToForward, setPostToForward] = useState(null);
  const [pendingLapChatShare, setPendingLapChatShare] = useState(null);

  // --- ESTAT AMICS & USUARIS ---
  const [allUsers, setAllUsers] = useState([]);
  const [myFriends, setMyFriends] = useState([]);
  const [friendSearch, setFriendSearch] = useState('');

  // --- ESTAT QUEDADES ---
  const [quedades, setQuedades] = useState([]);
  const [rideSearch, setRideSearch] = useState('');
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

  // --- ESTAT XATS ---
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [nouMissatge, setNouMissatge] = useState('');
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  useEffect(() => {
    if (!pendingRouteShare) return;
    if (pendingRouteShare.mode === 'chat') setPestanyaActiva('xats');
    else if (pendingRouteShare.mode === 'meetup') {
      setPestanyaActiva('rutes'); setZona(pendingRouteShare.summaryTitle || '');
      setLlocSortida(pendingRouteShare.startLabel || ''); setMeetupRouteData(pendingRouteShare.routeData || null); setRideModalVisible(true); onRouteShareHandled?.();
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
        setPostsDelMur(items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
        setWallStatus('ready');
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
      if (active) setAllUsers(items.filter((u) => u.uid !== currentUser.uid));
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
    subscribeCollection(['chats', activeChat.id, 'messages'], (items) => {
      if (active) setChatMessages(items.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)));
    }).then((stop) => { if (active) unsub = stop; else stop(); });
    return () => { active = false; unsub?.(); };
  }, [activeChat?.id]);

  // --- ACCIONS MUR ---
  const seleccionarMultimedia = async (source) => {
    try {
      if (source === 'camera' && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(t.createTitle, t.cameraDenied);
          return;
        }
      }
      const options = { mediaTypes: ['images', 'videos'], quality: 0.8 };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (asset?.uri && ['image', 'video'].includes(asset.type)) {
        setMultimediaAdjuntat({ uri: asset.uri, type: asset.type, mimeType: asset.mimeType });
      }
    } catch {
      Alert.alert(t.createTitle, t.mediaError);
    }
  };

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
        multimedia: multimediaAdjuntat,
      });
      Vibration.vibrate(50);
      setNouPostText('');
      setCircuitAdjuntat(null);
      setCircuitLapAdjuntat(null);
      setMultimediaAdjuntat(null);
      setMostrarCircuits(false);
      setMostrarTempsCircuit(false);
      setModalPostVisible(false);
    } catch (error) {
      Alert.alert(t.error, error?.message ?? String(error));
    } finally {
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
  const [wallFilter, setWallFilter] = useState('friends');
  const [contactMatches, setContactMatches] = useState([]);
  const [inviteContacts, setInviteContacts] = useState([]);
  const [contactsScanned, setContactsScanned] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [myPhoneInput, setMyPhoneInput] = useState('');
  const [friendFeedback, setFriendFeedback] = useState('');

  const friendIds = useMemo(() => new Set(myFriends.map((f) => f.uid)), [myFriends]);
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
        await addOnlineFriend(pilot, { name: nomConductor, vehicle: nomVehicle });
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
      }).catch(() => {});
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
      const options = { mediaTypes: ["images", "videos"], quality: 0.75 };
      const res = source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const asset = res.assets[0];
      setChatUploading(true);
      const url = await uploadChatAttachment(activeChat.id, asset.uri, asset.type || "image", asset.mimeType || "");
      await sendOnlineChatMessage(activeChat.id, "", nomConductor, {
        media: { url, type: asset.type === "video" ? "video" : "image" },
      });
    } catch (e) {
      Alert.alert(t.xats, e?.message || "Error enviant arxiu");
    } finally {
      setChatUploading(false);
    }
  };

  const enviarDocumentXat = async () => {
    if (!activeChat?.id || !docTitleInput.trim()) return;
    const title = docTitleInput.trim();
    const url = docUrlInput.trim();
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
    .filter((post) => wallFilter === 'all' || post.authorId === currentUser?.uid || friendIds.has(post.authorId))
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
    const s = rideSearch.trim().toLowerCase();
    return !s || q.zona?.toLowerCase().includes(s) || q.llocSortida?.toLowerCase().includes(s);
  });

  return (
    <View style={styles.contenidorSocial}>
      {pestanyaActiva !== 'mur' && !(pestanyaActiva === 'xats' && activeChat) && (
      <View style={[styles.tabsWrapper, isLandscape && { paddingVertical: 4, marginBottom: 4 }]}>
        {[
          { key: 'mur', label: t.mur, icon: 'newspaper-outline', activeIcon: 'newspaper' },
          { key: 'xats', label: t.xats, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
          { key: 'rutes', label: t.quedades, icon: 'flag-outline', activeIcon: 'flag' },
          { key: 'amics', label: t.amics, icon: 'people-outline', activeIcon: 'people' },
        ].map((tab) => {
          const isActive = pestanyaActiva === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isLandscape && { flexDirection: 'row', gap: 6, paddingVertical: 6 }, isActive && styles.tabItemActive]}
              onPress={() => {
                setPestanyaActiva(tab.key);
                if (tab.key === 'xats') setActiveChat(null);
              }}
            >
              <Ionicons name={isActive ? tab.activeIcon : tab.icon} size={16} color={isActive ? '#00E676' : '#8E8E93'} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      )}
      <View style={{ flex: 1, paddingHorizontal: 12 }}>
        {/* 1. PESTANYA MUR */}
        {pestanyaActiva === 'mur' && (
          <View style={{ flex: 1 }}>
            <FlatList
              ListHeaderComponent={
                <View style={{ paddingBottom: 6, marginHorizontal: -12, paddingHorizontal: 12 }}>
                  <View style={[styles.tabsWrapper, isLandscape && { paddingVertical: 4, marginBottom: 6 }]}>
                    {[
                      { key: 'mur', label: t.mur, icon: 'newspaper-outline', activeIcon: 'newspaper' },
                      { key: 'xats', label: t.xats, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
                      { key: 'rutes', label: t.quedades, icon: 'flag-outline', activeIcon: 'flag' },
                      { key: 'amics', label: t.amics, icon: 'people-outline', activeIcon: 'people' },
                    ].map((tab) => {
                      const isActive = pestanyaActiva === tab.key;
                      return (
                        <TouchableOpacity
                          key={tab.key}
                          style={[styles.tabItem, isLandscape && { flexDirection: 'row', gap: 6, paddingVertical: 6 }, isActive && styles.tabItemActive]}
                          onPress={() => {
                            setPestanyaActiva(tab.key);
                            if (tab.key === 'xats') setActiveChat(null);
                          }}
                        >
                          <Ionicons name={isActive ? tab.activeIcon : tab.icon} size={16} color={isActive ? '#00E676' : '#8E8E93'} />
                          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.tabText, isActive && styles.tabTextActive]}>
                            {tab.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                    {['friends', 'all'].map((k) => (
                      <TouchableOpacity key={k} style={[styles.secondaryBtn, { flex: 1, paddingVertical: isLandscape ? 7 : 10, borderColor: wallFilter === k ? '#00E676' : '#252C3A' }]} onPress={() => setWallFilter(k)}>
                        <Text style={[styles.secondaryBtnText, { color: wallFilter === k ? '#00E676' : '#B0BEC5' }]}>
                          {k === 'friends' ? (idioma === 'es' ? `Amigos y yo (${myFriends.length})` : `Amics i jo (${myFriends.length})`) : (idioma === 'es' ? 'Todos' : 'Tots')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity style={[styles.primaryBtn, isLandscape && { paddingVertical: 8, marginBottom: 6 }]} onPress={() => setModalPostVisible(true)}>
                    <Ionicons name="create-outline" size={20} color="#00E676" />
                    <Text style={styles.primaryBtnText}>{t.newPost}</Text>
                  </TouchableOpacity>
                </View>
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
                <View style={styles.card}>
                  <View style={[styles.cardHeader, { gap: 10 }]}>
                    <RiderAvatar uri={post.authorId === currentUser?.uid ? (avatarUrl || post.authorPhotoURL) : (allUsers.find((u) => u.uid === post.authorId)?.photoURL || post.authorPhotoURL)} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardAuthor}>{post.usuari}</Text>
                      <Text style={styles.cardSub}>{post.moto} · {post.data}</Text>
                    </View>
                    <TouchableOpacity style={{ padding: 6 }} onPress={() => setPostMenuId(post.id)}>
                      <Ionicons name="ellipsis-vertical" size={18} color="#00E676" />
                    </TouchableOpacity>
                  </View>

                  {!!post.text && <Text style={styles.cardBody}>{post.text}</Text>}
                  {Array.isArray(post.multimediaList) && post.multimediaList.length > 1 ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }} contentContainerStyle={{ gap: 8 }}>
                      {post.multimediaList.map((mItem, idx) => (
                        <View key={`wm-${post.id}-${idx}`} style={{ width: 250 }}>
                          <WallMedia media={mItem} labels={t} />
                        </View>
                      ))}
                    </ScrollView>
                  ) : (
                    post.multimedia && <WallMedia media={post.multimedia} labels={t} />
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
                  {post.sharedRoute && (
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
                    if (!linkedRide) return null;
                    const isJoined = (linkedRide.attendees ?? []).some((a) => a.uid === currentUser?.uid);
                    const isPending = (linkedRide.pendingRequests ?? []).some((p) => p.uid === currentUser?.uid);
                    return (
                      <TouchableOpacity
                        style={{ marginTop: 8, backgroundColor: isJoined ? '#1E3A2B' : '#00E676', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                        disabled={isPending}
                        onPress={() => handleApuntarseQuedada(linkedRide)}
                      >
                        <Ionicons name={isJoined ? "chatbubbles" : "flag"} size={16} color={isJoined ? "#00E676" : "#0B0D10"} />
                        <Text style={{ color: isJoined ? '#FFFFFF' : '#0B0D10', fontWeight: '800', fontSize: 12 }}>
                          {isJoined ? t.openRideChat : isPending ? (idioma === 'es' ? 'SOLICITUD PENDIENTE' : 'SOL·LICITUD PENDENT') : linkedRide.requereixAprovacio ? t.requestRide : t.joinRide}
                        </Text>
                      </TouchableOpacity>
                    );
                  })()}

                  <View style={styles.actionsRow}>
                    <TouchableOpacity style={styles.actionPill} onPress={() => setWallLike(post.id, !post.meAgrada)}>
                      <Ionicons name={post.meAgrada ? 'heart' : 'heart-outline'} size={18} color={post.meAgrada ? '#FF3333' : '#00E676'} />
                      <Text style={styles.actionPillText}>{post.likes}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionPill}
                      onPress={() => {
                        setWallComments(null);
                        setPostCommentsOpenId((prev) => (prev === post.id ? null : post.id));
                      }}
                    >
                      <Ionicons name="chatbubble-outline" size={18} color="#00E676" />
                      <Text style={styles.actionPillText}>{t.comments}</Text>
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
                      <TouchableOpacity style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }} onPress={() => setActiveChat(chat)}>
                        <RiderAvatar
                          isGroup={Boolean(chat.isGroup)}
                          uri={!chat.isGroup ? allUsers.find((u) => Array.isArray(chat.memberIds) && chat.memberIds.includes(u.uid))?.photoURL : ''}
                          size={40}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.cardAuthor}>{chat.name}</Text>
                          <Text numberOfLines={1} style={styles.cardSub}>{chat.lastMessage || t.emptyChat}</Text>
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
              <View style={[styles.modalScreen, { paddingTop: Platform.OS === "ios" ? 50 : 18, paddingHorizontal: 14, paddingBottom: 12 }]}>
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
                  <TouchableOpacity onPress={() => { setActiveChat(null); setChatAttachMenuOpen(false); }} style={{ padding: 6 }}>
                    <Ionicons name="close" size={24} color="#FFF" />
                  </TouchableOpacity>
                </View>
                <FlatList
                  style={{ flex: 1 }}
                  data={chatMessages}
                  keyExtractor={(m) => m.id}
                  ListEmptyComponent={<Text style={styles.emptyText}>{t.emptyChat}</Text>}
                  renderItem={({ item: msg }) => {
                    const isMe = msg.senderId === currentUser?.uid;
                    const senderPhoto = isMe ? avatarUrl : allUsers.find((u) => u.uid === msg.senderId)?.photoURL;
                    return (
                      <View style={{ flexDirection: isMe ? "row-reverse" : "row", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
                        <RiderAvatar uri={senderPhoto} size={28} />
                        <View style={[styles.msgBubble, isMe && styles.msgBubbleMine, { marginBottom: 0 }]}>
                          <Text style={styles.commentAuthor}>{msg.usuari}</Text>
                          {!!msg.text && <Text style={styles.cardBody}>{msg.text}</Text>}
                          {msg.media && <WallMedia media={msg.media} labels={t} />}
                          {msg.audio && <ChatAudioBubble audio={msg.audio} />}
                          {msg.document && (
                          <TouchableOpacity
                            style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#0B0D10", borderWidth: 1, borderColor: "#252C3A", borderRadius: 8, padding: 8 }}
                            onPress={() => msg.document.url && Linking.openURL(msg.document.url).catch(() => {})}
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
                        </View>
                      </View>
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
              </View>
            </Modal>
          </View>
        )}

        {/* 3. PESTANYA SORTIDES / QUEDADES */}
{pestanyaActiva === 'rutes' && (
          <View style={{ flex: 1 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setRideModalVisible(true)}><Ionicons name="add-circle-outline" size={20} color="#00E676" /><Text style={styles.primaryBtnText}>{t.organizeRide}</Text></TouchableOpacity>
            <TextInput style={styles.searchInput} placeholder={idioma === "es" ? "Buscar salidas..." : "Cercar sortides..."} placeholderTextColor="#8A94A6" value={rideSearch} onChangeText={setRideSearch} />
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
                  {!!q.descripcio && <Text style={[styles.cardBody, { marginTop: 6 }]}>{q.descripcio}</Text>}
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
<Modal animationType='slide' visible={modalPostVisible} onRequestClose={() => setModalPostVisible(false)}>{mostrarTempsCircuit ? (<View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => setMostrarTempsCircuit(false)}><Ionicons name='arrow-back' size={26} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.selectLap}</Text><View style={{ width: 26 }} /></View><FlatList data={availableCircuitLaps} keyExtractor={(lap) => lap.id} ListEmptyComponent={<Text style={styles.emptyText}>{t.noLapTimes}</Text>} renderItem={({ item: lap }) => (<TouchableOpacity style={styles.chatRow} onPress={() => { setCircuitLapAdjuntat(lap); setMostrarTempsCircuit(false); }}><Text style={[styles.cardAuthor, { flex: 1 }]}>{lap.circuitName}</Text><Text style={styles.circuitLapSummaryTime}>{formatCircuitLapTime(lap.timeMs)}</Text></TouchableOpacity>)} /></View>) : mostrarCircuits ? (<View style={styles.modalScreen}><View style={styles.modalHeader}><TouchableOpacity onPress={() => setMostrarCircuits(false)}><Ionicons name='arrow-back' size={26} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.selectCircuit}</Text><View style={{ width: 26 }} /></View><FlatList data={officialCircuits} keyExtractor={(c) => c.name} ListEmptyComponent={<Text style={styles.emptyText}>{t.noCircuits}</Text>} renderItem={({ item: c }) => (<TouchableOpacity style={styles.chatRow} onPress={() => { setCircuitAdjuntat(c); setMostrarCircuits(false); }}><Text style={styles.cardAuthor}>{c.name}</Text></TouchableOpacity>)} /></View>) : (<ScrollView style={styles.modalScreen} keyboardShouldPersistTaps='handled'><View style={styles.modalHeader}><TouchableOpacity onPress={() => setModalPostVisible(false)}><Ionicons name='close' size={28} color='#FFF' /></TouchableOpacity><Text style={styles.modalTitle}>{t.createTitle}</Text><View style={{ width: 28 }} /></View><TextInput style={[styles.searchInput, { minHeight: 110, textAlignVertical: 'top' }]} placeholder={t.placeholder} placeholderTextColor='#666' value={nouPostText} onChangeText={setNouPostText} multiline maxLength={MAX_POST_LENGTH} /><Text style={styles.charCount}>{MAX_POST_LENGTH - nouPostText.length} {t.remaining}</Text>{multimediaAdjuntat && (<View style={{ marginBottom: 14 }}><WallMedia media={multimediaAdjuntat} labels={t} preview /><TouchableOpacity style={styles.removeBtn} onPress={() => setMultimediaAdjuntat(null)}><Ionicons name='close-circle' size={26} color='#FF3B30' /></TouchableOpacity></View>)}<View style={[styles.actionsRow, { borderTopWidth: 0, marginBottom: 10 }]}><TouchableOpacity style={styles.secondaryBtn} onPress={() => seleccionarMultimedia('library')}><Ionicons name='images-outline' size={20} color='#00E676' /><Text style={styles.secondaryBtnText}>{t.addMedia}</Text></TouchableOpacity><TouchableOpacity style={styles.secondaryBtn} onPress={() => seleccionarMultimedia('camera')}><Ionicons name='camera-outline' size={20} color='#00E676' /><Text style={styles.secondaryBtnText}>{t.camera}</Text></TouchableOpacity></View><TouchableOpacity style={styles.secondaryBtn} onPress={() => setMostrarCircuits(true)}><Ionicons name='flag-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{circuitAdjuntat ? `${t.selectedCircuit}: ${circuitAdjuntat.name}` : t.attachCircuit}</Text></TouchableOpacity><TouchableOpacity style={[styles.secondaryBtn, { marginTop: 10 }]} onPress={() => setMostrarTempsCircuit(true)}><Ionicons name='timer-outline' size={18} color='#00E676' /><Text style={styles.secondaryBtnText}>{circuitLapAdjuntat ? `${t.sharedLap}: ${circuitLapAdjuntat.circuitName}` : t.attachLap}</Text></TouchableOpacity><TouchableOpacity style={[styles.primaryBtn, { marginTop: 20 }]} disabled={wallSaving} onPress={handleCrearPublicacio}><Text style={styles.primaryBtnText}>{t.publish}</Text></TouchableOpacity></ScrollView>)}</Modal>{postMenuId !== null && (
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
        <ScrollView style={styles.modalScreen} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setRideModalVisible(false)}><Ionicons name="close" size={28} color="#FFF" /></TouchableOpacity>
            <Text style={styles.modalTitle}>{t.organizeRide}</Text>
            <View style={{ width: 28 }} />
          </View>
          <TextInput style={styles.searchInput} placeholder={t.zonePlaceholder} placeholderTextColor="#666" value={zona} onChangeText={setZona} />
          <TextInput style={styles.searchInput} placeholder={t.meetingPlaceholder} placeholderTextColor="#666" value={llocSortida} onChangeText={setLlocSortida} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput style={[styles.searchInput, { flex: 1 }]} placeholder={idioma === "es" ? "Fecha (ej. Dom 14)" : "Data (ex. Dg 14)"} placeholderTextColor="#666" value={dataSortida} onChangeText={setDataSortida} />
            <TextInput style={[styles.searchInput, { flex: 1 }]} placeholder={t.timePlaceholder} placeholderTextColor="#666" value={hora} onChangeText={setHora} />
          </View>
          <TextInput style={[styles.searchInput, { minHeight: 65, textAlignVertical: "top" }]} multiline placeholder={idioma === "es" ? "Descripción, ritmo..." : "Descripció, ritme..."} placeholderTextColor="#666" value={descripcioSortida} onChangeText={setDescripcioSortida} />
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
          <TouchableOpacity style={[styles.secondaryBtn, { borderColor: meetupRouteData ? "#00E676" : "#252C3A", marginBottom: 8 }]} onPress={() => setPickingRideRoute((v) => !v)}>
            <Ionicons name="map-outline" size={18} color="#00E676" />
            <Text style={styles.secondaryBtnText}>{meetupRouteData ? meetupRouteData.name : (idioma === "es" ? "Adjuntar ruta de Mis rutas" : "Adjuntar ruta de Mis rutas")}</Text>
          </TouchableOpacity>
          {pickingRideRoute && savedRoutes.map((r) => (
            <TouchableOpacity key={r.id} style={styles.chatRow} onPress={() => { setMeetupRouteData({ name: r.name, coordinates: r.coordinates, distanceKm: r.summary?.distanceKm ?? 0, durationMin: r.summary?.durationMin ?? 0 }); setPickingRideRoute(false); }}>
              <Ionicons name="navigate" size={16} color="#00E676" />
              <Text style={[styles.cardAuthor, { flex: 1 }]}>{r.name}</Text>
            </TouchableOpacity>
          ))}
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
tabItem: { flex: 1, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: 8, paddingHorizontal: 4, gap: 5 },
tabItemActive: { backgroundColor: "#1E2631", borderWidth: 1, borderColor: "#00E676" },
tabText: { flexShrink: 1, color: "#8A94A6", fontSize: 12, fontWeight: "600" },
tabTextActive: { color: "#FFFFFF", fontWeight: "700" },
primaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#151921", borderWidth: 1.5, borderColor: "#00E676", borderRadius: 12, minHeight: 46, paddingHorizontal: 14, marginBottom: 12, gap: 8 },
primaryBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "bold", letterSpacing: 0.4 },
secondaryBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#151921", borderRadius: 10, minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderColor: "#252C3A", gap: 6 },
secondaryBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
searchInput: { backgroundColor: "#151921", color: "#FFFFFF", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12, fontSize: 15, borderWidth: 1, borderColor: "#252C3A" },
card: { backgroundColor: "#151921", padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#252C3A" },
cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
cardAuthor: { color: "#FFFFFF", fontWeight: "bold", fontSize: 15 },
cardSub: { color: "#8A94A6", fontSize: 12, marginTop: 2 },
cardBody: { color: "#E5E5EA", fontSize: 14, lineHeight: 20, marginBottom: 10 },
rideTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "bold", marginBottom: 6 },
tagRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
tagText: { color: "#00E676", fontSize: 12, fontWeight: "bold" },
actionsRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#252C3A" },
actionPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#1E2430", paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16 },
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
wallPostMedia: { height: 200, marginBottom: 8 },
wallVideoButton: { alignItems: "center", justifyContent: "center", backgroundColor: "#0B0D10", borderRadius: 8, borderWidth: 1, borderColor: "#252C3A" },
wallVideoButtonText: { color: "#8A94A6", marginTop: 4, fontSize: 13, fontWeight: "bold" },
});
