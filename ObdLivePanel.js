import React from 'react';
import { Text, View } from 'react-native';

const L = {
  ca: { title: 'TELEMETRIA OBD2', oilT: 'TEMP. OLI', coolT: 'TEMP. AIGUA', oilP: 'PRESS. OLI', boost: 'TURBO', rpm: 'RPM', wait: 'En espera d’adaptador OBD2' },
  es: { title: 'TELEMETRÍA OBD2', oilT: 'TEMP. ACEITE', coolT: 'TEMP. AGUA', oilP: 'PRES. ACEITE', boost: 'TURBO', rpm: 'RPM', wait: 'En espera de adaptador OBD2' },
  en: { title: 'OBD2 TELEMETRY', oilT: 'OIL TEMP', coolT: 'COOLANT', oilP: 'OIL PRESS', boost: 'BOOST', rpm: 'RPM', wait: 'Waiting for OBD2 adapter' },
  fr: { title: 'TÉLÉMÉTRIE OBD2', oilT: 'TEMP. HUILE', coolT: 'TEMP. EAU', oilP: 'PRESS. HUILE', boost: 'TURBO', rpm: 'TR/MIN', wait: 'En attente adaptateur OBD2' },
  de: { title: 'OBD2 TELEMETRIE', oilT: 'ÖLTEMP.', coolT: 'WASSER', oilP: 'ÖLDRUCK', boost: 'LADERDRUCK', rpm: 'U/MIN', wait: 'Warte auf OBD2-Adapter' },
};

export default function ObdLivePanel({ obdData = null, languageCode = 'ca' }) {
  const T = L[languageCode] || L.en;
  const connected = Boolean(obdData?.connected);
  return (
    <View style={{ backgroundColor: '#151921', borderRadius: 12, borderWidth: 1, borderColor: connected ? '#00E676' : '#252C3A', padding: 8, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ color: connected ? '#00E676' : '#8A94A6', fontSize: 11, fontWeight: '900' }}>🔌 {T.title}</Text>
        <Text style={{ color: connected ? '#00E676' : '#FFB300', fontSize: 9, fontWeight: '800' }}>{connected ? 'LIVE' : T.wait}</Text>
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
    <View style={{ width: '48%', backgroundColor: '#0B0D10', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, alignItems: 'center' }}>
      <Text style={{ color: '#8A94A6', fontSize: 9, fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900', fontFamily: 'monospace', marginTop: 2 }}>{val}</Text>
    </View>
  );
}
