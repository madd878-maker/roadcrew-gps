import React, { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matchesRoute, summarizeRoute, validRoute } from './communityRoutes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAllCommunityRoutes, createComment, deleteComment, deleteOnlineRoute, publishOnlineRoute, rateOnlineRoute, subscribeCollection } from './firestoreSocial';
import { ensureFirebaseUser } from './firebaseAuth';

export const ROUTES_HISTORY_STORAGE_KEY = '@roadcrew/routes-history-v1';

const onlineTexts = {
  ca: { notice: 'Rutes públiques compartides a Firestore.', empty: 'Encara no hi ha rutes publicades.', error: 'No s’han pogut carregar o desar les rutes.', add: 'Publicar ruta', confirmation: 'La ruta i els punts de sortida i arribada seran públics.', added: 'Publicada', rating: 'No pots votar la teva pròpia ruta.', commentNotice: 'Els comentaris són públics.', best: 'Millor valorades', original: 'Ordre original' },
  es: { notice: 'Rutas públicas compartidas en Firestore.', empty: 'Todavía no hay rutas publicadas.', error: 'No se pudieron cargar o guardar las rutas.', add: 'Publicar ruta', confirmation: 'La ruta y los puntos de salida y llegada serán públicos.', added: 'Publicada', rating: 'No puedes votar tu propia ruta.', commentNotice: 'Los comentarios son públicos.', best: 'Mejor valoradas', original: 'Orden original' },
  en: { notice: 'Public routes shared on Firestore.', empty: 'No routes have been published yet.', error: 'Could not load or save routes.', add: 'Publish route', confirmation: 'The route and its start and end points will be public.', added: 'Published', rating: 'You cannot rate your own route.', commentNotice: 'Comments are public.', best: 'Top rated', original: 'Original order' },
  fr: { notice: 'Itinéraires publics partagés sur Firestore.', empty: 'Aucun itinéraire publié.', error: 'Impossible de charger ou enregistrer les itinéraires.', add: 'Publier', confirmation: 'L’itinéraire et ses points de départ et d’arrivée seront publics.', added: 'Publié', rating: 'Vous ne pouvez pas noter votre itinéraire.', commentNotice: 'Les commentaires sont publics.', best: 'Mieux notés', original: 'Ordre initial' },
  de: { notice: 'Öffentliche Routen auf Firestore.', empty: 'Noch keine Routen veröffentlicht.', error: 'Routen konnten nicht geladen oder gespeichert werden.', add: 'Route veröffentlichen', confirmation: 'Die Route sowie Start und Ziel werden öffentlich.', added: 'Veröffentlicht', rating: 'Du kannst deine eigene Route nicht bewerten.', commentNotice: 'Kommentare sind öffentlich.', best: 'Bestbewertet', original: 'Ursprüngliche Reihenfolge' },
};

const translations = {
  ca: {
    title: 'Rutes de la Comunitat', search: 'Cerca per població, comarca o ruta',
    local: 'Catàleg local: aquestes rutes només són visibles en aquest dispositiu. Firebase encara no està connectat.',
    empty: 'Encara no hi ha rutes en aquest catàleg local.', noResults: 'No s’han trobat rutes.',
    saved: 'Afegir rutes del teu historial', missing: 'Les rutes sense trajecte desat no es poden afegir.',
    noSaved: 'No hi ha rutes desades amb trajecte disponible.', loading: 'Carregant rutes...',
    historyError: 'No s’ha pogut carregar l’historial.', error: 'No s’han pogut carregar o desar les rutes locals.',
    retry: 'Torna-ho a provar', add: 'Afegir al catàleg local', added: 'Afegida',
    circular: 'Circular', duration: 'Durada no disponible', load: 'Carregar al mapa',
    confirmation: 'Aquesta ruta només es guardarà en aquest dispositiu; encara no es compartirà amb altres usuaris.',
    cancel: 'Cancel·lar', confirm: 'Afegir', distance: 'Distància',
    opinions: 'Valorar / Comentar', comments: 'Comentaris', none: 'Cap comentari encara.',
    unrated: 'Sense valoracions (0 vots)', rating: 'No pots votar les rutes pròpies. Les valoracions comunitàries necessiten comptes connectats.',
    star: 'Estrelles', best: 'Millor valorades (pendent)', send: 'Desar comentari', delete: 'Esborrar',
    commentPlaceholder: 'Comenta l’estat de la ruta', commentNotice: 'Comentaris locals, visibles només en aquest dispositiu.',
    commentError: 'No s’ha pogut desar o esborrar el comentari.', close: 'Tancar comentaris',
    copyToMy: 'Copiar a les meves rutes', copySuccess: 'Ruta copiada a Mis Rutas', copyError: 'No s\'ha pogut copiar la ruta',
    chips: ['Bon asfalt', 'Vistes increïbles', 'Moltes corbes', 'Compte grava'],
  },
  es: {
    title: 'Rutas de la Comunidad', search: 'Busca por población, comarca o ruta',
    local: 'Catálogo local: estas rutas solo son visibles en este dispositivo. Firebase aún no está conectado.',
    empty: 'Aún no hay rutas en este catálogo local.', noResults: 'No se encontraron rutas.',
    saved: 'Añadir rutas de tu historial', missing: 'Las rutas sin recorrido guardado no se pueden añadir.',
    noSaved: 'No hay rutas guardadas con recorrido disponible.', loading: 'Cargando rutas...',
    historyError: 'No se pudo cargar el historial.', error: 'No se pudieron cargar o guardar las rutas locales.',
    retry: 'Reintentar', add: 'Añadir al catálogo local', added: 'Añadida',
    circular: 'Circular', duration: 'Duración no disponible', load: 'Cargar en el mapa',
    confirmation: 'Esta ruta solo se guardará en este dispositivo; todavía no se compartirá con otros usuarios.',
    cancel: 'Cancelar', confirm: 'Añadir', distance: 'Distancia',
    opinions: 'Valorar / Comentar', comments: 'Comentarios', none: 'Todavía no hay comentarios.',
    unrated: 'Sin valoraciones (0 votos)', rating: 'No puedes votar tus propias rutas. Las valoraciones comunitarias necesitan cuentas conectadas.',
    star: 'Estrellas', best: 'Mejor valoradas (pendiente)', send: 'Guardar comentario', delete: 'Eliminar',
    commentPlaceholder: 'Comenta el estado de la ruta', commentNotice: 'Comentarios locales, visibles solo en este dispositivo.',
    commentError: 'No se pudo guardar o eliminar el comentario.', close: 'Cerrar comentarios',
    copyToMy: 'Copiar a mis rutas', copySuccess: 'Ruta copiada a Mis Rutas', copyError: 'No se pudo copiar la ruta',
    chips: ['Buen asfalto', 'Vistas increíbles', 'Muchas curvas', 'Cuidado con la grava'],
  },
  en: {
    title: 'Community Routes', search: 'Search by town, region or route',
    local: 'Local catalogue: these routes are visible only on this device. Firebase is not connected yet.',
    empty: 'There are no routes in this local catalogue yet.', noResults: 'No routes found.',
    saved: 'Add routes from your history', missing: 'Routes without a saved path cannot be added.',
    noSaved: 'No saved routes have a path available.', loading: 'Loading routes...',
    historyError: 'Could not load route history.', error: 'Could not load or save local routes.',
    retry: 'Try again', add: 'Add to local catalogue', added: 'Added',
    circular: 'Circular', duration: 'Duration unavailable', load: 'Load on map',
    confirmation: 'This route will only be stored on this device; it will not yet be shared with other users.',
    cancel: 'Cancel', confirm: 'Add', distance: 'Distance',
    opinions: 'Rate / Comment', comments: 'Comments', none: 'No comments yet.',
    unrated: 'Not rated (0 votes)', rating: 'You cannot rate your own routes. Community ratings require connected accounts.',
    star: 'Stars', best: 'Top rated (unavailable)', send: 'Save comment', delete: 'Delete',
    commentPlaceholder: 'Comment on road conditions', commentNotice: 'Local comments are visible only on this device.',
    commentError: 'Could not save or delete the comment.', close: 'Close comments',
    copyToMy: 'Copy to my routes', copySuccess: 'Route copied to My Routes', copyError: 'Could not copy the route',
    chips: ['Good asphalt', 'Amazing views', 'Many curves', 'Watch for gravel'],
  },
  fr: {
    title: 'Itinéraires de la communauté', search: 'Rechercher par ville, région ou itinéraire',
    local: 'Catalogue local : ces itinéraires ne sont visibles que sur cet appareil. Firebase n’est pas encore connecté.',
    empty: 'Ce catalogue local ne contient aucun itinéraire.', noResults: 'Aucun itinéraire trouvé.',
    saved: 'Ajouter des itinéraires de votre historique', missing: 'Les itinéraires sans tracé enregistré ne peuvent pas être ajoutés.',
    noSaved: 'Aucun itinéraire enregistré ne possède de tracé.', loading: 'Chargement des itinéraires...',
    historyError: 'Impossible de charger l’historique.', error: 'Impossible de charger ou enregistrer les itinéraires locaux.',
    retry: 'Réessayer', add: 'Ajouter au catalogue local', added: 'Ajouté',
    circular: 'Circuit', duration: 'Durée indisponible', load: 'Charger sur la carte',
    confirmation: 'Cet itinéraire sera enregistré uniquement sur cet appareil et ne sera pas encore partagé.',
    cancel: 'Annuler', confirm: 'Ajouter', distance: 'Distance',
    opinions: 'Avis / Commentaires', comments: 'Commentaires', none: 'Aucun commentaire.',
    unrated: 'Sans note (0 vote)', rating: 'Vous ne pouvez pas noter vos itinéraires. Les notes communautaires nécessitent des comptes connectés.',
    star: 'Étoiles', best: 'Mieux notés (indisponible)', send: 'Enregistrer', delete: 'Supprimer',
    commentPlaceholder: 'Commentez l’état de la route', commentNotice: 'Commentaires locaux visibles uniquement sur cet appareil.',
    commentError: 'Impossible d’enregistrer ou supprimer le commentaire.', close: 'Fermer les commentaires',
    copyToMy: 'Copier dans mes itinéraires', copySuccess: 'Itinéraire copié dans Mes itinéraires', copyError: 'Impossible de copier l\'itinéraire',
    chips: ['Bon revêtement', 'Vues incroyables', 'Beaucoup de virages', 'Attention aux graviers'],
  },
  de: {
    title: 'Community-Routen', search: 'Nach Ort, Region oder Route suchen',
    local: 'Lokaler Katalog: Diese Routen sind nur auf diesem Gerät sichtbar. Firebase ist noch nicht verbunden.',
    empty: 'Dieser lokale Katalog enthält noch keine Routen.', noResults: 'Keine Routen gefunden.',
    saved: 'Routen aus deinem Verlauf hinzufügen', missing: 'Routen ohne gespeicherten Streckenverlauf können nicht hinzugefügt werden.',
    noSaved: 'Keine gespeicherte Route enthält einen Streckenverlauf.', loading: 'Routen werden geladen...',
    historyError: 'Routenverlauf konnte nicht geladen werden.', error: 'Lokale Routen konnten nicht geladen oder gespeichert werden.',
    retry: 'Erneut versuchen', add: 'Zum lokalen Katalog hinzufügen', added: 'Hinzugefügt',
    circular: 'Rundroute', duration: 'Dauer nicht verfügbar', load: 'Auf Karte laden',
    confirmation: 'Diese Route wird nur auf diesem Gerät gespeichert und noch nicht mit anderen geteilt.',
    cancel: 'Abbrechen', confirm: 'Hinzufügen', distance: 'Entfernung',
    opinions: 'Bewerten / Kommentieren', comments: 'Kommentare', none: 'Noch keine Kommentare.',
    unrated: 'Keine Bewertung (0 Stimmen)', rating: 'Eigene Routen können nicht bewertet werden. Community-Bewertungen erfordern verbundene Konten.',
    star: 'Sterne', best: 'Bestbewertet (nicht verfügbar)', send: 'Kommentar speichern', delete: 'Löschen',
    commentPlaceholder: 'Straßenzustand kommentieren', commentNotice: 'Lokale Kommentare sind nur auf diesem Gerät sichtbar.',
    commentError: 'Kommentar konnte nicht gespeichert oder gelöscht werden.', close: 'Kommentare schließen',
    copyToMy: 'Zu meinen Routen kopieren', copySuccess: 'Route zu Meine Routen kopiert', copyError: 'Route konnte nicht kopiert werden',
    chips: ['Guter Asphalt', 'Tolle Aussicht', 'Viele Kurven', 'Achtung Schotter'],
  },
};

export function getCommunityRouteTexts(language) {
  return { ...(translations[language] ?? translations.en), ...(onlineTexts[language] ?? onlineTexts.en) };
}

export default function CommunityRoutesScreen(props) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  return <CommunityRoutesInner {...props} isLandscape={isLandscape} />;
}
function CommunityRoutesInner({ language, savedRoutes, historyStatus, onLoadRoute, onCopyRoute, driverName = 'Rider' }) {
  const text = getCommunityRouteTexts(language);
  const [query, setQuery] = useState('');
  const [routes, setRoutes] = useState([]);
  const [status, setStatus] = useState('loading');
  const [detailError, setDetailError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [comments, setComments] = useState({});
  const [ratings, setRatings] = useState({});
  const [userId, setUserId] = useState(null);
  const [sortBest, setSortBest] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const [openRouteId, setOpenRouteId] = useState(null);
  const [draft, setDraft] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe;
    (async () => {
      try {
        const user = await ensureFirebaseUser();
        if (!active || !user?.uid) return;
        setUserId(user.uid);
        const alreadyCleared = await AsyncStorage.getItem('@roadcrew/community-samples-cleared-v1');
        if (!alreadyCleared) {
          await clearAllCommunityRoutes().catch(() => {});
          await AsyncStorage.setItem('@roadcrew/community-samples-cleared-v1', '1').catch(() => {});
        }
        const stop = await subscribeCollection(['community_routes'], (items) => {
          if (!active) return;
          const valid = items.filter(validRoute);
          if (valid.length !== items.length) console.warn('Invalid community route documents omitted');
          setRoutes(valid);
          setStatus('ready');
        }, (error) => { console.warn('Community routes listener failed:', error); if (active) setStatus('error'); });
        if (active) unsubscribe = stop; else stop();
      } catch (error) {
        console.warn('Community routes connection failed:', error);
        if (active) setStatus('error');
      }
    })();
    return () => { active = false; unsubscribe?.(); };
  }, [retry]);

  const routeIds = JSON.stringify(routes.map((route) => route.id).sort());
  useEffect(() => {
    let active = true;
    const unsubscribers = [];
    JSON.parse(routeIds).forEach((id) => {
      ['comments', 'ratings'].forEach((kind) => {
        subscribeCollection(['community_routes', id, kind], (items) => {
          if (!active) return;
          const setter = kind === 'comments' ? setComments : setRatings;
          setter((previous) => ({ ...previous, [id]: items }));
        }, (error) => {
          console.warn(`Community route ${kind} listener failed:`, error);
          if (active) setDetailError(true);
        }).then((stop) => { if (active) unsubscribers.push(stop); else stop(); }).catch((error) => {
          console.warn(`Community route ${kind} connection failed:`, error);
          if (active) setDetailError(true);
        });
      });
    });
    return () => { active = false; unsubscribers.forEach((stop) => stop()); };
  }, [routeIds, retry]);

  const addRoute = (route) => {
    setConfirmModal({
      title: text.add,
      message: text.confirmation,
      confirmText: text.confirm,
      danger: false,
      onConfirm: async () => {
        setConfirmModal(null);
        setSaving(true);
        try {
          await publishOnlineRoute(route);
        } catch (error) {
          Alert.alert(text.error);
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const handleCopyRoute = async (route) => {
    try {
      if (!validRoute(route)) {
        Alert.alert(text.copyError);
        return;
      }

      // Create new route with unique ID and timestamp
      const copiedRoute = {
        ...route,
        id: `${route.id}-copy-${Date.now()}`,
        name: `${route.name} (copia)`,
        createdAt: new Date().toISOString(),
      };

      // Get existing routes
      const existing = await AsyncStorage.getItem(ROUTES_HISTORY_STORAGE_KEY);
      const routes = existing ? JSON.parse(existing) : [];

      // Add copied route to the beginning
      const updated = [copiedRoute, ...routes];

      // Save to AsyncStorage
      await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(updated));

      Alert.alert(text.copySuccess);

      // Notify parent if callback provided
      if (onCopyRoute) {
        onCopyRoute(copiedRoute, updated);
      }
    } catch (error) {
      console.warn('Copy route failed:', error);
      Alert.alert(text.copyError);
    }
  };

  const score = (id) => {
    const values = (ratings[id] ?? []).filter((item) => Number.isInteger(item.value) && item.value >= 1 && item.value <= 5);
    return { count: values.length, average: values.length ? values.reduce((sum, item) => sum + item.value, 0) / values.length : null };
  };
  const filtered = routes.filter((route) => matchesRoute(route, query));
  if (sortBest) filtered.sort((a, b) => (score(b.id).average ?? -1) - (score(a.id).average ?? -1));
  const eligible = savedRoutes.filter(validRoute);
  return (
    <View style={styles.container}>
      <View style={isLandscape ? { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 } : undefined}>
        <View style={[styles.search, isLandscape && { flex: 1, marginBottom: 0, height: 42 }]}>
          <Ionicons name="search-outline" size={20} color="#8E8E93" />
          <TextInput accessibilityLabel={text.search} placeholder={text.search} placeholderTextColor="#8E8E93"
            value={query} onChangeText={setQuery} style={styles.searchInput} />
        </View>
        {isLandscape && (
          <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: sortBest }} style={[styles.button, { marginTop: 0, paddingHorizontal: 14, height: 42, justifyContent: 'center' }]} onPress={() => setSortBest((value) => !value)}>
            <Text style={styles.buttonText}>{sortBest ? text.original : text.best}</Text>
          </TouchableOpacity>
        )}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        {!isLandscape && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 14, padding: 12, marginTop: 10, marginBottom: 4 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="map-outline" size={18} color="#00E676" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{text.title}</Text>
                <Text style={{ color: '#8A94A6', fontSize: 12, marginTop: 2 }}>{text.notice}</Text>
              </View>
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: sortBest }} style={styles.button} onPress={() => setSortBest((value) => !value)}>
              <Text style={styles.buttonText}>{sortBest ? text.original : text.best}</Text>
            </TouchableOpacity>
          </>
        )}
        {status === 'loading' ? <Text style={styles.body}>{text.loading}</Text> : status === 'error' || detailError ? (
          <View><Text style={styles.body}>{text.error}</Text>
            <TouchableOpacity style={styles.button} onPress={() => { setDetailError(false); setStatus('loading'); setRetry((value) => value + 1); }} accessibilityRole="button">
              <Text style={styles.buttonText}>{text.retry}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {filtered.length === 0 && <Text style={styles.body}>{routes.length ? text.noResults : text.empty}</Text>}
            <View style={isLandscape ? { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' } : undefined}>
            {filtered.map((route) => {
              const summary = summarizeRoute(route);
              const routeId = String(route.id);
              const routeComments = comments[routeId] ?? [];
              const routeRatings = ratings[routeId] ?? [];
              const result = score(routeId);
              const myRating = routeRatings.find((rating) => rating.id === userId)?.value ?? 0;
              const ownRoute = route.authorId === userId;
              const isOpen = openRouteId === routeId;
              return (
                <View key={String(route.id)} style={[styles.card, isLandscape && { width: '48.8%' }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={[styles.title, { flex: 1 }]}>{route.name}</Text>
                    {ownRoute && (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${text.delete}: ${route.name}`}
                        style={{ padding: 6, borderRadius: 10, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#FF5252' }}
                        onPress={() => {
                          setConfirmModal({
                            title: text.delete,
                            message: `${text.delete}: "${route.name}"?`,
                            confirmText: text.delete,
                            danger: true,
                            onConfirm: async () => {
                              setConfirmModal(null);
                              try {
                                await deleteOnlineRoute(route.id);
                              } catch (err) {
                                Alert.alert(text.error);
                              }
                            },
                          });
                        }}
                      >
                        <Ionicons name="trash-outline" size={18} color="#FF5252" />
                      </TouchableOpacity>
                    )}
                  </View>
                  {(route.isCircular ?? summary.circular) && <Text style={styles.badge}>{text.circular}</Text>}
                  {!!route.routeType && <Text style={[styles.badge, { color: '#00E676' }]}>🏍️ {route.routeType}</Text>}
                  <Text style={styles.body}>{summary.itinerary}</Text>
                  {!!route.description && <Text style={[styles.body, { color: '#B0BEC5', fontStyle: 'italic' }]}>{route.description}</Text>}
                  <Text style={styles.body}>{text.distance}: {summary.distanceKm.toFixed(1)} km · {summary.durationMinutes === null ? text.duration : `${Math.round(summary.durationMinutes)} min`}</Text>
                  <Text style={styles.badge}>☆ {ratings[routeId] ? (result.average === null ? text.unrated : `${result.average.toFixed(1)} (${result.count})`) : '...'} · {text.comments}: {comments[routeId] ? routeComments.length : '...'}</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                      disabled={commentSaving} style={[styles.button, { flex: 1, marginTop: 0 }]} onPress={() => {
                        setOpenRouteId(isOpen ? null : routeId);
                        setDraft('');
                      }}>
                      <Text style={styles.buttonText}>{isOpen ? text.close : text.opinions}</Text>
                    </TouchableOpacity>
                    {!ownRoute && (
                      <TouchableOpacity accessibilityRole="button" accessibilityLabel={text.copyToMy}
                        disabled={commentSaving} style={[styles.button, { flex: 1, marginTop: 0, backgroundColor: '#1B5E20' }]}
                        onPress={() => handleCopyRoute(route)}>
                        <Text style={styles.buttonText}>{text.copyToMy}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {isOpen && (
                    <View>
                      {ownRoute && <Text style={styles.notice}>{text.rating}</Text>}
                      <View style={styles.ratingRow}>
                        {[1, 2, 3, 4, 5].map((value) => (
                          <TouchableOpacity key={value} accessibilityRole="button"
                            accessibilityLabel={`${value} ${text.star}`} accessibilityState={{ disabled: ownRoute || commentSaving || !ratings[routeId], selected: myRating === value }}
                            disabled={ownRoute || commentSaving || !ratings[routeId]} style={[styles.starButton, (ownRoute || !ratings[routeId]) && styles.disabled]}
                            onPress={async () => {
                              setCommentSaving(true);
                              try { await rateOnlineRoute(routeId, value); }
                              catch (error) { console.warn('Route rating failed:', error); Alert.alert(text.error); }
                              finally { setCommentSaving(false); }
                            }}>
                            <Ionicons name={value <= myRating ? 'star' : 'star-outline'} size={25} color="#00E676" />
                          </TouchableOpacity>
                        ))}
                      </View>
                      <Text style={styles.notice}>{text.commentNotice}</Text>

                      <TextInput value={draft} onChangeText={setDraft} maxLength={1000}
                        multiline accessibilityLabel={text.commentPlaceholder} placeholder={text.commentPlaceholder}
                        placeholderTextColor="#8E8E93" style={styles.commentInput} />
                      <TouchableOpacity accessibilityRole="button"
                        accessibilityState={{ disabled: commentSaving || !draft.trim() }}
                        disabled={commentSaving || !draft.trim()}
                        style={[styles.button, (commentSaving || !draft.trim()) && styles.disabled]}
                        onPress={async () => {
                          setCommentSaving(true);
                          try {
                            await createComment('community_routes', routeId, draft, driverName.trim() || 'Rider');
                            setDraft('');
                          } catch (error) {
                            console.warn('Community comment save failed:', error);
                            Alert.alert(text.commentError);
                          } finally {
                            setCommentSaving(false);
                          }
                        }}>
                        <Text style={styles.buttonText}>{text.send}</Text>
                      </TouchableOpacity>
                      {comments[routeId] && routeComments.length === 0 && <Text style={styles.notice}>{text.none}</Text>}
                      {routeComments.map((comment) => (
                        <View key={comment.id} style={styles.comment}>
                          <Text style={styles.body}>{comment.text}</Text>
                          {comment.authorId === userId && <TouchableOpacity accessibilityRole="button"
                            accessibilityLabel={`${text.delete}: ${comment.text}`}
                            accessibilityState={{ disabled: commentSaving }} disabled={commentSaving}
                            style={styles.deleteButton} onPress={async () => {
                              setCommentSaving(true);
                              try {
                                await deleteComment('community_routes', routeId, comment.id, comment.authorId);
                              } catch (error) {
                                console.warn('Community comment delete failed:', error);
                                Alert.alert(text.commentError);
                              } finally {
                                setCommentSaving(false);
                              }
                            }}>
                            <Text style={styles.chipText}>{text.delete}</Text>
                          </TouchableOpacity>}
                        </View>
                      ))}
                    </View>
                  )}
                  <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={() => onLoadRoute(route)}>
                    <Text style={styles.buttonText}>{text.load}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
            </View>
          </>
        )}
        <Text style={styles.heading}>{text.saved}</Text>
        <Text style={styles.notice}>{text.missing}</Text>
        {historyStatus === 'loading' ? <Text style={styles.body}>{text.loading}</Text>
          : historyStatus === 'error' ? <Text style={styles.body}>{text.historyError}</Text>
          : eligible.length === 0 ? <Text style={styles.body}>{text.noSaved}</Text>
          : eligible.map((route) => {
            const added = routes.some((item) => item.authorId === userId && item.sourceId === String(route.id));
            return (
              <View key={String(route.id)} style={styles.card}>
                <Text style={styles.title}>{route.name}</Text>
                <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: saving || status !== 'ready' || detailError || added }}
                  disabled={saving || status !== 'ready' || detailError || added} style={[styles.button, (saving || status !== 'ready' || detailError || added) && styles.disabled]}
                  onPress={() => addRoute(route)}>
                  <Text style={styles.buttonText}>{added ? text.added : text.add}</Text>
                </TouchableOpacity>
              </View>
            );
          })}
      </ScrollView>
      <Modal visible={Boolean(confirmModal)} transparent animationType="fade" onRequestClose={() => setConfirmModal(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#151921', borderRadius: 16, padding: 20, borderWidth: 1.5, borderColor: '#00E676' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Ionicons name={confirmModal?.danger ? 'alert-circle-outline' : 'navigate-circle-outline'} size={24} color="#00E676" />
              <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '800', flex: 1 }}>{confirmModal?.title}</Text>
            </View>
            <Text style={{ color: '#E0E6ED', fontSize: 14, lineHeight: 20, marginBottom: 18 }}>{confirmModal?.message}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', alignItems: 'center', justifyContent: 'center' }} onPress={() => setConfirmModal(null)}>
                <Text style={{ color: '#8A94A6', fontWeight: '700', fontSize: 14 }}>{text.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', alignItems: 'center', justifyContent: 'center' }} onPress={() => confirmModal?.onConfirm?.()}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>{confirmModal?.confirmText}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 12, backgroundColor: '#0B0D10' },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: '#252C3A', backgroundColor: '#151921' },
  searchInput: { flex: 1, color: '#FFFFFF', paddingHorizontal: 10, fontSize: 15 },
  notice: { color: '#8A94A6', fontSize: 13, lineHeight: 19, marginVertical: 10 },
  body: { color: '#E0E6ED', fontSize: 14, lineHeight: 20, marginVertical: 4 },
  heading: { color: '#8A94A6', fontSize: 12, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 18, marginBottom: 8 },
  card: { padding: 14, marginBottom: 12, borderRadius: 14, borderWidth: 1, borderColor: '#252C3A', backgroundColor: '#151921' },
  title: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  badge: { color: '#00E676', fontSize: 12, fontWeight: '700', marginTop: 4 },
  button: { minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, marginTop: 10, borderRadius: 12, backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676' },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.45, borderColor: '#252C3A' },
  ratingRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  starButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, marginRight: 6, marginBottom: 6, borderWidth: 1, borderColor: '#00E676', backgroundColor: '#0B0D10', borderRadius: 12 },
  chipText: { color: '#00E676', fontWeight: '700', fontSize: 13 },
  commentInput: { minHeight: 46, color: '#FFFFFF', backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, padding: 12, marginTop: 6 },
  comment: { borderTopWidth: 1, borderColor: '#252C3A', marginTop: 12, paddingTop: 8 },
  deleteButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
});
