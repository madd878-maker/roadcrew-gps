import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function SplashScreen({ children }) {
  const [mostrarSplash, setMostrarSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMostrarSplash(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!mostrarSplash) return children;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Image source={require('./assets/logo_original_transparent.png')} style={styles.logo} accessible={false} />
      <View style={{ alignItems: "flex-end" }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={[styles.title, { color: "#FFFFFF" }]}>ROAD</Text>
          <Text style={[styles.title, { color: "#00E676" }]}>CREW</Text>
        </View>
        <Text style={{ color: "#E2E8F0", fontSize: 9.5, fontWeight: "800", letterSpacing: 2.2, marginTop: -2, marginRight: 4 }}>MOTORSPORT</Text>
      </View>
      <Text style={styles.subtitle}>SOCIALCREW &amp; TRACKS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0D10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 280,
    height: 205,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  title: {
    color: '#00E676',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B0B0B0',
    letterSpacing: 2,
    marginTop: 6,
    textTransform: 'uppercase',
  },
});
