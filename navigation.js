const TEXTS = {
  ca: {
    start: 'Inicia la navegació',
    stop: 'Atura la navegació',
    inDistance: 'A',
    arrived: 'Has arribat al destí',
    rerouting: 'Recalculant la ruta',
    roundabout: (exit) => (exit ? `Rotonda, sortida ${exit}` : 'Rotonda'),
    arrive: 'Destí a prop',
    merge: 'Incorpora’t',
    modifiers: {
      left: 'Gira a l’esquerra',
      right: 'Gira a la dreta',
      'slight left': 'Gira lleugerament a l’esquerra',
      'slight right': 'Gira lleugerament a la dreta',
      'sharp left': 'Gira tancat a l’esquerra',
      'sharp right': 'Gira tancat a la dreta',
      straight: 'Continua recte',
      uturn: 'Fes mitja volta',
    },
  },
  es: {
    start: 'Iniciar navegación',
    stop: 'Detener navegación',
    inDistance: 'A',
    arrived: 'Has llegado al destino',
    rerouting: 'Recalculando la ruta',
    roundabout: (exit) => (exit ? `Rotonda, salida ${exit}` : 'Rotonda'),
    arrive: 'Destino cerca',
    merge: 'Incorpórate',
    modifiers: {
      left: 'Gira a la izquierda',
      right: 'Gira a la derecha',
      'slight left': 'Gira ligeramente a la izquierda',
      'slight right': 'Gira ligeramente a la derecha',
      'sharp left': 'Gira cerrado a la izquierda',
      'sharp right': 'Gira cerrado a la derecha',
      straight: 'Continúa recto',
      uturn: 'Haz un cambio de sentido',
    },
  },
  en: {
    start: 'Start navigation',
    stop: 'Stop navigation',
    inDistance: 'In',
    arrived: 'You have arrived',
    rerouting: 'Recalculating route',
    roundabout: (exit) => (exit ? `At the roundabout, take exit ${exit}` : 'Enter the roundabout'),
    arrive: 'You will arrive at your destination',
    merge: 'Merge',
    modifiers: {
      left: 'Turn left',
      right: 'Turn right',
      'slight left': 'Bear left',
      'slight right': 'Bear right',
      'sharp left': 'Turn sharp left',
      'sharp right': 'Turn sharp right',
      straight: 'Continue straight',
      uturn: 'Make a U-turn',
    },
  },
  fr: {
    start: 'Démarrer la navigation',
    stop: 'Arrêter la navigation',
    inDistance: 'Dans',
    arrived: 'Vous êtes arrivé',
    rerouting: 'Recalcul de l’itinéraire',
    roundabout: (exit) => (exit ? `Au rond-point, prenez la sortie ${exit}` : 'Entrez dans le rond-point'),
    arrive: 'Vous arriverez à destination',
    merge: 'Insérez-vous',
    modifiers: {
      left: 'Tournez à gauche',
      right: 'Tournez à droite',
      'slight left': 'Serrez légèrement à gauche',
      'slight right': 'Serrez légèrement à droite',
      'sharp left': 'Tournez franchement à gauche',
      'sharp right': 'Tournez franchement à droite',
      straight: 'Continuez tout droit',
      uturn: 'Faites demi-tour',
    },
  },
  de: {
    start: 'Navigation starten',
    stop: 'Navigation beenden',
    inDistance: 'In',
    arrived: 'Sie haben Ihr Ziel erreicht',
    rerouting: 'Route wird neu berechnet',
    roundabout: (exit) => (exit ? `Im Kreisverkehr die ${exit}. Ausfahrt nehmen` : 'In den Kreisverkehr einfahren'),
    arrive: 'Sie erreichen Ihr Ziel',
    merge: 'Einfädeln',
    modifiers: {
      left: 'Links abbiegen',
      right: 'Rechts abbiegen',
      'slight left': 'Leicht links halten',
      'slight right': 'Leicht rechts halten',
      'sharp left': 'Scharf links abbiegen',
      'sharp right': 'Scharf rechts abbiegen',
      straight: 'Geradeaus weiterfahren',
      uturn: 'Wenden',
    },
  },
};

const MODIFIER_ICONS = {
  left: 'arrow-left',
  right: 'arrow-right',
  'slight left': 'arrow-top-left',
  'slight right': 'arrow-top-right',
  'sharp left': 'arrow-bottom-left',
  'sharp right': 'arrow-bottom-right',
  straight: 'arrow-up',
  uturn: 'u-turn-left',
};

export function getNavigationTexts(languageCode) {
  return TEXTS[languageCode] ?? TEXTS.en;
}

export function getStepIcon(step) {
  if (step.type === 'arrive') return 'flag-checkered';
  if (step.type === 'roundabout' || step.type === 'rotary') return 'rotate-right';
  return MODIFIER_ICONS[step.modifier] ?? 'arrow-up';
}

export function describeStepVoice(step, texts) {
  if (step.type === 'arrive') return texts.arrive;
  if (step.type === 'roundabout' || step.type === 'rotary') return texts.roundabout(step.exit);
  if (step.type === 'merge') return texts.merge;
  return texts.modifiers[step.modifier] ?? texts.modifiers.straight;
}

export function describeStep(step, texts) {
  let text;
  if (step.type === 'arrive') text = texts.arrive;
  else if (step.type === 'roundabout' || step.type === 'rotary') text = texts.roundabout(step.exit);
  else if (step.type === 'merge') text = texts.merge;
  else text = texts.modifiers[step.modifier] ?? texts.modifiers.straight;

  return step.name && step.type !== 'arrive' ? `${text} · ${step.name}` : text;
}

export function formatDistanceMeters(meters) {
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
}

export function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}
