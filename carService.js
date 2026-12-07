import { Platform } from 'react-native';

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
  let pushed = false;

  const pushRoot = async () => {
    try {
      const AutoPlay = require('@iternio/react-native-auto-play');
      const AndroidAutoRoot = require('./AndroidAutoRoot').default;
      const MapTemplate = AutoPlay.MapTemplate;
      const HybridAutoPlay = AutoPlay.HybridAutoPlay;
      if (!MapTemplate || !HybridAutoPlay) {
        console.log('AA_TRACE: missing MapTemplate/HybridAutoPlay');
        return;
      }
      if (!mapTemplate) {
        mapTemplate = new MapTemplate({
          component: AndroidAutoRoot,
          onStopNavigation: () => {},
        });
      }
      const conn = HybridAutoPlay.isConnected();
      console.log('AA_TRACE: pushRoot id=', mapTemplate.id, 'conn=', conn);
      await HybridAutoPlay.setRootTemplate(mapTemplate.id);
      if (!pushed) {
        pushed = true;
        await HybridAutoPlay.pushTemplate(mapTemplate.id);
      }
      console.log('AA_TRACE: pushRoot OK');
    } catch (e) {
      console.log('AA_TRACE: ERR=', String(e && e.message ? e.message : e));
    }
  };

  return {
    isSupported: true,
    start: (getActions) => {
      if (getActions) autoActions = getActions();
      try {
        const HybridAutoPlay = require('@iternio/react-native-auto-play').HybridAutoPlay;
        const conn = HybridAutoPlay.isConnected();
        console.log('AA_TRACE: start conn=', conn);
        const cleanup = HybridAutoPlay.addListener('didConnect', () => {
          pushed = false;
          console.log('AA_TRACE: didConnect');
          setTimeout(pushRoot, 350);
        });
        [400, 1500, 3000].forEach((ms) => setTimeout(() => {
          try { if (HybridAutoPlay.isConnected()) pushRoot(); } catch {}
        }, ms));
        return () => { if (typeof cleanup === 'function') cleanup(); };
      } catch (e) {
        console.log('AA_TRACE: start ERR=', String(e && e.message ? e.message : e));
        return () => {};
      }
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
