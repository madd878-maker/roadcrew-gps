import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const STORAGE_KEY_RADARS = '@gps-motero/radars-database-v1';
const STORAGE_KEY_LAST_UPDATE = '@gps-motero/radars-last-update';

// UPDATE FREQUENCY: 7 days (in milliseconds)
const UPDATE_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

// Remote data sources (supports multiple CDNs for redundancy)
const RADAR_DATA_SOURCES = [
  'https://api.gps-motero.example.com/radars.json',
  'https://cdn.example.com/public-radars.json',
];

/**
 * Automatically synchronizes radar data from remote sources
 * with offline-first caching strategy
 * 
 * @param {Function} setRadarsEstat - Callback to update component state
 * @param {Object} options - Configuration options
 * @param {boolean} options.forceUpdate - Skip cache and force update
 * @param {Function} options.onSyncStart - Called when sync starts
 * @param {Function} options.onSyncComplete - Called when sync completes
 * @param {Function} options.onSyncError - Called on sync error
 * @param {Function} options.onLocalOnly - Called when no remote source is configured
 */
export const sincronitzarRadarsAutomaticament = async (
  setRadarsEstat,
  options = {}
) => {
  const { forceUpdate = false, onSyncStart, onSyncComplete, onSyncError, onLocalOnly } = options;

  try {
    // 1. LOAD CACHED RADARS IMMEDIATELY (Zero latency for user)
    const radarsLocals = await AsyncStorage.getItem(STORAGE_KEY_RADARS);
    if (radarsLocals) {
      setRadarsEstat(JSON.parse(radarsLocals));
      console.log('📍 Radars locals carregats de cache');
    }

    const fontsRemotes = RADAR_DATA_SOURCES.filter((url) => url && !url.includes('example.com'));
    if (fontsRemotes.length === 0) {
      console.log('ℹ️ Usant base de dades local de radars (sense URL remota configurada).');
      if (onLocalOnly) onLocalOnly();
      return;
    }

    // 2. CHECK NETWORK CONNECTION
    const estatXarxa = await NetInfo.fetch();
    if (!estatXarxa.isConnected) {
      console.log('⚠️ Sense connexió a Internet - usant dades en cache');
      return;
    }

    // 3. CHECK IF UPDATE IS NEEDED
    const ultimaActualitzacio = await AsyncStorage.getItem(STORAGE_KEY_LAST_UPDATE);
    const araTempsDatesMs = Date.now();

    if (!forceUpdate && ultimaActualitzacio) {
      const tempsTranscorregut = araTempsDatesMs - parseInt(ultimaActualitzacio);
      if (tempsTranscorregut < UPDATE_INTERVAL_MS) {
        const diesRestants = Math.ceil(
          (UPDATE_INTERVAL_MS - tempsTranscorregut) / (24 * 60 * 60 * 1000)
        );
        console.log(
          `📅 Base de dades actualitzada recentment. Properament: ${diesRestants} dies`
        );
        return;
      }
    }

    // 4. FETCH NEW RADAR DATA
    if (onSyncStart) onSyncStart();
    console.log('🔄 Sincronitzant base de dades de radars públics...');

    let nousRadars = null;
    let ultimError = null;

    // Try multiple sources for redundancy
    for (const url of fontsRemotes) {
      try {
        const resposta = await fetch(url, {
          method: 'GET',
          timeout: 10000, // 10 second timeout
          headers: {
            'Accept': 'application/json',
          },
        });

        if (!resposta.ok) {
          throw new Error(`HTTP ${resposta.status}: ${resposta.statusText}`);
        }

        nousRadars = await resposta.json();

        // Validate data structure
        if (!Array.isArray(nousRadars) || nousRadars.length === 0) {
          throw new Error('Invalid radar data structure');
        }

        console.log(`✅ Radars descarregats de: ${url}`);
        console.log(`📊 Total de radars: ${nousRadars.length}`);
        break; // Success, exit loop
      } catch (error) {
        ultimError = error;
        console.warn(`❌ Error amb ${url}: ${error.message}`);
        // Continue to next source
      }
    }

    if (!nousRadars) {
      throw new Error(
        `No es va poder descarregar radars de cap font. Últim error: ${ultimError?.message}`
      );
    }

    // 5. SAVE TO LOCAL STORAGE
    await AsyncStorage.setItem(STORAGE_KEY_RADARS, JSON.stringify(nousRadars));
    await AsyncStorage.setItem(STORAGE_KEY_LAST_UPDATE, araTempsDatesMs.toString());

    // 6. UPDATE APP STATE
    setRadarsEstat(nousRadars);

    if (onSyncComplete) {
      onSyncComplete({
        count: nousRadars.length,
        timestamp: araTempsDatesMs,
      });
    }

    console.log('✅ Base de dades de radars sincronitzada i guardada localment');
  } catch (error) {
    console.warn('⚠️ Sincronització de radars omesa (mode offline/local):', error.message);
    if (onSyncError) onSyncError(error);
  }
};

/**
 * Gets the last radar database update timestamp
 * @returns {Promise<number|null>} Timestamp in milliseconds or null
 */
export const getLastRadarUpdate = async () => {
  try {
    const ultimaData = await AsyncStorage.getItem(STORAGE_KEY_LAST_UPDATE);
    return ultimaData ? parseInt(ultimaData) : null;
  } catch (error) {
    console.error('Error getting last update:', error);
    return null;
  }
};

/**
 * Gets the current cached radar count
 * @returns {Promise<number>} Count of cached radars
 */
export const getCachedRadarCount = async () => {
  try {
    const radars = await AsyncStorage.getItem(STORAGE_KEY_RADARS);
    return radars ? JSON.parse(radars).length : 0;
  } catch (error) {
    console.error('Error getting cached radar count:', error);
    return 0;
  }
};

/**
 * Clears the radar cache (for testing or manual reset)
 * @returns {Promise<void>}
 */
export const clearRadarCache = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY_RADARS);
    await AsyncStorage.removeItem(STORAGE_KEY_LAST_UPDATE);
    console.log('✅ Cache de radars esborrat');
  } catch (error) {
    console.error('Error clearing radar cache:', error);
  }
};

/**
 * Gets current cached radars without triggering sync
 * @returns {Promise<Array>} Array of cached radars
 */
export const getCachedRadars = async () => {
  try {
    const radars = await AsyncStorage.getItem(STORAGE_KEY_RADARS);
    return radars ? JSON.parse(radars) : [];
  } catch (error) {
    console.error('Error getting cached radars:', error);
    return [];
  }
};
