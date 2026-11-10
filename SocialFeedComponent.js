import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, FlatList, Dimensions, Modal, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { seleccionarMediaRuta, seleccionarCamaraDirecta } from './mediaPickerUtils';

const { width } = Dimensions.get('window');

// Sample social wall data for RoadCrew
const MURAL_SOCIAL_MOSTRA = [
  {
    id: 'post_01',
    pilot: 'Rider_Valles99',
    moto: 'Yamaha R6',
    titol: 'Ruta de dissabte pel Montseny! 🏍️💨',
    descripcio: 'Ritme alegre, esmorzar a Santa Fe. Qui s\'apunta amb la Crew?',
    imatgeRuta: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop',
    tipusMedia: 'foto',
    assistents: 14,
    apuntat: false,
    data: '2 h',
    ubicacio: 'Montseny, Catalunya'
  },
  {
    id: 'post_02',
    pilot: 'MotoAdria_92',
    moto: 'Kawasaki Ninja 400',
    titol: 'Espectacular ruta de dimarts al Montsec! 🔥',
    descripcio: 'Carreteres amb corbes infinites. Connexió amb la naturalesa total.',
    imatgeRuta: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop',
    tipusMedia: 'video',
    assistents: 8,
    apuntat: false,
    data: '5 h',
    ubicacio: 'Montsec, Lleida'
  },
  {
    id: 'post_03',
    pilot: 'PinyonesWild',
    moto: 'Honda CB500F',
    titol: 'Taller de seguretat ofensiva - Diumenge 14h 🛞',
    descripcio: 'Millora les teves habilitats de conducció defensiva a pista.',
    imatgeRuta: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop',
    tipusMedia: 'foto',
    assistents: 22,
    apuntat: false,
    data: '1 d',
    ubicacio: 'Circuit de Calafat'
  }
];

export default function SocialFeedComponent() {
  const [posts, setPosts] = useState(MURAL_SOCIAL_MOSTRA);
  const [crearPostVisible, setCrearPostVisible] = useState(false);
  const [novaRutaTitol, setNovaRutaTitol] = useState('');
  const [novaRutaDescripcio, setNovaRutaDescripcio] = useState('');
  const [novaRutaUbicacio, setNovaRutaUbicacio] = useState('');
  const [mediaSeleccionada, setMediaSeleccionada] = useState(null);
  const [tipusMediaNova, setTipusMediaNova] = useState('foto');
  const [creantPost, setCreantPost] = useState(false);

  const alternarAsistencia = (id) => {
    setPosts(prevPosts => prevPosts.map(post => {
      if (post.id === id) {
        return { 
          ...post, 
          apuntat: !post.apuntat, 
          assistents: post.apuntat ? post.assistents - 1 : post.assistents + 1 
        };
      }
      return post;
    }));
  };

  const seleccionarMediaDelGaleria = async () => {
    try {
      const mediaUri = await seleccionarMediaRuta(tipusMediaNova);
      if (mediaUri) {
        setMediaSeleccionada(mediaUri);
      }
    } catch (error) {
      Alert.alert('Error', 'No s\'ha pogut seleccionar la imatge/vídeo');
    }
  };

  const seleccionarMediaDelaCamara = async () => {
    try {
      const mediaUri = await seleccionarCamaraDirecta(tipusMediaNova);
      if (mediaUri) {
        setMediaSeleccionada(mediaUri);
      }
    } catch (error) {
      Alert.alert('Error', 'No s\'ha pogut capturar la imatge/vídeo');
    }
  };

  const crearNovaRuta = async () => {
    if (!novaRutaTitol.trim() || !novaRutaDescripcio.trim()) {
      Alert.alert('Error', 'Si us plau, ompli el títol i la descripció');
      return;
    }

    if (!mediaSeleccionada) {
      Alert.alert('Error', 'Si us plau, selecciona una imatge o vídeo');
      return;
    }

    setCreantPost(true);

    try {
      // TODO: En producció, aquí pujaríem el fitxer al servidor
      // Per ara, creem un post local amb la imatge local
      
      const novaRuta = {
        id: `post_${Date.now()}`,
        pilot: 'Tu Mateix', // TODO: Integrar amb el perfil de l'usuari
        moto: 'La teva moto', // TODO: Obtenir del perfil de l'usuari
        titol: novaRutaTitol,
        descripcio: novaRutaDescripcio,
        imatgeRuta: mediaSeleccionada,
        tipusMedia: tipusMediaNova,
        assistents: 1,
        apuntat: true,
        data: 'Ara',
        ubicacio: novaRutaUbicacio || 'Ubicació no especificada'
      };

      setPosts([novaRuta, ...posts]);
      
      // Netejar els camps
      setNovaRutaTitol('');
      setNovaRutaDescripcio('');
      setNovaRutaUbicacio('');
      setMediaSeleccionada(null);
      setCrearPostVisible(false);

      Alert.alert('Èxit!', 'La teva ruta s\'ha compartit amb la Crew! 🏍️');
    } catch (error) {
      Alert.alert('Error', 'No s\'ha pogut crear la ruta: ' + error.message);
    } finally {
      setCreantPost(false);
    }
  };

  const handleCommentPress = (postId) => {
    // TODO: Implement comments modal
    console.log('Comments for post:', postId);
  };

  const handleLikePress = (postId) => {
    // TODO: Implement likes functionality
    console.log('Like post:', postId);
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Botó flotant per crear nova ruta */}
      <TouchableOpacity 
        style={styles.botoCrearPostFlotant}
        onPress={() => setCrearPostVisible(true)}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Feed de rutes */}
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={styles.cardSocial}>
            {/* Header del Pilot */}
            <View style={styles.cardHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={styles.avatarPilot}>
                  <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 18 }}>
                    {item.pilot[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={styles.txtPilot}>{item.pilot}</Text>
                  <Text style={styles.txtMoto}>{item.moto}</Text>
                  <Text style={styles.txtData}>{item.data} • {item.ubicacio}</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.botoAfegirCrew}>
                <Text style={{ color: '#FF6600', fontWeight: 'bold', fontSize: 11 }}>+ CREW</Text>
              </TouchableOpacity>
            </View>

            {/* Imatge o Miniatura de Vídeo de la Ruta */}
            <View style={{ position: 'relative' }}>
              <Image 
                source={{ uri: item.imatgeRuta }} 
                style={styles.imatgePost}
                defaultSource={require('./assets/logo.png')}
              />
              {item.tipusMedia === 'video' && (
                <View style={styles.iconaPlayVideo}>
                  <Ionicons name="play-circle" size={64} color="rgba(255, 102, 0, 0.85)" />
                </View>
              )}
            </View>

            {/* Peu de la publicació i dades de la ruta */}
            <View style={styles.cardContent}>
              <Text style={styles.txtTitolPost}>{item.titol}</Text>
              <Text style={styles.txtDescripcioPost}>{item.descripcio}</Text>

              {/* Barra d'accions socials */}
              <View style={styles.barraAccions}>
                <TouchableOpacity 
                  style={styles.botoAccio}
                  onPress={() => handleLikePress(item.id)}
                >
                  <Ionicons name="heart-outline" size={18} color="#FF6600" />
                  <Text style={styles.txtAccio}>Estimar</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.botoAccio}
                  onPress={() => handleCommentPress(item.id)}
                >
                  <Ionicons name="chatbubble-outline" size={18} color="#FF6600" />
                  <Text style={styles.txtAccio}>Comentar</Text>
                </TouchableOpacity>

                <View style={styles.botoAccio}>
                  <Ionicons name="people" size={18} color="#FF6600" />
                  <Text style={styles.txtAccio}>{item.assistents}</Text>
                </View>
              </View>

              {/* Botó principal d'apuntar-se */}
              <TouchableOpacity 
                style={[styles.botoApuntar, item.apuntat && styles.botoApuntarActiu]}
                onPress={() => alternarAsistencia(item.id)}
              >
                <Text style={[styles.txtBotoApuntar, item.apuntat && styles.txtBotoApuntarActiu]}>
                  {item.apuntat ? '👊 DINS DE LA RUTA' : '🏍️ APUNTAR-ME A AQUESTA RUTA'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Modal per crear nova ruta */}
      <Modal
        visible={crearPostVisible}
        animationType="slide"
        onRequestClose={() => setCrearPostVisible(false)}
      >
        <View style={styles.modalContainer}>
          {/* Header del Modal */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setCrearPostVisible(false)}>
              <Ionicons name="close" size={28} color="#FF6600" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Comparteix una ruta 🏍️</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Contingut del Modal */}
          <View style={styles.modalContent}>
            {/* Selector de tipus de media */}
            <View style={styles.selectorMedia}>
              <TouchableOpacity 
                style={[styles.botoTipusMedia, tipusMediaNova === 'foto' && styles.botoTipusMediaActiu]}
                onPress={() => setTipusMediaNova('foto')}
              >
                <Ionicons name="image-outline" size={20} color={tipusMediaNova === 'foto' ? '#FF6600' : '#888'} />
                <Text style={[styles.txtTipusMedia, tipusMediaNova === 'foto' && styles.txtTipusMediaActiu]}>Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.botoTipusMedia, tipusMediaNova === 'video' && styles.botoTipusMediaActiu]}
                onPress={() => setTipusMediaNova('video')}
              >
                <Ionicons name="videocam-outline" size={20} color={tipusMediaNova === 'video' ? '#FF6600' : '#888'} />
                <Text style={[styles.txtTipusMedia, tipusMediaNova === 'video' && styles.txtTipusMediaActiu]}>Vídeo</Text>
              </TouchableOpacity>
            </View>

            {/* Preview de media */}
            {mediaSeleccionada && (
              <View style={styles.previewMedia}>
                <Image 
                  source={{ uri: mediaSeleccionada }}
                  style={styles.previewImatge}
                />
                <TouchableOpacity 
                  style={styles.botoCanviarMedia}
                  onPress={() => setMediaSeleccionada(null)}
                >
                  <Ionicons name="close-circle" size={24} color="#FF3333" />
                </TouchableOpacity>
              </View>
            )}

            {/* Botons de selecció de media */}
            {!mediaSeleccionada && (
              <View style={styles.botonesSeleccio}>
                <TouchableOpacity 
                  style={styles.botoSeleccio}
                  onPress={seleccionarMediaDelGaleria}
                >
                  <Ionicons name="images-outline" size={24} color="#FF6600" />
                  <Text style={styles.txtSeleccio}>Galeria</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.botoSeleccio}
                  onPress={seleccionarMediaDelaCamara}
                >
                  <Ionicons name="camera-outline" size={24} color="#FF6600" />
                  <Text style={styles.txtSeleccio}>Càmera</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Campos de entrada */}
            <TextInput
              style={styles.inputPost}
              placeholder="Títol de la ruta"
              placeholderTextColor="#666"
              value={novaRutaTitol}
              onChangeText={setNovaRutaTitol}
              editable={!creantPost}
            />

            <TextInput
              style={[styles.inputPost, { height: 80, textAlignVertical: 'top' }]}
              placeholder="Descripció de la ruta (experiència, dificultats, parades...)"
              placeholderTextColor="#666"
              value={novaRutaDescripcio}
              onChangeText={setNovaRutaDescripcio}
              multiline
              editable={!creantPost}
            />

            <TextInput
              style={styles.inputPost}
              placeholder="Ubicació (exemple: Montseny, Catalunya)"
              placeholderTextColor="#666"
              value={novaRutaUbicacio}
              onChangeText={setNovaRutaUbicacio}
              editable={!creantPost}
            />

            {/* Botó de crear ruta */}
            <TouchableOpacity 
              style={[styles.botoPrincipal, creantPost && { opacity: 0.5 }]}
              onPress={crearNovaRuta}
              disabled={creantPost}
            >
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.txtBotoPrincipal}>
                {creantPost ? 'Creant ruta...' : '✈️ COMPARTIR RUTA AMB LA CREW'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  cardSocial: {
    backgroundColor: '#1E1E1E',
    borderRadius: 14,
    marginHorizontal: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#2D2D2D',
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#161616',
  },
  avatarPilot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6600',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  txtPilot: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  txtMoto: {
    color: '#888888',
    fontSize: 12,
  },
  txtData: {
    color: '#666666',
    fontSize: 11,
    marginTop: 2,
  },
  botoAfegirCrew: {
    borderWidth: 1,
    borderColor: '#FF6600',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    flexShrink: 0,
    marginLeft: 8,
  },
  imatgePost: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
    backgroundColor: '#2D2D2D',
  },
  iconaPlayVideo: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -32,
    marginLeft: -32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  cardContent: {
    padding: 14,
  },
  txtTitolPost: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 6,
  },
  txtDescripcioPost: {
    color: '#B3B3B3',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  barraAccions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    paddingTop: 10,
    marginBottom: 12,
  },
  botoAccio: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  txtAccio: {
    color: '#888888',
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '500',
  },
  botoApuntar: {
    backgroundColor: '#FF6600',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botoApuntarActiu: {
    backgroundColor: '#2D2D2D',
    borderWidth: 1.5,
    borderColor: '#00FF66',
  },
  txtBotoApuntar: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  txtBotoApuntarActiu: {
    color: '#00FF66',
  },
  botoCrearPostFlotant: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF6600',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#161616',
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  selectorMedia: {
    flexDirection: 'row',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
    paddingBottom: 12,
  },
  botoTipusMedia: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  botoTipusMediaActiu: {
    borderColor: '#FF6600',
    backgroundColor: '#1E1E1E',
  },
  txtTipusMedia: {
    color: '#888',
    marginLeft: 8,
    fontWeight: '600',
  },
  txtTipusMediaActiu: {
    color: '#FF6600',
  },
  previewMedia: {
    position: 'relative',
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewImatge: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
    backgroundColor: '#1E1E1E',
  },
  botoCanviarMedia: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 16,
    padding: 4,
  },
  botonesSeleccio: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  botoSeleccio: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#FF6600',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txtSeleccio: {
    color: '#FF6600',
    marginTop: 6,
    fontWeight: 'bold',
    fontSize: 12,
  },
  inputPost: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    borderRadius: 8,
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  botoPrincipal: {
    backgroundColor: '#FF6600',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 8,
  },
  txtBotoPrincipal: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  }
});
