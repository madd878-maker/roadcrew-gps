import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Ionicons } from '@expo/vector-icons';

const L = {
  ca: {
    chooseTitle: '🕶️ Mode Butxaca Moto',
    chooseSub: 'Mantén el GPS i la telemetria gravant sense tocs accidentals.',
    oledTitle: 'Negre OLED (Butxaca / Sota seient)',
    oledDesc: 'Apaga els píxels de la pantalla i bloqueja el tàctil.',
    tftTitle: 'Mirroring TFT (Brillantor 1%)',
    tftDesc: 'Envia imatge al marcador de la moto amb brillantor mínima.',
    cancel: 'Cancel·lar',
    activeTitle: '🕶️ MODE BUTXACA ACTIU',
    activeDesc: 'GPS i telemetria gravant en segon pla.\nMantén premuda la pantalla 2,5 segons per desbloquejar.',
    holding: 'Desbloquejant... mantén premut',
  },
  es: {
    chooseTitle: '🕶️ Modo Bolsillo Moto',
    chooseSub: 'Mantiene el GPS y la telemetría grabando sin toques accidentales.',
    oledTitle: 'Negro OLED (Bolsillo / Bajo asiento)',
    oledDesc: 'Apaga los píxeles de la pantalla y bloquea el táctil.',
    tftTitle: 'Mirroring TFT (Brillo 1%)',
    tftDesc: 'Envía imagen al marcador de la moto con brillo mínimo.',
    cancel: 'Cancelar',
    activeTitle: '🕶️ MODO BOLSILLO ACTIVO',
    activeDesc: 'GPS y telemetría grabando en segundo plano.\nMantén pulsada la pantalla 2,5 segundos para desbloquear.',
    holding: 'Desbloqueando... mantén pulsado',
  },
  en: {
    chooseTitle: '🕶️ Moto Pocket Mode',
    chooseSub: 'Keeps GPS and telemetry recording without accidental touches.',
    oledTitle: 'OLED Black (Pocket / Under seat)',
    oledDesc: 'Turns off screen pixels and locks touch input.',
    tftTitle: 'TFT Mirroring (1% Brightness)',
    tftDesc: 'Sends display to bike dash at minimum brightness.',
    cancel: 'Cancel',
    activeTitle: '🕶️ POCKET MODE ACTIVE',
    activeDesc: 'GPS and telemetry recording in background.\nPress and hold screen for 2.5 seconds to unlock.',
    holding: 'Unlocking... keep holding',
  },
  fr: {
    chooseTitle: '🕶️ Mode Poche Moto',
    chooseSub: 'Garde le GPS et la télémétrie actifs sans touches accidentelles.',
    oledTitle: 'Noir OLED (Poche / Sous la selle)',
    oledDesc: 'Éteint les pixels de l’écran et verrouille le tactile.',
    tftTitle: 'Mirroring TFT (Luminosité 1%)',
    tftDesc: 'Envoie l’écran au compteur moto avec luminosité minimale.',
    cancel: 'Annuler',
    activeTitle: '🕶️ MODE POCHE ACTIF',
    activeDesc: 'GPS et télémétrie actifs en arrière-plan.\nMaintenez l’écran appuyé 2,5 secondes pour déverrouiller.',
    holding: 'Déverrouillage... maintenez appuyé',
  },
  de: {
    chooseTitle: '🕶️ Moto-Taschenmodus',
    chooseSub: 'Hält GPS und Telemetrie aktiv ohne versehentliche Berührungen.',
    oledTitle: 'OLED-Schwarz (Tasche / Unter Sitzbank)',
    oledDesc: 'Schaltet Bildschirmpixel aus und sperrt Touch-Eingaben.',
    tftTitle: 'TFT-Mirroring (1% Helligkeit)',
    tftDesc: 'Sendet Bild ans Motorrad-Display bei minimaler Helligkeit.',
    cancel: 'Abbrechen',
    activeTitle: '🕶️ TASCHENMODUS AKTIV',
    activeDesc: 'GPS und Telemetrie laufen im Hintergrund.\nBildschirm 2,5 Sekunden gedrückt halten zum Entsperren.',
    holding: 'Entsperren... gedrückt halten',
  },
};

export default function PocketModeOverlay({ selectorVisible, onCloseSelector, languageCode = 'ca', onSelectMode }) {
  const T = L[languageCode] || L.en;
  return (
    <Modal visible={selectorVisible} transparent animationType="fade" onRequestClose={onCloseSelector}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: '#151921', borderRadius: 18, borderWidth: 1.5, borderColor: '#00E676', padding: 18 }}>
          <Text style={{ color: '#00E676', fontSize: 17, fontWeight: '900', marginBottom: 4 }}>{T.chooseTitle}</Text>
          <Text style={{ color: '#A9B4C2', fontSize: 12, marginBottom: 14 }}>{T.chooseSub}</Text>

          <TouchableOpacity onPress={() => onSelectMode('oled')} style={{ backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E676', borderRadius: 12, padding: 14, marginBottom: 10 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>🌑 {T.oledTitle}</Text>
            <Text style={{ color: '#8A94A6', fontSize: 12, marginTop: 2 }}>{T.oledDesc}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onSelectMode('tft')} style={{ backgroundColor: '#0B0D10', borderWidth: 1.5, borderColor: '#00E5FF', borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 14 }}>🏍️ {T.tftTitle}</Text>
            <Text style={{ color: '#8A94A6', fontSize: 12, marginTop: 2 }}>{T.tftDesc}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onCloseSelector} style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ color: '#8A94A6', fontWeight: '800', fontSize: 13 }}>{T.cancel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export function PocketLockShield({ mode, languageCode = 'ca', onUnlock }) {
  const T = L[languageCode] || L.en;
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);
  const prevBrightRef = useRef(null);

  useEffect(() => {
    if (!mode) return;
    activateKeepAwakeAsync('pocket-mode').catch(() => {});
    (async () => {
      try {
        prevBrightRef.current = await Brightness.getBrightnessAsync();
        await Brightness.setBrightnessAsync(0.01);
      } catch {}
    })();
    return () => {
      deactivateKeepAwake('pocket-mode');
      if (typeof prevBrightRef.current === 'number') {
        Brightness.setBrightnessAsync(prevBrightRef.current).catch(() => {});
      }
    };
  }, [mode]);

  if (!mode) return null;
  const isOled = mode === 'oled';

  const startHold = () => {
    setHolding(true);
    timerRef.current = setTimeout(() => {
      setHolding(false);
      onUnlock?.();
    }, 2500);
  };
  const cancelHold = () => {
    setHolding(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  return (
    <Pressable
      onPressIn={startHold}
      onPressOut={cancelHold}
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, elevation: 99,
        backgroundColor: isOled ? '#000000' : 'rgba(0,0,0,0.28)',
        justifyContent: 'center', alignItems: 'center', padding: 24,
      }}
    >
      <View style={{ backgroundColor: 'rgba(15,19,26,0.92)', borderWidth: 1.5, borderColor: holding ? '#00E676' : '#252C3A', borderRadius: 16, padding: 18, alignItems: 'center', maxWidth: 340 }}>
        <Ionicons name={holding ? 'lock-open-outline' : 'lock-closed-outline'} size={28} color="#00E676" style={{ marginBottom: 8 }} />
        <Text style={{ color: '#00E676', fontWeight: '900', fontSize: 14, marginBottom: 6, textAlign: 'center' }}>{T.activeTitle}</Text>
        <Text style={{ color: '#A9B4C2', fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
          {holding ? T.holding : T.activeDesc}
        </Text>
      </View>
    </Pressable>
  );
}
