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
    const AndroidAutoRoot = require('./AndroidAutoRoot').default;
    const { MapTemplate, HybridAutoPlay } = AutoPlay;
    let mapTemplate = null;

    return {
      isSupported: true,
      start: () => {
        if (!MapTemplate || !HybridAutoPlay) {
          console.warn('Android Auto: MapTemplate o HybridAutoPlay no disponibles');
          return () => {};
        }

        const setupAuto = async () => {
          try {
            mapTemplate = new MapTemplate({
              component: AndroidAutoRoot,
              onStopNavigation: () => {
                console.info('Android Auto: Navigation stopped by user');
                mapTemplate = null;
              },
            });
            
            // Correcte: utilitzar HybridAutoPlay.setRootTemplate()
            if (typeof HybridAutoPlay.setRootTemplate === 'function') {
              await HybridAutoPlay.setRootTemplate(mapTemplate.id);
            } else {
              console.warn('Android Auto: setRootTemplate not available');
            }
          } catch (error) {
            console.error('Android Auto: failed to setup map template:', error);
          }
        };

        try {
          const sub1 = HybridAutoPlay.addListener?.('didConnect', setupAuto);
          const sub2 = HybridAutoPlay.addListener?.('didDisconnect', () => {
            mapTemplate = null;
            console.info('Android Auto: disconnected');
          });
          
          if (HybridAutoPlay.isConnected?.()) setupAuto();

          return () => {
            sub1?.remove?.();
            sub2?.remove?.();
            mapTemplate = null;
          };
        } catch (error) {
          console.error('Android Auto: failed to add listeners:', error);
          return () => {};
        }
      },
      setRoute: (coordinates) => {
        if (!mapTemplate || !Array.isArray(coordinates) || coordinates.length < 2) {
          return;
        }
        try {
          // Intentar updateRoutes si existeix
          if (typeof mapTemplate.updateRoutes === 'function') {
            mapTemplate.updateRoutes([{ coordinates }]);
          } else if (typeof mapTemplate.setRoute === 'function') {
            mapTemplate.setRoute({ coordinates });
          } else {
            console.warn('Android Auto: setRoute/updateRoutes not available');
          }
        } catch (error) {
          console.warn('Android Auto: failed to set route:', error);
        }
      },
      clearRoute: () => {
        if (!mapTemplate) return;
        try {
          if (typeof mapTemplate.updateRoutes === 'function') {
            mapTemplate.updateRoutes([]);
          } else if (typeof mapTemplate.clearRoute === 'function') {
            mapTemplate.clearRoute();
          }
        } catch (error) {
          console.warn('Android Auto: failed to clear route:', error);
        }
      },
    };
  } catch (error) {
    console.warn('Android Auto: native module not available:', error);
    return noopAdapter;
  }
}

export const carService =
  Platform.OS === 'ios'
    ? createCarPlayAdapter()
    : Platform.OS === 'android'
      ? createAndroidAutoAdapter()
      : noopAdapter;
