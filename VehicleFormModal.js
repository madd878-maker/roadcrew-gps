import React from 'react';
import { Alert, Image, Modal, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from './AppStyles';
import { DRIVER_PROFILE_STORAGE_KEY } from './appHelpers';
import { syncUserGarageToCloud, uploadVehiclePhoto } from './firestoreSocial';

export default function VehicleFormModal({ vehicleFormModal, setVehicleFormModal, garageUploading, setGarageUploading, vehicles, setVehicles, selectedVehicleId, setSelectedVehicleId, driverName, driverAvatarUrl, handleRemoveVehicle, t }) {
  if (!vehicleFormModal) return null;

  const handlePickPhotos = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.82 });
      if (res.canceled || !Array.isArray(res.assets)) return;
      setGarageUploading(true);
      const urls = [];
      for (const a of res.assets) {
        if (!a?.uri) continue;
        let finalUrl = null;
        try { finalUrl = await uploadVehiclePhoto(vehicleFormModal.id, a.uri); } catch {}
        if (!finalUrl && FileSystem.documentDirectory) {
          try {
            const dest = `${FileSystem.documentDirectory}garage_${vehicleFormModal.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
            await FileSystem.copyAsync({ from: a.uri, to: dest });
            finalUrl = dest;
          } catch {}
        }
        if (finalUrl) urls.push(finalUrl);
      }
      if (urls.length > 0) {
        setVehicleFormModal((p) => {
          if (!p) return p;
          const next = [...(Array.isArray(p.photos) ? p.photos : []), ...urls];
          return { ...p, photos: next, coverPhoto: p.coverPhoto || next[0] || '' };
        });
      }
    } finally { setGarageUploading(false); }
  };

  const handleSave = () => {
    const { isNew, ...cleanVehicle } = vehicleFormModal;
    const nextVehicles = isNew ? [...vehicles, cleanVehicle] : vehicles.map((item) => (item.id === cleanVehicle.id ? cleanVehicle : item));
    const nextSelId = isNew && !selectedVehicleId ? cleanVehicle.id : selectedVehicleId;
    setVehicles(nextVehicles);
    if (isNew && !selectedVehicleId) setSelectedVehicleId(cleanVehicle.id);
    setVehicleFormModal(null);
    AsyncStorage.setItem(DRIVER_PROFILE_STORAGE_KEY, JSON.stringify({ driverName, driverAvatarUrl, vehicles: nextVehicles, selectedVehicleId: nextSelId })).catch(() => {});
    const actV = nextVehicles.find((item) => item.id === nextSelId) || nextVehicles[0];
    void syncUserGarageToCloud({ name: driverName, vehicle: actV?.name || '', vehicles: nextVehicles, selectedVehicleId: nextSelId }).catch(() => {});
  };
  return (
    <Modal visible={vehicleFormModal !== null} animationType="slide" onRequestClose={() => setVehicleFormModal(null)}>
      <View style={{ flex: 1, backgroundColor: '#0B0D10', paddingTop: 44, paddingHorizontal: 16, paddingBottom: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <TouchableOpacity onPress={() => setVehicleFormModal(null)} style={{ padding: 4 }}><Ionicons name="close" size={28} color="#00E676" /></TouchableOpacity>
          <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '900' }}>{vehicleFormModal.isNew ? 'Nou vehicle' : 'Fitxa del vehicle'}</Text>
          {!vehicleFormModal.isNew ? (
            <TouchableOpacity onPress={() => Alert.alert(t.removeVehicle, t.removeVehicleConfirm, [{ text: t.cancel, style: 'cancel' }, { text: t.removeVehicle, style: 'destructive', onPress: () => { handleRemoveVehicle(vehicleFormModal.id); setVehicleFormModal(null); } }])} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#151921', borderWidth: 1, borderColor: '#FF5252', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="trash-outline" size={18} color="#FF5252" />
            </TouchableOpacity>
          ) : <View style={{ width: 34 }} />}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32, gap: 10 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[{ k: 'moto', ic: 'motorbike', l: t.motorcycle }, { k: 'cotxe', ic: 'car-outline', l: t.car }].map((tp) => {
              const act = vehicleFormModal.type === tp.k;
              return (
                <TouchableOpacity key={tp.k} onPress={() => setVehicleFormModal((prev) => ({ ...prev, type: tp.k }))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 11, borderRadius: 12, backgroundColor: act ? '#00E676' : '#151921', borderWidth: 1, borderColor: act ? '#00E676' : '#252C3A' }}>
                  <MaterialCommunityIcons name={tp.ic} size={20} color={act ? '#0B0D10' : '#00E676'} />
                  <Text style={{ color: act ? '#0B0D10' : '#FFFFFF', fontWeight: '900', fontSize: 13 }}>{tp.l}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput style={styles.cockpitInput} value={vehicleFormModal.name} onChangeText={(name) => setVehicleFormModal((p) => ({ ...p, name }))} placeholder="Marca, model i versió (ex: Yamaha MT-09 SP)" placeholderTextColor="#64748B" />
          <TextInput style={styles.cockpitInput} value={vehicleFormModal.alias} onChangeText={(alias) => setVehicleFormModal((p) => ({ ...p, alias }))} placeholder="Àlies / Nom propi (opcional, ex: La Bèstia)" placeholderTextColor="#64748B" />
          <TextInput style={styles.cockpitInput} value={vehicleFormModal.specs} onChangeText={(specs) => setVehicleFormModal((p) => ({ ...p, specs }))} placeholder="Cilindrada, potència i any (ex: 890cc · 119 CV · 2024)" placeholderTextColor="#64748B" />
          <TextInput style={[styles.cockpitInput, { minHeight: 86, height: 'auto', paddingVertical: 10, textAlignVertical: 'top' }]} multiline value={vehicleFormModal.mods} onChangeText={(mods) => setVehicleFormModal((p) => ({ ...p, mods }))} placeholder="🔧 Modificacions i preparacions (escapament, suspensions, frens, electrònica...)" placeholderTextColor="#64748B" />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: '#252C3A', paddingHorizontal: 14, paddingVertical: 10 }}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 }}>Mostrar al perfil públic del Mur</Text>
              <Text style={{ color: '#8A94A6', fontSize: 11.5, marginTop: 2 }}>Permet que altres pilots vegin fotos i millores</Text>
            </View>
            <Switch value={vehicleFormModal.visibleOnWall !== false} onValueChange={(val) => setVehicleFormModal((p) => ({ ...p, visibleOnWall: val }))} trackColor={{ false: '#252C3A', true: 'rgba(0,230,118,0.45)' }} thumbColor={vehicleFormModal.visibleOnWall !== false ? '#00E676' : '#8A94A6'} />
          </View>
          <Text style={{ color: '#00E676', fontSize: 12, fontWeight: '900', marginTop: 4 }}>📸 GALERIA (toca una foto per posar-la de perfil)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, alignItems: 'center' }}>
            <TouchableOpacity disabled={garageUploading} onPress={handlePickPhotos} style={{ width: 82, height: 82, borderRadius: 12, backgroundColor: '#151921', borderWidth: 1.5, borderColor: '#00E676', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', opacity: garageUploading ? 0.5 : 1 }}>
              <Ionicons name={garageUploading ? 'cloud-upload-outline' : 'camera-outline'} size={24} color="#00E676" />
              <Text style={{ color: '#00E676', fontSize: 10, fontWeight: '800', marginTop: 4 }}>{garageUploading ? 'Pujant...' : '+ Fotos'}</Text>
            </TouchableOpacity>
            {(Array.isArray(vehicleFormModal.photos) ? vehicleFormModal.photos : []).map((photoUrl, pIdx) => {
              const isCover = (vehicleFormModal.coverPhoto || vehicleFormModal.photos?.[0]) === photoUrl;
              return (
                <TouchableOpacity key={`fm-${pIdx}`} onPress={() => setVehicleFormModal((p) => ({ ...p, coverPhoto: photoUrl }))} style={{ width: 82, height: 82, borderRadius: 12, overflow: 'hidden', borderWidth: isCover ? 2 : 1, borderColor: isCover ? '#00E676' : '#252C3A' }}>
                  <Image source={{ uri: photoUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  <TouchableOpacity onPress={() => setVehicleFormModal((p) => { const next = p.photos.filter((u) => u !== photoUrl); return { ...p, photos: next, coverPhoto: isCover ? (next[0] || '') : p.coverPhoto }; })} style={{ position: 'absolute', top: 3, right: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(11,13,16,0.88)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="close" size={13} color="#FF5252" /></TouchableOpacity>
                  {isCover && <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,230,118,0.9)', paddingVertical: 2, alignItems: 'center' }}><Text style={{ color: '#0B0D10', fontSize: 9, fontWeight: '900' }}>PERFIL</Text></View>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity disabled={garageUploading} onPress={handleSave} style={{ backgroundColor: garageUploading ? '#252C3A' : '#00E676', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 }}>
            <Text style={{ color: garageUploading ? '#8A94A6' : '#0B0D10', fontWeight: '900', fontSize: 14 }}>{garageUploading ? 'ESPERA, PUJANT FOTOS...' : 'DESAR VEHICLE'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}
