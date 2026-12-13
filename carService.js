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

const SEARCH_HINTS = {
  ca: 'On vols anar?',
  es: '¿Dónde quieres ir?',
  en: 'Where do you want to go?',
  fr: 'Où voulez-vous aller ?',
  de: 'Wohin möchtest du fahren?',
};

function openAndroidAutoSearch(onCloseToRoot) {
  try {
    const AutoPlay = require('@iternio/react-native-auto-play');
    const { searchPlaces } = require('./geocoding');
    if (!AutoPlay?.SearchTemplate) return;
    const lang = autoState.languageCode || 'ca';
    const hint = SEARCH_HINTS[lang] || SEARCH_HINTS.ca;
    let debounceTimer = null;
    let lastMatches = [];

    const closeAndSelect = (place) => {
      try { onCloseToRoot?.(); } catch {}
      if (place) autoActions?.navigateToPlace?.(place);
    };

    const searchTpl = new AutoPlay.SearchTemplate({
      title: hint,
      searchHint: hint,
      headerActions: {
        android: {
          startHeaderAction: { type: 'back', onPress: () => closeAndSelect(null) },
        },
      },
      results: { type: 'default', items: [] },
      onSearchTextChanged: (text) => {
        if (debounceTimer) clearTimeout(debounceTimer);
        const q = String(text || '').trim();
        if (q.length < 2) {
          searchTpl.updateSearchResults({ type: 'default', items: [] });
          return;
        }
        debounceTimer = setTimeout(async () => {
          try {
            const matches = await searchPlaces(q, { near: autoState.location, languageCode: lang });
            lastMatches = Array.isArray(matches) ? matches.slice(0, 8) : [];
            searchTpl.updateSearchResults({
              type: 'default',
              items: lastMatches.map((m, idx) => ({
                title: m.shortName || m.name || `Destí ${idx + 1}`,
                detailedText: m.name || '',
                onPress: () => closeAndSelect(m),
              })),
            });
          } catch (e) { console.warn('AndroidAuto pushRoot:', e?.message || e); }
        }, 400);
      },
      onSearchTextSubmitted: async (text) => {
        const q = String(text || '').trim();
        if (!q) return;
        try {
          const matches = lastMatches.length > 0 ? lastMatches : await searchPlaces(q, { near: autoState.location, languageCode: lang });
          if (Array.isArray(matches) && matches[0]) {
            closeAndSelect(matches[0]);
          }
        } catch (e) { console.warn('AndroidAuto pushRoot:', e?.message || e); }
      },
    });
    searchTpl.push();
  } catch (e) {
    console.warn('AndroidAuto SearchTemplate error:', e?.message || e);
  }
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
        hideControls: 'none',
        headerActions: {
          android: [
            {
              type: 'image',
              image: { type: 'glyph', name: 'search', color: '#00E676', fontScale: 1 },
              onPress: () => openAndroidAutoSearch(() => mapTemplate?.popTo?.()),
            },
          ],
        },
        onStopNavigation: () => { triggerAutoAction('stop'); },
        onClick: ({ x, y }) => {
          const bridge = global.__ROADCREW_AUTO__;
          const mode = bridge?.getMode?.() || 'gps';
          if (mode === 'circuit') {
            if (x >= 550 && y <= 85) bridge?.toggleMode?.();
            else if (x <= 420 && y <= 160) triggerAutoAction('toggleLapTimer');
            return;
          }
          if (x <= 72) {
            if (y >= 4 && y < 50) triggerAutoAction('police');
            else if (y >= 50 && y < 92) triggerAutoAction('roadwork');
            else if (y >= 92 && y < 135) triggerAutoAction('hazard');
            else if (y >= 135 && y < 185) triggerAutoAction('toggleMic');
          } else if (y >= 310 || (y >= 185 && y <= 270 && x >= 80)) {
            if (x >= 720 || (x >= 465 && x <= 540 && y <= 270)) {
              bridge?.toggleMode?.();
            } else {
              openAndroidAutoSearch(() => mapTemplate?.popTo?.());
            }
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
    } catch (e) { console.warn('AndroidAuto pushRoot:', e?.message || e); }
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
          pushRoot();
          setTimeout(() => pushRoot(), 400);
          setTimeout(() => pushRoot(), 1200);
        } catch (e) { console.warn('AndroidAuto pushRoot:', e?.message || e); }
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
