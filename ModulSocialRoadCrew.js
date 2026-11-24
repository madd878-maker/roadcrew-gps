import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, Platform, StyleSheet, TouchableOpacity, FlatList, TextInput, ScrollView, Alert, Vibration, Switch, Modal, Share } from 'react-native';
import * as Contacts from 'expo-contacts';
import { Contact, ContactField } from 'expo-contacts';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView } from 'expo-video';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { loadMeetups, saveMeetups } from './meetupStorage';
import { createComment, createWallPost, deleteWallPost, setWallLike, subscribeCollection } from './firestoreSocial';
import { ensureFirebaseUser } from './firebaseAuth';

const wallOnlineTexts = {
  ca: { notice: 'Mur públic: les publicacions són visibles per altres usuaris.', error: 'No s’ha pogut connectar o desar al mur.', saving: 'Publicant... Espera la confirmació.', loading: 'Carregant el mur...', retry: 'Torna-ho a provar' },
  es: { notice: 'Muro público: las publicaciones son visibles para otros usuarios.', error: 'No se pudo conectar o guardar en el muro.', saving: 'Publicando... Espera la confirmación.', loading: 'Cargando el muro...', retry: 'Reintentar' },
  en: { notice: 'Public wall: posts are visible to other users.', error: 'Could not connect to or save to the wall.', saving: 'Publishing... Waiting for confirmation.', loading: 'Loading wall...', retry: 'Try again' },
  fr: { notice: 'Mur public : les publications sont visibles par les autres utilisateurs.', error: 'Impossible de se connecter ou de publier.', saving: 'Publication en cours... Attente de confirmation.', loading: 'Chargement du mur...', retry: 'Réessayer' },
  de: { notice: 'Öffentliche Pinnwand: Beiträge sind für andere sichtbar.', error: 'Die Pinnwand konnte nicht verbunden oder gespeichert werden.', saving: 'Veröffentlichung läuft... Bitte auf Bestätigung warten.', loading: 'Pinnwand wird geladen...', retry: 'Erneut versuchen' },
};

const contactTexts = {
  ca: {
    friends: 'Amics',
    findFriendsSubtitle: "Troba contactes de la teva agenda. Les dades es processen només en aquest dispositiu i no s’envien a RoadCrew.",
    syncContacts: 'Llegir contactes',
    permissionDenied: 'Sense permís per accedir als contactes. Pots tornar-ho a provar des d’aquí.',
    contactsSearchPlaceholder: 'Cerca un contacte...',
    contactsLocalOnly: 'La cerca i les marques d’amistat són locals i temporals; no s’envia cap invitació.',
    noContacts: 'No s’han trobat contactes amb telèfon per a aquesta cerca.',
    contactFallback: 'Contacte',
    loadingContacts: 'Carregant contactes...',
    addFriend: 'Marcar com a amic',
    friendAdded: 'Amic local',
    openContactChat: 'Obrir xat amb',
    contactsError: 'No s’han pogut llegir els contactes.',
  },
  es: {
    friends: 'Amigos',
    findFriendsSubtitle: 'Busca contactos de tu agenda. Los datos se procesan solo en este dispositivo y no se envían a RoadCrew.',
    syncContacts: 'Leer contactos',
    permissionDenied: 'No hay permiso para acceder a los contactos. Puedes volver a intentarlo aquí.',
    contactsSearchPlaceholder: 'Buscar un contacto...',
    contactsLocalOnly: 'La búsqueda y las marcas de amistad son locales y temporales; no se envía ninguna invitación.',
    noContacts: 'No se encontraron contactos con teléfono para esta búsqueda.',
    contactFallback: 'Contacto',
    loadingContacts: 'Cargando contactos...',
    addFriend: 'Marcar como amigo',
    friendAdded: 'Amigo local',
    openContactChat: 'Abrir chat con',
    contactsError: 'No se pudieron leer los contactos.',
  },
  en: {
    friends: 'Friends',
    findFriendsSubtitle: 'Find contacts from your address book. Data is processed only on this device and is not sent to RoadCrew.',
    syncContacts: 'Read contacts',
    permissionDenied: 'Contacts access is not allowed. You can try again here.',
    contactsSearchPlaceholder: 'Search contacts...',
    contactsLocalOnly: 'Search and friend marks are local and temporary; no invitation is sent.',
    noContacts: 'No contacts with phone numbers match this search.',
    contactFallback: 'Contact',
    loadingContacts: 'Loading contacts...',
    addFriend: 'Mark as friend',
    friendAdded: 'Local friend',
    openContactChat: 'Open chat with',
    contactsError: 'Could not read contacts.',
  },
  fr: {
    friends: 'Amis',
    findFriendsSubtitle: 'Recherche les contacts de ton répertoire. Les données sont traitées uniquement sur cet appareil et ne sont pas envoyées à RoadCrew.',
    syncContacts: 'Lire les contacts',
    permissionDenied: 'L’accès aux contacts n’est pas autorisé. Tu peux réessayer ici.',
    contactsSearchPlaceholder: 'Rechercher un contact...',
    contactsLocalOnly: 'La recherche et les marques d’amitié sont locales et temporaires ; aucune invitation n’est envoyée.',
    noContacts: 'Aucun contact avec numéro de téléphone ne correspond à cette recherche.',
    contactFallback: 'Contact',
    loadingContacts: 'Chargement des contacts...',
    addFriend: 'Marquer comme ami',
    friendAdded: 'Ami local',
    openContactChat: 'Ouvrir le chat avec',
    contactsError: 'Impossible de lire les contacts.',
  },
  de: {
    friends: 'Freunde',
    findFriendsSubtitle: 'Finde Kontakte aus deinem Adressbuch. Die Daten werden nur auf diesem Gerät verarbeitet und nicht an RoadCrew gesendet.',
    syncContacts: 'Kontakte lesen',
    permissionDenied: 'Der Zugriff auf Kontakte ist nicht erlaubt. Du kannst es hier erneut versuchen.',
    contactsSearchPlaceholder: 'Kontakte suchen...',
    contactsLocalOnly: 'Suche und Freund-Markierungen sind lokal und vorübergehend; es wird keine Einladung gesendet.',
    noContacts: 'Keine Kontakte mit Telefonnummer entsprechen dieser Suche.',
    contactFallback: 'Kontakt',
    loadingContacts: 'Kontakte werden geladen...',
    addFriend: 'Als Freund markieren',
    friendAdded: 'Lokaler Freund',
    openContactChat: 'Chat öffnen mit',
    contactsError: 'Kontakte konnten nicht gelesen werden.',
  },
};

const wallTexts = {
  ca: {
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
    circuitSafety: 'Per seguretat viària, només es poden adjuntar circuits oficials, no trams de carretera. Els temps desats es poden compartir al mur o als xats locals.',
    close: 'Tancar',
    required: 'Afegeix text o una imatge o vídeo.',
    addMedia: 'Afegir foto o vídeo',
    camera: 'Càmera',
    cameraDenied: 'Cal permís de càmera. Activa’l a la configuració del dispositiu.',
    removeMedia: 'Treure fitxer',
    playVideo: 'Reproduir vídeo',
    mediaError: 'No s’ha pogut obrir el fitxer multimèdia.',
    now: 'Ara mateix',
    comments: 'Comentar',
    commentPlaceholder: 'Escriu un comentari...',
    sendComment: 'Enviar comentari',
    noComments: 'Encara no hi ha comentaris.',
    postOptions: 'Opcions de la publicació de',
    sharePost: 'Compartir',
    forwardPost: 'Reenviar a un xat',
    deletePost: 'Eliminar publicació',
    deletePostTitle: 'Eliminar publicació',
    deletePostConfirm: 'Vols eliminar aquesta publicació? Aquesta acció no es pot desfer.',
    cancel: 'Cancel·lar',
    chooseChat: 'Tria un xat per reenviar la publicació',
    shareError: 'No s’ha pogut obrir el menú per compartir.',
    forwardedPost: 'Publicació reenviada',
    notice: 'El mur és local i de demostració. Les publicacions no s’envien a altres usuaris i desapareixen en sortir de la secció social.',
  },
  es: {
    newPost: '¿QUÉ ESTÁ PASANDO EN LA CARRETERA?',
    createTitle: 'Nueva publicación',
    message: 'Texto de la publicación',
    placeholder: 'Estado del asfalto, controles, meteorología o simplemente gas...',
    publish: 'PUBLICAR EN EL MURO',
    remaining: 'caracteres restantes',
    attachCircuit: 'Adjuntar circuito oficial',
    attachLap: 'Adjuntar un tiempo de circuito',
    selectLap: 'Selecciona un tiempo de circuito',
    noLapTimes: 'Todavía no hay tiempos de circuito guardados.',
    sharedLap: 'Tiempo de circuito',
    shareLapToWall: 'Publicar en el muro',
    shareLapToChat: 'Enviar a un chat',
    removeLap: 'Quitar el tiempo',
    selectCircuit: 'Selecciona un circuito oficial',
    noCircuits: 'No hay circuitos oficiales disponibles.',
    back: 'Volver',
    removeCircuit: 'Quitar el circuito',
    attachedCircuit: 'Circuito oficial',
    selectedCircuit: 'Circuito adjuntado',
    circuitSafety: 'Por seguridad vial, solo se pueden adjuntar circuitos oficiales, no tramos de carretera. Los tiempos guardados se pueden compartir en el muro o en los chats locales.',
    close: 'Cerrar',
    required: 'Añade texto o una imagen o vídeo.',
    addMedia: 'Añadir foto o vídeo',
    camera: 'Cámara',
    cameraDenied: 'Se necesita permiso de cámara. Actívalo en los ajustes del dispositivo.',
    removeMedia: 'Quitar archivo',
    playVideo: 'Reproducir vídeo',
    mediaError: 'No se pudo abrir el archivo multimedia.',
    now: 'Ahora mismo',
    comments: 'Comentar',
    commentPlaceholder: 'Escribe un comentario...',
    sendComment: 'Enviar comentario',
    noComments: 'Todavía no hay comentarios.',
    postOptions: 'Opciones de la publicación de',
    sharePost: 'Compartir',
    forwardPost: 'Reenviar a un chat',
    deletePost: 'Eliminar publicación',
    deletePostTitle: 'Eliminar publicación',
    deletePostConfirm: '¿Quieres eliminar esta publicación? Esta acción no se puede deshacer.',
    cancel: 'Cancelar',
    chooseChat: 'Elige un chat para reenviar la publicación',
    shareError: 'No se pudo abrir el menú para compartir.',
    forwardedPost: 'Publicación reenviada',
    notice: 'El muro es local y de demostración. Las publicaciones no se envían a otros usuarios y desaparecen al salir de la sección social.',
  },
  en: {
    newPost: 'WHAT IS HAPPENING ON THE ROAD?',
    createTitle: 'New post',
    message: 'Post text',
    placeholder: 'Road conditions, checkpoints, weather or just your ride...',
    publish: 'POST TO THE WALL',
    remaining: 'characters remaining',
    attachCircuit: 'Attach official circuit',
    attachLap: 'Attach a lap time',
    selectLap: 'Select a lap time',
    noLapTimes: 'No lap times have been saved yet.',
    sharedLap: 'Lap time',
    shareLapToWall: 'Post to the wall',
    shareLapToChat: 'Send to a chat',
    removeLap: 'Remove time',
    selectCircuit: 'Select an official circuit',
    noCircuits: 'No official circuits are available.',
    back: 'Back',
    removeCircuit: 'Remove circuit',
    attachedCircuit: 'Official circuit',
    selectedCircuit: 'Attached circuit',
    circuitSafety: 'For road safety, only official circuits can be attached, not road segments. Saved lap times can be shared on the wall or in local chats.',
    close: 'Close',
    required: 'Add text or an image or video.',
    addMedia: 'Add photo or video',
    camera: 'Camera',
    cameraDenied: 'Camera permission is required. Enable it in device settings.',
    removeMedia: 'Remove file',
    playVideo: 'Play video',
    mediaError: 'Could not open the media file.',
    now: 'Just now',
    comments: 'Comment',
    commentPlaceholder: 'Write a comment...',
    sendComment: 'Send comment',
    noComments: 'No comments yet.',
    postOptions: 'Post options for',
    sharePost: 'Share',
    forwardPost: 'Forward to a chat',
    deletePost: 'Delete post',
    deletePostTitle: 'Delete post',
    deletePostConfirm: 'Delete this post? This action cannot be undone.',
    cancel: 'Cancel',
    chooseChat: 'Choose a chat to forward this post',
    shareError: 'Could not open the share menu.',
    forwardedPost: 'Forwarded post',
    notice: 'This wall is a local demo. Posts are not sent to other users and disappear when you leave the social section.',
  },
  fr: {
    newPost: 'QUE SE PASSE-T-IL SUR LA ROUTE ?',
    createTitle: 'Nouvelle publication',
    message: 'Texte de la publication',
    placeholder: 'État de la route, contrôles, météo ou simplement ta sortie...',
    publish: 'PUBLIER SUR LE MUR',
    remaining: 'caractères restants',
    attachCircuit: 'Ajouter un circuit officiel',
    attachLap: 'Ajouter un temps au tour',
    selectLap: 'Choisis un temps au tour',
    noLapTimes: 'Aucun temps au tour enregistré.',
    sharedLap: 'Temps au tour',
    shareLapToWall: 'Publier sur le mur',
    shareLapToChat: 'Envoyer dans un chat',
    removeLap: 'Retirer le temps',
    selectCircuit: 'Choisis un circuit officiel',
    noCircuits: 'Aucun circuit officiel disponible.',
    back: 'Retour',
    removeCircuit: 'Retirer le circuit',
    attachedCircuit: 'Circuit officiel',
    selectedCircuit: 'Circuit ajouté',
    circuitSafety: 'Pour la sécurité routière, seuls les circuits officiels peuvent être ajoutés, pas les tronçons routiers. Les temps enregistrés peuvent être partagés sur le mur ou dans les chats locaux.',
    close: 'Fermer',
    required: 'Ajoute du texte, une image ou une vidéo.',
    addMedia: 'Ajouter une photo ou vidéo',
    camera: 'Caméra',
    cameraDenied: 'L’accès à la caméra est nécessaire. Active-le dans les réglages de l’appareil.',
    removeMedia: 'Retirer le fichier',
    playVideo: 'Lire la vidéo',
    mediaError: 'Impossible d’ouvrir le fichier multimédia.',
    now: 'À l’instant',
    comments: 'Commenter',
    commentPlaceholder: 'Écris un commentaire...',
    sendComment: 'Envoyer le commentaire',
    noComments: 'Aucun commentaire pour le moment.',
    postOptions: 'Options de la publication de',
    sharePost: 'Partager',
    forwardPost: 'Transférer dans un chat',
    deletePost: 'Supprimer la publication',
    deletePostTitle: 'Supprimer la publication',
    deletePostConfirm: 'Supprimer cette publication ? Cette action est irréversible.',
    cancel: 'Annuler',
    chooseChat: 'Choisis un chat pour transférer la publication',
    shareError: 'Impossible d’ouvrir le menu de partage.',
    forwardedPost: 'Publication transférée',
    notice: 'Ce mur est une démonstration locale. Les publications ne sont pas envoyées aux autres utilisateurs et disparaissent en quittant la section sociale.',
  },
  de: {
    newPost: 'WAS IST AUF DER STRASSE LOS?',
    createTitle: 'Neuer Beitrag',
    message: 'Beitragstext',
    placeholder: 'Straßenzustand, Kontrollen, Wetter oder einfach deine Ausfahrt...',
    publish: 'AN DER PINNWAND VERÖFFENTLICHEN',
    remaining: 'Zeichen übrig',
    attachCircuit: 'Offizielle Rennstrecke hinzufügen',
    attachLap: 'Rundenzeit hinzufügen',
    selectLap: 'Rundenzeit auswählen',
    noLapTimes: 'Noch keine Rundenzeiten gespeichert.',
    sharedLap: 'Rundenzeit',
    shareLapToWall: 'An der Pinnwand posten',
    shareLapToChat: 'An einen Chat senden',
    removeLap: 'Zeit entfernen',
    selectCircuit: 'Offizielle Rennstrecke auswählen',
    noCircuits: 'Keine offiziellen Rennstrecken verfügbar.',
    back: 'Zurück',
    removeCircuit: 'Rennstrecke entfernen',
    attachedCircuit: 'Offizielle Rennstrecke',
    selectedCircuit: 'Hinzugefügte Rennstrecke',
    circuitSafety: 'Aus Gründen der Verkehrssicherheit können nur offizielle Rennstrecken und keine Straßenabschnitte hinzugefügt werden. Gespeicherte Rundenzeiten können an der Pinnwand oder in lokalen Chats geteilt werden.',
    close: 'Schließen',
    required: 'Füge Text, ein Bild oder Video hinzu.',
    addMedia: 'Foto oder Video hinzufügen',
    camera: 'Kamera',
    cameraDenied: 'Kamerazugriff erforderlich. Aktiviere ihn in den Geräteeinstellungen.',
    removeMedia: 'Datei entfernen',
    playVideo: 'Video abspielen',
    mediaError: 'Die Mediendatei konnte nicht geöffnet werden.',
    now: 'Gerade eben',
    comments: 'Kommentieren',
    commentPlaceholder: 'Kommentar schreiben...',
    sendComment: 'Kommentar senden',
    noComments: 'Noch keine Kommentare.',
    postOptions: 'Beitragsoptionen von',
    sharePost: 'Teilen',
    forwardPost: 'An einen Chat weiterleiten',
    deletePost: 'Beitrag löschen',
    deletePostTitle: 'Beitrag löschen',
    deletePostConfirm: 'Diesen Beitrag löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
    cancel: 'Abbrechen',
    chooseChat: 'Wähle einen Chat zum Weiterleiten des Beitrags',
    shareError: 'Das Teilen-Menü konnte nicht geöffnet werden.',
    forwardedPost: 'Weitergeleiteter Beitrag',
    notice: 'Diese Pinnwand ist eine lokale Demo. Beiträge werden nicht an andere Nutzer gesendet und verschwinden beim Verlassen des sozialen Bereichs.',
  },
};

const MAX_POST_LENGTH = 280;
let localIdSequence = 0;

function nextLocalId(prefix) {
  localIdSequence += 1;
  return `${prefix}-${localIdSequence}`;
}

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
      <Ionicons name="timer-outline" size={18} color="#FF6600" />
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
      if (error) {
        console.error('Error reproduint el vídeo:', error);
        Alert.alert(errorMessage);
      }
    });
    return () => subscription.remove();
  }, [player, errorMessage]);
  return <VideoView style={[styles.wallMedia, preview ? styles.wallPreviewSize : styles.wallPostMedia]} player={player} nativeControls contentFit="contain" />;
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
      accessibilityRole="button"
      accessibilityLabel={labels.playVideo}
      style={[styles.wallVideoButton, preview ? styles.wallPreviewSize : styles.wallPostMedia]}
      onPress={() => setPlaying(true)}
    >
      <Ionicons name="play-circle-outline" size={40} color="#FF6600" />
      <Text style={styles.wallVideoButtonText}>{labels.playVideo}</Text>
    </TouchableOpacity>
  );
}

const chatTexts = {
  ca: {
    newChat: 'NOU XAT',
    createTitle: 'Crear nou xat',
    chatName: 'Nom del xat',
    chatNamePlaceholder: 'Ex.: Sortides del Montseny',
    create: 'CREAR XAT',
    cancel: 'CANCEL·LAR',
    close: 'Tancar',
    required: 'Escriu un nom per al xat.',
    localNotice: 'Els xats i missatges són locals d’aquesta sessió. No es conserven en tancar l’app ni es connecten amb altres usuaris.',
    demo: 'Xat de demostració',
    emptyChat: 'Xat creat. Encara no hi ha missatges.',
    messagePlaceholder: 'Escriu un missatge...',
    messageLabel: 'Escriure missatge',
    send: 'Enviar missatge',
    createGroup: 'CREAR NOU GRUP',
    conversations: 'Converses',
    backToChats: 'Tornar a les converses',
    openChat: 'Obrir xat',
    noChats: 'Encara no hi ha cap conversa.',
    deleteChat: 'Eliminar xat',
    deleteChatConfirm: 'Vols eliminar aquesta conversa i els seus missatges de la llista local? Aquesta acció no es pot desfer.',
    deleteChatHint: 'Mantén premut per eliminar aquest xat.',
    group: 'Grup',
    groupParticipants: 'Participants del grup',
    currentParticipants: 'Participants actuals',
    addParticipants: 'Afegir contactes',
    selectedParticipants: 'Contactes seleccionats',
    noParticipants: 'Encara no hi ha participants afegits.',
    noCurrentParticipants: 'Aquest grup encara no té participants.',
    leaveGroup: 'Sortir del grup',
    leaveGroupTitle: 'Sortir del grup',
    leaveGroupConfirm: 'Vols sortir d’aquest grup? La conversa s’eliminarà de la teva llista local.',
    requestContacts: 'Permetre l’accés als contactes',
    contactsPrivacy: 'Els contactes només s’utilitzen per seleccionar participants en aquest dispositiu. No s’envien invitacions.',
    removeParticipant: 'Treure participant',
    addParticipant: 'Afegir participant',
    contactPermissionDenied: 'Cal permís per llegir els contactes abans de poder afegir participants.',
  },
  es: {
    newChat: 'NUEVO CHAT',
    createTitle: 'Crear nuevo chat',
    chatName: 'Nombre del chat',
    chatNamePlaceholder: 'Ej.: Salidas del Montseny',
    create: 'CREAR CHAT',
    cancel: 'CANCELAR',
    close: 'Cerrar',
    required: 'Escribe un nombre para el chat.',
    localNotice: 'Los chats y mensajes son locales de esta sesión. No se conservan al cerrar la app ni se conectan con otros usuarios.',
    demo: 'Chat de demostración',
    emptyChat: 'Chat creado. Todavía no hay mensajes.',
    messagePlaceholder: 'Escribe un mensaje...',
    messageLabel: 'Escribir mensaje',
    send: 'Enviar mensaje',
    createGroup: 'CREAR NUEVO GRUPO',
    conversations: 'Conversaciones',
    backToChats: 'Volver a las conversaciones',
    openChat: 'Abrir chat',
    noChats: 'Todavía no hay conversaciones.',
    deleteChat: 'Eliminar chat',
    deleteChatConfirm: '¿Quieres eliminar esta conversación y sus mensajes de la lista local? Esta acción no se puede deshacer.',
    deleteChatHint: 'Mantén pulsado para eliminar este chat.',
    group: 'Grupo',
    groupParticipants: 'Participantes del grupo',
    currentParticipants: 'Participantes actuales',
    addParticipants: 'Añadir contactos',
    selectedParticipants: 'Contactos seleccionados',
    noParticipants: 'Todavía no hay participantes añadidos.',
    noCurrentParticipants: 'Este grupo todavía no tiene participantes.',
    leaveGroup: 'Salir del grupo',
    leaveGroupTitle: 'Salir del grupo',
    leaveGroupConfirm: '¿Quieres salir de este grupo? La conversación se eliminará de tu lista local.',
    requestContacts: 'Permitir acceso a los contactos',
    contactsPrivacy: 'Los contactos solo se usan para elegir participantes en este dispositivo. No se envían invitaciones.',
    removeParticipant: 'Quitar participante',
    addParticipant: 'Añadir participante',
    contactPermissionDenied: 'Se necesita permiso para leer los contactos antes de poder añadir participantes.',
  },
  en: {
    newChat: 'NEW CHAT',
    createTitle: 'Create new chat',
    chatName: 'Chat name',
    chatNamePlaceholder: 'e.g. Montseny rides',
    create: 'CREATE CHAT',
    cancel: 'CANCEL',
    close: 'Close',
    required: 'Enter a name for the chat.',
    localNotice: 'Chats and messages are local to this session. They are not kept after closing the app or connected to other users.',
    demo: 'Demo chat',
    emptyChat: 'Chat created. No messages yet.',
    messagePlaceholder: 'Write a message...',
    messageLabel: 'Write a message',
    send: 'Send message',
    createGroup: 'CREATE NEW GROUP',
    conversations: 'Conversations',
    backToChats: 'Back to conversations',
    openChat: 'Open chat',
    noChats: 'There are no conversations yet.',
    deleteChat: 'Delete chat',
    deleteChatConfirm: 'Remove this conversation and its messages from your local list? This cannot be undone.',
    deleteChatHint: 'Press and hold to delete this chat.',
    group: 'Group',
    groupParticipants: 'Group participants',
    currentParticipants: 'Current participants',
    addParticipants: 'Add contacts',
    selectedParticipants: 'Selected contacts',
    noParticipants: 'No participants have been added yet.',
    noCurrentParticipants: 'This group has no participants yet.',
    leaveGroup: 'Leave group',
    leaveGroupTitle: 'Leave group',
    leaveGroupConfirm: 'Leave this group? The conversation will be removed from your local list.',
    requestContacts: 'Allow access to contacts',
    contactsPrivacy: 'Contacts are only used to select participants on this device. No invitations are sent.',
    removeParticipant: 'Remove participant',
    addParticipant: 'Add participant',
    contactPermissionDenied: 'Contacts permission is required before participants can be added.',
  },
  fr: {
    newChat: 'NOUVEAU CHAT',
    createTitle: 'Créer un nouveau chat',
    chatName: 'Nom du chat',
    chatNamePlaceholder: 'Ex. : Sorties du Montseny',
    create: 'CRÉER LE CHAT',
    cancel: 'ANNULER',
    close: 'Fermer',
    required: 'Saisis un nom pour le chat.',
    localNotice: 'Les chats et messages sont locaux à cette session. Ils ne sont pas conservés après fermeture et ne sont pas connectés à d’autres utilisateurs.',
    demo: 'Chat de démonstration',
    emptyChat: 'Chat créé. Aucun message pour le moment.',
    messagePlaceholder: 'Écrire un message...',
    messageLabel: 'Écrire un message',
    send: 'Envoyer le message',
    createGroup: 'CRÉER UN NOUVEAU GROUPE',
    conversations: 'Conversations',
    backToChats: 'Retour aux conversations',
    openChat: 'Ouvrir le chat',
    noChats: 'Aucune conversation pour le moment.',
    deleteChat: 'Supprimer le chat',
    deleteChatConfirm: 'Supprimer cette conversation et ses messages de votre liste locale ? Cette action est irréversible.',
    deleteChatHint: 'Appuyez longuement pour supprimer ce chat.',
    group: 'Groupe',
    groupParticipants: 'Participants du groupe',
    currentParticipants: 'Participants actuels',
    addParticipants: 'Ajouter des contacts',
    selectedParticipants: 'Contacts sélectionnés',
    noParticipants: 'Aucun participant n’a encore été ajouté.',
    noCurrentParticipants: 'Ce groupe n’a pas encore de participants.',
    leaveGroup: 'Quitter le groupe',
    leaveGroupTitle: 'Quitter le groupe',
    leaveGroupConfirm: 'Quitter ce groupe ? La conversation sera supprimée de votre liste locale.',
    requestContacts: 'Autoriser l’accès aux contacts',
    contactsPrivacy: 'Les contacts servent uniquement à choisir des participants sur cet appareil. Aucune invitation n’est envoyée.',
    removeParticipant: 'Retirer le participant',
    addParticipant: 'Ajouter le participant',
    contactPermissionDenied: 'L’autorisation d’accéder aux contacts est nécessaire pour ajouter des participants.',
  },
  de: {
    newChat: 'NEUER CHAT',
    createTitle: 'Neuen Chat erstellen',
    chatName: 'Chatname',
    chatNamePlaceholder: 'z. B. Montseny-Ausfahrten',
    create: 'CHAT ERSTELLEN',
    cancel: 'ABBRECHEN',
    close: 'Schließen',
    required: 'Gib einen Namen für den Chat ein.',
    localNotice: 'Chats und Nachrichten sind lokal in dieser Sitzung. Sie bleiben nach dem Schließen der App nicht erhalten und sind nicht mit anderen Nutzern verbunden.',
    demo: 'Demo-Chat',
    emptyChat: 'Chat erstellt. Noch keine Nachrichten.',
    messagePlaceholder: 'Nachricht schreiben...',
    messageLabel: 'Nachricht schreiben',
    send: 'Nachricht senden',
    createGroup: 'NEUE GRUPPE ERSTELLEN',
    conversations: 'Unterhaltungen',
    backToChats: 'Zurück zu den Unterhaltungen',
    openChat: 'Chat öffnen',
    noChats: 'Es gibt noch keine Unterhaltungen.',
    deleteChat: 'Chat löschen',
    deleteChatConfirm: 'Diese Unterhaltung und ihre Nachrichten aus deiner lokalen Liste löschen? Dies kann nicht rückgängig gemacht werden.',
    deleteChatHint: 'Gedrückt halten, um diesen Chat zu löschen.',
    group: 'Gruppe',
    groupParticipants: 'Gruppenteilnehmer',
    currentParticipants: 'Aktuelle Teilnehmer',
    addParticipants: 'Kontakte hinzufügen',
    selectedParticipants: 'Ausgewählte Kontakte',
    noParticipants: 'Es wurden noch keine Teilnehmer hinzugefügt.',
    noCurrentParticipants: 'Diese Gruppe hat noch keine Teilnehmer.',
    leaveGroup: 'Gruppe verlassen',
    leaveGroupTitle: 'Gruppe verlassen',
    leaveGroupConfirm: 'Diese Gruppe verlassen? Die Unterhaltung wird aus deiner lokalen Liste entfernt.',
    requestContacts: 'Zugriff auf Kontakte erlauben',
    contactsPrivacy: 'Kontakte werden nur auf diesem Gerät zur Auswahl von Teilnehmern verwendet. Es werden keine Einladungen gesendet.',
    removeParticipant: 'Teilnehmer entfernen',
    addParticipant: 'Teilnehmer hinzufügen',
    contactPermissionDenied: 'Zum Hinzufügen von Teilnehmern ist der Zugriff auf Kontakte erforderlich.',
  },
};

const rideFormTexts = {
  ca: {
    title: 'Organitzar nova sortida',
    zone: 'Zona o ruta de la sortida',
    zonePlaceholder: 'Ex.: Collada de Toses, Montseny...',
    meetingPoint: 'Punt de trobada exacte',
    meetingPlaceholder: 'Ex.: Benzinera Repsol, AP-7 km 12',
    time: 'Hora de la quedada',
    timePlaceholder: 'Ex.: Diumenge a les 08:30',
    vehicleType: 'Tipus de comboi',
    motorcycles: 'Només motos',
    cars: 'Només cotxes',
    public: 'Quedada pública',
    private: 'Quedada privada',
    publicDescription: 'Preferència pública local; encara no es publica en línia.',
    privateDescription: 'Preferència privada local; no es comparteix amb els amics.',
    localOnly: 'Les quedades només es conserven a la llista mentre l’app està oberta. No s’envien a altres usuaris.',
    create: 'Desar quedada',
    cancel: 'Cancel·lar',
    required: 'Omple la zona, el punt de trobada i l’hora.',
    savedTitle: 'Quedada desada',
    savedMessage: 'Afegida a la llista local d’aquesta sessió. No es conserva en tancar l’app ni es publica o comparteix.',
    created: 'Sortida local',
    vehicle: 'Vehicle',
    localTag: 'Local',
  },
  es: {
    title: 'Organizar nueva salida',
    zone: 'Zona o ruta de la salida',
    zonePlaceholder: 'Ej.: Collada de Toses, Montseny...',
    meetingPoint: 'Punto de encuentro exacto',
    meetingPlaceholder: 'Ej.: Gasolinera Repsol, AP-7 km 12',
    time: 'Hora de la quedada',
    timePlaceholder: 'Ej.: Domingo a las 08:30',
    vehicleType: 'Tipo de grupo',
    motorcycles: 'Solo motos',
    cars: 'Solo coches',
    public: 'Quedada pública',
    private: 'Quedada privada',
    publicDescription: 'Preferencia pública local; todavía no se publica en línea.',
    privateDescription: 'Preferencia privada local; no se comparte con amigos.',
    localOnly: 'Las quedadas solo permanecen en la lista mientras la app está abierta. No se envían a otros usuarios.',
    create: 'Guardar quedada',
    cancel: 'Cancelar',
    required: 'Completa la zona, el punto de encuentro y la hora.',
    savedTitle: 'Quedada guardada',
    savedMessage: 'Añadida a la lista local de esta sesión. No se conserva al cerrar la app ni se publica o comparte.',
    created: 'Salida local',
    vehicle: 'Vehículo',
    localTag: 'Local',
  },
  en: {
    title: 'Organize a new ride',
    zone: 'Ride area or route',
    zonePlaceholder: 'e.g. Collada de Toses, Montseny...',
    meetingPoint: 'Exact meeting point',
    meetingPlaceholder: 'e.g. Repsol station, AP-7 km 12',
    time: 'Ride time',
    timePlaceholder: 'e.g. Sunday at 08:30',
    vehicleType: 'Group vehicle type',
    motorcycles: 'Motorcycles only',
    cars: 'Cars only',
    public: 'Public ride',
    private: 'Private ride',
    publicDescription: 'Public preference stored locally; it is not published online.',
    privateDescription: 'Private preference stored locally; it is not shared with friends.',
    localOnly: 'Rides stay in this list only while the app is open. They are not sent to other users.',
    create: 'Save ride',
    cancel: 'Cancel',
    required: 'Enter the area, meeting point, and time.',
    savedTitle: 'Ride saved',
    savedMessage: 'Added to this session’s local list. It is not retained after closing the app or published/shared.',
    created: 'Local ride',
    vehicle: 'Vehicle',
    localTag: 'Local',
  },
  fr: {
    title: 'Organiser une nouvelle sortie',
    zone: 'Zone ou itinéraire de la sortie',
    zonePlaceholder: 'Ex. : Collada de Toses, Montseny...',
    meetingPoint: 'Point de rendez-vous exact',
    meetingPlaceholder: 'Ex. : Station Repsol, AP-7 km 12',
    time: 'Heure de la sortie',
    timePlaceholder: 'Ex. : Dimanche à 08:30',
    vehicleType: 'Type de groupe',
    motorcycles: 'Motos uniquement',
    cars: 'Voitures uniquement',
    public: 'Sortie publique',
    private: 'Sortie privée',
    publicDescription: 'Préférence publique locale ; la sortie n’est pas publiée en ligne.',
    privateDescription: 'Préférence privée locale ; la sortie n’est pas partagée avec les amis.',
    localOnly: 'Les sorties restent dans cette liste tant que l’application est ouverte. Elles ne sont pas envoyées aux autres utilisateurs.',
    create: 'Enregistrer la sortie',
    cancel: 'Annuler',
    required: 'Renseigne la zone, le point de rendez-vous et l’heure.',
    savedTitle: 'Sortie enregistrée',
    savedMessage: 'Ajoutée à la liste locale de cette session. Elle n’est pas conservée après fermeture ni publiée/partagée.',
    created: 'Sortie locale',
    vehicle: 'Véhicule',
    localTag: 'Locale',
  },
  de: {
    title: 'Neue Ausfahrt organisieren',
    zone: 'Gebiet oder Route',
    zonePlaceholder: 'z. B. Collada de Toses, Montseny...',
    meetingPoint: 'Genauer Treffpunkt',
    meetingPlaceholder: 'z. B. Repsol-Tankstelle, AP-7 km 12',
    time: 'Uhrzeit der Ausfahrt',
    timePlaceholder: 'z. B. Sonntag um 08:30',
    vehicleType: 'Fahrzeugtyp der Gruppe',
    motorcycles: 'Nur Motorräder',
    cars: 'Nur Autos',
    public: 'Öffentliche Ausfahrt',
    private: 'Private Ausfahrt',
    publicDescription: 'Öffentliche lokale Einstellung; die Ausfahrt wird nicht online veröffentlicht.',
    privateDescription: 'Private lokale Einstellung; die Ausfahrt wird nicht mit Freunden geteilt.',
    localOnly: 'Ausfahrten bleiben nur sichtbar, solange die App geöffnet ist. Sie werden nicht an andere Nutzer gesendet.',
    create: 'Ausfahrt speichern',
    cancel: 'Abbrechen',
    required: 'Gebiet, Treffpunkt und Uhrzeit eingeben.',
    savedTitle: 'Ausfahrt gespeichert',
    savedMessage: 'Zur lokalen Liste dieser Sitzung hinzugefügt. Nach dem Schließen nicht gespeichert und nicht veröffentlicht/geteilt.',
    created: 'Lokale Ausfahrt',
    vehicle: 'Fahrzeug',
    localTag: 'Lokal',
  },
};

const meetupTexts = {
  ca: {
    tabLabel: 'Quedades',
    organizeRide: 'ORGANITZAR NOVA SORTIDA',
    search: 'Cerca quedades (zona o punt de trobada)...',
    noResults: 'No s’ha trobat cap quedada amb aquests criteris.',
    demoNotice: 'Les quedades i inscripcions es guarden en aquest dispositiu. Són dades de demostració: no es publiquen ni s’envien a altres usuaris. Les opcions pública/privada no controlen qui les pot veure.',
    loading: 'Carregant les quedades...',
    loadError: 'No s’han pogut carregar les quedades desades. Torna-ho a provar.',
    saveError: 'No s’han pogut desar els canvis. Torna-ho a provar.',
    retry: 'Tornar-ho a provar',
    sample: 'DEMO',
    local: 'LOCAL',
    public: 'Pública',
    private: 'Privada',
    motorcycles: 'MOTOS',
    cars: 'COTXES',
    organizer: 'Organitza',
    sampleFriend: 'Pilot de mostra',
    sampleUser: 'Usuari de mostra',
    self: 'Tu (pilot)',
    createTitle: 'Nova quedada',
    close: 'Tancar',
    zone: 'Zona o ruta',
    zonePlaceholder: 'Ex.: Collada de Toses, Girona interior...',
    meetingPoint: 'Punt de trobada exacte',
    meetingPlaceholder: 'Ex.: Benzinera o pàrquing',
    time: 'Hora i data',
    timePlaceholder: 'Ex.: Diumenge vinent a les 08:00',
    limit: 'Límit del comboi',
    max: 'màx.',
    minus: 'Reduir límit',
    plus: 'Augmentar límit',
    vehicleType: 'Tipus de vehicle',
    onlyMotorcycles: 'Només motos',
    onlyCars: 'Només cotxes',
    visibility: 'Visibilitat',
    publicDescription: 'Preferència pública. No es publica ni es fa visible en línia.',
    privateDescription: 'Preferència privada. No hi ha filtre real per contactes.',
    create: 'CREAR QUEDADA',
    required: 'Omple la zona, el punt de trobada i l’hora.',
    limitReached: 'Aquesta quedada ja ha arribat al límit d’assistents.',
    joined: 'Apuntar-se',
    joinedAction: 'Apuntar-te a la quedada',
    full: 'COMPLETA',
    fullAction: 'Quedada completa',
    leave: 'Apuntat',
    leaveAction: 'Deixar la quedada',
    approval: 'Requereix aprovació',
    approvalDescription: 'Simulació local: cap organitzador rep ni pot aprovar la sol·licitud.',
    freeAccess: 'Accés lliure',
    request: 'SOL·LICITAR INSCRIPCIÓ',
    pending: 'SOL·LICITUD PENDENT',
    pendingDescription: 'La sol·licitud és una simulació local. No s’ha enviat i no pot ser aprovada.',
    chat: 'OBRIR XAT LOCAL',
  },
  es: {
    tabLabel: 'Quedadas',
    organizeRide: 'ORGANIZAR NUEVA SALIDA',
    search: 'Buscar quedadas (zona o punto de encuentro)...',
    noResults: 'No se encontraron quedadas con estos criterios.',
    demoNotice: 'Las quedadas e inscripciones se guardan en este dispositivo. Son datos de demostración: no se publican ni se envían a otros usuarios. Las opciones pública/privada no controlan quién puede verlas.',
    loading: 'Cargando quedadas...',
    loadError: 'No se pudieron cargar las quedadas guardadas. Inténtalo de nuevo.',
    saveError: 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
    retry: 'Volver a intentar',
    sample: 'DEMO',
    local: 'LOCAL',
    public: 'Pública',
    private: 'Privada',
    motorcycles: 'MOTOS',
    cars: 'COCHES',
    organizer: 'Organiza',
    sampleFriend: 'Piloto de muestra',
    sampleUser: 'Usuario de muestra',
    self: 'Tú (piloto)',
    createTitle: 'Nueva quedada',
    close: 'Cerrar',
    zone: 'Zona o ruta',
    zonePlaceholder: 'Ej.: Collada de Toses, Girona interior...',
    meetingPoint: 'Punto de encuentro exacto',
    meetingPlaceholder: 'Ej.: Gasolinera o aparcamiento',
    time: 'Hora y fecha',
    timePlaceholder: 'Ej.: Domingo que viene a las 08:00',
    limit: 'Límite del grupo',
    max: 'máx.',
    minus: 'Reducir límite',
    plus: 'Aumentar límite',
    vehicleType: 'Tipo de vehículo',
    onlyMotorcycles: 'Solo motos',
    onlyCars: 'Solo coches',
    visibility: 'Visibilidad',
    publicDescription: 'Preferencia pública. No se publica ni se hace visible en línea.',
    privateDescription: 'Preferencia privada. No hay un filtro real por contactos.',
    create: 'CREAR QUEDADA',
    required: 'Completa la zona, el punto de encuentro y la hora.',
    limitReached: 'Esta quedada ya alcanzó el límite de asistentes.',
    joined: 'Apuntarme',
    joinedAction: 'Apuntarte a la quedada',
    full: 'COMPLETA',
    fullAction: 'Quedada completa',
    leave: 'Apuntado',
    leaveAction: 'Dejar la quedada',
    approval: 'Requiere aprobación',
    approvalDescription: 'Simulación local: ningún organizador recibe ni puede aprobar la solicitud.',
    freeAccess: 'Acceso libre',
    request: 'SOLICITAR INSCRIPCIÓN',
    pending: 'SOLICITUD PENDIENTE',
    pendingDescription: 'La solicitud es una simulación local. No se ha enviado y no puede ser aprobada.',
    chat: 'ABRIR CHAT LOCAL',
  },
  en: {
    tabLabel: 'Rides',
    organizeRide: 'ORGANIZE A NEW RIDE',
    search: 'Search rides (area or meeting point)...',
    noResults: 'No rides match these criteria.',
    demoNotice: 'Rides and registrations are saved on this device. They are demo data: they are not published or sent to other users. Public/private options do not control who can see them.',
    loading: 'Loading rides...',
    loadError: 'Saved rides could not be loaded. Please try again.',
    saveError: 'Changes could not be saved. Please try again.',
    retry: 'Try again',
    sample: 'DEMO',
    local: 'LOCAL',
    public: 'Public',
    private: 'Private',
    motorcycles: 'MOTORCYCLES',
    cars: 'CARS',
    organizer: 'Organized by',
    sampleFriend: 'Sample rider',
    sampleUser: 'Sample user',
    self: 'You (rider)',
    createTitle: 'New ride',
    close: 'Close',
    zone: 'Area or route',
    zonePlaceholder: 'e.g. Collada de Toses, inland Girona...',
    meetingPoint: 'Exact meeting point',
    meetingPlaceholder: 'e.g. Gas station or parking lot',
    time: 'Date and time',
    timePlaceholder: 'e.g. Next Sunday at 08:00',
    limit: 'Group size limit',
    max: 'max',
    minus: 'Decrease group limit',
    plus: 'Increase group limit',
    vehicleType: 'Vehicle type',
    onlyMotorcycles: 'Motorcycles only',
    onlyCars: 'Cars only',
    visibility: 'Visibility',
    publicDescription: 'Public preference. It is not published or visible online.',
    privateDescription: 'Private preference. There is no actual contacts-only filter.',
    create: 'CREATE RIDE',
    required: 'Enter the area, meeting point, and time.',
    limitReached: 'This ride has reached its attendee limit.',
    joined: 'Join ride',
    joinedAction: 'Join this ride',
    full: 'FULL',
    fullAction: 'Ride is full',
    leave: 'Joined',
    leaveAction: 'Leave this ride',
    approval: 'Requires approval',
    approvalDescription: 'Local simulation: no organizer receives or can approve the request.',
    freeAccess: 'Open access',
    request: 'REQUEST TO JOIN',
    pending: 'REQUEST PENDING',
    pendingDescription: 'This request is a local simulation. It has not been sent and cannot be approved.',
    chat: 'OPEN LOCAL CHAT',
  },
  fr: {
    tabLabel: 'Sorties',
    organizeRide: 'ORGANISER UNE NOUVELLE SORTIE',
    search: 'Rechercher une sortie (zone ou lieu de rendez-vous)...',
    noResults: 'Aucune sortie ne correspond à ces critères.',
    demoNotice: 'Les sorties et inscriptions sont enregistrées sur cet appareil. Ce sont des données de démonstration : elles ne sont ni publiées ni envoyées. Les options publique/privée ne contrôlent pas leur visibilité.',
    loading: 'Chargement des sorties...',
    loadError: 'Impossible de charger les sorties enregistrées. Réessayez.',
    saveError: 'Impossible d’enregistrer les modifications. Réessayez.',
    retry: 'Réessayer',
    sample: 'DÉMO',
    local: 'LOCALE',
    public: 'Publique',
    private: 'Privée',
    motorcycles: 'MOTOS',
    cars: 'VOITURES',
    organizer: 'Organisée par',
    sampleFriend: 'Motard de démonstration',
    sampleUser: 'Utilisateur de démonstration',
    self: 'Vous (pilote)',
    createTitle: 'Nouvelle sortie',
    close: 'Fermer',
    zone: 'Zone ou itinéraire',
    zonePlaceholder: 'Ex. : Collada de Toses, intérieur de Gérone...',
    meetingPoint: 'Lieu exact de rendez-vous',
    meetingPlaceholder: 'Ex. : Station-service ou parking',
    time: 'Date et heure',
    timePlaceholder: 'Ex. : Dimanche prochain à 08:00',
    limit: 'Limite du groupe',
    max: 'max.',
    minus: 'Réduire la limite',
    plus: 'Augmenter la limite',
    vehicleType: 'Type de véhicule',
    onlyMotorcycles: 'Motos uniquement',
    onlyCars: 'Voitures uniquement',
    visibility: 'Visibilité',
    publicDescription: 'Préférence publique. La sortie n’est pas publiée ni visible en ligne.',
    privateDescription: 'Préférence privée. Il n’existe pas de filtre réel par contacts.',
    create: 'CRÉER LA SORTIE',
    required: 'Renseignez la zone, le lieu de rendez-vous et l’heure.',
    limitReached: 'Cette sortie a atteint sa limite de participants.',
    joined: 'Participer',
    joinedAction: 'Participer à cette sortie',
    full: 'COMPLET',
    fullAction: 'Sortie complète',
    leave: 'Inscrit',
    leaveAction: 'Quitter cette sortie',
    approval: 'Approbation requise',
    approvalDescription: 'Simulation locale : aucun organisateur ne reçoit ni ne peut approuver la demande.',
    freeAccess: 'Accès libre',
    request: 'DEMANDER À PARTICIPER',
    pending: 'DEMANDE EN ATTENTE',
    pendingDescription: 'Cette demande est une simulation locale. Elle n’a pas été envoyée et ne peut pas être approuvée.',
    chat: 'OUVRIR LE CHAT LOCAL',
  },
  de: {
    tabLabel: 'Ausfahrten',
    organizeRide: 'NEUE AUSFAHRT ORGANISIEREN',
    search: 'Ausfahrten suchen (Gebiet oder Treffpunkt)...',
    noResults: 'Keine Ausfahrten entsprechen diesen Kriterien.',
    demoNotice: 'Ausfahrten und Anmeldungen werden auf diesem Gerät gespeichert. Es sind Demodaten: Sie werden nicht veröffentlicht oder gesendet. Öffentlich/privat steuert nicht, wer sie sehen kann.',
    loading: 'Ausfahrten werden geladen...',
    loadError: 'Gespeicherte Ausfahrten konnten nicht geladen werden. Bitte erneut versuchen.',
    saveError: 'Änderungen konnten nicht gespeichert werden. Bitte erneut versuchen.',
    retry: 'Erneut versuchen',
    sample: 'DEMO',
    local: 'LOKAL',
    public: 'Öffentlich',
    private: 'Privat',
    motorcycles: 'MOTORRÄDER',
    cars: 'AUTOS',
    organizer: 'Organisiert von',
    sampleFriend: 'Beispiel-Fahrer',
    sampleUser: 'Beispielnutzer',
    self: 'Du (Fahrer)',
    createTitle: 'Neue Ausfahrt',
    close: 'Schließen',
    zone: 'Gebiet oder Route',
    zonePlaceholder: 'z. B. Collada de Toses, Girona-Inland...',
    meetingPoint: 'Genauer Treffpunkt',
    meetingPlaceholder: 'z. B. Tankstelle oder Parkplatz',
    time: 'Datum und Uhrzeit',
    timePlaceholder: 'z. B. Nächsten Sonntag um 08:00',
    limit: 'Gruppengröße',
    max: 'max.',
    minus: 'Gruppenlimit verringern',
    plus: 'Gruppenlimit erhöhen',
    vehicleType: 'Fahrzeugtyp',
    onlyMotorcycles: 'Nur Motorräder',
    onlyCars: 'Nur Autos',
    visibility: 'Sichtbarkeit',
    publicDescription: 'Öffentliche Einstellung. Die Ausfahrt wird nicht online veröffentlicht oder angezeigt.',
    privateDescription: 'Private Einstellung. Es gibt keinen echten Filter für Kontakte.',
    create: 'AUSFAHRT ERSTELLEN',
    required: 'Gebiet, Treffpunkt und Uhrzeit eingeben.',
    limitReached: 'Diese Ausfahrt hat die maximale Teilnehmerzahl erreicht.',
    joined: 'Teilnehmen',
    joinedAction: 'An dieser Ausfahrt teilnehmen',
    full: 'VOLL',
    fullAction: 'Ausfahrt ist voll',
    leave: 'Teilnehmend',
    leaveAction: 'Ausfahrt verlassen',
    approval: 'Genehmigung erforderlich',
    approvalDescription: 'Lokale Simulation: Kein Organisator erhält oder genehmigt die Anfrage.',
    freeAccess: 'Freier Zugang',
    request: 'TEILNAHME ANFRAGEN',
    pending: 'ANFRAGE AUSSTEHEND',
    pendingDescription: 'Diese Anfrage ist eine lokale Simulation. Sie wurde nicht gesendet und kann nicht genehmigt werden.',
    chat: 'LOKALEN CHAT ÖFFNEN',
  },
};

function PestanyaQuedadesComplet({ idioma, onOpenChat }) {
  const text = rideFormTexts[idioma] ?? rideFormTexts.en;
  const labels = meetupTexts[idioma] ?? meetupTexts.en;
  const [cercaPublica, setCercaPublica] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [zona, setZona] = useState('');
  const [llocSortida, setLlocSortida] = useState('');
  const [hora, setHora] = useState('');
  const [tipusVehicle, setTipusVehicle] = useState('moto');
  const [isPublic, setIsPublic] = useState(false);
  const [limitAssistents, setLimitAssistents] = useState(5);
  const [requereixAprovacio, setRequereixAprovacio] = useState(false);
  const [storageStatus, setStorageStatus] = useState('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const mountedRef = useRef(false);
  const [quedades, setQuedades] = useState([
    {
      id: 'demo-1',
      zona: 'Montseny (Ruta de les 300 corbes)',
      llocSortida: 'Benzinera Repsol AP-7 Km 12',
      hora: 'Dissabte a les 08:30h',
      tipusVehicle: 'moto',
      isPublic: false,
      organizerKey: 'sampleFriend',
      limitAssistents: 10,
      assistents: 4,
      requereixAprovacio: false,
      estatUsuari: 'cap',
      isSample: true,
    },
    {
      id: 'demo-2',
      zona: 'Girona - Costa Brava Interior',
      llocSortida: 'McDonalds Girona Oest',
      hora: 'Diumenge a les 09:00h',
      tipusVehicle: 'cotxe',
      isPublic: true,
      organizerKey: 'sampleUser',
      limitAssistents: 5,
      assistents: 3,
      requereixAprovacio: true,
      estatUsuari: 'cap',
      isSample: true,
    },
  ]);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    loadMeetups().then((stored) => {
      if (!active) return;
      if (stored !== null) setQuedades(stored);
      setStorageStatus('ready');
    }).catch((error) => {
      console.error('No s’han pogut carregar les quedades:', error);
      if (active) setStorageStatus('error');
    });
    return () => { active = false; };
  }, [loadAttempt]);

  const persistQuedades = async (next) => {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await saveMeetups(next);
      if (mountedRef.current) setQuedades(next);
      return true;
    } catch (error) {
      console.error('No s’han pogut desar les quedades:', error);
      if (mountedRef.current) Alert.alert(text.title, labels.saveError);
      return false;
    } finally {
      savingRef.current = false;
      if (mountedRef.current) setSaving(false);
    }
  };

  const resetForm = () => {
    setZona('');
    setLlocSortida('');
    setHora('');
    setTipusVehicle('moto');
    setIsPublic(false);
    setLimitAssistents(5);
    setRequereixAprovacio(false);
    setModalVisible(false);
  };

  const quedadesFiltrades = quedades.filter((quedada) => {
    const consulta = cercaPublica.trim().toLocaleLowerCase();
    return !consulta
      || quedada.zona.toLocaleLowerCase().includes(consulta)
      || quedada.llocSortida.toLocaleLowerCase().includes(consulta);
  });

  const handleCrearQuedada = async () => {
    const zonaNeta = zona.trim();
    const llocNet = llocSortida.trim();
    const horaNeta = hora.trim();
    if (!zonaNeta || !llocNet || !horaNeta) {
      Alert.alert(text.title, labels.required);
      return;
    }

    const next = [{
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      zona: zonaNeta,
      llocSortida: llocNet,
      hora: horaNeta,
      tipusVehicle,
      isPublic,
      organizerKey: 'self',
      limitAssistents,
      assistents: 1,
      requereixAprovacio,
      estatUsuari: 'acceptat',
      isSample: false,
    }, ...quedades];
    if (await persistQuedades(next) && mountedRef.current) {
      Vibration.vibrate([0, 50, 100, 50]);
      resetForm();
    }
  };

  const handleApuntarse = async (quedada) => {
    if (savingRef.current) return;
    Vibration.vibrate(40);
    if (quedada.estatUsuari === 'acceptat') {
      onOpenChat(quedada);
      return;
    }
    if (quedada.estatUsuari === 'pendent') {
      Alert.alert(labels.pending, labels.pendingDescription);
      return;
    }
    if (quedada.assistents >= quedada.limitAssistents) {
      Alert.alert(labels.full, labels.limitReached);
      return;
    }
    const next = quedades.map((item) => {
      if (item.id !== quedada.id) return item;
      return item.requereixAprovacio
        ? { ...item, estatUsuari: 'pendent' }
        : { ...item, estatUsuari: 'acceptat', assistents: item.assistents + 1 };
    });
    if (!await persistQuedades(next) || !mountedRef.current) return;
    if (quedada.requereixAprovacio) {
      Alert.alert(labels.pending, labels.pendingDescription);
    } else {
      onOpenChat(quedada);
    }
  };

  if (storageStatus !== 'ready') {
    return (
      <View style={styles.meetupContainer}>
        <Text style={styles.meetupDemoNotice}>
          {storageStatus === 'loading' ? labels.loading : labels.loadError}
        </Text>
        {storageStatus === 'error' && (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.meetupRectangularAddButton}
            onPress={() => {
              setStorageStatus('loading');
              setLoadAttempt((previous) => previous + 1);
            }}
          >
            <Text style={styles.meetupRectangularAddButtonText}>{labels.retry}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.meetupContainer}>
      <View style={styles.meetupSearchContainer}>
        <Ionicons name="search-outline" size={20} color="#888" style={styles.meetupSearchIcon} />
        <TextInput
          accessibilityLabel={labels.search}
          style={styles.meetupTopSearchBar}
          placeholder={labels.search}
          placeholderTextColor="#666"
          value={cercaPublica}
          onChangeText={setCercaPublica}
          returnKeyType="search"
        />
        {cercaPublica.length > 0 && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={labels.close}
            onPress={() => setCercaPublica('')}
            hitSlop={8}
          >
            <Ionicons name="close-circle" size={20} color="#AAA" />
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={labels.organizeRide}
        disabled={saving}
        style={styles.meetupRectangularAddButton}
        onPress={() => {
          Vibration.vibrate(40);
          setModalVisible(true);
        }}
      >
        <Ionicons name="add-circle-outline" size={22} color="#FFF" style={styles.chatButtonIcon} />
        <Text style={styles.meetupRectangularAddButtonText}>{labels.organizeRide}</Text>
      </TouchableOpacity>

      <Text style={styles.meetupDemoNotice}>{labels.demoNotice}</Text>

      <FlatList
        data={quedadesFiltrades}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.meetupListContent}
        ListEmptyComponent={<Text style={styles.meetupNoResults}>{labels.noResults}</Text>}
        renderItem={({ item }) => (
          <View style={styles.meetupCard}>
            <View style={styles.meetupCardHeader}>
              <View style={styles.meetupVehicleBadge}>
                <FontAwesome5
                  name={item.tipusVehicle === 'moto' ? 'motorcycle' : 'car'}
                  size={14}
                  color="#FF6600"
                />
                <Text style={styles.meetupBadgeText}>
                  {item.tipusVehicle === 'moto' ? labels.motorcycles : labels.cars}
                </Text>
              </View>
              <Text style={styles.meetupPrivacyTag}>
                {item.isSample ? `${labels.sample} · ` : `${labels.local} · `}
                {item.isPublic ? labels.public : labels.private}
              </Text>
            </View>

            <Text style={styles.meetupZone}>{item.zona}</Text>
            <View style={styles.meetupDetailRow}>
              <Ionicons name="location-outline" size={16} color="#888" />
              <Text style={styles.meetupDetail}>{item.llocSortida}</Text>
            </View>
            <View style={styles.meetupDetailRow}>
              <Ionicons name="time-outline" size={16} color="#888" />
              <Text style={styles.meetupDetail}>{item.hora}</Text>
            </View>

            <View style={styles.meetupCardFooter}>
              <Text style={styles.meetupOrganizer}>
                {labels.organizer}: {labels[item.organizerKey]}
              </Text>
              <View style={styles.meetupAttendees}>
                <Ionicons name="people" size={16} color="#FF6600" />
                <Text style={styles.meetupAttendeesText}>
                  {item.assistents}/{item.limitAssistents}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={saving}
              accessibilityLabel={item.estatUsuari === 'acceptat' ? labels.chat : item.estatUsuari === 'pendent' ? labels.pending : item.assistents >= item.limitAssistents ? labels.full : item.requereixAprovacio ? labels.request : labels.joined}
              style={[
                styles.meetupActionButton,
                item.estatUsuari === 'pendent' && styles.meetupActionPending,
                item.estatUsuari === 'acceptat' && styles.meetupActionAccepted,
              ]}
              onPress={() => handleApuntarse(item)}
            >
              <Ionicons
                name={item.estatUsuari === 'acceptat' ? 'chatbox-ellipses' : item.estatUsuari === 'pendent' ? 'time-outline' : 'chevron-forward-circle'}
                size={18}
                color="#FFF"
              />
              <Text style={styles.meetupActionText}>
                {item.estatUsuari === 'acceptat' ? labels.chat : item.estatUsuari === 'pendent' ? labels.pending : item.assistents >= item.limitAssistents ? labels.full : item.requereixAprovacio ? labels.request : labels.joined}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal
        animationType="slide"
        transparent={false}
        visible={modalVisible}
        onRequestClose={resetForm}
      >
        <ScrollView
          style={styles.meetupFormContainer}
          contentContainerStyle={styles.meetupFormContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.meetupModalHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={labels.close}
              onPress={resetForm}
              style={styles.meetupCloseButton}
            >
              <Ionicons name="close" size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.meetupFormTitle}>{labels.createTitle}</Text>
            <View style={styles.meetupHeaderSpacer} />
          </View>

          <Text style={styles.meetupFormLabel}>{labels.zone}</Text>
          <TextInput
            accessibilityLabel={labels.zone}
            style={styles.meetupInput}
            placeholder={labels.zonePlaceholder}
            placeholderTextColor="#666"
            value={zona}
            onChangeText={setZona}
            maxLength={100}
          />

          <Text style={styles.meetupFormLabel}>{labels.meetingPoint}</Text>
          <TextInput
            accessibilityLabel={labels.meetingPoint}
            style={styles.meetupInput}
            placeholder={labels.meetingPlaceholder}
            placeholderTextColor="#666"
            value={llocSortida}
            onChangeText={setLlocSortida}
            maxLength={120}
          />

          <Text style={styles.meetupFormLabel}>{labels.time}</Text>
          <TextInput
            accessibilityLabel={labels.time}
            style={styles.meetupInput}
            placeholder={labels.timePlaceholder}
            placeholderTextColor="#666"
            value={hora}
            onChangeText={setHora}
            maxLength={60}
          />

          <Text style={styles.meetupFormLabel}>
            {labels.limit} ({limitAssistents} {tipusVehicle === 'moto' ? labels.motorcycles.toLowerCase() : labels.cars.toLowerCase()} {labels.max})
          </Text>
          <View style={styles.meetupStepper}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={labels.minus}
              style={[styles.meetupStepperButton, limitAssistents <= 2 && styles.meetupStepperDisabled]}
              disabled={limitAssistents <= 2}
              onPress={() => setLimitAssistents((previous) => Math.max(2, previous - 1))}
            >
              <Text style={styles.meetupStepperText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.meetupStepperValue}>{limitAssistents}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={labels.plus}
              style={[styles.meetupStepperButton, limitAssistents >= 50 && styles.meetupStepperDisabled]}
              disabled={limitAssistents >= 50}
              onPress={() => setLimitAssistents((previous) => Math.min(50, previous + 1))}
            >
              <Text style={styles.meetupStepperText}>+</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.meetupFormLabel}>{labels.vehicleType}</Text>
          <View style={styles.rideVehicleSelector}>
            {[
              { type: 'moto', label: labels.onlyMotorcycles, icon: 'motorcycle' },
              { type: 'cotxe', label: labels.onlyCars, icon: 'car' },
            ].map((vehicle) => (
              <TouchableOpacity
                key={vehicle.type}
                accessibilityRole="button"
                accessibilityState={{ selected: tipusVehicle === vehicle.type }}
                style={[
                  styles.rideVehicleButton,
                  tipusVehicle === vehicle.type && styles.rideVehicleButtonActive,
                ]}
                onPress={() => setTipusVehicle(vehicle.type)}
              >
                <FontAwesome5
                  name={vehicle.icon}
                  size={20}
                  color={tipusVehicle === vehicle.type ? '#FF6600' : '#FFF'}
                />
                <Text style={styles.rideVehicleButtonText}>{vehicle.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.ridePrivacyRow}>
            <View style={styles.ridePrivacyCopy}>
              <Text style={styles.ridePrivacyLabel}>
                {requereixAprovacio ? labels.approval : labels.freeAccess}
              </Text>
              <Text style={styles.ridePrivacyDescription}>{labels.approvalDescription}</Text>
            </View>
            <Switch
              accessibilityLabel={labels.approval}
              trackColor={{ false: '#333', true: '#FF6600' }}
              thumbColor={requereixAprovacio ? '#FFF' : '#f4f3f4'}
              onValueChange={setRequereixAprovacio}
              value={requereixAprovacio}
            />
          </View>

          <View style={styles.ridePrivacyRow}>
            <View style={styles.ridePrivacyCopy}>
              <Text style={styles.ridePrivacyLabel}>
                {labels.visibility}: {isPublic ? labels.public : labels.private}
              </Text>
              <Text style={styles.ridePrivacyDescription}>
                {isPublic ? text.publicDescription : text.privateDescription}
              </Text>
            </View>
            <Switch
              accessibilityLabel={labels.visibility}
              trackColor={{ false: '#333', true: '#FF6600' }}
              thumbColor={isPublic ? '#FFF' : '#f4f3f4'}
              onValueChange={setIsPublic}
              value={isPublic}
            />
          </View>

          <Text style={styles.meetupModalNotice}>{labels.demoNotice}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={saving}
            style={styles.meetupCreateButton}
            onPress={handleCrearQuedada}
          >
            <Text style={styles.meetupCreateButtonText}>{labels.create}</Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>
    </View>
  );
}

export default function ModulSocialRoadCrew({
  idioma = 'ca',
  driverName = 'Rider',
  vehicleName = 'RoadCrew Rider',
  officialCircuits = [],
  savedCircuits = [],
  pendingLapShare = null,
  onLapShareHandled,
}) {
  const nomConductor = driverName.trim() || 'Rider';
  const nomVehicle = vehicleName.trim() || 'RoadCrew Rider';
  const text = contactTexts[idioma] ?? contactTexts.en;
  const chatText = chatTexts[idioma] ?? chatTexts.en;
  const wallText = wallTexts[idioma] ?? wallTexts.en;
  const onlineText = wallOnlineTexts[idioma] ?? wallOnlineTexts.en;
  const socialTabLabels = {
    ca: { mur: 'Mur', xats: 'Xats' },
    es: { mur: 'Muro', xats: 'Chats' },
    en: { mur: 'Wall', xats: 'Chats' },
    fr: { mur: 'Mur', xats: 'Chats' },
    de: { mur: 'Pinnwand', xats: 'Chats' },
  }[idioma] ?? { mur: 'Wall', xats: 'Chats' };
  const availableCircuitLaps = getShareableCircuitLaps(savedCircuits);
  // Pestanyes: 'mur' (Contactes), 'xats' (Colles), 'rutes' (Públiques)
  const [pestanyaActiva, setPestanyaActiva] = useState('mur');
  const [nouMissatge, setNouMissatge] = useState('');
  const [chats, setChats] = useState([{
    id: 'demo-chat',
    name: chatText.demo,
    isDemo: true,
    messages: [
      { id: 'm1', usuari: 'Dani_GS', text: 'Porteu els impermeables, que el velocímetre HUD marcarà pluja!', hora: '20:15' },
      { id: 'm2', usuari: 'Marc_R1', text: 'Jo ja tinc el dipòsit ple. Gasss!', hora: '20:18' },
      { id: 'm3', usuari: 'ElMeuNick', text: 'Ens veiem demà a les 8 al benzinera?', hora: '20:22' },
    ],
  }]);
  const [activeChatId, setActiveChatId] = useState('demo-chat');
  const [chatView, setChatView] = useState('list');
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [nouNomXat, setNouNomXat] = useState('');
  const [selectedGroupContactIds, setSelectedGroupContactIds] = useState([]);
  const [participantsModalVisible, setParticipantsModalVisible] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactsLoading, setContactsLoading] = useState(false);
  const [modalPostVisible, setModalPostVisible] = useState(false);
  const [nouPostText, setNouPostText] = useState('');
  const [multimediaAdjuntat, setMultimediaAdjuntat] = useState(null);
  const [mostrarCircuits, setMostrarCircuits] = useState(false);
  const [circuitAdjuntat, setCircuitAdjuntat] = useState(null);
  const [mostrarTempsCircuit, setMostrarTempsCircuit] = useState(false);
  const [circuitLapAdjuntat, setCircuitLapAdjuntat] = useState(null);
  const [postCommentsOpenId, setPostCommentsOpenId] = useState(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [postMenuId, setPostMenuId] = useState(null);
  const [postToForward, setPostToForward] = useState(null);
  const [pendingLapChatShare, setPendingLapChatShare] = useState(null);
  const carregarContactes = async () => {
    setContactsLoading(true);
    try {
      const data = await Contact.getAllDetails([
        ContactField.FULL_NAME,
        ContactField.GIVEN_NAME,
        ContactField.FAMILY_NAME,
        ContactField.PHONES,
      ]);
      const cleanContacts = data
        .filter((contact) => contact.phones?.some((phone) => phone.number))
        .map((contact) => {
          const phoneNumbers = contact.phones.filter((phone) => phone.number);
          const name = contact.fullName
            || `${contact.givenName ?? ''} ${contact.familyName ?? ''}`.trim()
            || text.contactFallback;
          return {
            id: contact.id || `${name}-${phoneNumbers[0].number}`,
            name,
            phone: phoneNumbers[0].number,
            phoneNumbers,
            isFriend: false,
          };
        });
      setContacts(cleanContacts);
    } catch (error) {
      Alert.alert(
        text.friends,
        `${text.contactsError}\n${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      setContactsLoading(false);
    }
  };

  const demanarPermisContactes = async () => {
    setContactsLoading(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      setPermissionStatus(status);
      if (status === 'granted') {
        await carregarContactes();
      } else {
        Alert.alert(text.friends, text.permissionDenied);
      }
    } catch (error) {
      Alert.alert(
        text.friends,
        `${text.contactsError}\n${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      setContactsLoading(false);
    }
  };

  const contactCollator = useMemo(
    () => new Intl.Collator(idioma, { sensitivity: 'base' }),
    [idioma],
  );
  const contactesOrdenats = useMemo(
    () => [...contacts].sort((a, b) => contactCollator.compare(a.name, b.name)),
    [contacts, contactCollator],
  );
  const contactesFiltrats = contactesOrdenats.filter((contact) =>
    contact.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const [postsDelMur, setPostsDelMur] = useState([]);
  const [wallStatus, setWallStatus] = useState('loading');
  const [wallUser, setWallUser] = useState(null);
  const [wallComments, setWallComments] = useState(null);
  const [wallSaving, setWallSaving] = useState(false);
  const wallPublishLock = useRef(false);
  const [wallRetry, setWallRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let unsubscribe;
    (async () => {
      try {
        const user = await ensureFirebaseUser();
        if (!active) return;
        setWallUser(user.uid);
        const stop = await subscribeCollection(['wall_posts'], (items) => {
          if (!active) return;
          setPostsDelMur(items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
          setWallStatus('ready');
        }, (error) => {
          console.warn('Wall listener failed:', error);
          if (active) setWallStatus('error');
        });
        if (active) unsubscribe = stop; else stop();
      } catch (error) {
        console.warn('Wall connection failed:', error);
        if (active) setWallStatus('error');
      }
    })();
    return () => { active = false; unsubscribe?.(); };
  }, [wallRetry]);

  useEffect(() => {
    if (!postCommentsOpenId) return undefined;
    let active = true;
    let unsubscribe;
    subscribeCollection(['wall_posts', postCommentsOpenId, 'comments'], (items) => {
      if (active) setWallComments(items.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)));
    }, (error) => {
      console.warn('Wall comments listener failed:', error);
      if (active) Alert.alert(onlineText.error);
    }).then((stop) => { if (active) unsubscribe = stop; else stop(); }).catch((error) => {
      console.warn('Wall comments connection failed:', error);
      if (active) Alert.alert(onlineText.error);
    });
    return () => { active = false; unsubscribe?.(); };
  }, [postCommentsOpenId, onlineText.error]);

  const visiblePosts = postsDelMur.map((post) => ({
    ...post,
    usuari: post.authorName,
    moto: post.vehicleName,
    data: post.createdAt?.toDate?.().toLocaleString(idioma) ?? wallText.now,
    isOwn: post.authorId === wallUser,
    meAgrada: Array.isArray(post.likedBy) && post.likedBy.includes(wallUser),
    likes: Array.isArray(post.likedBy) ? post.likedBy.length : 0,
    comments: post.id === postCommentsOpenId ? (wallComments ?? []).map((comment) => ({
      ...comment, usuari: comment.authorName,
      data: comment.createdAt?.toDate?.().toLocaleString(idioma) ?? wallText.now,
    })) : [],
  }));

  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? chats[0];
  const creatingIndividualChat = selectedGroupContactIds.length === 1;

  const obrirXat = (chat) => {
    setActiveChatId(chat.id);
    setNouMissatge('');
    setChatView('conversation');
  };

  const obrirXatContacte = (contact) => {
    const id = `contact-chat-${contact.id}`;
    setChats((previous) => previous.some((chat) => chat.id === id)
      ? previous
      : [...previous, {
        id,
        name: contact.name,
        isDemo: false,
        isGroup: false,
        contactId: contact.id,
        messages: [],
      }]);
    setActiveChatId(id);
    setNouMissatge('');
    setChatView('conversation');
    setPestanyaActiva('xats');
    Vibration.vibrate(40);
  };

  const tornarAConverses = () => {
    setChatView('list');
    setNouMissatge('');
  };

  const confirmarEliminarXat = (chat) => {
    const name = chat.isDemo ? chatText.demo : chat.name;
    Alert.alert(chatText.deleteChat, `${name}\n\n${chatText.deleteChatConfirm}`, [
      { text: chatText.cancel, style: 'cancel' },
      {
        text: chatText.deleteChat,
        style: 'destructive',
        onPress: () => {
          setChats((previous) => previous.filter((item) => item.id !== chat.id));
          if (activeChatId === chat.id) {
            setActiveChatId(null);
            setNouMissatge('');
          }
          Vibration.vibrate(40);
        },
      },
    ]);
  };

  const obtenirApercuXat = (chat) => {
    const lastMessage = chat.messages[chat.messages.length - 1];
    if (!lastMessage) return chatText.emptyChat;
    if (lastMessage.text) return lastMessage.text;
    if (lastMessage.circuitLap) {
      return `${wallText.sharedLap}: ${lastMessage.circuitLap.circuitName} · ${formatCircuitLapTime(lastMessage.circuitLap.timeMs)}`;
    }
    if (lastMessage.forwardedPost) {
      return lastMessage.forwardedPost.text || wallText.forwardedPost;
    }
    return chatText.emptyChat;
  };

  const alternarComentaris = (postId) => {
    setWallComments(null);
    setPostCommentsOpenId((previous) => (previous === postId ? null : postId));
    setCommentDraft('');
  };

  const alternarMeAgrada = async (post) => {
    try {
      await setWallLike(post.id, !post.meAgrada);
    } catch (error) {
      console.warn('Wall like failed:', error);
      Alert.alert(onlineText.error);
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
    } catch (error) {
      console.warn('Wall comment write failed:', error);
      Alert.alert(onlineText.error);
    } finally { setWallSaving(false); }
  };

  const compartirPublicacio = async (post) => {
    setPostMenuId(null);
    const details = [
      post.text,
      post.circuitOficial && `${wallText.attachedCircuit}: ${post.circuitOficial}`,
      post.circuitLap &&
        `${wallText.sharedLap}: ${post.circuitLap.circuitName} · ${formatCircuitLapTime(post.circuitLap.timeMs)}`,
      post.multimedia && wallText.addMedia,
    ].filter(Boolean);
    const message = `${post.usuari} · ${post.moto}\n\n${details.join('\n') || wallText.forwardedPost}`;

    try {
      await Share.share({ message, title: wallText.sharePost });
    } catch (error) {
      console.error('Error compartint la publicació:', error);
      Alert.alert(wallText.sharePost, wallText.shareError);
    }
  };

  const eliminarPublicacio = (post) => {
    setPostMenuId(null);
    Alert.alert(wallText.deletePostTitle, wallText.deletePostConfirm, [
      { text: wallText.cancel, style: 'cancel' },
      {
        text: wallText.deletePost,
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteWallPost(post.id, post.authorId);
            if (postCommentsOpenId === post.id) setPostCommentsOpenId(null);
          } catch (error) {
            console.warn('Wall delete failed:', error);
            Alert.alert(onlineText.error);
          }
        },
      },
    ]);
  };

  const reenviarPublicacio = (post, chat) => {
    if (!post) {
      setPostToForward(null);
      return;
    }
    const now = new Date();
    const forwardedPost = {
      usuari: post.usuari,
      moto: post.moto,
      text: post.text,
      circuitOficial: post.circuitOficial,
      circuitLap: post.circuitLap,
      multimedia: post.multimedia,
    };
    const message = {
      id: nextLocalId('local-message'),
      usuari: nomConductor,
      text: '',
      hora: now.toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' }),
      forwardedPost,
    };
    setChats((previous) => previous.map((item) =>
      item.id === chat.id
        ? { ...item, messages: [...item.messages, message] }
        : item,
    ));
    setActiveChatId(chat.id);
    setChatView('conversation');
    setPestanyaActiva('xats');
    setPostToForward(null);
    Vibration.vibrate(40);
  };

  const seleccionarMultimedia = async (source) => {
    try {
      if (source === 'camera' && Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(wallText.createTitle, wallText.cameraDenied);
          return;
        }
      }
      const options = { mediaTypes: ['images', 'videos'], quality: 0.8 };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri || !['image', 'video'].includes(asset.type)) {
        throw new Error('Unsupported or missing media asset.');
      }
      setMultimediaAdjuntat({ uri: asset.uri, type: asset.type, mimeType: asset.mimeType });
    } catch (error) {
      console.error('Error seleccionant el fitxer multimèdia:', error);
      Alert.alert(wallText.createTitle, wallText.mediaError);
    }
  };

  const handleCrearPublicacio = async () => {
    const message = nouPostText.trim();
    if (!message && !circuitLapAdjuntat && !multimediaAdjuntat) {
      Alert.alert(wallText.createTitle, wallText.required);
      return;
    }
    if (wallSaving || wallPublishLock.current) return;
    wallPublishLock.current = true;
    setWallSaving(true);
    try {
      await createWallPost({ text: message, authorName: nomConductor, vehicleName: nomVehicle, circuitOficial: circuitAdjuntat?.name, circuitLap: circuitLapAdjuntat, multimedia: multimediaAdjuntat });
    } catch (error) {
      console.error('Wall post write failed:', error);
      const code = error?.code ?? 'N/A';
      const message = error?.message ?? String(error);
      Alert.alert(onlineText.error, `Code: ${code}\n${message}`);
      return;
    } finally { wallPublishLock.current = false; setWallSaving(false); }
    Vibration.vibrate(50);
    setNouPostText('');
    setCircuitAdjuntat(null);
    setCircuitLapAdjuntat(null);
    setMultimediaAdjuntat(null);
    setMostrarCircuits(false);
    setMostrarTempsCircuit(false);
    setModalPostVisible(false);
  };

  const compartirTempsAmbXat = (lap, targetChat = activeChat) => {
    const now = new Date();
    const message = {
      id: nextLocalId('local-message'),
      usuari: nomConductor,
      text: '',
      hora: now.toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' }),
      circuitLap: lap,
    };
    setChats((previous) => previous.map((chat) =>
      chat.id === targetChat?.id
        ? { ...chat, messages: [...chat.messages, message] }
        : chat,
    ));
    if (targetChat) {
      setActiveChatId(targetChat.id);
      setChatView('conversation');
    }
    setPestanyaActiva('xats');
    setPendingLapChatShare(null);
    Vibration.vibrate(40);
  };

  const publicarTempsAlMur = () => {
    if (!pendingLapShare) return;
    const lap = pendingLapShare;
    setCircuitLapAdjuntat(lap);
    setCircuitAdjuntat(null);
    setMultimediaAdjuntat(null);
    setNouPostText('');
    setPestanyaActiva('mur');
    setModalPostVisible(true);
    onLapShareHandled?.();
  };

  const enviarTempsAUnXat = (chat) => {
    if (!pendingLapChatShare) return;
    compartirTempsAmbXat(pendingLapChatShare, chat);
  };

  const renderCircuitLapSelector = (onBack, onSelect) => (
    <View style={styles.meetupFormContainer}>
      <View style={styles.meetupModalHeader}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={wallText.back}
          onPress={onBack}
          style={styles.meetupCloseButton}
        >
          <Ionicons name="arrow-back" size={26} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.meetupFormTitle}>{wallText.selectLap}</Text>
        <View style={styles.meetupHeaderSpacer} />
      </View>
      <FlatList
        data={availableCircuitLaps}
        keyExtractor={(lap) => lap.id}
        ListEmptyComponent={<Text style={styles.meetupNoResults}>{wallText.noLapTimes}</Text>}
        renderItem={({ item: lap }) => (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${lap.circuitName}, ${formatCircuitLapTime(lap.timeMs)}`}
            style={styles.wallCircuitOption}
            onPress={() => onSelect(lap)}
          >
            <View style={styles.wallCircuitText}>
              <Text style={styles.wallCircuitOptionText}>{lap.circuitName}</Text>
              <Text style={styles.circuitLapSummaryMeta}>{lap.driverName} · {lap.vehicle}</Text>
            </View>
            <Text style={styles.circuitLapSummaryTime}>{formatCircuitLapTime(lap.timeMs)}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  const enviarMissatge = () => {
    if (!nouMissatge.trim()) return;
    const message = {
      id: nextLocalId('local-message'),
      usuari: nomConductor,
      text: nouMissatge.trim(),
      hora: new Date().toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' }),
    };
    setChats((previous) => previous.map((chat) =>
      chat.id === activeChatId
        ? { ...chat, messages: [...chat.messages, message] }
        : chat,
    ));
    setNouMissatge('');
  };

  const crearXat = () => {
    const name = nouNomXat.trim();
    if (creatingIndividualChat) {
      const contact = contacts.find((item) => item.id === selectedGroupContactIds[0]);
      if (!contact) {
        Alert.alert(text.friends, text.contactsError);
        return;
      }

      const id = `contact-chat-${contact.id}`;
      setChats((previous) => previous.some((chat) => chat.id === id)
        ? previous
        : [...previous, {
          id,
          name: contact.name,
          isDemo: false,
          isGroup: false,
          contactId: contact.id,
          messages: [],
        }]);
      setActiveChatId(id);
    } else if (!name) {
      Alert.alert(chatText.createTitle, chatText.required);
      return;
    } else {
      const id = nextLocalId('local-chat');
      setChats((previous) => [...previous, {
        id,
        name,
        isDemo: false,
        isGroup: true,
        participants: selectedGroupContactIds,
        messages: [],
      }]);
      setActiveChatId(id);
    }

    setChatView('list');
    setNouNomXat('');
    setSelectedGroupContactIds([]);
    setChatModalVisible(false);
    setNouMissatge('');
    Vibration.vibrate([0, 50, 100, 50]);
  };

  const obrirGestionParticipants = () => {
    setParticipantsModalVisible(true);
  };

  const sortirDelGrup = () => {
    if (!activeChat?.isGroup || activeChat.isDemo) return;
    Alert.alert(chatText.leaveGroupTitle, chatText.leaveGroupConfirm, [
      { text: chatText.cancel, style: 'cancel' },
      {
        text: chatText.leaveGroup,
        style: 'destructive',
        onPress: () => {
          setChats((previous) => previous.filter((chat) => chat.id !== activeChat.id));
          setActiveChatId(null);
          setChatView('list');
          setParticipantsModalVisible(false);
          setNouMissatge('');
          Vibration.vibrate(40);
        },
      },
    ]);
  };

  const tancarModalCrearXat = () => {
    setChatModalVisible(false);
    setNouNomXat('');
    setSelectedGroupContactIds([]);
  };

  const alternarParticipant = (contactId) => {
    setChats((previous) => previous.map((chat) => {
      if (chat.id !== activeChatId) return chat;
      const participants = chat.participants ?? [];
      return {
        ...chat,
        participants: participants.includes(contactId)
          ? participants.filter((id) => id !== contactId)
          : [...participants, contactId],
      };
    }));
  };

  const alternarParticipantNouGrup = (contactId) => {
    setSelectedGroupContactIds((previous) =>
      previous.includes(contactId)
        ? previous.filter((id) => id !== contactId)
        : [...previous, contactId],
    );
  };

  const renderParticipantSelector = (participantIds, onToggle) => {
    if (permissionStatus !== 'granted') {
      return (
        <View style={styles.groupContactsEmpty}>
          {permissionStatus === 'denied' && (
            <Text style={styles.contactsPermissionText}>{chatText.contactPermissionDenied}</Text>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={chatText.requestContacts}
            style={styles.botoPermis}
            onPress={demanarPermisContactes}
            disabled={contactsLoading}
          >
            <Ionicons name="people-circle-outline" size={22} color="#FFF" />
            <Text style={styles.botoPermisText}>
              {contactsLoading ? text.loadingContacts : chatText.requestContacts}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (contactsLoading) {
      return <Text style={styles.groupContactsEmpty}>{text.loadingContacts}</Text>;
    }
    if (contacts.length === 0) {
      return (
        <View style={styles.groupContactsEmpty}>
          <Text style={styles.contactsPermissionText}>{text.noContacts}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={chatText.requestContacts}
            style={styles.botoPermis}
            onPress={carregarContactes}
          >
            <Text style={styles.botoPermisText}>{chatText.requestContacts}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.groupContactsSelector}>
        {participantIds.length === 0 && (
          <Text style={styles.groupContactsEmpty}>{chatText.noParticipants}</Text>
        )}
        <FlatList
          data={contactesOrdenats}
          keyExtractor={(contact) => contact.id}
          keyboardShouldPersistTaps="handled"
          style={styles.groupContactsList}
          renderItem={({ item: contact }) => {
            const selected = participantIds.includes(contact.id);
            return (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${selected ? chatText.removeParticipant : chatText.addParticipant}: ${contact.name}`}
                accessibilityState={{ selected }}
                style={styles.groupContactRow}
                onPress={() => onToggle(contact.id)}
              >
                <View style={styles.contactDetails}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactPhone}>{contact.phone}</Text>
                </View>
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                  size={24}
                  color={selected ? '#39D98A' : '#FF6600'}
                />
              </TouchableOpacity>
            );
          }}
        />
      </View>
    );
  };

  const obrirCrearXat = () => {
    Vibration.vibrate(40);
    setChatModalVisible(true);
  };

  const obrirXatQuedada = (quedada) => {
    const id = `ride-chat-${quedada.id}`;
    setChats((previous) => previous.some((chat) => chat.id === id)
      ? previous
      : [...previous, { id, name: quedada.zona, isDemo: false, isGroup: true, participants: [], messages: [] }]);
    setActiveChatId(id);
    setNouMissatge('');
    setChatView('conversation');
    setPestanyaActiva('xats');
  };

  return (
    <View style={styles.contenidorSocial}>
      <View style={styles.tabsWrapper}>
        {[
          { key: 'mur', label: socialTabLabels.mur, icon: 'newspaper-outline', activeIcon: 'newspaper' },
          { key: 'xats', label: socialTabLabels.xats, icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
          { key: 'rutes', label: (meetupTexts[idioma] ?? meetupTexts.en).tabLabel, icon: 'flag-outline', activeIcon: 'flag' },
          { key: 'amics', label: text.friends, icon: 'people-outline', activeIcon: 'people' },
        ].map((tab) => {
          const isActive = pestanyaActiva === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => {
                setPestanyaActiva(tab.key);
                if (tab.key === 'xats') setChatView('list');
              }}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityLabel={
                tab.key === 'mur'
                  ? 'Mur de contactes'
                  : tab.key === 'xats'
                    ? 'Xats de grup'
                    : tab.key === 'rutes'
                      ? tab.label
                      : text.friends
              }
              accessibilityState={{ selected: isActive }}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={16}
                color={isActive ? '#FF6600' : '#8E8E93'}
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.tabText, isActive && styles.tabTextActive]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 📋 CONTINGUT SEGONS PESTANYA */}
      <View style={{ flex: 1, padding: 12 }}>
        
        {/* PESTANYA A: MUR DE CONTACTES */}
        {pestanyaActiva === 'mur' && (
          <View style={{ flex: 1 }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={wallText.newPost}
              style={styles.wallNewPostButton}
              onPress={() => {
                Vibration.vibrate(40);
                setModalPostVisible(true);
              }}
            >
              <Ionicons name="create-outline" size={20} color="#FFF" />
              <Text style={styles.wallNewPostText}>{wallText.newPost}</Text>
            </TouchableOpacity>
            <Text style={styles.chatLocalNotice}>{wallStatus === 'error' ? onlineText.error : wallStatus === 'loading' ? onlineText.loading : onlineText.notice}</Text>
            {wallStatus === 'error' && (
              <TouchableOpacity accessibilityRole="button" onPress={() => { setWallStatus('loading'); setWallRetry((value) => value + 1); }}>
                <Text style={styles.wallLikeCount}>{onlineText.retry}</Text>
              </TouchableOpacity>
            )}
            <FlatList
              data={visiblePosts}
              keyExtractor={(post) => post.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.wallListContent}
              ListEmptyComponent={(
              <View style={styles.missatgeVuit}>
                <Ionicons name="sad-outline" size={48} color="#666" />
                <Text style={styles.txtMissatgeVuit}>Sense posts en aquest moment</Text>
              </View>
              )}
              renderItem={({ item: post }) => (
                <View key={post.id} style={styles.targetaMur}>
                  <View style={styles.headerMur}>
                    <View style={styles.infoAutor}>
                      <Text style={styles.txtAutor}>{post.usuari}</Text>
                      <Text style={styles.txtMoto}>{post.moto}</Text>
                    </View>
                    <Text style={styles.txtData}>{post.data}</Text>
                    <TouchableOpacity
                      style={styles.botoMenu}
                      accessibilityRole="button"
                      accessibilityLabel={`${wallText.postOptions} ${post.usuari}`}
                      onPress={() => setPostMenuId(post.id)}
                    >
                      <Ionicons name="ellipsis-vertical" size={18} color="#FF6600" />
                    </TouchableOpacity>
                  </View>
                  
                  {!!post.text && <Text style={styles.txtContingutMur}>{post.text}</Text>}
                  {post.multimedia && <WallMedia media={post.multimedia} labels={wallText} />}
                  {post.circuitOficial && (
                    <View style={styles.wallCircuitTag}>
                      <Ionicons name="flag-outline" size={16} color="#FF6600" />
                      <Text style={styles.wallCircuitText}>{wallText.attachedCircuit}: {post.circuitOficial}</Text>
                    </View>
                  )}
                  {post.circuitLap && (
                    <CircuitLapSummary lap={post.circuitLap} label={wallText.sharedLap} />
                  )}
                  
                  <View style={styles.iconesInteraccio}>
                    <TouchableOpacity style={styles.botoLike} onPress={() => alternarMeAgrada(post)}
                      accessibilityRole="button" accessibilityLabel={post.meAgrada ? 'Treure like' : 'Donar like'}>
                      <Ionicons name={post.meAgrada ? 'heart' : 'heart-outline'} size={18} color={post.meAgrada ? '#FF3333' : '#FF6600'} />
                      <Text style={styles.wallLikeCount}>{post.likes} {post.likes === 1 ? 'Like' : 'Likes'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.botoLike, { marginLeft: 16 }]}
                      onPress={() => alternarComentaris(post.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${wallText.comments} ${post.usuari}`}
                      accessibilityState={{ expanded: postCommentsOpenId === post.id }}
                    >
                      <Ionicons name="chatbubble-outline" size={18} color="#FF6600" />
                      <Text style={{ color: '#888', marginLeft: 5, fontSize: 12 }}>
                        {wallText.comments}{postCommentsOpenId === post.id && wallComments ? ` (${post.comments.length})` : ''}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {postCommentsOpenId === post.id && (
                    <View style={styles.wallComments}>
                      {wallComments === null ? <Text style={styles.wallNoComments}>{onlineText.loading}</Text> : post.comments.length === 0 ? (
                        <Text style={styles.wallNoComments}>{wallText.noComments}</Text>
                      ) : (
                        post.comments.map((comment) => (
                          <View key={comment.id} style={styles.wallComment}>
                            <View style={styles.wallCommentHeader}>
                              <Text style={styles.wallCommentAuthor}>{comment.usuari}</Text>
                              <Text style={styles.wallCommentTime}>{comment.data}</Text>
                            </View>
                            <Text style={styles.wallCommentText}>{comment.text}</Text>
                          </View>
                        ))
                      )}
                      <View style={styles.wallCommentComposer}>
                        <TextInput
                          accessibilityLabel={wallText.commentPlaceholder}
                          style={styles.wallCommentInput}
                          placeholder={wallText.commentPlaceholder}
                          placeholderTextColor="#666"
                          value={commentDraft}
                          onChangeText={setCommentDraft}
                          multiline
                          maxLength={500}
                          returnKeyType="send"
                          blurOnSubmit
                          onSubmitEditing={() => enviarComentari(post.id)}
                        />
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={wallText.sendComment}
                          style={[
                            styles.wallCommentSendButton,
                            !commentDraft.trim() && styles.wallCommentSendButtonDisabled,
                          ]}
                          disabled={!commentDraft.trim() || wallSaving}
                          onPress={() => enviarComentari(post.id)}
                        >
                          <Ionicons name="send" size={18} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              )}
            />
          <Modal
            animationType="fade"
            transparent
            visible={postMenuId !== null}
            onRequestClose={() => setPostMenuId(null)}
          >
            <View style={styles.postMenuBackdrop}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={wallText.close}
                style={styles.postMenuDismissArea}
                onPress={() => setPostMenuId(null)}
              />
              <View style={styles.postMenu}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.sharePost}
                  style={styles.postMenuOption}
                  onPress={() => {
                    const post = visiblePosts.find((item) => item.id === postMenuId);
                    if (post) void compartirPublicacio(post);
                    else setPostMenuId(null);
                  }}
                >
                  <Ionicons name="share-outline" size={20} color="#FF6600" />
                  <Text style={styles.postMenuOptionText}>{wallText.sharePost}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.forwardPost}
                  style={styles.postMenuOption}
                  onPress={() => {
                    const post = visiblePosts.find((item) => item.id === postMenuId);
                    setPostMenuId(null);
                    setPostToForward(post ?? null);
                  }}
                >
                  <Ionicons name="arrow-redo-outline" size={20} color="#FF6600" />
                  <Text style={styles.postMenuOptionText}>{wallText.forwardPost}</Text>
                </TouchableOpacity>
                {visiblePosts.find((item) => item.id === postMenuId)?.isOwn && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={wallText.deletePost}
                    style={styles.postMenuOption}
                    onPress={() => {
                      const post = visiblePosts.find((item) => item.id === postMenuId);
                      if (post) eliminarPublicacio(post);
                      else setPostMenuId(null);
                    }}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                    <Text style={[styles.postMenuOptionText, styles.postMenuDeleteText]}>
                      {wallText.deletePost}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Modal>
          <Modal
            animationType="slide"
            visible={postToForward !== null}
            onRequestClose={() => setPostToForward(null)}
          >
            <View style={styles.meetupFormContainer}>
              <View style={styles.meetupModalHeader}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.close}
                  onPress={() => setPostToForward(null)}
                  style={styles.meetupCloseButton}
                >
                  <Ionicons name="close" size={28} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.meetupFormTitle}>{wallText.chooseChat}</Text>
                <View style={styles.meetupHeaderSpacer} />
              </View>
              <FlatList
                data={chats}
                keyExtractor={(chat) => chat.id}
                ListEmptyComponent={<Text style={styles.chatEmptyText}>{chatText.noChats}</Text>}
                renderItem={({ item: chat }) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`${chat.isDemo ? chatText.demo : chat.name} · ${wallText.forwardPost}`}
                    style={styles.wallCircuitOption}
                    onPress={() => reenviarPublicacio(postToForward, chat)}
                  >
                    <Ionicons name="chatbubble-outline" size={18} color="#FF6600" />
                    <Text style={[styles.wallCircuitText, styles.wallCircuitOptionText]}>
                      {chat.isDemo ? chatText.demo : chat.name}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color="#666" />
                  </TouchableOpacity>
                )}
              />
              <Text style={styles.meetupModalNotice}>{chatText.localNotice}</Text>
            </View>
          </Modal>
          <Modal
            animationType="slide"
            visible={modalPostVisible}
            onRequestClose={() => {
              if (wallSaving) return;
              if (mostrarTempsCircuit) setMostrarTempsCircuit(false);
              else if (mostrarCircuits) setMostrarCircuits(false);
              else setModalPostVisible(false);
            }}
          >
            {mostrarTempsCircuit ? (
              renderCircuitLapSelector(
                () => setMostrarTempsCircuit(false),
                (lap) => {
                  setCircuitLapAdjuntat(lap);
                  setMostrarTempsCircuit(false);
                },
              )
            ) : mostrarCircuits ? (
              <View style={styles.meetupFormContainer}>
                <View style={styles.meetupModalHeader}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={wallText.back}
                    onPress={() => setMostrarCircuits(false)}
                    style={styles.meetupCloseButton}
                  >
                    <Ionicons name="arrow-back" size={26} color="#FFF" />
                  </TouchableOpacity>
                  <Text style={styles.meetupFormTitle}>{wallText.selectCircuit}</Text>
                  <View style={styles.meetupHeaderSpacer} />
                </View>
                <FlatList
                  data={officialCircuits}
                  keyExtractor={(circuit) => circuit.name}
                  ListEmptyComponent={<Text style={styles.meetupNoResults}>{wallText.noCircuits}</Text>}
                  renderItem={({ item: circuit }) => (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={circuit.name}
                      accessibilityState={{ selected: circuitAdjuntat?.name === circuit.name }}
                      style={styles.wallCircuitOption}
                      onPress={() => {
                        Vibration.vibrate(30);
                        setCircuitAdjuntat(circuit);
                        setMostrarCircuits(false);
                      }}
                    >
                      <FontAwesome5 name="trophy" size={16} color="#FF6600" />
                      <Text style={[styles.wallCircuitText, styles.wallCircuitOptionText]}>{circuit.name}</Text>
                      <Ionicons name="chevron-forward" size={16} color="#666" />
                    </TouchableOpacity>
                  )}
                />
              </View>
            ) : (
            <ScrollView
              style={styles.meetupFormContainer}
              contentContainerStyle={styles.meetupFormContent}
              keyboardShouldPersistTaps="handled"
              pointerEvents={wallSaving ? 'none' : 'auto'}
            >
              <View style={styles.meetupModalHeader}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.close}
                  onPress={() => setModalPostVisible(false)}
                  style={styles.meetupCloseButton}
                >
                  <Ionicons name="close" size={28} color="#FFF" />
                </TouchableOpacity>
                <Text style={styles.meetupFormTitle}>{wallText.createTitle}</Text>
                <View style={styles.meetupHeaderSpacer} />
              </View>
              <Text style={styles.meetupFormLabel}>{wallText.message}</Text>
              <TextInput
                accessibilityLabel={wallText.message}
                style={[styles.meetupInput, styles.wallTextArea]}
                placeholder={wallText.placeholder}
                placeholderTextColor="#666"
                value={nouPostText}
                onChangeText={setNouPostText}
                multiline
                numberOfLines={5}
                maxLength={MAX_POST_LENGTH}
              />
              <Text style={styles.wallCharacterCount}>
                {MAX_POST_LENGTH - nouPostText.length} {wallText.remaining}
              </Text>
              {multimediaAdjuntat && (
                <View style={styles.wallMediaPreview}>
                  <WallMedia key={multimediaAdjuntat.uri} media={multimediaAdjuntat} labels={wallText} preview />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={wallText.removeMedia}
                    style={styles.wallMediaRemove}
                    onPress={() => setMultimediaAdjuntat(null)}
                  >
                    <Ionicons name="close-circle" size={28} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              )}
              <View style={styles.wallMediaActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.addMedia}
                  style={styles.wallMediaAction}
                  onPress={() => seleccionarMultimedia('library')}
                >
                  <Ionicons name="images-outline" size={20} color="#FF6600" />
                  <Text style={styles.wallMediaActionText}>{wallText.addMedia}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.camera}
                  style={styles.wallMediaAction}
                  onPress={() => seleccionarMultimedia('camera')}
                >
                  <Ionicons name="camera-outline" size={20} color="#FF6600" />
                  <Text style={styles.wallMediaActionText}>{wallText.camera}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.wallSafetyNotice}>
                <Ionicons name="shield-checkmark-outline" size={16} color="#888" />
                <Text style={styles.wallSafetyText}>{wallText.circuitSafety}</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={wallText.attachCircuit}
                style={[styles.wallCircuitSelector, circuitAdjuntat && styles.wallCircuitSelectorActive]}
                onPress={() => {
                  Vibration.vibrate(30);
                  setMostrarCircuits(true);
                }}
              >
                <Ionicons name={circuitAdjuntat ? 'flag' : 'flag-outline'} size={18} color={circuitAdjuntat ? '#00FF00' : '#FFF'} />
                <Text style={[styles.wallCircuitText, styles.wallCircuitButtonText]}>
                  {circuitAdjuntat ? `${wallText.selectedCircuit}: ${circuitAdjuntat.name}` : wallText.attachCircuit}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={wallText.attachLap}
                style={[styles.wallCircuitSelector, circuitLapAdjuntat && styles.wallCircuitSelectorActive]}
                onPress={() => setMostrarTempsCircuit(true)}
              >
                <Ionicons name="timer-outline" size={18} color={circuitLapAdjuntat ? '#00FF00' : '#FFF'} />
                <Text style={[styles.wallCircuitText, styles.wallCircuitButtonText]}>
                  {circuitLapAdjuntat
                    ? `${wallText.sharedLap}: ${circuitLapAdjuntat.circuitName} · ${formatCircuitLapTime(circuitLapAdjuntat.timeMs)}`
                    : wallText.attachLap}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="#FFF" />
              </TouchableOpacity>
              {circuitAdjuntat && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.removeCircuit}
                  style={styles.wallRemoveCircuitButton}
                  onPress={() => setCircuitAdjuntat(null)}
                >
                  <Text style={styles.wallRemoveCircuit}>{wallText.removeCircuit}</Text>
                </TouchableOpacity>
              )}
              {circuitLapAdjuntat && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={wallText.removeLap}
                  style={styles.wallRemoveCircuitButton}
                  onPress={() => setCircuitLapAdjuntat(null)}
                >
                  <Text style={styles.wallRemoveCircuit}>{wallText.removeLap}</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.meetupModalNotice}>{wallSaving ? onlineText.saving : onlineText.notice}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={wallText.publish}
                accessibilityState={{ disabled: wallSaving }}
                disabled={wallSaving}
                style={styles.meetupCreateButton}
                onPress={handleCrearPublicacio}
              >
                <Text style={styles.meetupCreateButtonText}>{wallText.publish}</Text>
              </TouchableOpacity>
            </ScrollView>
            )}
          </Modal>
          </View>
        )}

        {/* PESTANYA B: XAT PRIVAT DE LA COLLA */}
        {pestanyaActiva === 'xats' && (
          <View style={styles.chatScreen}>
            {chatView === 'list' ? (
              <>
                <View style={styles.chatActions}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={chatText.newChat}
                    style={[styles.chatNewButton, styles.chatActionButton]}
                    onPress={obrirCrearXat}
                  >
                    <Ionicons name="add-circle-outline" size={22} color="#FFF" />
                    <Text style={styles.chatNewButtonText}>{chatText.newChat}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={chatText.createGroup}
                    style={[styles.chatNewButton, styles.chatActionButton]}
                    onPress={obrirCrearXat}
                  >
                    <Ionicons name="people-outline" size={20} color="#FFF" style={styles.chatButtonIcon} />
                    <Text style={styles.chatNewButtonText}>{chatText.createGroup}</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.chatLocalNotice}>{chatText.localNotice}</Text>
                <Text style={styles.chatListTitle}>{chatText.conversations}</Text>
                <FlatList
                  style={styles.conversationList}
                  data={chats}
                  keyExtractor={(chat) => chat.id}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <Text style={styles.chatEmptyText}>{chatText.noChats}</Text>
                  }
                  renderItem={({ item: chat }) => {
                    const chatName = chat.isDemo ? chatText.demo : chat.name;
                    const lastMessage = chat.messages[chat.messages.length - 1];
                    return (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${chatText.openChat}: ${chatName}`}
                        accessibilityHint={chatText.deleteChatHint}
                        accessibilityActions={[{ name: 'delete', label: chatText.deleteChat }]}
                        onAccessibilityAction={(event) => {
                          if (event.nativeEvent.actionName === 'delete') confirmarEliminarXat(chat);
                        }}
                        style={styles.conversationRow}
                        onPress={() => obrirXat(chat)}
                        onLongPress={() => confirmarEliminarXat(chat)}
                      >
                        <View style={styles.conversationAvatar}>
                          <Ionicons
                            name={chat.isGroup ? 'people' : 'person'}
                            size={22}
                            color="#FF6600"
                          />
                        </View>
                        <View style={styles.conversationDetails}>
                          <View style={styles.conversationHeading}>
                            <Text numberOfLines={1} style={styles.conversationName}>
                              {chatName}
                            </Text>
                            {!!lastMessage?.hora && (
                              <Text style={styles.conversationTime}>{lastMessage.hora}</Text>
                            )}
                          </View>
                          {chat.isGroup && !chat.isDemo && (
                            <Text style={styles.conversationMeta}>
                              {chatText.group} · {chat.participants?.length ?? 0}
                            </Text>
                          )}
                          <Text numberOfLines={1} style={styles.conversationPreview}>
                            {obtenirApercuXat(chat)}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#777" />
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            ) : (
              <>
                <View style={styles.conversationHeader}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={chatText.backToChats}
                    style={styles.conversationBackButton}
                    onPress={tornarAConverses}
                  >
                    <Ionicons name="arrow-back" size={22} color="#FFF" />
                  </TouchableOpacity>
                  <Text numberOfLines={1} style={styles.conversationHeaderTitle}>
                    {activeChat?.isDemo ? chatText.demo : activeChat?.name}
                  </Text>
                  {activeChat?.isGroup && !activeChat.isDemo ? (
                    <View style={styles.conversationHeaderActions}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${chatText.groupParticipants} (${activeChat.participants?.length ?? 0})`}
                        style={styles.conversationParticipantsButton}
                        onPress={obrirGestionParticipants}
                      >
                        <Ionicons name="people-outline" size={20} color="#FF6600" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={chatText.leaveGroup}
                        style={styles.conversationParticipantsButton}
                        onPress={sortirDelGrup}
                      >
                        <Ionicons name="exit-outline" size={20} color="#FF6B6B" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.conversationHeaderSpacer} />
                  )}
                </View>
                {activeChat?.isGroup && !activeChat.isDemo && (
                  <Text style={styles.conversationMeta}>
                    {chatText.groupParticipants}: {activeChat.participants?.length ?? 0}
                  </Text>
                )}
                <FlatList
                  style={styles.chatMessagesList}
                  data={activeChat?.messages ?? []}
                  keyExtractor={item => item.id}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <Text style={styles.chatEmptyText}>{chatText.emptyChat}</Text>
                  }
                  renderItem={({ item }) => (
                    <View style={styles.bocadilloXat}>
                      <View style={styles.headerXat}>
                        <Text style={styles.txtUsuariXat}>
                          {item.usuari === 'ElMeuNick' ? nomConductor : item.usuari}
                        </Text>
                        <Text style={styles.txtHoraXat}>{item.hora}</Text>
                      </View>
                      {!!item.text && <Text style={styles.txtTextXat}>{item.text}</Text>}
                      {item.circuitLap && (
                        <CircuitLapSummary lap={item.circuitLap} label={wallText.sharedLap} />
                      )}
                      {item.forwardedPost && (
                        <View style={styles.forwardedPost}>
                          <Text style={styles.forwardedPostLabel}>{wallText.forwardedPost}</Text>
                          <Text style={styles.forwardedPostAuthor}>
                            {item.forwardedPost.usuari} · {item.forwardedPost.moto}
                          </Text>
                          {!!item.forwardedPost.text && (
                            <Text style={styles.txtTextXat}>{item.forwardedPost.text}</Text>
                          )}
                          {item.forwardedPost.multimedia && (
                            <WallMedia media={item.forwardedPost.multimedia} labels={wallText} />
                          )}
                          {item.forwardedPost.circuitOficial && (
                            <Text style={styles.forwardedPostDetail}>
                              {wallText.attachedCircuit}: {item.forwardedPost.circuitOficial}
                            </Text>
                          )}
                          {item.forwardedPost.circuitLap && (
                            <CircuitLapSummary
                              lap={item.forwardedPost.circuitLap}
                              label={wallText.sharedLap}
                            />
                          )}
                        </View>
                      )}
                    </View>
                  )}
                />
                <View style={styles.zonaInputXat}>
                  <TextInput
                    style={styles.inputXat}
                    placeholder={chatText.messagePlaceholder}
                    placeholderTextColor="#666"
                    value={nouMissatge}
                    onChangeText={setNouMissatge}
                    multiline
                    maxLength={500}
                    accessibilityLabel={chatText.messageLabel}
                  />
                  <TouchableOpacity
                    style={styles.botoEnviarXat}
                    onPress={enviarMissatge}
                    accessibilityLabel={chatText.send}
                  >
                    <Ionicons name="send" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </>
            )}

            <Modal
              animationType="slide"
              transparent={false}
              visible={chatModalVisible}
              onRequestClose={tancarModalCrearXat}
            >
              <View style={styles.meetupFormContainer}>
                <View style={styles.meetupModalHeader}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={chatText.close}
                    onPress={tancarModalCrearXat}
                    style={styles.meetupCloseButton}
                  >
                    <Ionicons name="close" size={28} color="#FFF" />
                  </TouchableOpacity>
                  <Text style={styles.meetupFormTitle}>{chatText.createTitle}</Text>
                  <View style={styles.meetupHeaderSpacer} />
                </View>

                {!creatingIndividualChat && (
                  <>
                    <Text style={styles.meetupFormLabel}>{chatText.chatName}</Text>
                    <TextInput
                      accessibilityLabel={chatText.chatName}
                      style={styles.meetupInput}
                      placeholder={chatText.chatNamePlaceholder}
                      placeholderTextColor="#666"
                      value={nouNomXat}
                      onChangeText={setNouNomXat}
                      maxLength={60}
                      returnKeyType="done"
                      onSubmitEditing={crearXat}
                    />
                  </>
                )}
                <Text style={styles.meetupFormLabel}>{chatText.selectedParticipants}</Text>
                <Text style={styles.groupContactsPrivacy}>{chatText.contactsPrivacy}</Text>
                <Text style={styles.groupContactsAddLabel}>{chatText.addParticipants}</Text>
                {renderParticipantSelector(selectedGroupContactIds, alternarParticipantNouGrup)}
                <Text style={styles.meetupModalNotice}>{chatText.localNotice}</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={chatText.create}
                  style={styles.meetupCreateButton}
                  onPress={crearXat}
                >
                  <Text style={styles.meetupCreateButtonText}>{chatText.create}</Text>
                </TouchableOpacity>
              </View>
            </Modal>
            <Modal
              animationType="slide"
              transparent={false}
              visible={participantsModalVisible}
              onRequestClose={() => setParticipantsModalVisible(false)}
            >
              <View style={styles.meetupFormContainer}>
                <View style={styles.meetupModalHeader}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={chatText.close}
                    onPress={() => setParticipantsModalVisible(false)}
                    style={styles.meetupCloseButton}
                  >
                    <Ionicons name="close" size={28} color="#FFF" />
                  </TouchableOpacity>
                  <Text style={styles.meetupFormTitle}>{chatText.groupParticipants}</Text>
                  <View style={styles.meetupHeaderSpacer} />
                </View>
                <Text style={styles.groupContactsPrivacy}>{chatText.contactsPrivacy}</Text>
                <Text style={styles.groupContactsAddLabel}>{chatText.currentParticipants}</Text>
                {(activeChat?.participants ?? []).length === 0 ? (
                  <Text style={styles.groupContactsEmpty}>{chatText.noCurrentParticipants}</Text>
                ) : (
                  <ScrollView
                    style={styles.currentParticipantsList}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator
                  >
                    {activeChat.participants
                      .map((participantId) => ({
                        id: participantId,
                        contact: contacts.find((contact) => contact.id === participantId),
                      }))
                      .sort((a, b) => contactCollator.compare(
                        a.contact?.name ?? text.contactFallback,
                        b.contact?.name ?? text.contactFallback,
                      ))
                      .map(({ id: participantId, contact: participant }) => (
                        <View key={participantId} style={styles.currentParticipantRow}>
                          <Ionicons name="person-circle-outline" size={22} color="#FF6600" />
                          <View style={styles.contactDetails}>
                            <Text style={styles.contactName}>
                              {participant?.name ?? text.contactFallback}
                            </Text>
                            {!!participant?.phone && (
                              <Text style={styles.contactPhone}>{participant.phone}</Text>
                            )}
                          </View>
                        </View>
                      ))}
                  </ScrollView>
                )}
                <Text style={styles.groupContactsAddLabel}>{chatText.addParticipants}</Text>
                {activeChat && renderParticipantSelector(
                  activeChat.participants ?? [],
                  alternarParticipant,
                )}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={chatText.close}
                  style={styles.meetupCreateButton}
                  onPress={() => setParticipantsModalVisible(false)}
                >
                  <Text style={styles.meetupCreateButtonText}>{chatText.close}</Text>
                </TouchableOpacity>
              </View>
            </Modal>
          </View>
        )}

        {/* PESTANYA C: LISTAT DE RUTES PÚBLIQUES */}
        <View style={{ flex: 1, display: pestanyaActiva === 'rutes' ? 'flex' : 'none' }}>
          <PestanyaQuedadesComplet idioma={idioma} onOpenChat={obrirXatQuedada} />
        </View>

        {pestanyaActiva === 'amics' && (
          <View style={styles.contactsContainer}>
            <Text style={styles.contactsNotice}>{text.findFriendsSubtitle}</Text>
            <Text style={styles.contactsPrivacy}>{text.contactsLocalOnly}</Text>
            {permissionStatus !== 'granted' ? (
              <View style={styles.contactsPermissionContainer}>
                {contactsLoading ? (
                  <Text style={styles.contactsPermissionText}>{text.loadingContacts}</Text>
                ) : null}
                {permissionStatus === 'denied' && (
                  <Text style={styles.contactsPermissionText}>{text.permissionDenied}</Text>
                )}
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.botoPermis}
                  onPress={demanarPermisContactes}
                  disabled={contactsLoading}
                >
                  <Ionicons name="people-circle-outline" size={22} color="#fff" />
                  <Text style={styles.botoPermisText}>
                    {text.syncContacts}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TextInput
                  accessibilityLabel={text.contactsSearchPlaceholder}
                  style={styles.searchBar}
                  placeholder={text.contactsSearchPlaceholder}
                  placeholderTextColor="#888"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                />
                {contactsLoading ? (
                  <Text style={styles.txtMissatgeVuit}>{text.loadingContacts}</Text>
                ) : contactesFiltrats.length === 0 ? (
                  <Text style={styles.txtMissatgeVuit}>{text.noContacts}</Text>
                ) : (
                  <FlatList
                    data={contactesFiltrats}
                    keyExtractor={(item) => item.id}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => (
                      <View style={styles.contactCard}>
                        <View style={styles.contactDetails}>
                          <Text style={styles.contactName}>{item.name}</Text>
                          <Text style={styles.contactPhone}>{item.phone}</Text>
                        </View>
                        <View style={styles.contactActions}>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`${text.openContactChat}: ${item.name}`}
                            style={styles.contactActionButton}
                            onPress={() => obrirXatContacte(item)}
                          >
                            <Ionicons name="chatbubble-ellipses-outline" size={22} color="#FF6600" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={item.isFriend ? text.friendAdded : text.addFriend}
                            accessibilityState={{ selected: item.isFriend }}
                            style={[styles.contactActionButton, item.isFriend && styles.contactActionButtonActive]}
                            onPress={() => {
                              Vibration.vibrate(40);
                              setContacts((previous) =>
                                previous.map((contact) =>
                                  contact.id === item.id
                                    ? { ...contact, isFriend: !contact.isFriend }
                                    : contact,
                                ),
                              );
                            }}
                          >
                            <Ionicons
                              name={item.isFriend ? 'checkmark-circle' : 'person-add-outline'}
                              size={22}
                              color={item.isFriend ? '#00FF66' : '#fff'}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  />
                )}
              </>
            )}
          </View>
        )}

      </View>
      <Modal
        animationType="fade"
        transparent
        visible={pendingLapShare !== null}
        onRequestClose={onLapShareHandled}
      >
        <View style={styles.postMenuBackdrop}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={wallText.close}
            style={styles.postMenuDismissArea}
            onPress={onLapShareHandled}
          />
          <View style={styles.postMenu}>
            <Text style={styles.lapSharePrompt}>
              {wallText.sharedLap}: {pendingLapShare?.circuitName} ·{' '}
              {formatCircuitLapTime(pendingLapShare?.timeMs ?? 0)}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={wallText.shareLapToWall}
              style={styles.postMenuOption}
              onPress={publicarTempsAlMur}
            >
              <Ionicons name="megaphone-outline" size={20} color="#FF6600" />
              <Text style={styles.postMenuOptionText}>{wallText.shareLapToWall}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={wallText.shareLapToChat}
              style={styles.postMenuOption}
              onPress={() => {
                setPendingLapChatShare(pendingLapShare);
                onLapShareHandled?.();
              }}
            >
              <Ionicons name="chatbubbles-outline" size={20} color="#FF6600" />
              <Text style={styles.postMenuOptionText}>{wallText.shareLapToChat}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="slide"
        visible={pendingLapChatShare !== null}
        onRequestClose={() => setPendingLapChatShare(null)}
      >
        <View style={styles.meetupFormContainer}>
          <View style={styles.meetupModalHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={wallText.close}
              onPress={() => setPendingLapChatShare(null)}
              style={styles.meetupCloseButton}
            >
              <Ionicons name="close" size={28} color="#FFF" />
            </TouchableOpacity>
            <Text style={styles.meetupFormTitle}>{wallText.chooseChat}</Text>
            <View style={styles.meetupHeaderSpacer} />
          </View>
          <FlatList
            data={chats}
            keyExtractor={(chat) => chat.id}
            ListEmptyComponent={<Text style={styles.chatEmptyText}>{chatText.noChats}</Text>}
            renderItem={({ item: chat }) => (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${chat.isDemo ? chatText.demo : chat.name} · ${wallText.sharedLap}`}
                style={styles.wallCircuitOption}
                onPress={() => enviarTempsAUnXat(chat)}
              >
                <Ionicons name="chatbubble-outline" size={18} color="#FF6600" />
                <Text style={[styles.wallCircuitText, styles.wallCircuitOptionText]}>
                  {chat.isDemo ? chatText.demo : chat.name}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#666" />
              </TouchableOpacity>
            )}
          />
          <Text style={styles.meetupModalNotice}>{chatText.localNotice}</Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenidorSocial: {
    flex: 1,
    backgroundColor: '#121212',
  },
  wallNewPostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6600',
    borderRadius: 8,
    minHeight: 48,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  wallNewPostText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    flexShrink: 1,
    marginLeft: 8,
  },
  wallListContent: {
    paddingBottom: 30,
  },
  wallTextArea: {
    minHeight: 120,
    textAlignVertical: 'top',
    paddingTop: 14,
    marginBottom: 8,
  },
  wallCharacterCount: {
    color: '#AAA',
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 16,
  },
  tabsWrapper: {
    flexDirection: 'row',
    backgroundColor: '#121212',
    borderRadius: 12,
    padding: 4,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#262626',
    gap: 4,
  },
  tabItem: {
    flex: 1,
    minWidth: 0,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    paddingHorizontal: 4,
    gap: 5,
  },
  tabItemActive: {
    backgroundColor: '#222222',
    borderWidth: 1,
    borderColor: '#FF6600',
  },
  tabText: {
    flexShrink: 1,
    minWidth: 0,
    color: '#8E8E93',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  contactsContainer: {
    flex: 1,
  },
  contactsNotice: {
    color: '#AAA',
    fontSize: 15,
    lineHeight: 19,
    marginVertical: 20,
    textAlign: 'center',
  },
  contactsPrivacy: {
    color: '#888',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12,
  },
  contactsPermissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    padding: 20,
  },
  contactsPermissionText: {
    color: '#AAA',
    textAlign: 'center',
    marginVertical: 20,
    fontSize: 15,
    lineHeight: 22,
  },
  botoPermis: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#FF6600',
  },
  botoPermisText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  searchBar: {
    backgroundColor: '#1C1C1E',
    color: '#FFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  contactCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
  },
  contactDetails: {
    flex: 1,
    marginRight: 10,
  },
  contactName: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  contactPhone: {
    color: '#888',
    fontSize: 13,
    marginTop: 3,
  },
  contactActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupContactsSelector: {
    flex: 1,
    minHeight: 100,
  },
  groupContactsList: {
    flex: 1,
  },
  groupContactsEmpty: {
    color: '#AAA',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginVertical: 8,
  },
  groupContactsPrivacy: {
    color: '#888',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 8,
  },
  groupContactsAddLabel: {
    color: '#FF6600',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  groupContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  currentParticipantsList: {
    maxHeight: 150,
    marginBottom: 12,
  },
  currentParticipantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  groupParticipantsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  groupParticipantsButtonText: {
    color: '#FFF',
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  contactActionButton: {
    padding: 10,
    borderRadius: 50,
    backgroundColor: '#333',
  },
  contactActionButtonActive: {
    backgroundColor: 'rgba(0, 255, 0, 0.1)',
  },
  
  /* ESTILS MUR */
  missatgeVuit: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  txtMissatgeVuit: {
    color: '#666',
    fontSize: 14,
    marginTop: 12,
  },
  targetaMur: {
    backgroundColor: '#1C1C1E',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  headerMur: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoAutor: {
    flex: 1,
  },
  txtAutor: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  txtMoto: {
    color: '#FF6600',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  txtData: {
    color: '#666666',
    fontSize: 12,
  },
  botoMenu: {
    padding: 8,
  },
  postMenuBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  postMenuDismissArea: {
    flex: 1,
  },
  postMenu: {
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 24,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  postMenuOption: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2C2C2E',
  },
  postMenuOptionText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
  },
  lapSharePrompt: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  postMenuDeleteText: {
    color: '#FF3B30',
  },
  forwardedPost: {
    backgroundColor: '#111',
    borderLeftWidth: 3,
    borderLeftColor: '#FF6600',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  forwardedPostLabel: {
    color: '#FF6600',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  forwardedPostAuthor: {
    color: '#AAA',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  forwardedPostDetail: {
    color: '#DDD',
    fontSize: 12,
    marginTop: 6,
  },
  txtContingutMur: {
    color: '#E5E5EA',
    lineHeight: 22,
    fontSize: 15,
    marginBottom: 12,
  },
  iconesInteraccio: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
  },
  botoLike: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 102, 0, 0.05)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  wallLikeCount: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  wallComments: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
  },
  wallNoComments: {
    color: '#888',
    fontSize: 12,
    marginBottom: 10,
  },
  wallComment: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  wallCommentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  wallCommentAuthor: {
    color: '#FF6600',
    fontSize: 12,
    fontWeight: 'bold',
  },
  wallCommentTime: {
    color: '#666',
    fontSize: 10,
  },
  wallCommentText: {
    color: '#E5E5EA',
    fontSize: 13,
    lineHeight: 19,
  },
  wallCommentComposer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  wallCommentInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    color: '#FFF',
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2C2C2E',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  wallCommentSendButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FF6600',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wallCommentSendButtonDisabled: {
    opacity: 0.45,
  },
  wallCircuitTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  circuitLapSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2C2C2E',
    padding: 12,
    marginVertical: 8,
  },
  circuitLapSummaryDetails: {
    flex: 1,
    marginHorizontal: 8,
  },
  circuitLapSummaryTitle: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  circuitLapSummaryMeta: {
    color: '#999',
    fontSize: 11,
    marginTop: 4,
  },
  circuitLapSummaryTime: {
    color: '#FF6600',
    fontSize: 15,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  wallMedia: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 8,
  },
  wallPreviewSize: {
    height: 180,
  },
  wallPostMedia: {
    height: 200,
    marginTop: 10,
    marginBottom: 5,
  },
  wallMediaPreview: {
    position: 'relative',
    marginBottom: 15,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#1C1C1E',
  },
  wallMediaRemove: {
    position: 'absolute',
    top: 2,
    right: 2,
    padding: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 24,
  },
  wallMediaActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  wallMediaAction: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 6,
    marginHorizontal: 4,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  wallMediaActionText: {
    color: '#FFF',
    fontSize: 13,
    marginLeft: 6,
    fontWeight: 'bold',
    flexShrink: 1,
    textAlign: 'center',
  },
  wallVideoButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#222',
  },
  wallVideoButtonText: {
    color: '#AAA',
    marginTop: 4,
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  wallCircuitSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2C2C2E',
    borderRadius: 6,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#3A3A3C',
  },
  wallCircuitSelectorActive: {
    borderColor: '#00FF00',
    backgroundColor: '#142214',
  },
  wallSafetyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 12,
    borderRadius: 6,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#222',
  },
  wallSafetyText: {
    color: '#888',
    fontSize: 11,
    lineHeight: 16,
    marginLeft: 8,
    flex: 1,
  },
  wallCircuitOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  wallCircuitText: {
    color: '#FFF',
    flex: 1,
    marginHorizontal: 8,
    fontSize: 14,
  },
  wallCircuitOptionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  wallCircuitButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  wallRemoveCircuitButton: {
    alignItems: 'center',
    marginBottom: 20,
  },
  wallRemoveCircuit: {
    color: '#FF3B30',
    fontSize: 12,
    fontWeight: '600',
  },

  /* ESTILS XAT */
  bocadilloXat: {
    backgroundColor: '#1E1E1E',
    padding: 10,
    borderRadius: 8,
    marginVertical: 4,
    maxWidth: '90%',
    marginLeft: 4,
  },
  headerXat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  txtUsuariXat: {
    color: '#FF6600',
    fontWeight: 'bold',
    fontSize: 12,
  },
  txtHoraXat: {
    color: '#666',
    fontWeight: 'normal',
    fontSize: 10,
  },
  txtTextXat: {
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 16,
  },
  zonaInputXat: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 8,
  },
  inputXat: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    height: 48,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    fontSize: 13,
    maxHeight: 96,
  },
  butoEnviarXat: {
    backgroundColor: '#FF6600',
    justifyContent: 'center',
    alignItems: 'center',
    width: 48,
    height: 48,
    borderRadius: 8,
  },
  chatNewButton: {
    minHeight: 48,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: '#FF6600',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  chatScreen: {
    flex: 1,
  },
  chatActionButton: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
  },
  chatButtonIcon: {
    flexShrink: 0,
  },
  chatNewButtonText: {
    color: '#FFF',
    flexShrink: 1,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  chatLocalNotice: {
    color: '#888',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 8,
  },
  chatListTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  conversationList: {
    flex: 1,
  },
  conversationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 76,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderRadius: 10,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  conversationAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2A1A10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  conversationDetails: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  conversationHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  conversationName: {
    flex: 1,
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  conversationTime: {
    color: '#888',
    fontSize: 11,
  },
  conversationMeta: {
    color: '#FF8A3D',
    fontSize: 11,
    marginTop: 3,
  },
  conversationPreview: {
    color: '#AAA',
    fontSize: 12,
    marginTop: 4,
  },
  conversationHeader: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  conversationBackButton: {
    width: 42,
    height: 42,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  conversationHeaderTitle: {
    flex: 1,
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  conversationParticipantsButton: {
    width: 38,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conversationHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 84,
    justifyContent: 'flex-end',
  },
  conversationHeaderSpacer: {
    width: 42,
  },
  chatSelector: {
    flexGrow: 0,
    marginBottom: 8,
  },
  chatSelectorContent: {
    gap: 8,
    paddingVertical: 2,
  },
  chatSelectorChip: {
    maxWidth: 200,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  chatSelectorChipActive: {
    backgroundColor: '#1c130c',
    borderColor: '#FF6600',
  },
  chatSelectorText: {
    color: '#AAA',
    fontSize: 13,
    fontWeight: '600',
  },
  chatSelectorTextActive: {
    color: '#FFF',
  },
  chatMessagesList: {
    flex: 1,
  },
  chatEmptyText: {
    color: '#888',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 32,
  },

  meetupContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  meetupSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    marginTop: 15,
    marginHorizontal: 15,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    height: 48,
  },
  meetupSearchIcon: {
    marginRight: 8,
  },
  meetupTopSearchBar: {
    flex: 1,
    color: '#FFF',
    fontSize: 15,
    paddingVertical: 8,
  },
  meetupDemoNotice: {
    color: '#AAA',
    fontSize: 11,
    lineHeight: 16,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  meetupRectangularAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 8,
    backgroundColor: '#FF6600',
    height: 48,
  },
  meetupRectangularAddButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.8,
  },
  meetupListContent: {
    paddingBottom: 40,
  },
  meetupNoResults: {
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 15,
  },
  meetupCard: {
    backgroundColor: '#1C1C1E',
    marginHorizontal: 15,
    marginBottom: 12,
    padding: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  meetupCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  meetupVehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 102, 0, 0.1)',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  meetupBadgeText: {
    color: '#FF6600',
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  meetupPrivacyTag: {
    color: '#888',
    fontSize: 12,
  },
  meetupZone: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  meetupDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  meetupDetail: {
    color: '#AAA',
    fontSize: 14,
    marginLeft: 6,
    flexShrink: 1,
  },
  meetupCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#2C2C2E',
  },
  meetupOrganizer: {
    color: '#666',
    fontSize: 13,
    flexShrink: 1,
  },
  meetupAttendees: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  meetupAttendeesText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  meetupActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6600',
    borderRadius: 8,
    marginTop: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  meetupActionPending: {
    backgroundColor: '#765412',
  },
  meetupActionAccepted: {
    backgroundColor: '#245C49',
  },
  meetupActionText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 6,
    flexShrink: 1,
    textAlign: 'center',
  },
  meetupFormContainer: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 20,
  },
  meetupFormContent: {
    paddingTop: 20,
    paddingBottom: 40,
  },
  meetupModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  meetupCloseButton: {
    padding: 4,
  },
  meetupFormTitle: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  meetupHeaderSpacer: {
    width: 40,
  },
  meetupFormLabel: {
    color: '#FF6600',
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 8,
    letterSpacing: 1,
  },
  meetupInput: {
    backgroundColor: '#1C1C1E',
    color: '#FFF',
    borderRadius: 8,
    padding: 14,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  meetupStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderRadius: 8,
    padding: 6,
    marginBottom: 20,
    maxWidth: 160,
  },
  meetupStepperButton: {
    backgroundColor: '#2C2C2E',
    width: 40,
    height: 40,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  meetupStepperDisabled: {
    opacity: 0.45,
  },
  meetupStepperText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  meetupStepperValue: {
    flex: 1,
    color: '#FFF',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
  },
  rideVehicleSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  rideVehicleButton: {
    flex: 1,
    backgroundColor: '#1C1C1E',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#2C2C2E',
  },
  rideVehicleButtonActive: {
    borderColor: '#FF6600',
    backgroundColor: '#1c130c',
  },
  rideVehicleButtonText: {
    color: '#FFF',
    marginTop: 6,
    fontWeight: '600',
    fontSize: 12,
  },
  ridePrivacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    padding: 14,
    borderRadius: 8,
    marginBottom: 30,
  },
  ridePrivacyCopy: {
    flex: 1,
    paddingRight: 10,
  },
  ridePrivacyLabel: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  ridePrivacyDescription: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  meetupModalNotice: {
    color: '#AAA',
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 16,
  },
  meetupCreateButton: {
    backgroundColor: '#FF6600',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 40,
  },
  meetupCreateButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
});
