import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { matchesRoute, summarizeRoute, validRoute } from './communityRoutes';
import { createComment, deleteComment, publishOnlineRoute, rateOnlineRoute, subscribeCollection } from './firestoreSocial';
import { ensureFirebaseUser } from './firebaseAuth';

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
    opinions: 'Opinar / Comentaris', comments: 'Comentaris', none: 'Cap comentari encara.',
    unrated: 'Sense valoracions (0 vots)', rating: 'No pots votar les rutes pròpies. Les valoracions comunitàries necessiten comptes connectats.',
    star: 'Estrelles', best: 'Millor valorades (pendent)', send: 'Desar comentari', delete: 'Esborrar',
    commentPlaceholder: 'Comenta l’estat de la ruta', commentNotice: 'Comentaris locals, visibles només en aquest dispositiu.',
    commentError: 'No s’ha pogut desar o esborrar el comentari.', close: 'Tancar comentaris',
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
    opinions: 'Opinar / Comentarios', comments: 'Comentarios', none: 'Todavía no hay comentarios.',
    unrated: 'Sin valoraciones (0 votos)', rating: 'No puedes votar tus propias rutas. Las valoraciones comunitarias necesitan cuentas conectadas.',
    star: 'Estrellas', best: 'Mejor valoradas (pendiente)', send: 'Guardar comentario', delete: 'Eliminar',
    commentPlaceholder: 'Comenta el estado de la ruta', commentNotice: 'Comentarios locales, visibles solo en este dispositivo.',
    commentError: 'No se pudo guardar o eliminar el comentario.', close: 'Cerrar comentarios',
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
    opinions: 'Review / Comments', comments: 'Comments', none: 'No comments yet.',
    unrated: 'Not rated (0 votes)', rating: 'You cannot rate your own routes. Community ratings require connected accounts.',
    star: 'Stars', best: 'Top rated (unavailable)', send: 'Save comment', delete: 'Delete',
    commentPlaceholder: 'Comment on road conditions', commentNotice: 'Local comments are visible only on this device.',
    commentError: 'Could not save or delete the comment.', close: 'Close comments',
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
    opinions: 'Bewerten / Kommentare', comments: 'Kommentare', none: 'Noch keine Kommentare.',
    unrated: 'Keine Bewertung (0 Stimmen)', rating: 'Eigene Routen können nicht bewertet werden. Community-Bewertungen erfordern verbundene Konten.',
    star: 'Sterne', best: 'Bestbewertet (nicht verfügbar)', send: 'Kommentar speichern', delete: 'Löschen',
    commentPlaceholder: 'Straßenzustand kommentieren', commentNotice: 'Lokale Kommentare sind nur auf diesem Gerät sichtbar.',
    commentError: 'Kommentar konnte nicht gespeichert oder gelöscht werden.', close: 'Kommentare schließen',
    chips: ['Guter Asphalt', 'Tolle Aussicht', 'Viele Kurven', 'Achtung Schotter'],
  },
};

export function getCommunityRouteTexts(language) {
  return { ...(translations[language] ?? translations.en), ...(onlineTexts[language] ?? onlineTexts.en) };
}

export default function CommunityRoutesScreen({ language, savedRoutes, historyStatus, onLoadRoute, driverName = 'Rider' }) {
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
  const [openRouteId, setOpenRouteId] = useState(null);
  const [draft, setDraft] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe;
    (async () => {
      try {
        const user = await ensureFirebaseUser();
        if (!active) return;
        setUserId(user.uid);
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
    Alert.alert(text.add, text.confirmation, [
      { text: text.cancel, style: 'cancel' },
      { text: text.confirm, onPress: async () => {
        setSaving(true);
        try {
          await publishOnlineRoute(route);
        } catch (error) {
          console.warn('Community route save failed:', error);
          Alert.alert(text.error);
        } finally {
          setSaving(false);
        }
      } },
    ]);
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
      <View style={styles.search}>
        <Ionicons name="search-outline" size={20} color="#8E8E93" />
        <TextInput accessibilityLabel={text.search} placeholder={text.search} placeholderTextColor="#8E8E93"
          value={query} onChangeText={setQuery} style={styles.searchInput} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Text style={styles.notice}>{text.notice}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: sortBest }} style={styles.button} onPress={() => setSortBest((value) => !value)}>
          <Text style={styles.buttonText}>{sortBest ? text.original : text.best}</Text>
        </TouchableOpacity>
        {status === 'loading' ? <Text style={styles.body}>{text.loading}</Text> : status === 'error' || detailError ? (
          <View><Text style={styles.body}>{text.error}</Text>
            <TouchableOpacity style={styles.button} onPress={() => { setDetailError(false); setStatus('loading'); setRetry((value) => value + 1); }} accessibilityRole="button">
              <Text style={styles.buttonText}>{text.retry}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {filtered.length === 0 && <Text style={styles.body}>{routes.length ? text.noResults : text.empty}</Text>}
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
                <View key={String(route.id)} style={styles.card}>
                  <Text style={styles.title}>{route.name}</Text>
                  {summary.circular && <Text style={styles.badge}>{text.circular}</Text>}
                  <Text style={styles.body}>{summary.itinerary}</Text>
                  <Text style={styles.body}>{text.distance}: {summary.distanceKm.toFixed(1)} km · {summary.durationMinutes === null ? text.duration : `${Math.round(summary.durationMinutes)} min`}</Text>
                  <Text style={styles.badge}>☆ {ratings[routeId] ? (result.average === null ? text.unrated : `${result.average.toFixed(1)} (${result.count})`) : '...'} · {text.comments}: {comments[routeId] ? routeComments.length : '...'}</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                    disabled={commentSaving} style={styles.button} onPress={() => {
                      setOpenRouteId(isOpen ? null : routeId);
                      setDraft('');
                    }}>
                    <Text style={styles.buttonText}>{isOpen ? text.close : text.opinions}</Text>
                  </TouchableOpacity>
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
                            <Ionicons name={value <= myRating ? 'star' : 'star-outline'} size={25} color="#FF6600" />
                          </TouchableOpacity>
                        ))}
                      </View>
                      <Text style={styles.notice}>{text.commentNotice}</Text>
                      <View style={styles.ratingRow}>
                        {text.chips.map((chip) => (
                          <TouchableOpacity key={chip} accessibilityRole="button" style={styles.chip}
                            onPress={() => setDraft((current) => (current ? `${current.trimEnd()} · ${chip}` : chip).slice(0, 1000))}>
                            <Text style={styles.chipText}>{chip}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 16 },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: '#333', backgroundColor: '#1A1A1A' },
  searchInput: { flex: 1, color: '#FFF', paddingHorizontal: 10, fontSize: 16 },
  notice: { color: '#AAA', fontSize: 13, lineHeight: 19, marginVertical: 12 },
  body: { color: '#DDD', fontSize: 15, lineHeight: 21, marginVertical: 4 },
  heading: { color: '#FF6600', fontSize: 16, fontWeight: '700', marginTop: 20 },
  card: { padding: 14, marginBottom: 10, borderRadius: 12, borderWidth: 1, borderColor: '#333', backgroundColor: '#1A1A1A' },
  title: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  badge: { color: '#FF6600', fontSize: 12, fontWeight: '700', marginTop: 4 },
  button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 10, borderRadius: 8, backgroundColor: '#FF6600' },
  buttonText: { color: '#FFF', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.5 },
  ratingRow: { flexDirection: 'row', flexWrap: 'wrap' },
  starButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, marginRight: 6, marginBottom: 6, borderWidth: 1, borderColor: '#FF6600', borderRadius: 12 },
  chipText: { color: '#FF6600', fontWeight: '700' },
  commentInput: { minHeight: 48, color: '#FFF', borderWidth: 1, borderColor: '#333', borderRadius: 8, padding: 12, marginTop: 6 },
  comment: { borderTopWidth: 1, borderColor: '#333', marginTop: 12, paddingTop: 8 },
  deleteButton: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
});
