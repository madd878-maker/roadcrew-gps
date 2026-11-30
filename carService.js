import { Platform } from 'react-native';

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

function createAndroidAutoAdapter() {
  try {
    const AutoPlay = require('@iternio/react-native-auto-play');
    const { MapTemplate, HybridAutoPlay } = AutoPlay;
    let mapTemplate = null;

    return {
      isSupported: true,
      start: (getActions) => {
        if (!MapTemplate || !HybridAutoPlay) return () => {};

        const setupAuto = () => {
          try {
            mapTemplate = new MapTemplate({
              mapButtons: [
                {
                  id: 'emergency',
                  type: 'custom',
                  image: { name: 'ic_emergency', type: 'glyph' },
                  onPress: () => getActions().emergency?.(),
                },
                {
                  id: 'fuel',
                  type: 'custom',
                  image: { name: 'ic_fuel', type: 'glyph' },
                  onPress: () => getActions().fuel?.(),
                },
                {
                  id: 'hazard',
                  type: 'custom',
                  image: { name: 'ic_hazard', type: 'glyph' },
                  onPress: () => getActions().hazard?.(),
                },
              ],
            });
            HybridAutoPlay.setRootTemplate(mapTemplate);
          } catch (error) {
            console.warn('Android Auto: error iniciant plantilla de mapa.', error);
          }
        };

        const sub = HybridAutoPlay.addListener?.('didConnect', setupAuto);
        if (HybridAutoPlay.isConnected?.()) setupAuto();

        return () => {
          sub?.remove?.();
          mapTemplate = null;
        };
      },
      setRoute: (coordinates) => {
        if (!mapTemplate || coordinates.length < 2) return;
        try {
          mapTemplate.updateRoutes?.([{ coordinates }]);
        } catch (error) {
          console.warn('Android Auto: error dibuixant ruta.', error);
        }
      },
      clearRoute: () => {
        if (!mapTemplate) return;
        try {
          mapTemplate.updateRoutes?.([]);
        } catch (error) {
          console.warn('Android Auto: error esborrant ruta.', error);
        }
      },
    };
  } catch (error) {
    console.warn('Android Auto: mòdul natiu no disponible.', error);
    return noopAdapter;
  }
}

export const carService =
  Platform.OS === 'ios'
    ? createCarPlayAdapter()
    : Platform.OS === 'android'
      ? createAndroidAutoAdapter()
      : noopAdapter;
