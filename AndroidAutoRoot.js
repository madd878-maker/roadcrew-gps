import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { getAutoState, subscribeAutoState, triggerAutoAction } from './carService';

export default function AndroidAutoRoot({ onStop }) {
  const [st, setSt] = useState(getAutoState);
  useEffect(() => subscribeAutoState(setSt), []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0B0D10', padding: 18, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text style={{ color: '#00E676', fontSize: 18, fontWeight: '900' }}>ROADCREW COCKPIT</Text>
          <Text style={{ color: '#A9B4C2', fontSize: 13 }} numberOfLines={1}>
            {st.destinationLabel ? `📍 ${st.destinationLabel}` : 'GPS Lliure · Radar & Ruta actius'}
          </Text>
        </View>
        <View style={{ backgroundColor: '#151921', borderWidth: 2, borderColor: '#00E676', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 8, alignItems: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '900', fontFamily: 'monospace' }}>{Math.round(st.speedKmh || 0)}</Text>
          <Text style={{ color: '#00E676', fontSize: 11, fontWeight: '800' }}>KM/H</Text>
        </View>
      </View>

      {st.radarAlert ? (
        <View style={{ backgroundColor: 'rgba(255,59,48,0.22)', borderWidth: 1.5, borderColor: '#FF3B30', borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#FF5252', fontSize: 16, fontWeight: '900' }}>🚨 {st.radarAlert}</Text>
        </View>
      ) : st.nextInstruction ? (
        <View style={{ backgroundColor: '#151921', borderWidth: 1, borderColor: '#252C3A', borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#00E676', fontSize: 15, fontWeight: '900' }}>🧭 {st.nextInstruction}</Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity onPress={() => triggerAutoAction('fuel')} style={[btn, { borderColor: '#0088FF' }]}>
          <Text style={[btnTxt, { color: '#4DA6FF' }]}>⛽ Benzinera</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => triggerAutoAction('hazard')} style={[btn, { borderColor: '#FFB300' }]}>
          <Text style={[btnTxt, { color: '#FFD54F' }]}>⚠️ Perill</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => triggerAutoAction('emergency')} style={[btn, { borderColor: '#FF3B30' }]}>
          <Text style={[btnTxt, { color: '#FF5252' }]}>🆘 SOS</Text>
        </TouchableOpacity>
        {onStop && (
          <TouchableOpacity onPress={onStop} style={[btn, { borderColor: '#8A94A6' }]}>
            <Text style={[btnTxt, { color: '#FFFFFF' }]}>⏹ Parar</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const btn = { flex: 1, backgroundColor: '#151921', borderWidth: 1.5, borderRadius: 12, paddingVertical: 14, alignItems: 'center' };
const btnTxt = { fontWeight: '900', fontSize: 14 };
