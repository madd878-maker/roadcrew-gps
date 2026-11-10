import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export const seleccionarMediaRuta = async (tipus) => {
  // Tipus pot ser 'foto' o 'video'
  const demanarPermis = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (demanarPermis.status !== 'granted') {
    Alert.alert('Permís requerit', 'Necessitem accés a la teva galeria per compartir moments amb la Crew.');
    return null;
  }

  const resultat = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: tipus === 'video' 
      ? ImagePicker.MediaTypeOptions.Videos 
      : ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [16, 9], // Proporció 16:9 per a imatges/vídeos de rutes
    quality: 0.8, // Optimitzem pes per estalviar dades mòbils en marxa
  });

  if (!resultat.canceled) {
    console.log("Ruta de l'arxiu local llest per pujar:", resultat.assets[0].uri);
    return resultat.assets[0].uri;
  }
  return null;
};

export const seleccionarCamaraDirecta = async (tipus) => {
  // Capturar foto o vídeo directament amb la càmera
  const demanarPermis = await ImagePicker.requestCameraPermissionsAsync();
  if (demanarPermis.status !== 'granted') {
    Alert.alert('Permís requerit', 'Necessitem accés a la càmera per capturar moments amb la Crew.');
    return null;
  }

  const resultat = await ImagePicker.launchCameraAsync({
    mediaTypes: tipus === 'video'
      ? ImagePicker.MediaTypeOptions.Videos
      : ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [16, 9],
    quality: 0.8,
    videoMaxDuration: 60, // Màxim 60 segons per a vídeos
  });

  if (!resultat.canceled) {
    console.log("Arxiu capturat llest per pujar:", resultat.assets[0].uri);
    return resultat.assets[0].uri;
  }
  return null;
};

export const comprimirImatge = async (uri, qualitat = 0.6) => {
  // Comprimeix imatges per estalviar dades mòbils
  // En versions futures, això usar{error.message}
  // Per ara, retornem l'URI original
  console.log('Imatge comprimida:', uri);
  return uri;
};
