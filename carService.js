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
  try {
    const AutoPlay = require('@iternio/react-native-auto-play');
    const AndroidAutoRoot = require('./AndroidAutoRoot').default;
    const { MapTemplate, HybridAutoPlay } = AutoPlay;
    let mapTemplate = null;
    let pushed = false;

    const ensureTemplate = () => {
      if (!mapTemplate && MapTemplate) {
        mapTemplate = new MapTemplate({
          component: AndroidAutoRoot,
          onStopNavigation: () => {},
          headerActions: { android: [{ type: 'appIcon' }] },
        });
      }
      return mapTemplate;
    };

    const pushRoot = async () => {
      try {
        const tpl = ensureTemplate();
        if (!tpl || !HybridAutoPlay) return;
        console.error('AA_TRACE_PUSH_START', tpl.id, 'conn=', HybridAutoPlay.isConnected());
        await HybridAutoPlay.setRootTemplate(tpl.id);
        if (!pushed && HybridAutoPlay.pushTemplate) {
          pushed = true;
          await HybridAutoPlay.pushTemplate(tpl.id);
        }
        console.error('AA_TRACE_PUSH_OK');
      } catch (e) {
        console.error('AA_TRACE_ERR:', String(e?.message || e));
      }
    };

    return {
      isSupported: true,
      start: (getActions) => {
        if (getActions) autoActions = getActions();
        if (!MapTemplate || !HybridAutoPlay) return () => {};
        ensureTemplate();
        console.error('AA_TRACE_START conn=', HybridAutoPlay.isConnected());
        const cleanup = HybridAutoPlay.addListener('didConnect', () => {
          pushed = false;
          console.error('AA_TRACE_DID_CONNECT');
          setTimeout(pushRoot, 350);
        });
        [300, 1000, 2500].forEach((ms) => setTimeout(() => { if (HybridAutoPlay.isConnected()) pushRoot(); }, ms));
        return () => { if (typeof cleanup === 'function') cleanup(); };
      },
      setRoute: (coordinates) => {
        if (!mapTemplate || !Array.isArray(coordinates) || coordinates.length < 2) return;
        try { mapTemplate.updateRoutes ? mapTemplate.updateRoutes([{ coordinates }]) : mapTemplate.setRoute?.({ coordinates }); } catch {}
      },
      clearRoute: () => {
        if (!mapTemplate) return;
        try { mapTemplate.updateRoutes ? mapTemplate.updateRoutes([]) : mapTemplate.clearRoute?.(); } catch {}
      },
    };
  } catch (e) {
    console.error('AA_TRACE_INIT_ERR:', String(e?.message || e));
    return noopAdapter;
  }
}

export const carService = Platform.OS === 'ios' ? createCarPlayAdapter() : Platform.OS === 'android' ? createAndroidAutoAdapter() : noopAdapter;
