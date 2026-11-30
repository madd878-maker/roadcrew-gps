import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { MapTemplate } from '@iternio/react-native-auto-play';
import * as Location from 'expo-location';

export default function AndroidAutoRoot() {
  const [speedKmh, setSpeedKmh] = useState(0);
  const [statusText, setStatusText] = useState('RoadCrew GPS · Conectado');

  useEffect(() => {
    let sub;
    (async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          setStatusText('Activa permisos GPS en el teléfono');
          return;
        }
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 2 },
          (loc) => {
            const kmh = Math.max(0, Math.round((loc.coords.speed || 0) * 3.6));
            setSpeedKmh(kmh);
            setStatusText(`GPS Activo · ${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}`);
          },
        );
      } catch {}
    })();

    const tpl = new MapTemplate({
      component: () => (
        <View style={{ flex: 1, backgroundColor: '#0B0D10', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ color: '#FF6600', fontSize: 28, fontWeight: '900', letterSpacing: 3 }}>ROADCREW</Text>
          <Text style={{ color: '#00E676', fontSize: 64, fontWeight: '900', marginVertical: 12 }}>{speedKmh} km/h</Text>
          <Text style={{ color: '#B0BEC5', fontSize: 16 }}>{statusText}</Text>
        </View>
      ),
    });
    tpl.setRootTemplate().catch(() => {});

    return () => {
      sub?.remove?.();
    };
  }, [speedKmh, statusText]);

  return null;
}
