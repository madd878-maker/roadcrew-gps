import React, { useState } from 'react';
import { Share, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const L = {
  ca: { speed: 'Vel. Màx / Mitj', temp: 'Temperatura', lean: 'Inclinació Màx', gforce: 'Forces G Màx', setup: 'Setup i Pneumàtics', notes: 'Observacions', exportCsv: 'Exportar CSV / GPX' },
  es: { speed: 'Vel. Máx / Med', temp: 'Temperatura', lean: 'Inclinación Máx', gforce: 'Fuerzas G Máx', setup: 'Setup y Neumáticos', notes: 'Observaciones', exportCsv: 'Exportar CSV / GPX' },
  en: { speed: 'Max / Avg Speed', temp: 'Temperature', lean: 'Max Lean Angle', gforce: 'Max G-Forces', setup: 'Setup & Tires', notes: 'Notes', exportCsv: 'Export CSV / GPX' },
  fr: { speed: 'Vit. Max / Moy', temp: 'Température', lean: 'Inclinaison Max', gforce: 'Forces G Max', setup: 'Réglages & Pneus', notes: 'Observations', exportCsv: 'Exporter CSV / GPX' },
  de: { speed: 'Max / Ø Tempo', temp: 'Temperatur', lean: 'Max Schräglage', gforce: 'Max G-Kräfte', setup: 'Setup & Reifen', notes: 'Notizen', exportCsv: 'CSV / GPX Export' },
};

export default function LapAnalysisCard({ lap, index, circuitName, formatTime, languageCode = 'ca', onShare }) {
  const [open, setOpen] = useState(false);
  const T = L[languageCode] || L.en;
  const s = lap.sensors;
  const st = lap.setup;

  const handleExport = () => {
    const splits = (lap.splitsMs || []).map((ms, i) => `S${i + 1}:${formatTime(ms)}`).join(' | ');
    const gTxt = s ? (s.maxLat !== undefined ? `Lat:${s.maxLat.toFixed(2)}G Brake:${s.maxBrake.toFixed(2)}G Accel:${s.maxAccel.toFixed(2)}G` : `LeanL:${s.maxL}deg LeanR:${s.maxR}deg`) : '';
    const stTxt = st ? `Tires:${st.tireModel || '-'} (${st.tireSizes || '-'}) Press:${st.frontPress || '-'}/${st.rearPress || '-'}bar Camber:${st.camber || '-'} Notes:${st.notes || '-'}` : '';
    const csv = `Circuit,Driver,Vehicle,LapTime,MaxKmh,AvgKmh,TempC,Splits,Telemetry,Setup\n"${circuitName}","${lap.driverName}","${lap.vehicle}","${formatTime(lap.timeMs)}",${lap.maxSpeedKmh || 0},${lap.avgSpeedKmh || 0},${lap.temperatureC ?? ''},"${splits}","${gTxt}","${stTxt}"`;
    Share.share({ title: `${circuitName} - ${formatTime(lap.timeMs)}`, message: csv }).catch(() => {});
  };

  return (
    <View style={{ marginBottom: 8 }}>
      <TouchableOpacity activeOpacity={0.8} onPress={() => setOpen((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B0D10', borderWidth: 1, borderColor: open ? '#00E676' : '#252C3A', borderRadius: 10, borderBottomLeftRadius: open ? 0 : 10, borderBottomRightRadius: open ? 0 : 10, padding: 10 }}>
        <Text style={{ color: '#00E676', fontWeight: '900', width: 24, fontSize: 13 }}>{index + 1}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 }} numberOfLines={1}>{lap.driverName}</Text>
          <Text style={{ color: '#8A94A6', fontSize: 11 }} numberOfLines={1}>{lap.vehicle}</Text>
        </View>
        <Text style={{ color: '#00E676', fontWeight: '900', fontFamily: 'monospace', fontSize: 14, marginRight: 6 }}>{formatTime(lap.timeMs)}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#8A94A6" style={{ marginRight: 6 }} />
        <TouchableOpacity onPress={() => onShare?.(lap, circuitName)} style={{ padding: 4 }}>
          <Ionicons name="share-outline" size={18} color="#ff8533" />
        </TouchableOpacity>
      </TouchableOpacity>
      {open && (
        <View style={{ backgroundColor: '#10141C', borderWidth: 1, borderTopWidth: 0, borderColor: '#00E676', borderBottomLeftRadius: 10, borderBottomRightRadius: 10, padding: 10, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={meta}>{T.speed}: <Text style={val}>{lap.maxSpeedKmh || '--'} / {lap.avgSpeedKmh || '--'} km/h</Text></Text>
            <Text style={meta}>{T.temp}: <Text style={val}>{typeof lap.temperatureC === 'number' ? `${lap.temperatureC.toFixed(1)}°C` : '--'}</Text></Text>
          </View>
          {s && (
            <Text style={meta}>
              {s.maxLat !== undefined ? `${T.gforce}: ` : `${T.lean}: `}
              <Text style={val}>
                {s.maxLat !== undefined ? `Lat ${s.maxLat.toFixed(2)}G · Brake ${s.maxBrake.toFixed(2)}G · Accel ${s.maxAccel.toFixed(2)}G` : `◀ ${s.maxL}° · ${s.maxR}° ▶`}
              </Text>
            </Text>
          )}
          {st && (st.tireModel || st.frontPress || st.rearPress || st.camber || st.notes) && (
            <View style={{ backgroundColor: '#0B0D10', borderRadius: 8, padding: 8, gap: 3 }}>
              <Text style={{ color: '#00E676', fontSize: 10, fontWeight: '900' }}>🔧 {T.setup}</Text>
              {(st.tireModel || st.tireSizes) && <Text style={meta}>{st.tireModel} {st.tireSizes ? `(${st.tireSizes})` : ''}</Text>}
              {(st.frontPress || st.rearPress) && <Text style={meta}>Bar: {st.frontPress || '--'} / {st.rearPress || '--'} {st.camber ? `· Camber: ${st.camber}` : ''}</Text>}
              {!!st.notes && <Text style={[meta, { fontStyle: 'italic' }]}>{T.notes}: {st.notes}</Text>}
            </View>
          )}
          <TouchableOpacity onPress={handleExport} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#151921', borderWidth: 1, borderColor: '#00E676', borderRadius: 8, paddingVertical: 7, marginTop: 2 }}>
            <Ionicons name="download-outline" size={15} color="#00E676" />
            <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 11 }}>{T.exportCsv}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const meta = { color: '#A9B4C2', fontSize: 11 };
const val = { color: '#FFFFFF', fontWeight: 'bold' };
