import React, { useMemo, useState } from 'react';
import { Image, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

export default function FoodStopModal({
  visible, onClose, languageCode, foodTab, setFoodTab, foodSearchQuery, setFoodSearchQuery,
  onSearchOsm, bikerSpots, foodOsmResults, refPt, getDistanceKm, onRouteToRestaurant,
  selectedFoodSpot, setSelectedFoodSpot, newSpotName, setNewSpotName, newSpotRating, setNewSpotRating,
  newSpotComment, setNewSpotComment, newSpotPhotoUri, setNewSpotPhotoUri, shareSpotToWall, setShareSpotToWall,
  savingFoodSpot, onSaveAndRateSpot,
}) {
  const isEs = languageCode === 'es';
  const [sortBy, setSortBy] = useState('dist');
  const [radiusKm, setRadiusKm] = useState(15);

  const combinedList = useMemo(() => {
    const q = foodSearchQuery.trim().toLowerCase();
    const community = (Array.isArray(bikerSpots) ? bikerSpots : []).map((s) => ({
      ...s,
      distKm: refPt ? getDistanceKm(refPt, s) : 0,
      hasRating: Number.isFinite(Number(s.rating)) && Number(s.rating) > 0,
      ratingVal: Number(s.rating) || 0,
    }));
    const osmMapped = (Array.isArray(foodOsmResults) ? foodOsmResults : []).map((o) => {
      const match = community.find((c) => getDistanceKm(c, o) < 0.12);
      return {
        ...o,
        id: match ? match.id : o.id,
        distKm: refPt ? getDistanceKm(refPt, o) : 0,
        hasRating: Boolean(match?.hasRating),
        ratingVal: match ? match.ratingVal : 0,
        notes: match?.notes || o.address || '',
      };
    });
    const all = [...community];
    osmMapped.forEach((o) => {
      if (!all.some((existing) => getDistanceKm(existing, o) < 0.12)) all.push(o);
    });
    return all
      .filter((item) => item.distKm <= radiusKm)
      .filter((item) => !q || String(item.name || '').toLowerCase().includes(q) || String(item.notes || '').toLowerCase().includes(q))
      .sort((a, b) => (sortBy === 'rating' ? b.ratingVal - a.ratingVal || a.distKm - b.distKm : a.distKm - b.distKm));
  }, [bikerSpots, foodOsmResults, refPt, getDistanceKm, radiusKm, foodSearchQuery, sortBy]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 46, paddingHorizontal: 16, paddingBottom: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>{isEs ? '🍽️ Bares y Restaurantes' : '🍽️ Bars i Restaurants'}</Text>
          <TouchableOpacity onPress={onClose}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <TouchableOpacity style={{ flex: 1, backgroundColor: foodTab === 'search' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 9, alignItems: 'center' }} onPress={() => setFoodTab('search')}>
            <Text style={{ color: foodTab === 'search' ? '#0B0D10' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{isEs ? 'Cercanos' : 'Propers'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, backgroundColor: foodTab === 'rate' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 9, alignItems: 'center' }} onPress={() => setFoodTab('rate')}>
            <Text style={{ color: foodTab === 'rate' ? '#0B0D10' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{isEs ? 'Puntuar / Añadir' : 'Puntuar / Afegir'}</Text>
          </TouchableOpacity>
        </View>
        {foodTab === 'detail' && selectedFoodSpot ? (
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} onPress={() => setFoodTab('search')}>
              <Ionicons name="arrow-back" size={20} color="#00E676" />
              <Text style={{ color: '#00E676', fontWeight: '800', fontSize: 13 }}>{isEs ? 'Volver a la lista' : 'Tornar a la llista'}</Text>
            </TouchableOpacity>
            <View style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 14, padding: 14, gap: 8 }}>
              <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '900' }}>{selectedFoodSpot.name}</Text>
              <Text style={{ color: '#FFD600', fontSize: 13, fontWeight: '800' }}>
                {Number(selectedFoodSpot.rating) > 0 ? `★ ${Number(selectedFoodSpot.rating).toFixed(1)}` : (isEs ? '☆ Sin puntuar' : '☆ Sense puntuar')}
                {selectedFoodSpot.category ? ` · ${selectedFoodSpot.category}` : ''}
              </Text>
              {!!selectedFoodSpot.photoUrl && (
                <Image source={{ uri: selectedFoodSpot.photoUrl }} style={{ width: '100%', height: 180, borderRadius: 10 }} resizeMode="cover" />
              )}
              {!!selectedFoodSpot.notes && (
                <Text style={{ color: '#E2E8F0', fontSize: 14, lineHeight: 20 }}>{selectedFoodSpot.notes}</Text>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => onRouteToRestaurant(selectedFoodSpot)}>
                <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 13 }}>{isEs ? '🧭 Ir allí' : '🧭 Anar-hi'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#FFD600', borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} onPress={() => { setNewSpotName(selectedFoodSpot.name || ''); setFoodTab('rate'); }}>
                <Text style={{ color: '#FFD600', fontWeight: '900', fontSize: 13 }}>{isEs ? '⭐ Puntuar / Comentar' : '⭐ Puntuar / Comentar'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 13, marginTop: 4 }}>
              {isEs ? `COMENTARIOS DE MOTEROS (${Array.isArray(selectedFoodSpot.reviews) ? selectedFoodSpot.reviews.length : 0})` : `COMENTARIS DE MOTERS (${Array.isArray(selectedFoodSpot.reviews) ? selectedFoodSpot.reviews.length : 0})`}
            </Text>
            {Array.isArray(selectedFoodSpot.reviews) && selectedFoodSpot.reviews.length > 0 ? (
              selectedFoodSpot.reviews.map((rev, idx) => (
                <View key={`rev-${idx}`} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, padding: 12, gap: 4 }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{rev.authorName || 'Rider'} · <Text style={{ color: '#FFD600' }}>{'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)))}</Text></Text>
                  {!!rev.comment && <Text style={{ color: '#CBD5E1', fontSize: 13 }}>{rev.comment}</Text>}
                </View>
              ))
            ) : (
              <Text style={{ color: '#8A94A6', fontSize: 12 }}>{isEs ? 'Aún no hay comentarios. ¡Sé el primero en opinar!' : 'Encara no hi ha comentaris. Sigues el primer a opinar!'}</Text>
            )}
          </ScrollView>
        ) : foodTab === 'search' ? (
          <ScrollView style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TextInput
                style={{ flex: 1, backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, color: '#FFFFFF' }}
                placeholder={isEs ? 'Filtrar por nombre...' : 'Filtrar per nom...'}
                placeholderTextColor="#8A94A6"
                value={foodSearchQuery}
                onChangeText={setFoodSearchQuery}
              />
              <TouchableOpacity style={{ backgroundColor: '#00E676', borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' }} onPress={() => onSearchOsm(radiusKm)}>
                <Ionicons name="search" size={18} color="#0B0D10" />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 8, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity style={{ flex: 1, backgroundColor: sortBy === 'dist' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 8, alignItems: 'center' }} onPress={() => setSortBy('dist')}>
                  <Text style={{ color: sortBy === 'dist' ? '#0B0D10' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{isEs ? 'Más cercanos' : 'Més propers'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1, backgroundColor: sortBy === 'rating' ? '#00E676' : '#151921', borderRadius: 10, paddingVertical: 8, alignItems: 'center' }} onPress={() => setSortBy('rating')}>
                  <Text style={{ color: sortBy === 'rating' ? '#0B0D10' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{isEs ? '★ Mejor valorados' : '★ Millor valorats'}</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[5, 15, 30, 50].map((km) => (
                  <TouchableOpacity key={`km-${km}`} style={{ flex: 1, backgroundColor: radiusKm === km ? '#FF6600' : '#151921', borderRadius: 10, paddingVertical: 7, alignItems: 'center' }} onPress={() => { setRadiusKm(km); onSearchOsm(km); }}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{km} km</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            {combinedList.map((spot) => (
              <View key={`spot-${spot.id}`} style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <TouchableOpacity style={{ flex: 1 }} onPress={() => { setSelectedFoodSpot(spot); setNewSpotName(spot.name || ''); setFoodTab('detail'); }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{spot.name}</Text>
                  <Text style={{ color: spot.hasRating ? '#FFD600' : '#8A94A6', fontSize: 11, fontWeight: '700', marginTop: 2 }}>
                    {spot.hasRating ? `★ ${spot.ratingVal.toFixed(1)}` : (isEs ? '☆ Sin puntuar' : '☆ Sense puntuar')} · {spot.distKm.toFixed(1)} km
                  </Text>
                  {!!spot.notes && <Text style={{ color: '#8A94A6', fontSize: 11, marginTop: 2 }} numberOfLines={2}>{spot.notes}</Text>}
                </TouchableOpacity>
                <View style={{ gap: 6 }}>
                  <TouchableOpacity style={{ backgroundColor: '#00E676', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'center' }} onPress={() => onRouteToRestaurant(spot)}>
                    <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 11 }}>{isEs ? 'Ir allí' : 'Anar-hi'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: '#0B0D10', borderWidth: 1, borderColor: '#FFD600', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, alignItems: 'center' }} onPress={() => { setSelectedFoodSpot(spot); setNewSpotName(spot.name || ''); setFoodTab('rate'); }}>
                    <Text style={{ color: '#FFD600', fontWeight: '800', fontSize: 10 }}>★ Puntuar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <ScrollView style={{ flex: 1 }}>
            <TextInput style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: '#FFFFFF', marginBottom: 12 }} placeholder={isEs ? 'Nombre del bar o restaurante' : 'Nom del bar o restaurant'} placeholderTextColor="#8A94A6" value={selectedFoodSpot ? selectedFoodSpot.name : newSpotName} onChangeText={(txt) => { setSelectedFoodSpot(null); setNewSpotName(txt); }} />
                        {!selectedFoodSpot && (
              <Text style={{ color: "#FFD600", fontSize: 11, fontWeight: "700", marginBottom: 10 }}>
                {isEs
                  ? "📍 Las coordenadas se toman automáticamente de la ubicación GPS actual del móvil. Si añades un local nuevo, hazlo desde el propio restaurante."
                  : "📍 Les coordenades s’agafen automàticament de la ubicació GPS actual del mòbil. Si afegeixes un local nou, fes-ho des del mateix restaurant."}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={`st-${star}`} onPress={() => setNewSpotRating(star)} style={{ padding: 6 }}>
                  <Ionicons name={star <= newSpotRating ? 'star' : 'star-outline'} size={28} color="#FFD600" />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: '#FFFFFF', minHeight: 74, textAlignVertical: 'top', marginBottom: 12 }} multiline placeholder={isEs ? 'Comentario sobre comida, parking motos...' : 'Comentari sobre el menjar, pàrquing motos...'} placeholderTextColor="#8A94A6" value={newSpotComment} onChangeText={setNewSpotComment} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <TouchableOpacity style={{ flex: 1, backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={async () => { const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 }).catch(() => null); if (res && !res.canceled && res.assets?.[0]?.uri) setNewSpotPhotoUri(res.assets[0].uri); }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{newSpotPhotoUri ? 'Foto ✓' : (isEs ? 'Añadir foto' : 'Afegir foto')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, backgroundColor: shareSpotToWall ? '#00E676' : '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 10, paddingVertical: 10, alignItems: 'center' }} onPress={() => setShareSpotToWall((v) => !v)}>
                <Text style={{ color: shareSpotToWall ? '#0B0D10' : '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{shareSpotToWall ? '✓ Publicar al Mur' : 'Només al mapa'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity disabled={savingFoodSpot} style={{ backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 13, alignItems: 'center' }} onPress={onSaveAndRateSpot}>
              <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 14 }}>{savingFoodSpot ? '...' : (isEs ? 'GUARDAR Y PUNTUAR' : 'DESAR I PUNTUAR')}</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}
