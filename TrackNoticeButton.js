import React, { useState } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const NOTICE_TEXTS = {
  ca: {
    btn: 'Avís important',
    title: 'Avís important · Circuits i Telemetria',
    obdH: '1. Telemetria OBD2 en directe',
    obdB: 'Per visualitzar els paràmetres del motor (RPM, temperatures, pressió, turbo, etc.), cal connectar un adaptador OBD2 Bluetooth de baixa energia (BLE) compatible amb ELM327 al port de diagnosi del vehicle.',
    gH: '2. Forces G i inclinació',
    gB: 'Per obtenir lectures fiables de forces G i angle d’inclinació (en moto), el telèfon ha d’anar fix i ben collat al suport del cotxe o de la moto.',
    legalH: '3. Ús exclusiu en circuit i exempció de responsabilitat',
    legalB: 'Aquestes funcions estan dissenyades exclusivament per a circuits tancats, finques o camins privats tancats al públic. A la carretera s’han de respectar sempre les normes de circulació i els límits de velocitat: la via pública no és un circuit. RoadCrew Motorsport no es fa responsable del mal ús d’aquestes funcions.',
    close: 'Entès',
  },
  es: {
    btn: 'Aviso importante',
    title: 'Aviso importante · Circuitos y Telemetría',
    obdH: '1. Telemetría OBD2 en directo',
    obdB: 'Para ver los parámetros del motor (RPM, temperaturas, presión, turbo, etc.), debes conectar un dispositivo OBD2 Bluetooth de baja energía (BLE) compatible con ELM327 al puerto de diagnosis del vehículo.',
    gH: '2. Fuerzas G e inclinación',
    gB: 'Para que los datos de fuerzas G o inclinación (si vas en moto) sean precisos, el móvil debe ir fijo y bien sujeto al soporte del coche o de la moto.',
    legalH: '3. Uso exclusivo en circuito y exención de responsabilidad',
    legalB: 'Estas funciones son exclusivamente para circuitos cerrados, fincas o caminos privados cerrados al público. En carretera deben respetarse siempre las normas de circulación y los límites de velocidad: las carreteras no son circuitos. RoadCrew Motorsport no se hace responsable del mal uso de estas funciones.',
    close: 'Entendido',
  },
  en: {
    btn: 'Important notice',
    title: 'Important Notice · Tracks & Telemetry',
    obdH: '1. Live OBD2 Telemetry',
    obdB: 'To view engine metrics (RPM, temperatures, pressure, boost, etc.), you must connect an ELM327-compatible Bluetooth Low Energy (BLE) OBD2 adapter to your vehicle diagnostic port.',
    gH: '2. G-Forces & Lean Angle',
    gB: 'For accurate G-force and motorcycle lean angle readings, the phone must be firmly mounted and fixed to the car or motorcycle holder.',
    legalH: '3. Closed-Track Use Only & Disclaimer',
    legalB: 'These features are strictly intended for closed circuits, private estates, or private roads closed to public traffic. Traffic laws and speed limits must always be obeyed on public roads—public roads are not racetracks. RoadCrew Motorsport is not responsible for any misuse of these features.',
    close: 'Got it',
  },
  fr: {
    btn: 'Avis important',
    title: 'Avis important · Circuits et Télémétrie',
    obdH: '1. Télémétrie OBD2 en direct',
    obdB: 'Pour afficher les données moteur (tr/min, températures, pression, turbo, etc.), vous devez connecter un adaptateur OBD2 Bluetooth basse consommation (BLE) compatible ELM327 sur la prise diagnostic du véhicule.',
    gH: '2. Forces G et inclinaison',
    gB: 'Pour des mesures fiables de forces G et d’angle d’inclinaison (à moto), le téléphone doit être fixe et solidement attaché au support de la voiture ou de la moto.',
    legalH: '3. Usage exclusif sur circuit et clause de non-responsabilité',
    legalB: 'Ces fonctions sont exclusivement réservées aux circuits fermés, domaines ou chemins privés fermés au public. Sur route ouverte, le code de la route doit toujours être respecté : la route n’est pas un circuit. RoadCrew Motorsport décline toute responsabilité en cas de mauvaise utilisation.',
    close: 'Compris',
  },
  de: {
    btn: 'Wichtiger Hinweis',
    title: 'Wichtiger Hinweis · Rennstrecke & Telemetrie',
    obdH: '1. Live-OBD2-Telemetrie',
    obdB: 'Um Motordaten (Drehzahl, Temperaturen, Druck, Ladedruck usw.) anzuzeigen, muss ein ELM327-kompatibler Bluetooth-Low-Energy-Adapter (BLE) an den OBD2-Anschluss des Fahrzeugs angeschlossen werden.',
    gH: '2. G-Kräfte & Schräglage',
    gB: 'Für zuverlässige G-Kraft- und Schräglagenwerte (beim Motorrad) muss das Smartphone fest und sicher in der Halterung von Auto oder Motorrad montiert sein.',
    legalH: '3. Nur für abgesperrte Strecken & Haftungsausschluss',
    legalB: 'Diese Funktionen sind ausschließlich für abgesperrte Rennstrecken, Privatgelände oder für den öffentlichen Verkehr gesperrte Privatwege bestimmt. Auf öffentlichen Straßen sind die Verkehrsregeln stets einzuhalten – öffentliche Straßen sind keine Rennstrecken. RoadCrew Motorsport übernimmt keine Haftung für Missbrauch.',
    close: 'Verstanden',
  },
};

export default function TrackNoticeButton({ languageCode = 'ca', compact = false }) {
  const [open, setOpen] = useState(false);
  const tx = NOTICE_TEXTS[languageCode] || NOTICE_TEXTS.ca;

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={tx.btn}
        onPress={() => setOpen(true)}
        style={compact
          ? { backgroundColor: '#151921', borderWidth: 1, borderColor: '#FFB300', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, flexDirection: 'row', alignItems: 'center', gap: 3 }
          : { backgroundColor: 'rgba(255,179,0,0.12)', borderWidth: 1.5, borderColor: '#FFB300', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 8 }}>
          <Ionicons name="warning-outline" size={compact ? 14 : 18} color="#FFB300" />
          {!compact && <Text style={{ color: '#FFB300', fontWeight: '900', fontSize: 13 }}>{tx.btn}</Text>}
        </View>
        {!compact && <Ionicons name="information-circle-outline" size={18} color="#FFB300" />}
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', padding: 18 }}>
          <View style={{ backgroundColor: '#151921', borderRadius: 16, borderWidth: 1.5, borderColor: '#FFB300', padding: 18, maxHeight: '85%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Ionicons name="warning" size={24} color="#FFB300" />
              <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900', flex: 1 }}>{tx.title}</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <Text style={{ color: '#00E676', fontSize: 13, fontWeight: '900', marginBottom: 3 }}>{tx.obdH}</Text>
              <Text style={{ color: '#E2E8F0', fontSize: 12.5, lineHeight: 18, marginBottom: 12 }}>{tx.obdB}</Text>

              <Text style={{ color: '#00E676', fontSize: 13, fontWeight: '900', marginBottom: 3 }}>{tx.gH}</Text>
              <Text style={{ color: '#E2E8F0', fontSize: 12.5, lineHeight: 18, marginBottom: 12 }}>{tx.gB}</Text>

              <Text style={{ color: '#FFB300', fontSize: 13, fontWeight: '900', marginBottom: 3 }}>{tx.legalH}</Text>
              <Text style={{ color: '#E2E8F0', fontSize: 12.5, lineHeight: 18 }}>{tx.legalB}</Text>
            </ScrollView>
            <TouchableOpacity
              onPress={() => setOpen(false)}
              style={{ backgroundColor: '#00E676', borderRadius: 12, paddingVertical: 11, alignItems: 'center' }}
            >
              <Text style={{ color: '#0B0D10', fontWeight: '900', fontSize: 14 }}>{tx.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}
