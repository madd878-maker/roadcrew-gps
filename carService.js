import { AppState, Platform } from 'react-native';

let autoState = { speedKmh: 0, destinationLabel: '', nextInstruction: '', radarAlert: '' };
let autoActions = {};
const listeners = new Set();

export function getAutoState() { return autoState; }
export function updateAutoState(patch) {
  autoState = { ...autoState, ...patch };
  listeners.forEach((fn) => fn(autoState));
}
export function subscribeAutoState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function triggerAutoAction(id) { autoActions?.[id]?.(); }

global.__ROADCREW_AUTO__ = { getAutoState, subscribeAutoState, triggerAutoAction };

const noopAdapter = { isSupported: false, start: () => () => {}, setRoute: () => {}, clearRoute: () => {} };
const ROUTE_COLOR = 'systemOrange';
const MAP_BUTTONS = [
  { id: 'emergency', systemImage: 'wrench.and.screwdriver', backgroundColor: '#cc0000' },
  { id: 'fuel', systemImage: 'fuelpump', backgroundColor: '#0088ff' },
  { id: 'hazard', systemImage: 'exclamationmark.triangle', backgroundColor: '#ffcc00' },
];

function createCarPlayAdapter() {
  const carPlay = require('@bradford-tech/expo-carplay');
  let connected = false;
  return {
    isSupported: true,
    start: (getActions) => {
      if (getActions) autoActions = getActions();
      const setupMap = async () => {
        try {
          const templateId = await carPlay.createMapTemplate({ mapButtons: MAP_BUTTONS });
          await carPlay.setRootTemplate(templateId);
          await carPlay.startFollowingUser();
          connected = true;
        } catch (e) { console.warn('CarPlay:', e); }
      };
      const subs = [
        carPlay.addConnectListener(setupMap),
        carPlay.addDisconnectListener(() => { connected = false; }),
        carPlay.addMapButtonPressedListener(({ id }) => (getActions ? getActions()[id] : autoActions[id])?.()),
      ];
      if (carPlay.isConnected()) setupMap();
      return () => subs.forEach((s) => s.remove());
    },
    setRoute: async (coordinates) => { if (connected && coordinates.length >= 2) { try { await carPlay.setCarPlayRoute([{ coordinates, color: ROUTE_COLOR }]); } catch {} } },
    clearRoute: async () => { if (connected) { try { await carPlay.clearCarPlayRoute(); } catch {} } },
  };
}

function createAndroidAutoAdapter() {
  let mapTemplate = null;
  let rootSet = false;
  let listenerRegistered = false;
  let started = false;
  let actionsGetter = null;

  const ensureMapTemplate = () => {
    const AutoPlay = require('@iternio/react-native-auto-play');
    const AndroidAutoRoot = require('./AndroidAutoRoot').default;
    if (!mapTemplate && AutoPlay && AutoPlay.MapTemplate) {
      mapTemplate = new AutoPlay.MapTemplate({
        component: AndroidAutoRoot,
        onStopNavigation: () => { triggerAutoAction('stop'); },
        onClick: ({ x, y }) => {
          const bridge = global.__ROADCREW_AUTO__;
          const mode = bridge?.getMode?.() || 'gps';
          if (mode === 'circuit') {
            if (x >= 400 && y <= 60) {
              bridge?.toggleMode?.();
            } else if (x >= 380 && y >= 150) {
              triggerAutoAction('toggleLapTimer');
            }
            return;
          }
          // Columna esquerra de botons ràpids (x <= 64)
          if (x <= 64) {
            if (y >= 6 && y < 48) triggerAutoAction('police');
            else if (y >= 48 && y < 90) triggerAutoAction('roadwork');
            else if (y >= 90 && y < 132) triggerAutoAction('hazard');
            else if (y >= 132 && y < 180) bridge?.toggleMode?.();
          }
        },
      });
    }
    return { AutoPlay, HybridAutoPlay: AutoPlay?.HybridAutoPlay };
  };

  const pushRoot = async () => {
    try {
      const { HybridAutoPlay } = ensureMapTemplate();
      if (!HybridAutoPlay || !mapTemplate) return;

      if (!listenerRegistered) {
        listenerRegistered = true;
        HybridAutoPlay.addListener('didConnect', () => {
          rootSet = false;
          pushRoot();
        });
        HybridAutoPlay.addListener('didDisconnect', () => {
          rootSet = false;
        });
      }

      const connected = typeof HybridAutoPlay.isConnected === 'function'
        ? HybridAutoPlay.isConnected()
        : Boolean(HybridAutoPlay.isConnected);
      if (!connected || rootSet) return;

      await mapTemplate.setRootTemplate();
      rootSet = true;
    } catch {}
  };

  return {
    isSupported: true,
    start: (getActions) => {
      if (getActions) {
        actionsGetter = getActions;
        autoActions = getActions();
      }
      if (!started) {
        started = true;
        try {
          ensureMapTemplate();
          pushRoot(true);
        } catch {}
        AppState.addEventListener('change', (state) => {
          if (state === 'active') {
            rootSet = false;
            pushRoot(true);
          }
        });
        setInterval(() => {
          if (actionsGetter) autoActions = actionsGetter();
          pushRoot(false);
        }, 2000);
      }
      return () => {};
    },
    setRoute: (coordinates) => {
      if (!mapTemplate || !Array.isArray(coordinates) || coordinates.length < 2) return;
      try { mapTemplate.updateRoutes ? mapTemplate.updateRoutes([{ coordinates }]) : mapTemplate.setRoute && mapTemplate.setRoute({ coordinates }); } catch {}
    },
    clearRoute: () => {
      if (!mapTemplate) return;
      try { mapTemplate.updateRoutes ? mapTemplate.updateRoutes([]) : mapTemplate.clearRoute && mapTemplate.clearRoute(); } catch {}
    },
  };
}

export const carService = Platform.OS === 'ios' ? createCarPlayAdapter() : Platform.OS === 'android' ? createAndroidAutoAdapter() : noopAdapter;

if (Platform.OS === 'android') {
  try { carService.start(); } catch {}
}
