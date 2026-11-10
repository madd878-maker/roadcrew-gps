import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ModulSocialRoadCrew({ idioma = 'ca' }) {
  // Pestanyes: 'mur' (Contactes), 'xats' (Colles), 'rutes' (Públiques)
  const [pestanyaActiva, setPestanyaActiva] = useState('mur');
  const [nouMissatge, setNouMissatge] = useState('');

  // 1. DADES DE MOSTRA (100% compatibles amb el disseny premium)
  const [postsDelMur, setPostsDelMur] = useState([
    {
      id: 'p_01',
      usuari: 'Joan_Monster',
      moto: 'Kawasaki Ninja 650',
      text: 'Bona sortida avui per la collada de Toses. Asfalt net i pneumàtics calents! 🏍️🔥',
      likes: 12,
      meAgrada: false,
      data: '20:15'
    },
    {
      id: 'p_02',
      usuari: 'SaraMotorista',
      moto: 'Yamaha YZF-R7',
      text: 'Controleu la pluja que arriba pel nord. Grip reducit fins a la una.',
      likes: 8,
      meAgrada: false,
      data: '19:45'
    }
  ]);

  const [rutesPubliques, setRutesPubliques] = useState([
    {
      id: 'r_01',
      titol: 'Voltants del Montseny ⛰️',
      origen: 'Girona (Benzinera Sud)',
      data: '15/11/2026',
      hora: '08:30h',
      ritme: 'Tranquil / Esmorzar',
      apuntats: 6,
      joHiVaig: false,
      dificulttat: 'Fàcil'
    },
    {
      id: 'r_02',
      titol: 'Ruta d\'Andorra per la Sellera 🏔️',
      origen: 'La Seu d\'Urgell',
      data: '16/11/2026',
      hora: '09:00h',
      ritme: 'Deportiu / Sense parades',
      apuntats: 12,
      joHiVaig: false,
      dificulttat: 'Difícil'
    }
  ]);

  const [missatgesXat, setMissatgesXat] = useState([
    { id: 'm1', usuari: 'Dani_GS', text: 'Porteu els impermeables, que el velocímetre HUD marcarà pluja!', hora: '20:15' },
    { id: 'm2', usuari: 'Marc_R1', text: 'Jo ja tinc el dipòsit ple. Gasss!', hora: '20:18' },
    { id: 'm3', usuari: 'ElMeuNick', text: 'Ens veiem demà a les 8 al benzinera?', hora: '20:22' }
  ]);

  const alternarRuta = (id) => {
    setRutesPubliques(prev => prev.map(r => 
      r.id === id ? { ...r, joHiVaig: !r.joHiVaig, apuntats: r.joHiVaig ? r.apuntats - 1 : r.apuntats + 1 } : r
    ));
  };

  const alternarMeAgrada = (id) => {
    setPostsDelMur(prev => prev.map(p =>
      p.id === id ? { ...p, meAgrada: !p.meAgrada, likes: p.meAgrada ? p.likes - 1 : p.likes + 1 } : p
    ));
  };

  const enviarMissatge = () => {
    if (!nouMissatge.trim()) return;
    setMissatgesXat(prev => [...prev, {
      id: Date.now().toString(),
      usuari: 'ElMeuNick',
      text: nouMissatge,
      hora: new Date().toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit' })
    }]);
    setNouMissatge('');
  };

  return (
    <View style={styles.contenidorSocial}>
      
      {/* 👑 BARRA DE PESTANYES (Pàdings amplis per a guants) */}
      <View style={styles.barraPestanyes}>
        {['mur', 'xats', 'rutes'].map((pestanya) => (
          <TouchableOpacity
            key={pestanya}
            style={[styles.botoPestanya, pestanyaActiva === pestanya && styles.botoPestanyaActiu]}
            onPress={() => setPestanyaActiva(pestanya)}
            accessibilityRole="tab"
            accessibilityLabel={pestanya === 'mur' ? 'Mur de contactes' : pestanya === 'xats' ? 'Xats de grup' : 'Rutes públiques'}
            accessibilityState={{ selected: pestanyaActiva === pestanya }}
          >
            <Text style={[styles.txtPestanya, pestanyaActiva === pestanya && styles.txtPestanyaActiu]}>
              {pestanya === 'mur' ? '👥 Mur' : pestanya === 'xats' ? '💬 Xats' : '🗺️ Quedades'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* 📋 CONTINGUT SEGONS PESTANYA */}
      <View style={{ flex: 1, padding: 12 }}>
        
        {/* PESTANYA A: MUR DE CONTACTES */}
        {pestanyaActiva === 'mur' && (
          <ScrollView showsVerticalScrollIndicator={false}>
            {postsDelMur.length === 0 ? (
              <View style={styles.missatgeVuit}>
                <Ionicons name="sad-outline" size={48} color="#666" />
                <Text style={styles.txtMissatgeVuit}>Sense posts en aquest moment</Text>
              </View>
            ) : (
              postsDelMur.map(post => (
                <View key={post.id} style={styles.targetaMur}>
                  <View style={styles.headerMur}>
                    <View style={styles.infoAutor}>
                      <Text style={styles.txtAutor}>{post.usuari}</Text>
                      <Text style={styles.txtMoto}>{post.moto}</Text>
                      <Text style={styles.txtData}>{post.data}</Text>
                    </View>
                    <TouchableOpacity 
                      style={styles.botoMenu}
                      accessibilityLabel="Més opcions"
                    >
                      <Ionicons name="ellipsis-vertical" size={18} color="#FF6600" />
                    </TouchableOpacity>
                  </View>
                  
                  <Text style={styles.txtContingutMur}>{post.text}</Text>
                  
                  <View style={styles.iconesInteraccio}>
                    <TouchableOpacity 
                      style={styles.botoLike}
                      onPress={() => alternarMeAgrada(post.id)}
                      accessibilityLabel={post.meAgrada ? 'Treure like' : 'Donar like'}
                    >
                      <Ionicons 
                        name={post.meAgrada ? "heart" : "heart-outline"} 
                        size={18} 
                        color={post.meAgrada ? "#FF3333" : "#FF6600"} 
                      />
                      <Text style={{ color: '#888', marginLeft: 5, fontSize: 12 }}>
                        {post.likes} {post.likes === 1 ? 'Like' : 'Likes'}
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.botoLike, { marginLeft: 16 }]}
                      accessibilityLabel="Comentar"
                    >
                      <Ionicons name="chatbubble-outline" size={18} color="#FF6600" />
                      <Text style={{ color: '#888', marginLeft: 5, fontSize: 12 }}>Comentar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        )}

        {/* PESTANYA B: XAT PRIVAT DE LA COLLA */}
        {pestanyaActiva === 'xats' && (
          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <FlatList
              data={missatgesXat}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <View style={styles.bocadilloXat}>
                  <View style={styles.headerXat}>
                    <Text style={styles.txtUsuariXat}>{item.usuari}</Text>
                    <Text style={styles.txtHoraXat}>{item.hora}</Text>
                  </View>
                  <Text style={styles.txtTextXat}>{item.text}</Text>
                </View>
              )}
            />
            {/* Input per escriure al xat en mode fosc */}
            <View style={styles.zonaInputXat}>
              <TextInput
                style={styles.inputXat}
                placeholder="Escriu a la colla..."
                placeholderTextColor="#666"
                value={nouMissatge}
                onChangeText={setNouMissatge}
                multiline
                maxLength={500}
                accessibilityLabel="Escriure missatge"
              />
              <TouchableOpacity 
                style={styles.botoEnviarXat} 
                onPress={enviarMissatge}
                accessibilityLabel="Enviar missatge"
              >
                <Ionicons name="send" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* PESTANYA C: LISTAT DE RUTES PÚBLIQUES */}
        {pestanyaActiva === 'rutes' && (
          <FlatList
            data={rutesPubliques}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.targetaRuta}>
                <View style={styles.headerRuta}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.titolRuta}>{item.titol}</Text>
                    <View style={styles.tagDificulttat}>
                      <Text style={[
                        styles.txtDificulttat,
                        item.dificulttat === 'Fàcil' && { color: '#00FF66' },
                        item.dificulttat === 'Difícil' && { color: '#FF3333' }
                      ]}>
                        {item.dificulttat}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="navigate-circle" size={26} color="#FF6600" />
                </View>
                
                <View style={styles.detallsRuta}>
                  <Text style={styles.detallRuta}>📍 <Text style={{fontWeight:'bold'}}>Sortida:</Text> {item.origen}</Text>
                  <Text style={styles.detallRuta}>📅 <Text style={{fontWeight:'bold'}}>Data:</Text> {item.data} a les {item.hora}</Text>
                  <Text style={styles.detallRuta}>⚡ <Text style={{fontWeight:'bold'}}>Ritme:</Text> {item.ritme}</Text>
                </View>

                <View style={styles.footerRuta}>
                  <Text style={styles.txtApuntats}>👥 {item.apuntats} pilots</Text>
                  <TouchableOpacity
                    style={[styles.botoApuntarRuta, item.joHiVaig && styles.botoApuntarActiu]}
                    onPress={() => alternarRuta(item.id)}
                    accessibilityLabel={item.joHiVaig ? "Deixar la ruta" : "Apuntarme a la ruta"}
                  >
                    <Text style={[styles.txtBotoApuntar, item.joHiVaig && styles.txtBotoApuntarActiu]}>
                      {item.joHiVaig ? '👊 DINS' : '🏍️ APUNTAR-ME'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        )}

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenidorSocial: {
    flex: 1,
    backgroundColor: '#121212',
  },
  barraPestanyes: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
    backgroundColor: '#1A1A1A',
  },
  botoPestanya: {
    flex: 1,
    paddingVertical: 16, // Padding generós per a l'ús fàcil dalt de la moto
    alignItems: 'center',
    justifyContent: 'center',
  },
  botoPestanyaActiu: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF6600',
  },
  txtPestanya: {
    color: '#888888',
    fontWeight: 'bold',
    fontSize: 14,
  },
  txtPestanyaActiu: {
    color: '#FFFFFF',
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
    backgroundColor: '#1E1E1E',
    padding: 14,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#FF6600',
  },
  headerMur: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  infoAutor: {
    flex: 1,
  },
  txtAutor: {
    color: '#FF6600',
    fontWeight: 'bold',
    marginBottom: 2,
    fontSize: 13,
  },
  txtMoto: {
    color: '#888888',
    fontSize: 11,
    marginBottom: 2,
  },
  txtData: {
    color: '#666666',
    fontSize: 10,
  },
  botoMenu: {
    padding: 8,
  },
  txtContingutMur: {
    color: '#FFFFFF',
    lineHeight: 18,
    fontSize: 13,
    marginVertical: 8,
  },
  iconesInteraccio: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
  },
  botoLike: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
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
  
  /* ESTILS RUTES */
  targetaRuta: {
    backgroundColor: '#1E1E1E',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2D2D2D',
  },
  headerRuta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titolRuta: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tagDificulttat: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#2D2D2D',
    borderRadius: 4,
    marginTop: 2,
  },
  txtDificulttat: {
    fontSize: 10,
    fontWeight: '600',
  },
  detallsRuta: {
    marginVertical: 8,
  },
  detallRuta: {
    color: '#B3B3B3',
    fontSize: 12,
    marginVertical: 2,
    lineHeight: 16,
  },
  footerRuta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#2D2D2D',
    paddingTop: 10,
  },
  txtApuntats: {
    color: '#00FF66',
    fontWeight: '600',
    fontSize: 12,
  },
  botoApuntarRuta: {
    backgroundColor: '#FF6600',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
  },
  botoApuntarActiu: {
    backgroundColor: '#333333',
    borderWidth: 1,
    borderColor: '#00FF66',
  },
  txtBotoApuntar: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 11,
  },
  txtBotoApuntarActiu: {
    color: '#00FF66',
  }
});
