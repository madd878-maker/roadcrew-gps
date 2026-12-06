import React, { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const L = {
  ca: { title: 'TELEMETRIA OBD2', oilT: 'TEMP. OLI', coolT: 'TEMP. AIGUA', oilP: 'PRESS. OLI', boost: 'TURBO', rpm: 'RPM', wait: 'En espera OBD2' },
  es: { title: 'TELEMETRÍA OBD2', oilT: 'TEMP. ACEITE', coolT: 'TEMP. AGUA', oilP: 'PRES. ACEITE', boost: 'TURBO', rpm: 'RPM', wait: 'En espera OBD2' },
  en: { title: 'OBD2 TELEMETRY', oilT: 'OIL TEMP', coolT: 'COOLANT', oilP: 'OIL PRESS', boost: 'BOOST', rpm: 'RPM', wait: 'Waiting OBD2' },
  fr: { title: 'TÉLÉMÉTRIE OBD2', oilT: 'TEMP. HUILE', coolT: 'TEMP. EAU', oilP: 'PRESS. HUILE', boost: 'TURBO', rpm: 'TR/MIN', wait: 'Attente OBD2' },
  de: { title: 'OBD2 TELEMETRIE', oilT: 'ÖLTEMP.', coolT: 'WASSER', oilP: 'ÖLDRUCK', boost: 'LADERDRUCK', rpm: 'U/MIN', wait: 'Warte OBD2' },
};

export default function ObdLivePanel({ obdData = null, languageCode = 'ca', enabled: extEnabled, onToggleEnabled }) {
  const T = L[languageCode] || L.en;
  const [innerEnabled, setInnerEnabled] = useState(true);
  const enabled = typeof extEnabled === 'boolean' ? extEnabled : innerEnabled;
  const connected = Boolean(obdData?.connected);

  useEffect(() => {
    if (typeof extEnabled === 'boolean') return;
    AsyncStorage.getItem('roadcrew_obd_panel_enabled').then((v) => { if (v === 'false') setInnerEnabled(false); }).catch(() => {});
  }, [extEnabled]);

  const handleToggle = (val) => {
    setInnerEnabled(val);
    AsyncStorage.setItem('roadcrew_obd_panel_enabled', String(val)).catch(() => {});
    onToggleEnabled?.(val);
  };

  if (!enabled) return null;

  return (
    <View style={{ backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: connected ? '#00E676' : '#252C3A', padding: 8, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <Text style={{ color: connected ? '#00E676' : '#8A94A6', fontSize: 11, fontWeight: '900', flex: 1 }} numberOfLines={1}>🔌 {T.title}</Text>
        <Text style={{ color: connected ? '#00E676' : '#FFB300', fontSize: 9, fontWeight: '800', marginRight: 4 }}>{connected ? 'LIVE' : T.wait}</Text>
        <Switch value={enabled} onValueChange={handleToggle} trackColor={{ false: '#252C3A', true: '#00E676' }} thumbColor={enabled ? '#0B0D10' : '#8A94A6'} style={{ transform: [{ scaleX: 0.78 }, { scaleY: 0.78 }] }} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Cell label={T.oilT} val={obdData?.oilTempC != null ? `${obdData.oilTempC}°C` : '--°C'} />
        <Cell label={T.coolT} val={obdData?.coolantTempC != null ? `${obdData.coolantTempC}°C` : '--°C'} />
        <Cell label={T.oilP} val={obdData?.oilPressBar != null ? `${obdData.oilPressBar} bar` : '-- bar'} />
        <Cell label={T.boost} val={obdData?.boostBar != null ? `${obdData.boostBar} bar` : '-- bar'} />
        <Cell label={T.rpm} val={obdData?.rpm != null ? `${obdData.rpm}` : '----'} />
      </View>
    </View>
  );
}

function Cell({ label, val }) {
  return (
    <View style={{ width: '48%', backgroundColor: '#0B0D10', borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8, alignItems: 'center' }}>
      <Text style={{ color: '#8A94A6', fontSize: 9, fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900', fontFamily: 'monospace', marginTop: 1 }}>{val}</Text>
    </View>
  );
}
