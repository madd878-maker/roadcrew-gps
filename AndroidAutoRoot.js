import React from 'react';
import { Text, View, TouchableOpacity } from 'react-native';

export default function AndroidAutoRoot({ onStop }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#0B0D10', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#00E676', fontSize: 22, fontWeight: '900', marginBottom: 20 }}>ROADCREW GPS</Text>
      {onStop && (
        <TouchableOpacity 
          onPress={onStop}
          style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#1a1a1a', borderRadius: 8 }}
        >
          <Text style={{ color: '#00E676', fontSize: 14 }}>Parar Navegació</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
