import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function SplashScreen({ children }) {
  const [mostrarSplash, setMostrarSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMostrarSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  if (!mostrarSplash) return children;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Image source={require('./assets/logo.png')} style={styles.logo} accessible={false} />
      <Text style={styles.title}>ROADCREW</Text>
      <Text style={styles.subtitle}>SOCIALCREW &amp; TRACKS</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#505050',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 160, height: 160, marginBottom: 24, resizeMode: 'contain' },
  title: { color: '#FF6600', fontSize: 32, fontWeight: '900', letterSpacing: 4 },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#777777',
    letterSpacing: 2,
    marginTop: 6,
    textTransform: 'uppercase',
  },
});
