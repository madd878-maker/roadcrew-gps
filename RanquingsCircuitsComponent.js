import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';

const CIRCUITS_DISPONIBLES = [
  { id: 'c_montmelo', nom: 'Circuit de Barcelona-Catalunya', localitzacio: 'Montmeló' },
  { id: 'c_alcarras', nom: "Circuit d'Alcarràs", localitzacio: 'Lleida' },
  { id: 'c_calafat', nom: 'Circuit de Calafat', localitzacio: 'Tarragona' },
];

const RANQUING_MOSTRA = {
  c_montmelo: [
    { posicio: 1, nick: 'Marc_R1', moto: 'Yamaha YZF-R1M', temps: '1:44.230', data: '12/10/2026' },
    { posicio: 2, nick: 'Dani_GSXR', moto: 'Suzuki GSX-R 1000', temps: '1:45.890', data: '24/10/2026' },
    { posicio: 3, nick: 'Valles_Rider', moto: 'Kawasaki ZX-10R', temps: '1:47.112', data: '02/11/2026' },
    { posicio: 4, nick: 'PoleSeeker', moto: 'Honda CBR1000RR-R', temps: '1:48.005', data: 'Avui' },
  ],
  c_alcarras: [
    { posicio: 1, nick: 'Dani_GSXR', moto: 'Suzuki GSX-R 1000', temps: '1:38.120', data: '05/09/2026' },
    { posicio: 2, nick: 'Marc_R1', moto: 'Yamaha YZF-R1M', temps: '1:39.430', data: '18/09/2026' },
  ],
  c_calafat: [],
};

const colorPosicio = (posicio) => {
  if (posicio === 1) return '#FFD700';
  if (posicio === 2) return '#C0C0C0';
  if (posicio === 3) return '#CD7F32';
  return '#888888';
};

export default function RanquingsCircuitsComponent({ t }) {
  const [circuitSeleccionat, setCircuitSeleccionat] = useState(CIRCUITS_DISPONIBLES[0]);
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const llistaTemps = RANQUING_MOSTRA[circuitSeleccionat.id] ?? [];

  return (
    <View style={styles.contenidor}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: mostrarSelector }}
        style={styles.botoSelector}
        onPress={() => setMostrarSelector((visible) => !visible)}
      >
        <View style={styles.selectorText}>
          <Text style={styles.etiqueta}>{t.selectedCircuit}</Text>
          <Text style={styles.nomCircuit}>{circuitSeleccionat.nom}</Text>
        </View>
        <Ionicons
          name={mostrarSelector ? 'chevron-up' : 'chevron-down'}
          size={24}
          color="#FF6600"
        />
      </TouchableOpacity>

      {mostrarSelector ? (
        <View style={styles.desplegable}>
          {CIRCUITS_DISPONIBLES.map((circuit) => (
            <TouchableOpacity
              key={circuit.id}
              accessibilityRole="button"
              accessibilityState={{ selected: circuitSeleccionat.id === circuit.id }}
              style={[
                styles.opcioCircuit,
                circuitSeleccionat.id === circuit.id && styles.opcioActiva,
              ]}
              onPress={() => {
                setCircuitSeleccionat(circuit);
                setMostrarSelector(false);
              }}
            >
              <Text style={styles.opcioNom}>{circuit.nom}</Text>
              <Text style={styles.opcioLocalitzacio}>{circuit.localitzacio}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.seccioRanquing}>
          <Text style={styles.avisMostra}>{t.rankingSampleNotice}</Text>
          <View style={styles.capcaleraTaula}>
            <Text style={[styles.capcaleraColumna, styles.colPosicio]}>{t.position}</Text>
            <Text style={[styles.capcaleraColumna, styles.colPilot]}>{t.riderAndMotorcycle}</Text>
            <Text style={[styles.capcaleraColumna, styles.colTemps]}>{t.lapTime}</Text>
            <Text style={[styles.capcaleraColumna, styles.colData]}>{t.date}</Text>
          </View>

          {llistaTemps.length === 0 ? (
            <View style={styles.zonaBuida}>
              <FontAwesome5 name="ghost" size={32} color="#444444" />
              <Text style={styles.txtBuit}>{t.noPublicCircuitTimes}</Text>
            </View>
          ) : (
            llistaTemps.map((item) => (
              <View key={`${circuitSeleccionat.id}-${item.posicio}`} style={styles.fila}>
                <View style={[styles.colPosicio, styles.cellaCentrada]}>
                  <Text style={[styles.txtPosicio, { color: colorPosicio(item.posicio) }]}>
                    {item.posicio <= 3 ? ['🥇', '🥈', '🥉'][item.posicio - 1] : item.posicio}
                  </Text>
                </View>
                <View style={styles.colPilot}>
                  <Text style={styles.txtPilot} numberOfLines={1}>{item.nick}</Text>
                  <Text style={styles.txtMoto} numberOfLines={1}>🏍️ {item.moto}</Text>
                </View>
                <View style={[styles.colTemps, styles.cellaCentrada]}>
                  <Text style={styles.txtTemps}>{item.temps}</Text>
                </View>
                <View style={[styles.colData, styles.cellaCentrada]}>
                  <Text style={styles.txtData}>{item.data}</Text>
                </View>
              </View>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenidor: {
    flex: 1,
    paddingHorizontal: 12,
    paddingBottom: 16,
  },
  botoSelector: {
    minHeight: 64,
    backgroundColor: '#1E1E1E',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2D2D2D',
    marginTop: 8,
  },
  selectorText: { flex: 1, paddingRight: 8 },
  etiqueta: { color: '#FF6600', fontSize: 11, fontWeight: 'bold', marginBottom: 2 },
  nomCircuit: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  desplegable: {
    backgroundColor: '#161616',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF6600',
    marginTop: 6,
    overflow: 'hidden',
  },
  opcioCircuit: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#222222',
  },
  opcioActiva: { backgroundColor: '#1F1813' },
  opcioNom: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  opcioLocalitzacio: { color: '#888888', fontSize: 12, marginTop: 2 },
  seccioRanquing: { marginTop: 8 },
  avisMostra: {
    color: '#D9A441',
    backgroundColor: '#211B10',
    borderRadius: 8,
    padding: 10,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 10,
  },
  capcaleraTaula: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  capcaleraColumna: { color: '#888888', fontSize: 10, fontWeight: 'bold' },
  colPosicio: { width: '12%', justifyContent: 'center', alignItems: 'center' },
  colPilot: { width: '39%', justifyContent: 'center', paddingRight: 4 },
  colTemps: { width: '27%', justifyContent: 'center', alignItems: 'flex-end' },
  colData: { width: '22%', justifyContent: 'center', alignItems: 'flex-end' },
  fila: {
    flexDirection: 'row',
    minHeight: 58,
    backgroundColor: '#1E1E1E',
    paddingVertical: 9,
    paddingHorizontal: 5,
    borderRadius: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#252525',
  },
  cellaCentrada: { alignItems: 'center' },
  txtPosicio: { fontWeight: 'bold', fontSize: 15 },
  txtPilot: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 },
  txtMoto: { color: '#999999', fontSize: 10, marginTop: 2 },
  txtTemps: { color: '#00FF66', fontSize: 13, fontWeight: 'bold', fontFamily: 'monospace' },
  txtData: { color: '#999999', fontSize: 10 },
  zonaBuida: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  txtBuit: {
    color: '#888888',
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 20,
    fontSize: 13,
  },
});
