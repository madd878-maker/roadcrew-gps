import React, { useEffect, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Accelerometer } from 'expo-sensors';

const L = {
  ca: { leanTitle: 'INCLINACIÓ MOTO', left: 'ESQ', right: 'DRE', gTitle: 'FORCES G COTXE', lat: 'LATERAL', brake: 'FRENADA', accel: 'ACCEL', gpsInt: 'GPS 1 Hz (Intern)', gpsExt: 'GPS Pro (Antena)' },
  es: { leanTitle: 'INCLINACIÓN MOTO', left: 'IZQ', right: 'DER', gTitle: 'FUERZAS G COCHE', lat: 'LATERAL', brake: 'FRENADA', accel: 'ACEL', gpsInt: 'GPS 1 Hz (Interno)', gpsExt: 'GPS Pro (Antena)' },
  en: { leanTitle: 'BIKE LEAN ANGLE', left: 'LEFT', right: 'RIGHT', gTitle: 'CAR G-FORCES', lat: 'LATERAL', brake: 'BRAKE', accel: 'ACCEL', gpsInt: 'GPS 1 Hz (Internal)', gpsExt: 'GPS Pro (Antenna)' },
  fr: { leanTitle: 'INCLINAISON MOTO', left: 'GAU', right: 'DRO', gTitle: 'FORCES G AUTO', lat: 'LATÉRAL', brake: 'FREINAGE', accel: 'ACCÉL', gpsInt: 'GPS 1 Hz (Interne)', gpsExt: 'GPS Pro (Antenne)' },
  de: { leanTitle: 'SCHRÄGLAGE MOTO', left: 'LINKS', right: 'RECHTS', gTitle: 'G-KRÄFTE AUTO', lat: 'SEITLICH', brake: 'BREMSEN', accel: 'BESCHL', gpsInt: 'GPS 1 Hz (Intern)', gpsExt: 'GPS Pro (Antenne)' },
};

export default function TelemetrySensorsPanel({ vehicleType = 'moto', active = false, gpsHz = 1, languageCode = 'ca', resetKey = 0, onStatsChange }) {
  const T = L[languageCode] || L.en;
  const isCar = vehicleType === 'cotxe';
  const [enabled, setEnabled] = useState(true);
  const [live, setLive] = useState({ lean: 0, maxL: 0, maxR: 0, latG: 0, maxLat: 0, maxBrake: 0, maxAccel: 0 });
  const baseRef = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem('roadcrew_sensors_enabled').then((v) => { if (v === 'false') setEnabled(false); }).catch(() => {});
  }, []);

  const toggleEnabled = (val) => {
    setEnabled(val);
    AsyncStorage.setItem('roadcrew_sensors_enabled', String(val)).catch(() => {});
    if (!val) onStatsChange?.(null);
  };

  useEffect(() => {
    baseRef.current = null;
    setLive({ lean: 0, maxL: 0, maxR: 0, latG: 0, maxLat: 0, maxBrake: 0, maxAccel: 0 });
  }, [resetKey]);

  useEffect(() => {
    if (!enabled) return;
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      if (!baseRef.current) { baseRef.current = { x, y, z }; return; }
      const dx = x - baseRef.current.x;
      const dy = y - baseRef.current.y;
      if (isCar) {
        const lat = Math.abs(dx);
        const brake = Math.max(0, -dy);
        const accel = Math.max(0, dy);
        setLive((p) => {
          const next = { ...p, latG: lat, maxLat: active ? Math.max(p.maxLat, lat) : p.maxLat, maxBrake: active ? Math.max(p.maxBrake, brake) : p.maxBrake, maxAccel: active ? Math.max(p.maxAccel, accel) : p.maxAccel };
          onStatsChange?.(next);
          return next;
        });
      } else {
        const deg = Math.max(-68, Math.min(68, Math.round(Math.atan2(x, Math.hypot(y, z)) * (180 / Math.PI))));
        const lDeg = deg < 0 ? Math.abs(deg) : 0;
        const rDeg = deg > 0 ? deg : 0;
        setLive((p) => {
          const next = { ...p, lean: deg, maxL: active ? Math.max(p.maxL, lDeg) : p.maxL, maxR: active ? Math.max(p.maxR, rDeg) : p.maxR };
          onStatsChange?.(next);
          return next;
        });
      }
    });
    return () => { sub?.remove?.(); };
  }, [isCar, active, enabled]);

  const hzVal = Math.max(1, Math.round(gpsHz || 1));
  const isProHz = hzVal >= 5;

  return (
    <View style={{ backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: '#252C3A', padding: 10, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: enabled ? 8 : 0 }}>
        <Text style={{ color: enabled ? '#00E676' : '#8A94A6', fontSize: 11, fontWeight: '900', flex: 1 }}>{isCar ? `🏎️ ${T.gTitle}` : `🏍️ ${T.leanTitle}`}</Text>
        <View style={{ backgroundColor: isProHz ? 'rgba(0,230,118,0.18)' : 'rgba(255,179,0,0.15)', borderColor: isProHz ? '#00E676' : '#FFB300', borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, marginRight: 6 }}>
          <Text style={{ color: isProHz ? '#00E676' : '#FFB300', fontSize: 9, fontWeight: '900' }}>📡 {isProHz ? `${hzVal} Hz` : T.gpsInt}</Text>
        </View>
        <Switch value={enabled} onValueChange={toggleEnabled} trackColor={{ false: '#252C3A', true: '#00E676' }} thumbColor={enabled ? '#0B0D10' : '#8A94A6'} style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }} />
      </View>
      {enabled && (isCar ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          <StatBox label={T.lat} val={`${live.maxLat.toFixed(2)} G`} sub={`Now ${live.latG.toFixed(2)} G`} />
          <StatBox label={T.brake} val={`${live.maxBrake.toFixed(2)} G`} />
          <StatBox label={T.accel} val={`${live.maxAccel.toFixed(2)} G`} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
          <StatBox label={T.left} val={`${live.maxL}°`} />
          <View style={{ alignItems: 'center', minWidth: 74 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900', fontFamily: 'monospace' }}>{Math.abs(live.lean)}°</Text>
            <Text style={{ color: '#A9B4C2', fontSize: 10, fontWeight: 'bold' }}>{live.lean < -2 ? `◀ ${T.left}` : live.lean > 2 ? `${T.right} ▶` : '—'}</Text>
          </View>
          <StatBox label={T.right} val={`${live.maxR}°`} />
        </View>
      ))}
    </View>
  );
}

function StatBox({ label, val, sub }) {
  return (
    <View style={{ alignItems: 'center', backgroundColor: '#0B0D10', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, minWidth: 82 }}>
      <Text style={{ color: '#8A94A6', fontSize: 10, fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: '#00E676', fontSize: 15, fontWeight: '900', fontFamily: 'monospace' }}>{val}</Text>
      {!!sub && <Text style={{ color: '#6E7A8A', fontSize: 9 }}>{sub}</Text>}
    </View>
  );
}
