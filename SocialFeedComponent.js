import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, FlatList, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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

  const handleCommentPress = (postId) => {
    // TODO: Implement comments modal
    console.log('Comments for post:', postId);
  };

  const handleLikePress = (postId) => {
    // TODO: Implement likes functionality
    console.log('Like post:', postId);
  };

  return (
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
  }
});
