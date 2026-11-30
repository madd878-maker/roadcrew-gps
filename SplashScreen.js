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
    backgroundColor: '#242424',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '100%',
    height: '76%',
    resizeMode: 'contain',
    transform: [{ scale: 1.25 }],
    marginBottom: 16,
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
