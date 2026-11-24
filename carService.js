import { Platform } from 'react-native';

// Common interface for in-car displays. iOS uses CarPlay (expo-carplay).
// Android Auto has no Expo module yet: androidAutoAdapter is the extension point
// where a native Car App Library bridge must be connected.
const noopAdapter = {
  isSupported: false,
  start: () => () => {},
  setRoute: () => {},
  clearRoute: () => {},
};

const ROUTE_COLOR = 'systemOrange';
const MAP_BUTTONS = [
  { id: 'emergency', systemImage: 'wrench.and.screwdriver', backgroundColor: '#cc0000' },
  { id: 'fuel', systemImage: 'fuelpump', backgroundColor: '#0088ff' },
  { id: 'hazard', systemImage: 'exclamationmark.triangle', backgroundColor: '#ffcc00' },
];

function createCarPlayAdapter() {
  // Loaded lazily so Android and web bundles never touch the iOS-only native module.
  const carPlay = require('@bradford-tech/expo-carplay');
  let connected = false;

  return {
    isSupported: true,
    start: (getActions) => {
      const setupMap = async () => {
        try {
          const templateId = await carPlay.createMapTemplate({ mapButtons: MAP_BUTTONS });
          await carPlay.setRootTemplate(templateId);
          await carPlay.startFollowingUser();
          connected = true;
        } catch (error) {
          console.warn('CarPlay: no s’ha pogut crear la plantilla del mapa.', error);
        }
      };
      const subscriptions = [
        carPlay.addConnectListener(setupMap),
        carPlay.addDisconnectListener(() => {
          connected = false;
        }),
        carPlay.addMapButtonPressedListener(({ id }) => getActions()[id]?.()),
      ];
      if (carPlay.isConnected()) setupMap();

      return () => subscriptions.forEach((subscription) => subscription.remove());
    },
    setRoute: async (coordinates) => {
      if (!connected || coordinates.length < 2) return;
      try {
        await carPlay.setCarPlayRoute([{ coordinates, color: ROUTE_COLOR }]);
      } catch (error) {
        console.warn('CarPlay: no s’ha pogut dibuixar la ruta.', error);
      }
    },
    clearRoute: async () => {
      if (!connected) return;
      try {
        await carPlay.clearCarPlayRoute();
      } catch (error) {
        console.warn('CarPlay: no s’ha pogut esborrar la ruta.', error);
      }
    },
  };
}

const androidAutoAdapter = { ...noopAdapter };

export const carService =
  Platform.OS === 'ios' ? createCarPlayAdapter() : Platform.OS === 'android' ? androidAutoAdapter : noopAdapter;
