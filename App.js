import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  Share,
  Switch,
  Text,
  TextInput,
  Vibration,
  View,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { useLocales } from 'expo-localization';
import * as Linking from 'expo-linking';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { sincronitzarRadarsAutomaticament } from './radarSync';
import SocialCrew from './ModulSocialRoadCrew';
import CommunityRoutesScreen, { getCommunityRouteTexts } from './CommunityRoutesScreen';
import IntercomScreen from './IntercomScreen';
import { buildRecordedRoute, validCoordinate, validRoute as validCommunityRoute } from './communityRoutes';
import { publishOnlineRoute } from './firestoreSocial';
import { inicialitzarNotificacions } from './pushNotifications';
import { carService } from './carService';
import { fetchOsrmRoute } from './osrm';
import { geocodePlace } from './geocoding';
import * as Speech from 'expo-speech';
import {routeRecordingTexts, translations } from './translations';
import { styles } from './AppStyles';
import {
  APP_LINK_SCHEME,
  darkMapStyle,
  officialCircuitCountries,
  initialLocation,
  SECTION_RADARS,
  SECTION_RADAR_TRIGGER_KM,
  SECTION_RADAR_MAX_DURATION_MS,
  buildSimulatedRoadLeg,
  getDistanceKm,
  createFuelStop,
  createFuelStopAtDistance,
  formatTime,
  createTimedSegmentShareUrl,
  parseSharedTimedSegmentUrl,
  parseGroupInvitationId,
  createTimedSegmentId,
  getClosestPathProgress,
  normalizeSearchText,
} from "./mapUtils";
import {
  describeStep,
  formatDistanceMeters,
  formatDuration,
  getNavigationTexts,
  getStepIcon,
} from './navigation';
import RanquingsCircuitsComponent from './RanquingsCircuitsComponent';
import SplashScreen from './SplashScreen';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const DRIVER_PROFILE_STORAGE_KEY = '@roadcrew/driver-profile-v1';
const CIRCUIT_HISTORY_STORAGE_KEY = '@roadcrew/circuit-history-v1';
export const ROUTES_HISTORY_STORAGE_KEY = '@roadcrew/routes-history-v1';
const TIMED_SEGMENTS_STORAGE_KEY = '@roadcrew/timed-segments-v1';
const LEGACY_STORAGE_KEYS = {
  [DRIVER_PROFILE_STORAGE_KEY]: '@gps-motero/driver-profile-v1',
  [CIRCUIT_HISTORY_STORAGE_KEY]: '@gps-motero/circuit-history-v1',
  [ROUTES_HISTORY_STORAGE_KEY]: '@gps-motero/routes-history-v1',
  [TIMED_SEGMENTS_STORAGE_KEY]: '@gps-motero/timed-segments-v1',
};
const CIRCUIT_START_RADIUS_METERS = 35;
const CIRCUIT_CHECKPOINT_RADIUS_METERS = 45;
const MIN_CIRCUIT_DURATION_MS = 15000;
const TIMED_SEGMENT_RADIUS_METERS = 45;
const MIN_TIMED_SEGMENT_DURATION_MS = 5000;
const CIRCUIT_SPLIT_COUNT = 4;

async function getMigratedStorageItem(key) {
  const value = await AsyncStorage.getItem(key);
  if (value !== null) return value;

  const legacyKey = LEGACY_STORAGE_KEYS[key];
  if (!legacyKey) return null;

  const legacyValue = await AsyncStorage.getItem(legacyKey);
  if (legacyValue !== null) {
    await AsyncStorage.setItem(key, legacyValue);
  }
  return legacyValue;
}

async function readRouteHistory() {
  const stored = await getMigratedStorageItem(ROUTES_HISTORY_STORAGE_KEY);
  const routes = stored === null ? [] : JSON.parse(stored);
  if (!Array.isArray(routes)) throw new Error('Invalid saved route history.');
  const ids = new Set();
  for (const route of routes) {
    if (!route || !['string', 'number'].includes(typeof route.id)
      || (typeof route.id === 'number' && !Number.isFinite(route.id))
      || !String(route.id).trim() || ids.has(String(route.id))
      || typeof route.name !== 'string' || !route.name.trim()
      || (!validCommunityRoute(route) && !validCoordinate(route))
      || (route.description !== undefined && typeof route.description !== 'string')) {
      throw new Error('Invalid saved route.');
    }
    ids.add(String(route.id));
  }
  return routes;
}




export default function App() {
  return (
    <SplashScreen>
      <RoadCrewApp />
    </SplashScreen>
  );
}

function RoadCrewApp() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const mapRef = useRef(null);
  const searchInputRef = useRef(null);
  const timerStartedAtRef = useRef(0);
  const gasCriticalTimeoutRef = useRef(null);
  const emergencyAlarmIntervalRef = useRef(null);
  const emergencyAlarmTimeoutRef = useRef(null);
  const emergencyAlarmSessionRef = useRef(0);
  const profileSaveQueueRef = useRef(Promise.resolve());
  const circuitTrackerRef = useRef({
    phase: 'idle',
    startPoint: null,
    hasLeftStart: false,
    track: [],
    startedAt: 0,
  });
  const activeCircuitTimerRef = useRef({
    circuit: null,
    phase: 'idle',
    hasLeftStart: false,
    startedAt: 0,
    nextCheckpoint: 0,
    splitStartedAt: 0,
    splitTimes: [],
  });
  const timedSegmentTrackerRef = useRef({
    phase: 'idle',
    segmentId: null,
    startPoint: null,
    endPoint: null,
    hasLeftStart: false,
    startedAt: 0,
  });
  const timedSegmentsRef = useRef([]);
  const pendingMenuHubRef = useRef(null);
  const demoLapStartedAtRef = useRef(0);
  const savedCircuitsRef = useRef([]);
  const circuitHistorySaveQueueRef = useRef(Promise.resolve());
  const timedSegmentSaveQueueRef = useRef(Promise.resolve());
  const fuelAlertPlayer = useAudioPlayer(require('./assets/fuel-alert.wav'));
  const locales = useLocales();
  const languageCode =
    locales
      ?.map((locale) => locale.languageCode?.toLowerCase())
      .find((code) => code && Object.hasOwn(translations, code)) ?? 'en';
  const t = translations[languageCode];
  const recordingText = routeRecordingTexts[languageCode] ?? routeRecordingTexts.en;

  const [menuVisible, setMenuVisible] = useState(false);
  const [intercomStarted, setIntercomStarted] = useState(false);
  const [intercomVisible, setIntercomVisible] = useState(false);
  const [intercomControl, setIntercomControl] = useState({ muted: true, available: false });
  const intercomRef = useRef(null);
  const [subSeccio, setSubSeccio] = useState('principal');
  const [groupCode, setGroupCode] = useState('');
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [routeHistoryStatus, setRouteHistoryStatus] = useState('loading');
  const recordingRef = useRef(null);
  const recordingSaveLock = useRef(false);
  const routeHistoryVersion = useRef(0);
  const publishingRouteLock = useRef(false);
  const [gpsReady, setGpsReady] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState('idle');
  const [recordedRoute, setRecordedRoute] = useState(null);
  const [publishingRoute, setPublishingRoute] = useState(false);
  const [circuitHubVisible, setCircuitHubVisible] = useState(false);
  const [timedSegmentHubVisible, setTimedSegmentHubVisible] = useState(false);
  const [timedSegmentDetail, setTimedSegmentDetail] = useState(null);
  const [timedSegments, setTimedSegments] = useState([]);
  const [timedSegmentsReady, setTimedSegmentsReady] = useState(false);
  const [timedSegmentStatus, setTimedSegmentStatus] = useState('idle');
  const [timedSegmentRunning, setTimedSegmentRunning] = useState(false);
  const [timedSegmentTimeMs, setTimedSegmentTimeMs] = useState(0);
  const [activeTimedSegmentId, setActiveTimedSegmentId] = useState(null);
  const [showPublicCircuits, setShowPublicCircuits] = useState(true);
  const [showPublicSegments, setShowPublicSegments] = useState(true);
  const [driverName, setDriverName] = useState('');
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [profileReady, setProfileReady] = useState(false);
  const [modeCorbes, setModeCorbes] = useState(false);
  const [avoidHighways, setAvoidHighways] = useState(false);
  const [mapMode, setMapMode] = useState('route');
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState(initialLocation);
  const [userLocation, setUserLocation] = useState(null);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [sectionRadarStatus, setSectionRadarStatus] = useState(null);
  const [radarsSincronitzats, setRadarsSincronitzats] = useState([]);
  const [, setRadarsSyncEstat] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  const sectionRadarRef = useRef(null);
  const [destination, setDestination] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [navigationRoute, setNavigationRoute] = useState(null);
  const [nextStepIndex, setNextStepIndex] = useState(0);
  const lastRerouteAtRef = useRef(0);
  const guidancePositionRef = useRef(null);
  const headingRef = useRef(null);
  const [puntA, setPuntA] = useState(null);
  const [puntB, setPuntB] = useState(null);
  const [customCircuitMeta, setCustomCircuitMeta] = useState(null);
  const [customRoutePoints, setCustomRoutePoints] = useState([]);
  const [circuitStatus, setCircuitStatus] = useState('idle');
  const [circuitTrack, setCircuitTrack] = useState([]);
  const [circuitIsDemo, setCircuitIsDemo] = useState(false);
  const [circuitSaveVisible, setCircuitSaveVisible] = useState(false);
  const [circuitSaveName, setCircuitSaveName] = useState('');
  const [circuitSaving, setCircuitSaving] = useState(false);
  const [circuitVisibility, setCircuitVisibility] = useState('private');
  const [selectedPublicCircuit, setSelectedPublicCircuit] = useState(null);
  const [savedCircuits, setSavedCircuits] = useState([]);
  const [pendingCircuitLapShare, setPendingCircuitLapShare] = useState(null);
  const [circuitHistoryReady, setCircuitHistoryReady] = useState(false);
  const [activeCircuit, setActiveCircuit] = useState(null);
  const [circuitDetail, setCircuitDetail] = useState(null);
  const [circuitDetailVisible, setCircuitDetailVisible] = useState(false);
  const [circuitScreenVisible, setCircuitScreenVisible] = useState(false);
  const [circuitLapRunning, setCircuitLapRunning] = useState(false);
  const [demoLapRunning, setDemoLapRunning] = useState(false);
  const [currentCircuitLapMs, setCurrentCircuitLapMs] = useState(0);
  const [currentCircuitSplits, setCurrentCircuitSplits] = useState([]);
  const [activeSplitIndex, setActiveSplitIndex] = useState(0);
  const [cronoRunning, setCronoRunning] = useState(false);
  const [cronoTime, setCronoTime] = useState(0);
  const [lapTimes, setLapTimes] = useState([]);
  const [sectorTimes, setSectorTimes] = useState({ s1: 0, s2: 0, s3: 0 });
  const [alertaActiva, setAlertaActiva] = useState(false);
  const [dangerMarkers, setDangerMarkers] = useState([]);
  const [gasMarker, setGasMarker] = useState(null);
  const [gasBannerFix, setGasBannerFix] = useState(false);
  const [gasCriticalBanner, setGasCriticalBanner] = useState(false);
  const [stormAlertActive, setStormAlertActive] = useState(false);
  const [alertesPlujaActives, setAlertesPlujaActives] = useState(true);
  const [mostrarBannerTempesta, setMostrarBannerTempesta] = useState(false); // true per provar-ho
  const [audioSettingsVisible, setAudioSettingsVisible] = useState(false);
  const [groupVolume, setGroupVolume] = useState(70);
  const [voiceChannel, setVoiceChannel] = useState('group');
  const [emergencyFlash, setEmergencyFlash] = useState(false);
  const normalizedSearch = normalizeSearchText(searchQuery.trim());
  const searchResults = normalizedSearch
    ? officialCircuitCountries
        .flatMap(({ country, circuits }) =>
          circuits
            .filter(
              (circuit) =>
                normalizeSearchText(circuit.name).includes(normalizedSearch) ||
                normalizeSearchText(t[country]).includes(normalizedSearch),
            )
            .map((circuit) => ({ ...circuit, country })),
        )
        .slice(0, 5)
    : [];
  const generalLapRanking = savedCircuits
    .flatMap((circuit) =>
      (circuit.topLaps ?? []).map((lap) => ({ ...lap, circuitId: circuit.id, circuitName: circuit.name })),
    )
    .sort((a, b) => a.timeMs - b.timeMs)
    .slice(0, 10);
  const rankedTimedSegmentRecords = [...(timedSegmentDetail?.records ?? [])].sort(
    (a, b) => a.timeMs - b.timeMs,
  );
  const bestLocalTimedSegmentPosition =
    rankedTimedSegmentRecords.findIndex((record) => record.isLocal) + 1;

  useEffect(() => {
    inicialitzarNotificacions();

    const subscriptionReceived = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Notificació de la Crew rebuda:', notification.request.content.title);
    });
    const subscriptionResponse = Notifications.addNotificationResponseReceivedListener(() => {
      console.log('El pilot ha obert l’app des d’una notificació.');
    });

    return () => {
      subscriptionReceived.remove();
      subscriptionResponse.remove();
    };
  }, []);

  useEffect(() => {
    if (!menuVisible || (subSeccio !== 'rutes' && subSeccio !== 'communityRoutes')) return;
    let active = true;
    const version = routeHistoryVersion.current;

    const loadRouteHistory = async () => {
      try {
        const routes = await readRouteHistory();
        if (active && version === routeHistoryVersion.current) {
          setSavedRoutes(routes);
          setRouteHistoryStatus('ready');
        }
      } catch (error) {
        if (active && version === routeHistoryVersion.current) {
          setRouteHistoryStatus('error');
          Alert.alert(t.routeHistoryError, error instanceof Error ? error.message : String(error));
        }
      }
    };

    loadRouteHistory();
    return () => {
      active = false;
    };
  }, [menuVisible, subSeccio, t.routeHistoryError]);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const storedProfile = await getMigratedStorageItem(DRIVER_PROFILE_STORAGE_KEY);
        if (!active) return;

        if (storedProfile) {
          const parsedProfile = JSON.parse(storedProfile);
          if (
            !parsedProfile ||
            typeof parsedProfile !== 'object' ||
            !Array.isArray(parsedProfile.vehicles)
          ) {
            throw new Error('Invalid saved driver profile.');
          }

          const loadedVehicles = parsedProfile.vehicles.slice(0, 5).map((item) => {
            if (
              !item ||
              !Number.isInteger(item.id) ||
              typeof item.name !== 'string' ||
              !['moto', 'cotxe'].includes(item.type)
            ) {
              throw new Error('Invalid saved vehicle.');
            }
            return { id: item.id, name: item.name, type: item.type };
          });
          setDriverName(typeof parsedProfile.driverName === 'string' ? parsedProfile.driverName : '');
          setVehicles(loadedVehicles);
          setSelectedVehicleId(
            loadedVehicles.some((item) => item.id === parsedProfile.selectedVehicleId)
              ? parsedProfile.selectedVehicleId
              : null,
          );
        }
        setProfileReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.profileStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [t.profileStorageError]);

  useEffect(() => {
    if (!profileReady) return;

    const serializedProfile = JSON.stringify({ driverName, vehicles, selectedVehicleId });
    profileSaveQueueRef.current = profileSaveQueueRef.current.then(async () => {
      try {
        await AsyncStorage.setItem(DRIVER_PROFILE_STORAGE_KEY, serializedProfile);
      } catch (error) {
        Alert.alert(
          t.profileStorageError,
          error instanceof Error ? error.message : String(error),
        );
      }
    });
  }, [driverName, vehicles, selectedVehicleId, profileReady, t.profileStorageError]);

  useEffect(() => {
    let active = true;

    const loadCircuitHistory = async () => {
      try {
        const storedHistory = await getMigratedStorageItem(CIRCUIT_HISTORY_STORAGE_KEY);
        if (!active) return;
        if (storedHistory) {
          const parsedHistory = JSON.parse(storedHistory);
          if (!Array.isArray(parsedHistory)) throw new Error('Invalid saved circuit history.');
          const loadedCircuits = parsedHistory.map((circuit) => {
            if (
              !circuit ||
              !Number.isInteger(circuit.id) ||
              typeof circuit.name !== 'string' ||
              typeof circuit.createdAt !== 'string' ||
              !Number.isFinite(Date.parse(circuit.createdAt)) ||
              !Number.isFinite(circuit.distanceKm) ||
              !Array.isArray(circuit.coordinates) ||
              circuit.coordinates.length < 2 ||
              !circuit.coordinates.every(
                (point) =>
                  Number.isFinite(point?.latitude) && Number.isFinite(point?.longitude),
              )
            ) {
              throw new Error('Invalid saved circuit.');
            }
            return {
              ...circuit,
              bestLapMs: Number.isFinite(circuit.bestLapMs) ? circuit.bestLapMs : null,
              lastLapMs: Number.isFinite(circuit.lastLapMs) ? circuit.lastLapMs : null,
              bestSplitsMs:
                Array.isArray(circuit.bestSplitsMs) &&
                circuit.bestSplitsMs.length === CIRCUIT_SPLIT_COUNT
                  ? circuit.bestSplitsMs
                  : Array(CIRCUIT_SPLIT_COUNT).fill(null),
              lastSplitsMs:
                Array.isArray(circuit.lastSplitsMs) &&
                circuit.lastSplitsMs.length === CIRCUIT_SPLIT_COUNT
                  ? circuit.lastSplitsMs
                  : [],
              visibility: circuit.visibility === 'public' ? 'public' : 'private',
              topLaps: Array.isArray(circuit.topLaps)
                ? circuit.topLaps
                    .filter(
                      (lap) =>
                        lap &&
                        Number.isFinite(lap.timeMs) &&
                        typeof lap.driverName === 'string' &&
                        typeof lap.vehicle === 'string' &&
                        typeof lap.createdAt === 'string',
                    )
                    .sort((a, b) => a.timeMs - b.timeMs)
                    .slice(0, 10)
                : [],
            };
          });
          savedCircuitsRef.current = loadedCircuits;
          setSavedCircuits(loadedCircuits);
        }
        setCircuitHistoryReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.circuitHistoryStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadCircuitHistory();
    return () => {
      active = false;
    };
  }, [t.circuitHistoryStorageError]);

  useEffect(() => {
    let active = true;

    const loadTimedSegments = async () => {
      try {
        const storedSegments = await getMigratedStorageItem(TIMED_SEGMENTS_STORAGE_KEY);
        if (!active) return;
        if (storedSegments) {
          const parsedSegments = JSON.parse(storedSegments);
          if (!Array.isArray(parsedSegments)) {
            throw new Error('Invalid saved timed segments.');
          }
          const loadedSegments = parsedSegments.map((segment) => {
            if (
              !segment ||
              !Number.isInteger(segment.id) ||
              typeof segment.name !== 'string' ||
              typeof segment.createdAt !== 'string' ||
              !Number.isFinite(Date.parse(segment.createdAt)) ||
              !Number.isFinite(segment.distanceKm) ||
              !Number.isFinite(segment.startPoint?.latitude) ||
              !Number.isFinite(segment.startPoint?.longitude) ||
              !Number.isFinite(segment.endPoint?.latitude) ||
              !Number.isFinite(segment.endPoint?.longitude) ||
              !Array.isArray(segment.records)
            ) {
              throw new Error('Invalid saved timed segment.');
            }
            return {
              ...segment,
              visibility: segment.visibility === 'private' ? 'private' : 'public',
              records: segment.records.filter(
                (record) =>
                  record &&
                  typeof record.id === 'string' &&
                  Number.isFinite(record.timeMs) &&
                  typeof record.vehicle === 'string' &&
                  typeof record.createdAt === 'string' &&
                  record.isLocal === true,
              ),
            };
          });
          timedSegmentsRef.current = loadedSegments;
          setTimedSegments(loadedSegments);
        }
        setTimedSegmentsReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(
            t.timedSegmentStorageError,
            error instanceof Error ? error.message : String(error),
          );
        }
      }
    };

    loadTimedSegments();
    return () => {
      active = false;
    };
  }, [t.timedSegmentStorageError]);

  const handledSharedLinkRef = useRef(null);
  const linkingUrl = Linking.useLinkingURL();

  const saveTimedSegments = useCallback(
    (nextSegments) => {
      timedSegmentsRef.current = nextSegments;
      setTimedSegments(nextSegments);
      timedSegmentSaveQueueRef.current = timedSegmentSaveQueueRef.current
        .then(() =>
          AsyncStorage.setItem(TIMED_SEGMENTS_STORAGE_KEY, JSON.stringify(nextSegments)),
        )
        .catch((error) => {
          Alert.alert(
            t.timedSegmentStorageError,
            error instanceof Error ? error.message : String(error),
          );
        });
    },
    [t.timedSegmentStorageError],
  );

  const handleLongPressTimedSegment = useCallback(
    (segmentId, segmentName) => {
      Vibration.vibrate(100);
      Alert.alert(
        t.deleteTimedSegmentTitle,
        t.deleteTimedSegmentPrompt.replace('{name}', segmentName || ''),
        [
          { text: t.deleteTimedSegmentCancel, style: 'cancel' },
          {
            text: t.deleteTimedSegmentAction,
            style: 'destructive',
            onPress: async () => {
              const updatedSegments = timedSegmentsRef.current.filter(
                (segment) => segment.id !== segmentId,
              );
              if (updatedSegments.length === timedSegmentsRef.current.length) return;

              const savePromise = timedSegmentSaveQueueRef.current.then(() =>
                AsyncStorage.setItem(
                  TIMED_SEGMENTS_STORAGE_KEY,
                  JSON.stringify(updatedSegments),
                ),
              );
              timedSegmentSaveQueueRef.current = savePromise.catch((error) => {
                Alert.alert(
                  t.deleteTimedSegmentTitle,
                  `${t.deleteTimedSegmentError}\n${
                    error instanceof Error ? error.message : String(error)
                  }`,
                );
              });

              try {
                await savePromise;
              } catch {
                return;
              }

              timedSegmentsRef.current = updatedSegments;
              setTimedSegments(updatedSegments);
              setTimedSegmentDetail((current) =>
                current?.id === segmentId ? null : current,
              );
              Vibration.vibrate(50);
              Alert.alert(t.deleteTimedSegmentTitle, t.deleteTimedSegmentSuccess);
            },
          },
        ],
        { cancelable: true },
      );
    },
    [t],
  );

  useEffect(() => {
    if (!linkingUrl || handledSharedLinkRef.current === linkingUrl) return;

    const parsedUrl = Linking.parse(linkingUrl);
    const linkPath = parsedUrl.path?.replace(/^\/+/, '');
    if (parsedUrl.hostname === 'group' || linkPath === 'group') {
      handledSharedLinkRef.current = linkingUrl;
      const groupId = parseGroupInvitationId(linkingUrl);
      if (!groupId) {
        Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
        return;
      }

      const navigationTimeout = setTimeout(() => {
        setGroupCode(groupId);
        setSubSeccio('compartir');
        setMenuVisible(true);
        Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
      }, 0);
      return () => clearTimeout(navigationTimeout);
    }

    if (!timedSegmentsReady) return;
    const shared = parseSharedTimedSegmentUrl(linkingUrl);
    if (!shared) return;
    handledSharedLinkRef.current = linkingUrl;

    if (shared.invalid) {
      Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentInvalid);
      return;
    }
    const isSaved = () =>
      timedSegmentsRef.current.some(
        (segment) =>
          getDistanceKm(segment.startPoint, shared.startPoint) < 0.005 &&
          getDistanceKm(segment.endPoint, shared.endPoint) < 0.005,
      );
    if (isSaved()) {
      Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentDuplicate);
      return;
    }
    Alert.alert(
      t.importTimedSegmentTitle,
      t.importTimedSegmentPrompt.replace('{name}', shared.name),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.importTimedSegmentAction,
          onPress: () => {
            if (isSaved()) return;
            saveTimedSegments([
              ...timedSegmentsRef.current,
              {
                id: createTimedSegmentId(timedSegmentsRef.current.map((item) => item.id + 1)),
                name: shared.name,
                createdAt: new Date().toISOString(),
                distanceKm: shared.distanceKm,
                startPoint: shared.startPoint,
                endPoint: shared.endPoint,
                visibility: 'public',
                records: [],
              },
            ]);
            Alert.alert(t.importTimedSegmentTitle, t.importTimedSegmentDone);
          },
        },
      ],
    );
  }, [
    linkingUrl,
    timedSegmentsReady,
    saveTimedSegments,
    t.groupRoutes,
    t.groupRoutesUnavailable,
    t.cancel,
    t.importTimedSegmentAction,
    t.importTimedSegmentDone,
    t.importTimedSegmentDuplicate,
    t.importTimedSegmentInvalid,
    t.importTimedSegmentPrompt,
    t.importTimedSegmentTitle,
  ]);

  const handleShareTimedSegment = async (segment) => {
    try {
      await Share.share({
        message: `${t.shareTimedSegmentMessage.replace('{name}', segment.name)}\n${createTimedSegmentShareUrl(segment)}`,
      });
    } catch (error) {
      Alert.alert(t.shareTimedSegment, error instanceof Error ? error.message : String(error));
    }
  };

  const recordTimedSegment = useCallback(
    (segmentId, timeMs) => {
      const selectedVehicle = vehicles.find((item) => item.id === selectedVehicleId);
      const vehicleLabel = selectedVehicle
        ? [selectedVehicle.name, selectedVehicle.type === 'moto' ? t.motorcycle : t.car]
            .filter(Boolean)
            .join(' · ')
        : t.noVehicleSelected;
      const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timeMs,
        vehicle: vehicleLabel,
        createdAt: new Date().toISOString(),
        isLocal: true,
      };
      const nextSegments = timedSegmentsRef.current.map((segment) =>
        segment.id === segmentId
          ? { ...segment, records: [...segment.records, record].sort((a, b) => a.timeMs - b.timeMs) }
          : segment,
      );
      saveTimedSegments(nextSegments);
      return nextSegments.find((segment) => segment.id === segmentId) ?? null;
    },
    [saveTimedSegments, selectedVehicleId, t.car, t.motorcycle, t.noVehicleSelected, vehicles],
  );

  const recordCircuitLap = useCallback(
    (circuit, lapTime, completedSplits) => {
      const selectedVehicle = vehicles.find((item) => item.id === selectedVehicleId);
      const vehicleLabel = selectedVehicle
        ? [selectedVehicle.name, selectedVehicle.type === 'moto' ? t.motorcycle : t.car]
            .filter(Boolean)
            .join(' · ')
        : t.noVehicleSelected;
      const lapRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timeMs: lapTime,
        driverName: driverName.trim() || t.driver,
        vehicle: vehicleLabel,
        createdAt: new Date().toISOString(),
        splitsMs: completedSplits,
      };
      const topLaps = [...(circuit.topLaps ?? []), lapRecord]
        .sort((a, b) => a.timeMs - b.timeMs)
        .slice(0, 10);
      const latestCircuit = {
        ...circuit,
        lastLapMs: lapTime,
        bestLapMs: Number.isFinite(circuit.bestLapMs)
          ? Math.min(circuit.bestLapMs, lapTime)
          : lapTime,
        lastSplitsMs: completedSplits,
        bestSplitsMs: completedSplits.map((splitTime, index) => {
          const previousBest = circuit.bestSplitsMs?.[index];
          return Number.isFinite(previousBest) ? Math.min(previousBest, splitTime) : splitTime;
        }),
        topLaps,
      };
      setActiveCircuit(latestCircuit);
      const nextCircuits = savedCircuitsRef.current.map((item) =>
        item.id === latestCircuit.id ? latestCircuit : item,
      );
      savedCircuitsRef.current = nextCircuits;
      setSavedCircuits(nextCircuits);
      circuitHistorySaveQueueRef.current = circuitHistorySaveQueueRef.current
        .then(() =>
          AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(nextCircuits)),
        )
        .catch((error) => {
          Alert.alert(
            t.circuitHistoryStorageError,
            error instanceof Error ? error.message : String(error),
          );
        });
      return latestCircuit;
    },
    [
      driverName,
      selectedVehicleId,
      t.car,
      t.circuitHistoryStorageError,
      t.driver,
      t.motorcycle,
      t.noVehicleSelected,
      vehicles,
    ],
  );

  useEffect(() => {
    if (!cronoRunning) return undefined;
    const interval = setInterval(() => {
      setCronoTime(Date.now() - timerStartedAtRef.current);
    }, 50);
    return () => clearInterval(interval);
  }, [cronoRunning]);

  useEffect(() => {
    if (!timedSegmentRunning) return undefined;
    const interval = setInterval(() => {
      const { startedAt } = timedSegmentTrackerRef.current;
      if (startedAt) setTimedSegmentTimeMs(Date.now() - startedAt);
    }, 50);
    return () => clearInterval(interval);
  }, [timedSegmentRunning]);

  useEffect(() => {
    if (!circuitLapRunning) return undefined;
    const interval = setInterval(() => {
      if (activeCircuitTimerRef.current.phase === 'demo') {
        const elapsed = Math.min(Date.now() - demoLapStartedAtRef.current, 12000);
        const completedSplitCount = Math.min(
          CIRCUIT_SPLIT_COUNT - 1,
          Math.floor(elapsed / 3000),
        );
        setCurrentCircuitLapMs(elapsed);
        setCurrentCircuitSplits(Array.from({ length: completedSplitCount }, () => 3000));
        setActiveSplitIndex(completedSplitCount);
        if (elapsed >= 12000) {
          const lapTimer = activeCircuitTimerRef.current;
          const lapTime = 12000;
          const splitTimes = Array(CIRCUIT_SPLIT_COUNT).fill(3000);
          const latestCircuit = recordCircuitLap(lapTimer.circuit, lapTime, splitTimes);
          lapTimer.circuit = latestCircuit;
          lapTimer.phase = 'idle';
          setDemoLapRunning(false);
          setCircuitLapRunning(false);
          setCurrentCircuitLapMs(0);
          setCurrentCircuitSplits([]);
          setActiveSplitIndex(0);
        }
        return;
      }
      const { startedAt } = activeCircuitTimerRef.current;
      if (startedAt) setCurrentCircuitLapMs(Date.now() - startedAt);
    }, 50);
    return () => clearInterval(interval);
  }, [circuitLapRunning, recordCircuitLap]);

  useEffect(() => {
    if (!alertaActiva) return undefined;

    const interval = setInterval(() => setEmergencyFlash((current) => !current), 500);
    return () => clearInterval(interval);
  }, [alertaActiva]);

  const handleTimedSegmentLocationUpdate = useCallback(
    (coordinates, accuracy) => {
      const tracker = timedSegmentTrackerRef.current;
      if (!['waiting', 'running'].includes(tracker.phase)) return;
      if (Number.isFinite(accuracy) && accuracy > 50) return;

      const distanceFromStart = getDistanceKm(tracker.startPoint, coordinates) * 1000;
      if (tracker.phase === 'waiting') {
        if (distanceFromStart > TIMED_SEGMENT_RADIUS_METERS) {
          tracker.hasLeftStart = true;
        } else if (tracker.hasLeftStart) {
          tracker.phase = 'running';
          tracker.startedAt = Date.now();
          setTimedSegmentStatus('running');
          setTimedSegmentRunning(true);
          setTimedSegmentTimeMs(0);
          Vibration.vibrate(300);
        }
        return;
      }

      const elapsed = Date.now() - tracker.startedAt;
      const distanceFromEnd = getDistanceKm(tracker.endPoint, coordinates) * 1000;
      if (
        elapsed < MIN_TIMED_SEGMENT_DURATION_MS ||
        distanceFromEnd > TIMED_SEGMENT_RADIUS_METERS
      ) {
        return;
      }

      tracker.phase = 'completed';
      setTimedSegmentRunning(false);
      setTimedSegmentStatus('completed');
      setTimedSegmentTimeMs(elapsed);
      const completedSegment = recordTimedSegment(tracker.segmentId, elapsed);
      if (completedSegment) setTimedSegmentDetail(completedSegment);
      Vibration.vibrate([0, 300, 100, 300]);
    },
    [recordTimedSegment],
  );

  const handleSectionRadarUpdate = useCallback((coordinates) => {
    const now = Date.now();
    const active = sectionRadarRef.current;

    if (!active) {
      // Use synced radars if available, fallback to hardcoded SECTION_RADARS
      const radarsToSearch = radarsSincronitzats.length > 0 ? radarsSincronitzats : SECTION_RADARS;
      const radar = radarsToSearch.find(
        (item) => getDistanceKm(coordinates, item.start) <= SECTION_RADAR_TRIGGER_KM,
      );
      if (radar) {
        sectionRadarRef.current = {
          radar,
          startedAt: now,
          lastPoint: coordinates,
          traveledKm: 0,
          lastWarningAt: 0,
        };
        setSectionRadarStatus({
          road: radar.road,
          limit: radar.limit,
          averageKmh: 0,
          remainingKm: getDistanceKm(coordinates, radar.end),
          overLimit: false,
        });
      }
      return;
    }

    active.traveledKm += getDistanceKm(active.lastPoint, coordinates);
    active.lastPoint = coordinates;
    const remainingKm = getDistanceKm(coordinates, active.radar.end);
    if (
      remainingKm <= SECTION_RADAR_TRIGGER_KM ||
      now - active.startedAt > SECTION_RADAR_MAX_DURATION_MS
    ) {
      sectionRadarRef.current = null;
      setSectionRadarStatus(null);
      return;
    }

    const elapsedHours = (now - active.startedAt) / 3600000;
    const averageKmh = elapsedHours > 0 ? active.traveledKm / elapsedHours : 0;
    const overLimit = averageKmh > active.radar.limit;
    if (overLimit && now - active.lastWarningAt > 10000) {
      active.lastWarningAt = now;
      Vibration.vibrate([0, 300, 150, 300]);
    }
    setSectionRadarStatus({
      road: active.radar.road,
      limit: active.radar.limit,
      averageKmh: Math.round(averageKmh),
      remainingKm,
      overLimit,
    });
  }, [radarsSincronitzats]);

  // 🔄 RADAR SYNCHRONIZATION: Automatic background sync with fallback to local cache
  useEffect(() => {
    const initializeRadarSync = async () => {
      try {
        setRadarsSyncEstat('syncing');
        await sincronitzarRadarsAutomaticament(setRadarsSincronitzats, {
          forceUpdate: false,
          onSyncStart: () => {
            console.log('📡 Starting radar database sync...');
          },
          onSyncComplete: async (info) => {
            console.log(`✅ Radar sync complete: ${info.count} radars cached`);
            setRadarsSyncEstat('synced');
          },
          onLocalOnly: () => {
            setRadarsSyncEstat('offline');
          },
          onSyncError: (error) => {
            console.warn('⚠️ Radar sync en segon pla:', error.message);
            setRadarsSyncEstat('offline');
          },
        });
      } catch (error) {
        console.error('Error initializing radar sync:', error);
        setRadarsSyncEstat('error');
      }
    };

    // Trigger sync on app load
    initializeRadarSync();

    // Optional: Setup periodic sync (e.g., every 24 hours when app is active)
    const syncInterval = setInterval(() => {
      initializeRadarSync();
    }, 24 * 60 * 60 * 1000); // 24 hours

    return () => clearInterval(syncInterval);
  }, []);

  const handleCircuitLocationUpdate = useCallback((coordinates, accuracy) => {
    const lapTimer = activeCircuitTimerRef.current;
    if (lapTimer.circuit && ['waiting', 'running'].includes(lapTimer.phase)) {
      if (Number.isFinite(accuracy) && accuracy > 50) return;
      const startDistanceMeters = getDistanceKm(lapTimer.circuit.coordinates[0], coordinates) * 1000;

      if (lapTimer.phase === 'waiting') {
        if (startDistanceMeters > CIRCUIT_START_RADIUS_METERS) {
          lapTimer.hasLeftStart = true;
        } else if (lapTimer.hasLeftStart) {
          const now = Date.now();
          lapTimer.phase = 'running';
          lapTimer.hasLeftStart = false;
          lapTimer.startedAt = now;
          lapTimer.splitStartedAt = now;
          lapTimer.nextCheckpoint = 0;
          lapTimer.splitTimes = [];
          setCircuitLapRunning(true);
          setCurrentCircuitLapMs(0);
          setCurrentCircuitSplits([]);
          setActiveSplitIndex(0);
          Vibration.vibrate([0, 400]);
        }
        return;
      }

      const checkpoints = Array.from({ length: CIRCUIT_SPLIT_COUNT - 1 }, (_, index) => {
        const checkpointIndex = Math.min(
          lapTimer.circuit.coordinates.length - 1,
          Math.round(((index + 1) * (lapTimer.circuit.coordinates.length - 1)) /
            CIRCUIT_SPLIT_COUNT),
        );
        return lapTimer.circuit.coordinates[checkpointIndex];
      });
      const checkpoint = checkpoints[lapTimer.nextCheckpoint];
      if (
        checkpoint &&
        getDistanceKm(checkpoint, coordinates) * 1000 <= CIRCUIT_CHECKPOINT_RADIUS_METERS
      ) {
        const now = Date.now();
        lapTimer.splitTimes.push(now - lapTimer.splitStartedAt);
        lapTimer.splitStartedAt = now;
        lapTimer.nextCheckpoint += 1;
        setCurrentCircuitSplits([...lapTimer.splitTimes]);
        setActiveSplitIndex(lapTimer.nextCheckpoint);
      }

      if (startDistanceMeters > CIRCUIT_START_RADIUS_METERS) lapTimer.hasLeftStart = true;
      const lapTime = Date.now() - lapTimer.startedAt;
      if (
        lapTimer.hasLeftStart &&
        startDistanceMeters <= CIRCUIT_START_RADIUS_METERS &&
        lapTime >= MIN_CIRCUIT_DURATION_MS &&
        lapTimer.nextCheckpoint === CIRCUIT_SPLIT_COUNT - 1
      ) {
        const completedSplits = [...lapTimer.splitTimes, Date.now() - lapTimer.splitStartedAt];
        const latestCircuit = recordCircuitLap(lapTimer.circuit, lapTime, completedSplits);
        lapTimer.circuit = latestCircuit;
        lapTimer.phase = 'waiting';
        lapTimer.hasLeftStart = false;
        lapTimer.startedAt = 0;
        lapTimer.splitStartedAt = 0;
        lapTimer.nextCheckpoint = 0;
        lapTimer.splitTimes = [];
        setCircuitLapRunning(false);
        setCurrentCircuitLapMs(0);
        setCurrentCircuitSplits([]);
        setActiveSplitIndex(0);
        Vibration.vibrate(200);
      }
    }

    const tracker = circuitTrackerRef.current;
    if (!tracker.startPoint || !['waiting', 'recording'].includes(tracker.phase)) return;
    if (Number.isFinite(accuracy) && accuracy > 50) return;

    const distanceToStartMeters = getDistanceKm(tracker.startPoint, coordinates) * 1000;
    if (tracker.phase === 'waiting') {
      if (distanceToStartMeters > CIRCUIT_START_RADIUS_METERS) {
        tracker.hasLeftStart = true;
      } else if (tracker.hasLeftStart) {
        tracker.phase = 'recording';
        tracker.startedAt = Date.now();
        tracker.hasLeftStart = false;
        tracker.track = [coordinates];
        setCircuitTrack(tracker.track);
        setCustomRoutePoints(tracker.track);
        setCircuitStatus('recording');
      }
      return;
    }

    const lastPoint = tracker.track[tracker.track.length - 1];
    let updatedTrack = tracker.track;
    if (!lastPoint || getDistanceKm(lastPoint, coordinates) * 1000 >= 5) {
      updatedTrack = [...tracker.track, coordinates];
      tracker.track = updatedTrack;
      setCircuitTrack(updatedTrack);
      setCustomRoutePoints(updatedTrack);
    }
    if (distanceToStartMeters > CIRCUIT_START_RADIUS_METERS) {
      tracker.hasLeftStart = true;
    }

    if (
      tracker.hasLeftStart &&
      distanceToStartMeters <= CIRCUIT_START_RADIUS_METERS &&
      Date.now() - tracker.startedAt >= MIN_CIRCUIT_DURATION_MS &&
      updatedTrack.length >= 3
    ) {
      const completedTrack =
        getDistanceKm(updatedTrack[updatedTrack.length - 1], tracker.startPoint) * 1000 > 3
          ? [...updatedTrack, tracker.startPoint]
          : updatedTrack;
      tracker.phase = 'completed';
      tracker.track = completedTrack;
      setCircuitTrack(completedTrack);
      setCustomRoutePoints(completedTrack);
      setCircuitStatus('completed');
      setMapMode('route');
      setCircuitSaveName('');
      setCircuitVisibility('private');
      setCircuitSaveVisible(true);
    }
  }, [recordCircuitLap]);

  useEffect(
    () => () => {
      if (gasCriticalTimeoutRef.current) clearTimeout(gasCriticalTimeoutRef.current);
      if (emergencyAlarmIntervalRef.current) clearInterval(emergencyAlarmIntervalRef.current);
      if (emergencyAlarmTimeoutRef.current) clearTimeout(emergencyAlarmTimeoutRef.current);
      emergencyAlarmSessionRef.current += 1;
      fuelAlertPlayer.pause();
      Vibration.cancel();
    },
    [fuelAlertPlayer],
  );

  useEffect(() => {
    let active = true;
    let locationSubscription;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (active) Alert.alert(t.gpsError, t.circuitGpsAccuracyWarning);
          return;
        }

        const currentPosition = await Location.getCurrentPositionAsync({});
        if (!active) return;

        const nextLocation = {
          latitude: currentPosition.coords.latitude,
          longitude: currentPosition.coords.longitude,
        };
        setLocation(nextLocation);
        guidancePositionRef.current?.(nextLocation);
        setUserLocation(nextLocation);
        mapRef.current?.animateToRegion(
          { ...nextLocation, latitudeDelta: 0.05, longitudeDelta: 0.05 },
          500,
        );
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: 5,
          },
          (position) => {
            if (!active) return;
            const updatedLocation = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            };
            const recording = recordingRef.current;
            if (recording?.active && validCoordinate(updatedLocation)) {
              const previous = recording.coordinates[recording.coordinates.length - 1];
              if (!previous || previous.latitude !== updatedLocation.latitude || previous.longitude !== updatedLocation.longitude) {
                recording.coordinates.push(updatedLocation);
              }
            }
            // Heading is only meaningful while moving; a stale one would force a wrong direction.
            const { heading, speed } = position.coords;
            headingRef.current = typeof speed === 'number' && speed > 1.5 && heading >= 0 ? heading : null;
            setLocation(updatedLocation);
            guidancePositionRef.current?.(updatedLocation);
            setUserLocation(updatedLocation);
            const speedMs = position.coords.speed;
            setSpeedKmh(typeof speedMs === 'number' && speedMs > 0 ? Math.round(speedMs * 3.6) : 0);
            handleSectionRadarUpdate(updatedLocation);
            handleCircuitLocationUpdate(updatedLocation, position.coords.accuracy);
            handleTimedSegmentLocationUpdate(updatedLocation, position.coords.accuracy);
          },
          (reason) => {
            if (active) {
              setGpsReady(false);
              Alert.alert(t.gpsError, reason);
            }
          },
        );
        if (!active) locationSubscription.remove();
        else setGpsReady(true);
      } catch (error) {
        if (active) {
          Alert.alert(t.gpsError, error instanceof Error ? error.message : String(error));
        }
      }
    })();

    return () => {
      active = false;
      setGpsReady(false);
      locationSubscription?.remove();
    };
  }, [
    handleSectionRadarUpdate,
    handleCircuitLocationUpdate,
    handleTimedSegmentLocationUpdate,
    t.circuitGpsAccuracyWarning,
    t.gpsError,
  ]);

  const handleStartTimedSegmentMode = () => {
    setMenuVisible(false);
    setTimedSegmentHubVisible(false);
    setTimedSegmentDetail(null);
    setSearchQuery('');
    searchInputRef.current?.blur();
    setMapMode('segment');
    setDestination(null);
    setRouteCoordinates([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setPuntA(null);
    setPuntB(null);
    setTimedSegmentStatus('select-start');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(null);
    timedSegmentTrackerRef.current = {
      phase: 'idle',
      segmentId: null,
      startPoint: null,
      endPoint: null,
      hasLeftStart: false,
      startedAt: 0,
    };
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleRunTimedSegment = (segment) => {
    setTimedSegmentDetail(null);
    setTimedSegmentHubVisible(false);
    setMapMode('segment');
    setDestination(null);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setPuntA(segment.startPoint);
    setPuntB(segment.endPoint);
    setRouteCoordinates([segment.startPoint, segment.endPoint]);
    setTimedSegmentStatus('waiting');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(segment.id);
    timedSegmentTrackerRef.current = {
      phase: 'waiting',
      segmentId: segment.id,
      startPoint: segment.startPoint,
      endPoint: segment.endPoint,
      hasLeftStart: true,
      startedAt: 0,
    };
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const routeRequestRef = useRef(0);
  // Resolves to null when a newer route request superseded this one.
  const planRoute = async (waypoints) => {
    const requestId = ++routeRequestRef.current;
    const osrmRoute = await fetchOsrmRoute(waypoints, { avoidHighways, heading: headingRef.current });
    if (requestId !== routeRequestRef.current) return null;
    if (osrmRoute) {
      setRouteInfo(osrmRoute);
      return osrmRoute.coordinates;
    }
    setRouteInfo(null);
    return waypoints
      .slice(1)
      .flatMap((point, index) =>
        buildSimulatedRoadLeg(waypoints[index], point, modeCorbes).slice(index === 0 ? 0 : 1),
      );
  };

  const navTexts = getNavigationTexts(languageCode);
  // Guidance stays active only while the route it was started on is still the one on the map.
  const navigationActive = navigationRoute !== null && navigationRoute === routeCoordinates;
  // routeInfo only applies while it still describes the route drawn on the map.
  const guidanceSteps =
    routeInfo && routeInfo.coordinates === routeCoordinates && destination ? routeInfo.steps : [];
  const nextStep = navigationActive ? guidanceSteps[nextStepIndex] : null;
  const nextStepDistanceM = nextStep ? getDistanceKm(location, nextStep.location) * 1000 : 0;

  const speakStep = (step, distanceM) => {
    const instruction = describeStep(step, navTexts);
    Speech.stop();
    Speech.speak(
      distanceM > 60 ? `${navTexts.inDistance} ${formatDistanceMeters(distanceM)}: ${instruction}` : instruction,
      { language: languageCode },
    );
  };

  const handleStartNavigation = () => {
    if (guidanceSteps.length === 0) return;
    lastRerouteAtRef.current = Date.now();
    setNextStepIndex(0);
    setNavigationRoute(routeCoordinates);
    mapRef.current?.animateToRegion({ ...location, latitudeDelta: 0.006, longitudeDelta: 0.006 }, 700);
    speakStep(guidanceSteps[0], getDistanceKm(location, guidanceSteps[0].location) * 1000);
  };

  const handleStopNavigation = () => {
    Speech.stop();
    setNavigationRoute(null);
  };

  useEffect(() => {
    guidancePositionRef.current = (position) => {
      if (!navigationActive) return;
      const step = guidanceSteps[nextStepIndex];
      if (!step) return;

      if (getDistanceKm(position, step.location) * 1000 < 30) {
        if (nextStepIndex >= guidanceSteps.length - 1) {
          Speech.stop();
          Speech.speak(navTexts.arrived, { language: languageCode });
          setNavigationRoute(null);
          return;
        }
        const following = guidanceSteps[nextStepIndex + 1];
        setNextStepIndex(nextStepIndex + 1);
        speakStep(following, getDistanceKm(position, following.location) * 1000);
        return;
      }

      const offRouteKm = Math.min(...routeCoordinates.map((point) => getDistanceKm(position, point)));
      if (offRouteKm > 0.15 && Date.now() - lastRerouteAtRef.current > 15000) {
        lastRerouteAtRef.current = Date.now();
        Speech.stop();
        Speech.speak(navTexts.rerouting, { language: languageCode });
        planRoute([position, destination]).then((route) => {
          if (!route) return;
          setRouteCoordinates(route);
          setNavigationRoute(route);
          setNextStepIndex(0);
        });
      }
    };
  });

  const promptToTimeRouteSegment = (path) => {
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    if (path.length < 2) return;
    const matchingSegment = timedSegmentsRef.current
      .filter((segment) => segment.visibility === 'public')
      .map((segment) => {
        const start = getClosestPathProgress(segment.startPoint, path);
        const finish = getClosestPathProgress(segment.endPoint, path);
        return { segment, start, finish };
      })
      .filter(
        ({ start, finish }) =>
          start &&
          finish &&
          start.distanceMeters <= 60 &&
          finish.distanceMeters <= 60 &&
          start.progress < finish.progress,
      )
      .sort((a, b) => a.start.progress - b.start.progress)[0]?.segment;

    if (!matchingSegment) return;

    const message = t.startTimedSegmentPrompt.replace('{name}', matchingSegment.name);
    Alert.alert(t.timedSegments, message, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.startTimedSegmentAction,
        onPress: () => {
          setMapMode('route');
          setTimedSegmentStatus('waiting');
          setTimedSegmentRunning(false);
          setTimedSegmentTimeMs(0);
          setActiveTimedSegmentId(matchingSegment.id);
          timedSegmentTrackerRef.current = {
            phase: 'waiting',
            segmentId: matchingSegment.id,
            startPoint: matchingSegment.startPoint,
            endPoint: matchingSegment.endPoint,
            hasLeftStart: true,
            startedAt: 0,
          };
        },
      },
    ]);
  };

  const handleStartCircuitMode = () => {
    setMenuVisible(false);
    setCircuitHubVisible(false);
    setSearchQuery('');
    searchInputRef.current?.blur();
    setMapMode('generate');
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    setDestination(null);
    setRouteCoordinates([]);
    setPuntA(null);
    setPuntB(null);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCircuitStatus('idle');
    setCircuitSaveVisible(false);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleCreateDemoCircuit = () => {
    const center = userLocation ?? location;
    const coordinates = Array.from({ length: 17 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      const radius = index % 4 === 0 ? 1 : 0.78;
      return {
        latitude: center.latitude + Math.sin(angle) * 0.0022 * radius,
        longitude: center.longitude + Math.cos(angle) * 0.0028 * radius,
      };
    });
    setMenuVisible(false);
    setCircuitHubVisible(false);
    circuitTrackerRef.current.phase = 'idle';
    timedSegmentTrackerRef.current.phase = 'idle';
    setTimedSegmentRunning(false);
    setTimedSegmentStatus('idle');
    setActiveTimedSegmentId(null);
    setPuntA(null);
    setPuntB(null);
    if (mapMode === 'segment') setRouteCoordinates([]);
    setMapMode('route');
    setCircuitTrack(coordinates);
    setCircuitIsDemo(true);
    setCustomRoutePoints(coordinates);
    setCustomCircuitMeta(coordinates[0]);
    setCircuitStatus('completed');
    setCircuitSaveName(t.demoCircuit);
    setCircuitVisibility('private');
    setCircuitSaveVisible(true);
  };

  const handleStartDemoLap = () => {
    if (!activeCircuit?.isDemo || circuitLapRunning) return;
    demoLapStartedAtRef.current = Date.now();
    activeCircuitTimerRef.current = {
      circuit: activeCircuit,
      phase: 'demo',
      hasLeftStart: true,
      startedAt: demoLapStartedAtRef.current,
      nextCheckpoint: 0,
      splitStartedAt: demoLapStartedAtRef.current,
      splitTimes: [],
    };
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    setDemoLapRunning(true);
    setCircuitLapRunning(true);
  };

  const handleSetCircuitStart = (coordinates) => {
    const hasCurrentLocation =
      userLocation !== null &&
      getDistanceKm(userLocation, coordinates) * 1000 > CIRCUIT_START_RADIUS_METERS;
    circuitTrackerRef.current = {
      phase: 'waiting',
      startPoint: coordinates,
      hasLeftStart: hasCurrentLocation,
      track: [],
      startedAt: 0,
    };
    setCustomCircuitMeta(coordinates);
    setCustomRoutePoints([]);
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCircuitStatus('waiting');
  };

  const handleLongPress = async (event) => {
    const coordinates = event.nativeEvent.coordinate;

    if (mapMode === 'route' && showPublicSegments) {
      const nearestSegment = timedSegmentsRef.current
        .filter((segment) => segment.visibility === 'public')
        .map((segment) => ({
          segment,
          distanceMeters:
            getClosestPathProgress(coordinates, [
              segment.startPoint,
              segment.endPoint,
            ])?.distanceMeters ?? Infinity,
        }))
        .filter(({ distanceMeters }) => distanceMeters <= 15)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)[0]?.segment;

      if (nearestSegment) {
        handleLongPressTimedSegment(nearestSegment.id, nearestSegment.name);
        return;
      }
    }

    if (mapMode === 'segment') {
      if (timedSegmentStatus === 'select-start') {
        setPuntA(coordinates);
        setPuntB(null);
        setRouteCoordinates([]);
        setTimedSegmentStatus('select-finish');
        timedSegmentTrackerRef.current = {
          phase: 'idle',
          segmentId: null,
          startPoint: coordinates,
          endPoint: null,
          hasLeftStart: false,
          startedAt: 0,
        };
      } else if (timedSegmentStatus === 'select-finish' && puntA) {
        const segment = {
          id: createTimedSegmentId(
            timedSegmentsRef.current.map((item) => item.id + 1),
          ),
          name: `${t.segment} ${timedSegmentsRef.current.length + 1}`,
          createdAt: new Date().toISOString(),
          distanceKm: getDistanceKm(puntA, coordinates),
          startPoint: puntA,
          endPoint: coordinates,
          visibility: 'public',
          records: [],
        };
        const nextSegments = [...timedSegmentsRef.current, segment];
        saveTimedSegments(nextSegments);
        setPuntB(coordinates);
        setRouteCoordinates([puntA, coordinates]);
        timedSegmentTrackerRef.current = {
          phase: 'waiting',
          segmentId: segment.id,
          startPoint: puntA,
          endPoint: coordinates,
          hasLeftStart: true,
          startedAt: 0,
        };
        setActiveTimedSegmentId(segment.id);
        setTimedSegmentStatus('waiting');
        setTimedSegmentTimeMs(0);
      }
      return;
    }

    if (mapMode === 'generate') {
      handleSetCircuitStart(coordinates);
      return;
    }

    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setDestination(coordinates);
    setRouteCoordinates(route);
    setPuntA(null);
    setPuntB(null);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(getDistanceKm(location, coordinates) > 10);
    promptToTimeRouteSegment(route);
  };

  const handleSelectCircuit = async (circuit) => {
    const coordinates = { latitude: circuit.latitude, longitude: circuit.longitude };
    setMenuVisible(false);
    searchInputRef.current?.blur();
    setSearchQuery('');
    setMapMode('route');
    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setDestination(coordinates);
    setRouteCoordinates(route);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setPuntA(null);
    setPuntB(null);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(getDistanceKm(location, coordinates) > 10);
    promptToTimeRouteSegment(route);
    mapRef.current?.animateToRegion(
      { ...coordinates, latitudeDelta: 0.025, longitudeDelta: 0.025 },
      900,
    );
  };

  const handleSearchSubmit = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    if (searchResults.length > 0) {
      handleSelectCircuit(searchResults[0]);
      return;
    }

    const place = await geocodePlace(query, { near: location, languageCode });
    if (!place) {
      Alert.alert(t.searchDestinations, t.placeNotFound);
      return;
    }
    const coordinates = { latitude: place.latitude, longitude: place.longitude };

    setMapMode('route');
    const route = await planRoute([location, coordinates]);
    if (!route) return;
    setDestination(coordinates);
    setRouteCoordinates(route);
    setPuntA(null);
    setPuntB(null);
    setCustomCircuitMeta(null);
    setCustomRoutePoints([]);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(getDistanceKm(location, coordinates) > 10);
    promptToTimeRouteSegment(route);
    setSearchQuery('');
    searchInputRef.current?.blur();
    mapRef.current?.animateToRegion(
      { ...coordinates, latitudeDelta: 0.025, longitudeDelta: 0.025 },
      900,
    );
  };

  const handleShareRoute = async () => {
    const groupId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const inviteUrl = Linking.createURL('group', {
      scheme: APP_LINK_SCHEME,
      queryParams: { id: groupId },
    });

    try {
      await Share.share({
        message: t.groupInvitationMessage
          .replace('{id}', groupId)
          .replace('{url}', inviteUrl),
      });
    } catch (error) {
      Alert.alert(
        t.groupRoutes,
        `${t.groupShareError}\n${error instanceof Error ? error.message : String(error)}`,
      );
    }
  };

  const handleJoinRouteGroup = () => {
    const groupId = parseGroupInvitationId(groupCode);
    if (!groupId) {
      Alert.alert(t.joinRouteGroup, t.groupCodeRequired);
      return;
    }

    setGroupCode(groupId);
    Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
  };

  const handleAddVehicle = () => {
    setVehicles((current) => {
      if (current.length >= 5) return current;
      const nextId = current.reduce((highestId, item) => Math.max(highestId, item.id), 0) + 1;
      return [...current, { id: nextId, type: 'moto', name: '' }];
    });
  };

  const handleUpdateVehicle = (vehicleId, updates) => {
    setVehicles((current) =>
      current.map((item) => (item.id === vehicleId ? { ...item, ...updates } : item)),
    );
  };

  const handleRemoveVehicle = (vehicleId) => {
    const remainingVehicles = vehicles.filter((item) => item.id !== vehicleId);
    setVehicles(remainingVehicles);
    setSelectedVehicleId((current) =>
      current === vehicleId ? remainingVehicles[0]?.id ?? null : current,
    );
  };

  // Tipus del vehicle seleccionat al perfil; sense selecció, el primer vehicle desat.
  const vehicleSeleccionat =
    (vehicles.find((item) => item.id === selectedVehicleId) ?? vehicles[0])?.type ?? 'moto';
  const handleSaveCircuit = async () => {
    const name = circuitSaveName.trim();
    if (!name || circuitTrack.length < 3 || !circuitHistoryReady || circuitSaving) return;

    const distanceKm = circuitTrack.slice(1).reduce(
      (total, point, index) => total + getDistanceKm(circuitTrack[index], point),
      0,
    );
    const circuit = {
      id: Math.max(Date.now(), ...savedCircuits.map((item) => item.id + 1)),
      name,
      createdAt: new Date().toISOString(),
      distanceKm,
      coordinates: circuitTrack,
      visibility: circuitVisibility,
      isDemo: circuitIsDemo,
      bestLapMs: null,
      lastLapMs: null,
      bestSplitsMs: Array(CIRCUIT_SPLIT_COUNT).fill(null),
      lastSplitsMs: [],
      topLaps: [],
    };
    const nextCircuits = [...savedCircuits, circuit];

    setCircuitSaving(true);
    try {
      await AsyncStorage.setItem(CIRCUIT_HISTORY_STORAGE_KEY, JSON.stringify(nextCircuits));
      savedCircuitsRef.current = nextCircuits;
      setSavedCircuits(nextCircuits);
      setCircuitVisibility('private');
      setCircuitSaveVisible(false);
    } catch (error) {
      Alert.alert(
        t.circuitHistoryStorageError,
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setCircuitSaving(false);
    }
  };

  const handleDiscardCircuit = () => {
    setCircuitSaveVisible(false);
    setCircuitStatus('idle');
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
  };

  const handleShowSavedCircuit = (circuit) => {
    setMenuVisible(false);
    setCircuitHubVisible(false);
    setCircuitDetail(circuit);
    setCircuitDetailVisible(true);
  };

  const handleRunSelectedCircuit = () => {
    if (!circuitDetail) return;
    const circuit = circuitDetail;
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
    setActiveCircuit(circuit);
    setCircuitScreenVisible(true);
    setCircuitLapRunning(false);
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    activeCircuitTimerRef.current = {
      circuit,
      phase: 'waiting',
      hasLeftStart: false,
      startedAt: 0,
      nextCheckpoint: 0,
      splitStartedAt: 0,
      splitTimes: [],
    };
  };

  const handleOpenPublicCircuit = () => {
    if (!selectedPublicCircuit) return;
    const circuit = selectedPublicCircuit;
    setSelectedPublicCircuit(null);
    handleShowSavedCircuit(circuit);
  };

  const handleExitCircuitScreen = () => {
    setCircuitScreenVisible(false);
    setCircuitLapRunning(false);
    setActiveCircuit(null);
    setCurrentCircuitLapMs(0);
    setCurrentCircuitSplits([]);
    setActiveSplitIndex(0);
    activeCircuitTimerRef.current = {
      circuit: null,
      phase: 'idle',
      hasLeftStart: false,
      startedAt: 0,
      nextCheckpoint: 0,
      splitStartedAt: 0,
      splitTimes: [],
    };
  };

  const handleShareCircuitLap = (lap, circuitName) => {
    setPendingCircuitLapShare({
      ...lap,
      circuitName,
    });
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
    if (circuitScreenVisible) handleExitCircuitScreen();
    setMenuVisible(true);
    setSubSeccio('mural');
  };

  const handleCircuitLapShareHandled = useCallback(() => {
    setPendingCircuitLapShare(null);
  }, []);

  const handleOpenCircuitHub = () => {
    setMenuVisible(false);
    setCircuitHubVisible(true);
  };

  const handleOpenMenuHub = (hub) => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = hub;
      setMenuVisible(false);
    } else {
      if (hub === 'circuits') {
        handleOpenCircuitHub();
      } else {
        setMenuVisible(false);
        setTimedSegmentHubVisible(true);
      }
    }
  };

  const handleMenuDismiss = () => {
    const hub = pendingMenuHubRef.current;
    pendingMenuHubRef.current = null;
    if (hub === 'circuits') setCircuitHubVisible(true);
    if (hub === 'segments') setTimedSegmentHubVisible(true);
    if (hub === 'demo') handleCreateDemoCircuit();
    if (hub === 'intercom') setIntercomVisible(true);
    if (hub && typeof hub === 'object' && hub.route) handleSelectCircuit(hub.route);
    if (hub && typeof hub === 'object' && hub.communityRoute) displayCommunityRoute(hub.communityRoute);
  };

  const openIntercom = () => {
    setIntercomStarted(true);
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = 'intercom';
      setMenuVisible(false);
    } else {
      setMenuVisible(false);
      setIntercomVisible(true);
    }
  };

  const displayCommunityRoute = (route) => {
    if (!validCommunityRoute(route)) {
      Alert.alert(getCommunityRouteTexts(languageCode).error);
      return;
    }
    handleCancelAll();
    setDestination(route.coordinates[route.coordinates.length - 1]);
    setRouteCoordinates(route.coordinates);
    mapRef.current?.fitToCoordinates(route.coordinates, {
      edgePadding: { top: 100, right: 50, bottom: 120, left: 50 },
      animated: true,
    });
  };

  const handleLoadCommunityRoute = (route) => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = { communityRoute: route };
      setMenuVisible(false);
    } else {
      setMenuVisible(false);
      displayCommunityRoute(route);
    }
  };

  const startRouteRecording = () => {
    if (!gpsReady || !validCoordinate(userLocation)) {
      Alert.alert(recordingText.gps);
      return;
    }
    if (recordingRef.current) return;
    const now = Date.now();
    recordingRef.current = {
      id: `${now}-${Math.random().toString(36).slice(2, 10)}`,
      startedAt: now,
      coordinates: [{ ...userLocation }],
      active: true,
    };
    setRecordedRoute(null);
    setRecordingStatus('recording');
    setMenuVisible(false);
  };

  const saveRecordedRoute = async () => {
    const recording = recordingRef.current;
    if (!recording || recordingSaveLock.current) return;
    if (recording.coordinates.length < 2) {
      Alert.alert(recordingText.short);
      return;
    }
    recording.active = false;
    recording.endedAt ??= Date.now();
    recordingSaveLock.current = true;
    setRecordingStatus('saving');
    try {
      const { route, errors } = await buildRecordedRoute({
        ...recording,
        name: `${recordingText.name} · ${new Date(recording.startedAt).toLocaleString(languageCode)}`,
      }, Location.reverseGeocodeAsync);
      const existing = await readRouteHistory();
      const next = [route, ...existing.filter((item) => String(item.id) !== String(route.id))];
      routeHistoryVersion.current += 1;
      await AsyncStorage.setItem(ROUTES_HISTORY_STORAGE_KEY, JSON.stringify(next));
      setSavedRoutes(next);
      setRouteHistoryStatus('ready');
      setRecordedRoute(route);
      recordingRef.current = null;
      setRecordingStatus('complete');
      if (errors.length) {
        errors.forEach((error) => console.warn('Route reverse geocoding failed:', error));
        Alert.alert(recordingText.saved, recordingText.names);
      }
    } catch (error) {
      console.error('Recorded route save failed:', error);
      setRecordingStatus('error');
      setRouteHistoryStatus('error');
      Alert.alert(recordingText.failure, error instanceof Error ? error.message : String(error));
    } finally {
      recordingSaveLock.current = false;
    }
  };

  const discardRouteRecording = () => {
    Alert.alert(recordingText.discard, recordingText.discardConfirm, [
      { text: recordingText.cancel, style: 'cancel' },
      { text: recordingText.discardAction, style: 'destructive', onPress: () => {
        recordingRef.current = null;
        setRecordingStatus('idle');
      } },
    ]);
  };

  const publishSavedRoute = (route) => {
    if (!validCommunityRoute(route) || publishingRouteLock.current) return;
    Alert.alert(recordingText.publish, recordingText.confirm, [
      { text: recordingText.cancel, style: 'cancel' },
      { text: recordingText.publish, onPress: async () => {
        if (publishingRouteLock.current) return;
        publishingRouteLock.current = true;
        setPublishingRoute(true);
        try {
          await publishOnlineRoute(route);
          Alert.alert(recordingText.success);
        } catch (error) {
          console.error('Community route publication failed:', error);
          Alert.alert(recordingText.failure, error instanceof Error ? error.message : String(error));
        } finally {
          publishingRouteLock.current = false;
          setPublishingRoute(false);
        }
      } },
    ]);
  };

  const handleSelectSavedRoute = (route) => {
    if (validCommunityRoute(route)) {
      handleLoadCommunityRoute(route);
      return;
    }
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = { route };
      setMenuVisible(false);
    } else {
      handleSelectCircuit(route);
    }
  };

  const handleMenuDemoCircuit = () => {
    if (Platform.OS === 'ios') {
      pendingMenuHubRef.current = 'demo';
      setMenuVisible(false);
    } else {
      handleCreateDemoCircuit();
    }
  };

  const handleCloseCircuitDetail = () => {
    setCircuitDetailVisible(false);
    setCircuitDetail(null);
  };

  const handleStartTimer = () => {
    timerStartedAtRef.current = Date.now() - cronoTime;
    setCronoRunning(true);
  };

  const handleResetTimer = () => {
    setCronoRunning(false);
    setCronoTime(0);
    setLapTimes([]);
    setPuntA(null);
    setPuntB(null);
    setRouteCoordinates([]);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setSectorTimes({ s1: 0, s2: 0, s3: 0 });
  };

  const clearGasGuidance = () => {
    if (gasCriticalTimeoutRef.current) {
      clearTimeout(gasCriticalTimeoutRef.current);
      gasCriticalTimeoutRef.current = null;
    }
    setGasBannerFix(false);
    setGasCriticalBanner(false);
  };

  const handleCancelAll = () => {
    Vibration.vibrate(100);
    routeRequestRef.current += 1;
    Speech.stop();
    setNavigationRoute(null);
    circuitTrackerRef.current = {
      phase: 'idle',
      startPoint: null,
      hasLeftStart: false,
      track: [],
      startedAt: 0,
    };
    timedSegmentTrackerRef.current = {
      phase: 'idle',
      segmentId: null,
      startPoint: null,
      endPoint: null,
      hasLeftStart: false,
      startedAt: 0,
    };
    searchInputRef.current?.blur();
    setSearchQuery('');
    setMapMode('route');
    setDestination(null);
    setRouteCoordinates([]);
    setPuntA(null);
    setPuntB(null);
    setCircuitStatus('idle');
    setCircuitTrack([]);
    setCircuitIsDemo(false);
    setCustomRoutePoints([]);
    setCustomCircuitMeta(null);
    setTimedSegmentStatus('idle');
    setTimedSegmentRunning(false);
    setTimedSegmentTimeMs(0);
    setActiveTimedSegmentId(null);
    setGasMarker(null);
    clearGasGuidance();
    setStormAlertActive(false);
    setMostrarBannerTempesta(false);
  };

  const playShortSafetyAlert = (alertTitle, isCurrentAlert = () => true) => {
    Vibration.vibrate(45);
    (async () => {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        await fuelAlertPlayer.seekTo(0);
        if (isCurrentAlert()) fuelAlertPlayer.play();
      } catch (error) {
        Alert.alert(alertTitle, error instanceof Error ? error.message : String(error));
      }
    })();
  };

  const handleEmergencyAlert = () => {
    setEmergencyFlash(false);
    setAlertaActiva(true);

    if (emergencyAlarmIntervalRef.current) {
      clearInterval(emergencyAlarmIntervalRef.current);
    }
    if (emergencyAlarmTimeoutRef.current) {
      clearTimeout(emergencyAlarmTimeoutRef.current);
    }

    const alarmSession = emergencyAlarmSessionRef.current + 1;
    emergencyAlarmSessionRef.current = alarmSession;
    const playEmergencyBeep = () =>
      playShortSafetyAlert(
        t.emergency,
        () => emergencyAlarmSessionRef.current === alarmSession,
      );
    playEmergencyBeep();
    emergencyAlarmIntervalRef.current = setInterval(playEmergencyBeep, 500);
    emergencyAlarmTimeoutRef.current = setTimeout(() => {
      if (emergencyAlarmSessionRef.current !== alarmSession) return;
      if (emergencyAlarmIntervalRef.current) {
        clearInterval(emergencyAlarmIntervalRef.current);
        emergencyAlarmIntervalRef.current = null;
      }
      emergencyAlarmSessionRef.current += 1;
      fuelAlertPlayer.pause();
      Vibration.cancel();
      emergencyAlarmTimeoutRef.current = null;
    }, 5000);
  };

  const handleFuelStop = async () => {
    setStormAlertActive(false);
    if (!destination) return;

    playShortSafetyAlert(t.fuel);

    const preferredStop = createFuelStop(location, destination);
    const preferredStopDistanceKm = getDistanceKm(location, preferredStop);
    const isCritical = preferredStopDistanceKm > 50;
    const stop = isCritical
      ? createFuelStopAtDistance(location, destination, Math.min(25, preferredStopDistanceKm / 2))
      : preferredStop;

    setGasMarker(stop);
    const fuelRoute = await planRoute([location, stop, destination]);
    if (!fuelRoute) return;
    setRouteCoordinates(fuelRoute);
    setGasBannerFix(true);
    if (gasCriticalTimeoutRef.current) clearTimeout(gasCriticalTimeoutRef.current);
    setGasCriticalBanner(isCritical);
    gasCriticalTimeoutRef.current = isCritical
      ? setTimeout(() => {
          setGasCriticalBanner(false);
          gasCriticalTimeoutRef.current = null;
        }, 3000)
      : null;
  };

  const handleHazardAlert = () => {
    setDangerMarkers((current) => [
      ...current,
      { latitude: location.latitude + 0.002, longitude: location.longitude + 0.002 },
    ]);
    playShortSafetyAlert(t.hazard);
  };

  const carActionsRef = useRef({});
  useEffect(() => {
    carActionsRef.current = {
      emergency: handleEmergencyAlert,
      fuel: () => (destination ? handleFuelStop() : Alert.alert(t.fuel, t.longRoute)),
      hazard: handleHazardAlert,
    };
  });

  useEffect(() => carService.start(() => carActionsRef.current), []);

  useEffect(() => {
    if (routeCoordinates.length > 1) carService.setRoute(routeCoordinates);
    else carService.clearRoute();
  }, [routeCoordinates]);

  const circuitHistoryContent = (
    <>
      <View style={styles.circuitHistorySection}>
        <Text style={styles.circuitHistoryTitle}>{t.circuitHistory}</Text>
        <Text style={styles.rankPrivacyNotice}>{t.publicCircuitsLocalOnly}</Text>
        {!circuitHistoryReady ? (
          <Text style={styles.emptyVehiclesText}>{t.loadingProfile}</Text>
        ) : savedCircuits.length === 0 ? (
          <Text style={styles.emptyVehiclesText}>{t.noSavedCircuits}</Text>
        ) : (
          savedCircuits.map((circuit) => (
            <TouchableOpacity
              key={circuit.id}
              accessibilityRole="button"
              style={styles.savedCircuitButton}
              onPress={() => handleShowSavedCircuit(circuit)}
            >
              <View style={styles.savedCircuitDetails}>
                <Text style={styles.savedCircuitName}>{circuit.name}</Text>
                <Text style={styles.savedCircuitMeta}>
                  {Number(circuit.distanceKm).toFixed(2)} km ·{' '}
                  {new Date(circuit.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#ff8533" />
            </TouchableOpacity>
          ))
        )}
      </View>
      <View style={styles.circuitHistorySection}>
        <Text style={styles.circuitHistoryTitle}>{t.generalRanking}</Text>
        <Text style={styles.rankPrivacyNotice}>{t.localCircuit}</Text>
        {generalLapRanking.length === 0 ? (
          <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
        ) : (
          generalLapRanking.map((lap, index) => (
            <View key={`overall-${lap.id}`} style={styles.rankRow}>
              <Text style={styles.rankPosition}>{index + 1}</Text>
              <View style={styles.rankDriverDetails}>
                <Text style={styles.rankDriverName}>{lap.driverName}</Text>
                <Text style={styles.rankVehicleName}>
                  {lap.vehicle} · {lap.circuitName}
                </Text>
              </View>
              <Text style={styles.rankLapTime}>{formatTime(lap.timeMs)}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${t.shareLap}: ${lap.circuitName}`}
                style={styles.lapShareButton}
                onPress={() => handleShareCircuitLap(lap, lap.circuitName)}
              >
                <Ionicons name="share-outline" size={18} color="#ff8533" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <NavigationBar hidden />
      {circuitDetailVisible && circuitDetail ? (
        <View style={styles.circuitScreen}>
          <View style={styles.circuitScreenHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={styles.circuitBackButton}
              onPress={handleCloseCircuitDetail}
            >
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <View style={styles.circuitScreenTitleWrap}>
              <Text style={styles.circuitScreenTitle}>{circuitDetail.name}</Text>
              <Text style={styles.circuitScreenSubtitle}>
                {Number(circuitDetail.distanceKm).toFixed(2)} km
              </Text>
            </View>
            <Ionicons name="flag" size={23} color="#ff8533" />
          </View>
          <ScrollView contentContainerStyle={styles.circuitDetailContent}>
            <View style={styles.lapTimeCard}>
              <Text style={styles.lapTimeLabel}>{t.bestLap}</Text>
              <Text style={styles.bestLapTime}>
                {circuitDetail.bestLapMs ? formatTime(circuitDetail.bestLapMs) : '--:--.--'}
              </Text>
            </View>
            <View style={styles.circuitRankPanel}>
              <Text style={styles.circuitSplitsTitle}>{t.circuitRankings}</Text>
              <Text style={styles.rankPrivacyNotice}>{t.personalBestLaps}</Text>
              {(circuitDetail.topLaps ?? []).length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                circuitDetail.topLaps.map((lap, index) => (
                  <View key={lap.id} style={styles.rankRow}>
                    <Text style={styles.rankPosition}>{index + 1}</Text>
                    <View style={styles.rankDriverDetails}>
                      <Text style={styles.rankDriverName}>{lap.driverName}</Text>
                      <Text style={styles.rankVehicleName}>{lap.vehicle}</Text>
                    </View>
                    <Text style={styles.rankLapTime}>{formatTime(lap.timeMs)}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`${t.shareLap}: ${circuitDetail.name}`}
                      style={styles.lapShareButton}
                      onPress={() => handleShareCircuitLap(lap, circuitDetail.name)}
                    >
                      <Ionicons name="share-outline" size={18} color="#ff8533" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
              onPress={handleRunSelectedCircuit}
            >
              <Text style={styles.menuMasterButtonText}>{t.runCircuit} ▶</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      ) : circuitScreenVisible && activeCircuit ? (
        <View style={styles.circuitScreen}>
          <View style={styles.circuitScreenHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={styles.circuitBackButton}
              onPress={handleExitCircuitScreen}
            >
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <View style={styles.circuitScreenTitleWrap}>
              <Text style={styles.circuitScreenTitle}>{activeCircuit.name}</Text>
              <Text style={styles.circuitScreenSubtitle}>
                {Number(activeCircuit.distanceKm).toFixed(2)} km
              </Text>
            </View>
            <Ionicons name="flag" size={23} color="#ff8533" />
          </View>

          <ScrollView
            style={styles.circuitTimingScroll}
            contentContainerStyle={styles.circuitTimingContent}
          >
            {!circuitLapRunning && (
              <View style={styles.circuitStartNotice}>
                <Ionicons name="navigate-circle-outline" size={21} color="#ffb478" />
                <Text style={styles.circuitStartNoticeText}>{t.waitingForStartLine}</Text>
              </View>
            )}

            <View style={styles.lapTimeCard}>
              <Text style={styles.lapTimeLabel}>{t.bestLap}</Text>
              <Text style={styles.bestLapTime}>
                {activeCircuit.bestLapMs ? formatTime(activeCircuit.bestLapMs) : '--:--.--'}
              </Text>
            </View>
            <View style={styles.lapTimeCard}>
              <Text style={styles.lapTimeLabel}>{t.lastLap}</Text>
              <Text style={styles.lastLapTime}>
                {activeCircuit.lastLapMs ? formatTime(activeCircuit.lastLapMs) : '--:--.--'}
              </Text>
            </View>
            <View style={[styles.lapTimeCard, styles.currentLapCard]}>
              <Text style={styles.lapTimeLabel}>{t.currentLap}</Text>
              <Text style={styles.currentLapTime}>
                {formatTime(currentCircuitLapMs)}
              </Text>
            </View>

            <View style={styles.circuitSplitsPanel}>
              <Text style={styles.circuitSplitsTitle}>{t.segment} · {CIRCUIT_SPLIT_COUNT}</Text>
              <View style={styles.circuitSplitHeader}>
                <Text style={styles.circuitSplitHeaderSpacer} />
                <Text style={styles.circuitSplitHeaderCurrent}>{t.currentSegment}</Text>
                <Text style={styles.circuitSplitHeaderBest}>{t.bestSplit}</Text>
              </View>
              {Array.from({ length: CIRCUIT_SPLIT_COUNT }, (_, index) => {
                const bestSplit = activeCircuit.bestSplitsMs?.[index];
                let currentSplit = circuitLapRunning
                  ? currentCircuitSplits[index] ?? null
                  : activeCircuit.lastSplitsMs?.[index] ?? null;
                if (circuitLapRunning && index === activeSplitIndex) {
                  currentSplit = Math.max(
                    0,
                    currentCircuitLapMs -
                      currentCircuitSplits.reduce((sum, split) => sum + split, 0),
                  );
                } else if (circuitLapRunning && index > activeSplitIndex) {
                  currentSplit = null;
                }
                const splitColor =
                  currentSplit === null || !Number.isFinite(bestSplit)
                    ? '#ddd'
                    : currentSplit <= bestSplit
                      ? '#39d98a'
                      : '#ff5b5b';
                return (
                  <View key={`split-${index}`} style={styles.circuitSplitRow}>
                    <Text style={styles.circuitSplitLabel}>
                      {t.split} {index + 1}
                    </Text>
                    <Text style={[styles.circuitSplitTime, { color: splitColor }]}>
                      {currentSplit === null ? '--:--.--' : formatTime(currentSplit)}
                    </Text>
                    <Text style={styles.circuitSplitBest}>
                      {bestSplit ? formatTime(bestSplit) : '--:--.--'}
                    </Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.circuitRankPanel}>
              {activeCircuit.isDemo && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[
                    styles.simulateLapButton,
                    demoLapRunning && styles.simulateLapButtonRunning,
                  ]}
                  disabled={demoLapRunning}
                  onPress={handleStartDemoLap}
                >
                  <Ionicons
                    name={demoLapRunning ? 'hourglass-outline' : 'play-circle-outline'}
                    size={21}
                    color="#fff"
                  />
                  <Text style={styles.actionText}>
                    {demoLapRunning ? t.simulatedLapRunning : t.simulateLap}
                  </Text>
                </TouchableOpacity>
              )}
              <Text style={styles.circuitSplitsTitle}>{t.circuitRankings}</Text>
              <Text style={styles.rankPrivacyNotice}>
                {t.personalBestLaps} · {t.localCircuit}
              </Text>
              {(activeCircuit.topLaps ?? []).length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                activeCircuit.topLaps.map((lap, index) => (
                  <View key={lap.id} style={styles.rankRow}>
                    <Text style={styles.rankPosition}>{index + 1}</Text>
                    <View style={styles.rankDriverDetails}>
                      <Text style={styles.rankDriverName}>{lap.driverName}</Text>
                      <Text style={styles.rankVehicleName}>{lap.vehicle}</Text>
                    </View>
                    <Text style={styles.rankLapTime}>{formatTime(lap.timeMs)}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`${t.shareLap}: ${activeCircuit.name}`}
                      style={styles.lapShareButton}
                      onPress={() => handleShareCircuitLap(lap, activeCircuit.name)}
                    >
                      <Ionicons name="share-outline" size={18} color="#ff8533" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </View>
      ) : (
        <>
      {alertaActiva && (
        <View
          pointerEvents="none"
          style={[
            styles.emergencyOverlay,
            { backgroundColor: emergencyFlash ? 'rgba(255, 0, 0, 0.25)' : 'rgba(255, 0, 0, 0.08)' },
          ]}
        />
      )}

      <View style={[styles.topControlsContainer, { top: 90 }]}>
        {mapMode === 'route' ? (
          <View style={styles.searchWrapper}>
            <TextInput
              ref={searchInputRef}
              accessibilityLabel={t.searchDestinations}
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              placeholder={t.searchDestinations}
              placeholderTextColor="#aaa"
              returnKeyType="search"
            />
          </View>
        ) : (
          <View style={styles.searchWrapper} pointerEvents="none" />
        )}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Menú"
            style={styles.settingsButton}
            onPress={() => {
              setSubSeccio('principal');
              setMenuVisible(true);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="menu" size={24} color="#FF6600" />
          </TouchableOpacity>
      </View>

      {alertesPlujaActives && mostrarBannerTempesta && (
        <View style={styles.bannerTempesta}>
          <View style={styles.bannerHeader}>
            <MaterialCommunityIcons name="weather-lightning-rain" size={24} color="#FF6600" />
            <Text style={styles.bannerTitle}>ALERTA DE TEMPESTA A LA RUTA</Text>
          </View>

          {vehicleSeleccionat === 'cotxe' ? (
            <Text style={styles.bannerSubtitle}>
              Et dirigeixes cap a una tempesta. Condueix amb precaució.
            </Text>
          ) : (
            <View>
              <Text style={styles.bannerSubtitle}>
                Atenció: Et dirigeixes cap a una tempesta amb la moto. Què vols fer?
              </Text>
              <View style={styles.bannerActions}>
                <TouchableOpacity
                  style={styles.bannerButton}
                  onPress={() => setMostrarBannerTempesta(false)}
                >
                  <Text style={styles.bannerButtonText}>Continuar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.bannerButton, styles.bannerButtonHighlight]}
                  onPress={() => console.log('Desviar ruta')}
                >
                  <Text style={styles.bannerButtonText}>Desviar Ruta</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.bannerButton}
                  onPress={() => console.log('Buscar refugi (benzinera, bar...)')}
                >
                  <Text style={styles.bannerButtonText}>Buscar Refugi</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}

      {mapMode === 'route' && normalizedSearch.length > 0 && (
        <View style={styles.searchResults}>
          {searchResults.length > 0 ? (
            searchResults.map((circuit) => (
              <TouchableOpacity
                key={circuit.name}
                style={styles.searchResultItem}
                onPress={() => handleSelectCircuit(circuit)}
              >
                <Text style={styles.rowText}>{circuit.name}</Text>
                <Text style={styles.searchResultCountry}>{t[circuit.country]}</Text>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.noSearchResults}>{t.noSearchResults}</Text>
          )}
        </View>
      )}

      {(mapMode === 'segment' || mapMode === 'generate') && (
        <View style={styles.guideBar}>
          <Text style={styles.guideText}>
            {mapMode === 'segment'
                ? timedSegmentStatus === 'select-finish'
                  ? t.selectTimedSegmentFinish
                  : timedSegmentStatus === 'waiting'
                    ? t.waitingForTimedSegmentStart
                    : timedSegmentStatus === 'running'
                      ? t.recordingTimedSegment
                      : timedSegmentStatus === 'completed'
                        ? t.timedSegmentFinished
                      : t.selectTimedSegmentStart
                : circuitStatus === 'waiting'
                  ? t.waitingForCircuitStart
                  : circuitStatus === 'recording'
                  ? t.recordingCircuit
                  : t.selectCircuitStart}
          </Text>
        </View>
      )}

      {(destination !== null ||
        mapMode === 'generate' ||
        mapMode === 'segment' ||
        timedSegmentStatus === 'waiting' ||
        timedSegmentStatus === 'running') && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.clearRoute}
          accessibilityHint={t.holdToCancelRoute}
          style={styles.cancelDestinationButton}
          onLongPress={handleCancelAll}
          delayLongPress={2000}
        >
          <Ionicons name="close-outline" size={23} color="#fff" />
        </TouchableOpacity>
      )}

      {recordingStatus !== 'idle' && (
        <View style={styles.routeRecordingPanel}>
          <Text style={styles.routeRecordingText}>
            {recordingStatus === 'recording' ? recordingText.active
              : recordingStatus === 'saving' ? recordingText.saving
              : recordingStatus === 'complete' ? recordingText.saved : recordingText.failure}
          </Text>
          {(recordingStatus === 'recording' || recordingStatus === 'error') && (
            <>
              <TouchableOpacity accessibilityRole="button" style={styles.routePublishButton} onPress={saveRecordedRoute}>
                <Text style={styles.routePublishText}>{recordingStatus === 'error' ? recordingText.retry : recordingText.stop}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.routeSecondaryButton} onPress={discardRouteRecording}>
                <Text style={styles.routeRecordingText}>{recordingText.discard}</Text>
              </TouchableOpacity>
            </>
          )}
          {recordingStatus === 'complete' && recordedRoute && (
            <>
              <TouchableOpacity accessibilityRole="button" style={styles.routePublishButton}
                disabled={publishingRoute} accessibilityState={{ disabled: publishingRoute }}
                onPress={() => publishSavedRoute(recordedRoute)}>
                <Text style={styles.routePublishText}>{recordingText.publish}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.routeSecondaryButton}
                disabled={publishingRoute} onPress={() => { setRecordedRoute(null); setRecordingStatus('idle'); }}>
                <Text style={styles.routeRecordingText}>{recordingText.done}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
      <MapView
        ref={mapRef}
        style={styles.map}
        customMapStyle={darkMapStyle}
        userInterfaceStyle="dark"
        initialRegion={{
          ...location,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={false}
        showsMyLocationButton
        onLongPress={handleLongPress}
      >
        {routeCoordinates.length > 1 && (
          <Polyline coordinates={routeCoordinates} strokeColor="#ff6600" strokeWidth={5} />
        )}
        {customRoutePoints.length > 1 && (
          <Polyline coordinates={customRoutePoints} strokeColor="#ff8533" strokeWidth={5} />
        )}
        {userLocation && (
          <Marker coordinate={userLocation} title={t.vehicle} anchor={{ x: 0.5, y: 0.5 }}>
            <Ionicons name="navigate" size={26} color="#ff8533" />
          </Marker>
        )}
        {destination && <Marker coordinate={destination} title="Destinació" pinColor="#ff6600" />}
        {savedCircuits
          .filter((circuit) => showPublicCircuits && circuit.visibility === 'public')
          .map((circuit) => (
            <Marker
              key={`public-circuit-${circuit.id}`}
              coordinate={circuit.coordinates[0]}
              title={circuit.name}
              description={t.downloadCircuit}
              onPress={() => setSelectedPublicCircuit(circuit)}
            >
              <FontAwesome5 name="flag-checkered" size={25} color="#f0f0f0" />
            </Marker>
          ))}
        {timedSegments
          .filter(
            (segment) =>
              showPublicSegments &&
              segment.visibility === 'public' &&
              (mapMode !== 'segment' ||
                segment.id !== activeTimedSegmentId),
          )
          .map((segment) => (
            <React.Fragment key={`public-segment-${segment.id}`}>
              <Polyline
                coordinates={[segment.startPoint, segment.endPoint]}
                strokeColor="#FF6600"
                strokeWidth={6}
                tappable
                onPress={() => setTimedSegmentDetail(segment)}
              />
              <Marker
                coordinate={segment.startPoint}
                title={`${segment.name} · ${t.timedSegmentStart}`}
                onPress={() => setTimedSegmentDetail(segment)}
              >
                <Ionicons name="flag-sharp" size={25} color="#22c55e" />
              </Marker>
              <Marker
                coordinate={segment.endPoint}
                title={`${segment.name} · ${t.timedSegmentFinish}`}
                onPress={() => setTimedSegmentDetail(segment)}
              >
                <Ionicons name="flag-sharp" size={25} color="#ef4444" />
              </Marker>
            </React.Fragment>
          ))}
        {customCircuitMeta && (
          <Marker coordinate={customCircuitMeta} title={t.circuitStart}>
            <Ionicons name="flag-sharp" size={25} color="#0088ff" />
          </Marker>
        )}
        {puntA && (showPublicSegments || timedSegmentStatus === 'select-finish') && (
          <Marker coordinate={puntA} title={t.timedSegmentStart}>
            <Ionicons name="flag-sharp" size={27} color="#22c55e" />
          </Marker>
        )}
        {puntB && showPublicSegments && (
          <Marker coordinate={puntB} title={t.timedSegmentFinish}>
            <Ionicons name="flag-sharp" size={27} color="#ef4444" />
          </Marker>
        )}
        {alertaActiva && (
          <Marker coordinate={location} title={t.emergency}>
            <MaterialCommunityIcons name="hammer-wrench" size={25} color="#ee3344" />
          </Marker>
        )}
        {dangerMarkers.map((marker, index) => (
          <Marker key={`danger-${index}`} coordinate={marker} title={t.hazard}>
            <Ionicons name="warning-outline" size={25} color="#ffcc00" />
          </Marker>
        ))}
        {gasMarker && (
          <Marker coordinate={gasMarker} title={t.fuel}>
            <MaterialCommunityIcons name="gas-station" size={25} color="#55aaff" />
          </Marker>
        )}
        {stormAlertActive && destination && (
          <Circle
            center={destination}
            radius={500}
            fillColor="rgba(255, 102, 0, 0.12)"
            strokeColor="rgba(255, 102, 0, 0.6)"
          />
        )}
      </MapView>

      {sectionRadarStatus && (
        <View
          style={styles.bannerRadarTram}
          onStartShouldSetResponder={() => true}
          onStartShouldSetResponderCapture={() => true}
        >
          <View style={styles.radarTramBannerHeader}>
            <Text style={styles.txtAlerta}>⚠️ {t.sectionRadar} ({sectionRadarStatus.road})</Text>
            <Text style={styles.txtLimit}>LÍMIT {sectionRadarStatus.limit} km/h</Text>
          </View>

          <View style={styles.radarTramBannerBody}>
            <View style={styles.columnaDada}>
              <Text style={styles.txtEtiqueta}>{t.sectionRemaining}</Text>
              <Text style={styles.txtValor}>
                {sectionRadarStatus.remainingKm > 1
                  ? `${sectionRadarStatus.remainingKm.toFixed(2)} km`
                  : `${(sectionRadarStatus.remainingKm * 1000).toFixed(0)} m`}
              </Text>
            </View>

            <View style={styles.columnaDada}>
              <Text style={styles.txtEtiqueta}>{t.sectionAverageSpeed}</Text>
              <Text
                style={[
                  styles.txtValor,
                  {
                    color: sectionRadarStatus.averageKmh > sectionRadarStatus.limit ? '#FF3333' : '#00FF66',
                  },
                ]}
              >
                {sectionRadarStatus.averageKmh} <Text style={{ fontSize: 14 }}>km/h</Text>
              </Text>
            </View>
          </View>
        </View>
      )}

      <View pointerEvents="none" style={[styles.speedBadge, isLandscape && { bottom: 110 }]}>
        <Text style={styles.speedValue}>{speedKmh}</Text>
        <Text style={styles.speedUnit}>KM/H GPS</Text>
      </View>

      {(cronoRunning || cronoTime > 0 || (puntA && mapMode !== 'segment')) && (
        <View style={styles.telemetryPanel}>
          <Text style={styles.timerText}>{formatTime(cronoTime)}</Text>
          {Object.entries(sectorTimes).map(([sector, time]) =>
            time > 0 ? (
              <Text key={sector} style={styles.sectorText}>
                {sector.toUpperCase()}: {formatTime(time)}
              </Text>
            ) : null,
          )}

          <View style={styles.timerActions}>
            <TouchableOpacity
              style={styles.timerButton}
              onPress={() => {
                if (cronoRunning) {
                  setLapTimes((current) => [...current, cronoTime]);
                } else {
                  handleStartTimer();
                }
              }}
            >
              <Text style={styles.actionText}>{cronoRunning ? t.lap : '▶'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.timerButton} onPress={handleResetTimer}>
              <Text style={styles.actionText}>{t.reset}</Text>
            </TouchableOpacity>
          </View>
          {lapTimes.slice(-3).map((time, index) => (
            <Text key={`${time}-${index}`} style={styles.sectorText}>
              {t.lap} {lapTimes.length - Math.min(3, lapTimes.length) + index + 1}: {formatTime(time)}
            </Text>
          ))}
        </View>
      )}

      {(mapMode === 'segment' || timedSegmentRunning || timedSegmentStatus === 'waiting') &&
        ['waiting', 'running', 'completed'].includes(timedSegmentStatus) && (
          <View style={styles.timedSegmentTimerPanel}>
            <Text style={styles.telemetryLabel}>
              {timedSegmentRunning
                ? t.recordingTimedSegment
                : timedSegmentStatus === 'waiting'
                  ? t.timedSegmentRouteStarted
                  : t.segment}
            </Text>
            <Text style={styles.timerText}>{formatTime(timedSegmentTimeMs)}</Text>
          </View>
        )}

      {destination && mapMode === 'route' && guidanceSteps.length > 0 && (
        <View style={styles.navBanner}>
          {nextStep ? (
            <>
              <MaterialCommunityIcons name={getStepIcon(nextStep)} size={34} color="#FF6600" />
              <View style={styles.navBannerBody}>
                <Text style={styles.navDistance}>{formatDistanceMeters(nextStepDistanceM)}</Text>
                <Text style={styles.navInstruction} numberOfLines={2}>
                  {describeStep(nextStep, navTexts)}
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={navTexts.stop}
                style={styles.navStopButton}
                onPress={handleStopNavigation}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={navTexts.start}
              style={styles.navStartButton}
              onPress={handleStartNavigation}
            >
              <Ionicons name="navigate" size={22} color="#fff" />
              <Text style={styles.navStartText}>
                {navTexts.start} · {formatDuration(routeInfo.durationSeconds)} · {formatDistanceMeters(routeInfo.distanceMeters)}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {gasCriticalBanner && (
        <View style={styles.gasCriticalBanner}>
          <Text style={styles.gasCriticalText}>{t.gasCriticalNotice}</Text>
        </View>
      )}

      {gasBannerFix && (
        <View style={styles.gasBannerFix}>
          <Text style={styles.gasBannerFixText}>{t.gasRouteNotice}</Text>
        </View>
      )}

      {stormAlertActive && (
        <View style={styles.stormBanner}>
          <Text style={styles.stormText}>⛽ {t.searchingFuel}</Text>
          <TouchableOpacity style={styles.stormButton} onPress={handleFuelStop}>
            <Text style={styles.stormText}>{t.recalculate}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.stormButton, styles.dismissButton]} onPress={() => setStormAlertActive(false)}>
            <Text style={styles.stormText}>{t.dismiss}</Text>
          </TouchableOpacity>
        </View>
      )}

      {alertaActiva && (
        <TouchableOpacity
          style={styles.resolvedBanner}
          onPress={() => {
            setAlertaActiva(false);
            setEmergencyFlash(false);
          }}
        >
          <Text style={styles.resolvedText}>🛠️  {t.emergency} — {t.close}</Text>
        </TouchableOpacity>
      )}

      <View style={[styles.bottomToolBar, isLandscape && { bottom: 20 }]}>
        <TouchableOpacity
          accessibilityLabel={t.emergency}
          style={[styles.toolBtnRect, { borderColor: '#cc0000' }]}
          onPress={handleEmergencyAlert}
        >
          <MaterialCommunityIcons name="hammer-wrench" size={23} color="#ff4444" />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={t.fuel}
          style={[styles.toolBtnRect, { borderColor: '#0088ff' }]}
          onPress={() => {
            if (!destination) {
              Alert.alert(t.fuel, t.longRoute);
              return;
            }
            handleFuelStop();
          }}
        >
          <MaterialCommunityIcons name="gas-station" size={22} color="#55aaff" />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel={t.hazard}
          style={[styles.toolBtnRect, { borderColor: '#ffcc00' }]}
          onPress={handleHazardAlert}
        >
          <Ionicons name="warning-outline" size={23} color="#ffcc00" />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={!intercomControl.available ? t.openIntercom : intercomControl.muted ? t.unmuteMicrophone : t.muteMicrophone}
          accessibilityState={{ selected: intercomControl.available && !intercomControl.muted }}
          style={[styles.toolBtnRect, intercomControl.muted ? styles.micMutedBtn : styles.micEnabledBtn]}
          onPress={() => {
            if (intercomControl.available) intercomRef.current?.toggleMute();
            else openIntercom();
          }}
          onLongPress={() => setAudioSettingsVisible(true)}
          delayLongPress={350}
        >
          <Ionicons name={intercomControl.muted ? 'mic-off' : 'mic'} size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={audioSettingsVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setAudioSettingsVisible(false)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.audioSettingsCard}>
            <View style={styles.audioSettingsHeader}>
              <Text style={styles.audioSettingsTitle}>{t.audioSettings}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setAudioSettingsVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.audioSettingLabel}>{t.groupVolume}</Text>
            <View style={styles.volumeControl}>
              <TouchableOpacity
                accessibilityLabel="-10%"
                style={styles.volumeButton}
                onPress={() => setGroupVolume((volume) => Math.max(0, volume - 10))}
              >
                <Ionicons name="remove" size={20} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.volumeValue}>{groupVolume}%</Text>
              <TouchableOpacity
                accessibilityLabel="+10%"
                style={styles.volumeButton}
                onPress={() => setGroupVolume((volume) => Math.min(100, volume + 10))}
              >
                <Ionicons name="add" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.audioSettingLabel}>{t.voiceChannel}</Text>
            <View style={styles.channelOptions}>
              {[
                { id: 'group', label: t.groupChannel },
                { id: 'riding', label: t.ridingChannel },
              ].map((channel) => (
                <TouchableOpacity
                  key={channel.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: voiceChannel === channel.id }}
                  style={[
                    styles.channelButton,
                    voiceChannel === channel.id && styles.channelButtonSelected,
                  ]}
                  onPress={() => setVoiceChannel(channel.id)}
                >
                  <Text style={styles.actionText}>{channel.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={circuitSaveVisible}
        animationType="fade"
        transparent
        onRequestClose={handleDiscardCircuit}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{t.saveCircuitTitle}</Text>
            <Text style={styles.circuitDistanceText}>
              {(circuitTrack.slice(1).reduce(
                (total, point, index) => total + getDistanceKm(circuitTrack[index], point),
                0,
              )).toFixed(2)}{' '}
              km
            </Text>
            <TextInput
              accessibilityLabel={t.circuitName}
              style={styles.menuInput}
              value={circuitSaveName}
              onChangeText={setCircuitSaveName}
              placeholder={t.circuitName}
              placeholderTextColor="#999"
              maxLength={60}
              autoFocus
            />
            <Text style={styles.visibilityLabel}>{t.circuitVisibility}</Text>
            <View style={styles.visibilitySelector}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'private' }}
                style={[
                  styles.visibilityOption,
                  circuitVisibility === 'private' && styles.visibilityOptionSelected,
                ]}
                onPress={() => setCircuitVisibility('private')}
              >
                <Ionicons name="lock-closed-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.privateCircuit}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: circuitVisibility === 'public' }}
                style={[
                  styles.visibilityOption,
                  circuitVisibility === 'public' && styles.visibilityPublicSelected,
                ]}
                onPress={() => setCircuitVisibility('public')}
              >
                <Ionicons name="globe-outline" size={17} color="#fff" />
                <Text style={styles.actionText}>{t.publicCircuit}</Text>
              </TouchableOpacity>
            </View>
            {circuitVisibility === 'public' && (
              <Text style={styles.publicLocalNotice}>{t.localPublicNotice}</Text>
            )}
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitCancelButton}
                onPress={handleDiscardCircuit}
                disabled={circuitSaving}
              >
                <Text style={styles.actionText}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={[
                  styles.circuitConfirmButton,
                  (!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving) &&
                    styles.circuitConfirmButtonDisabled,
                ]}
                onPress={handleSaveCircuit}
                disabled={!circuitSaveName.trim() || !circuitHistoryReady || circuitSaving}
              >
                <Text style={styles.actionText}>{t.saveCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={selectedPublicCircuit !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedPublicCircuit(null)}
      >
        <View style={styles.audioModalBackdrop}>
          <View style={styles.circuitSaveCard}>
            <Text style={styles.audioSettingsTitle}>{selectedPublicCircuit?.name}</Text>
            <Text style={styles.circuitDistanceText}>
              {selectedPublicCircuit
                ? `${Number(selectedPublicCircuit.distanceKm).toFixed(2)} km · ${t.localCircuit}`
                : t.localCircuit}
            </Text>
            <Text style={styles.publicLocalNotice}>{t.publicCircuitsLocalOnly}</Text>
            <View style={styles.circuitSaveActions}>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitCancelButton}
                onPress={() => setSelectedPublicCircuit(null)}
              >
                <Text style={styles.actionText}>{t.close}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.circuitConfirmButton}
                onPress={handleOpenPublicCircuit}
              >
                <Text style={styles.actionText}>{t.openCircuit}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={timedSegmentDetail !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setTimedSegmentDetail(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>{timedSegmentDetail?.name}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setTimedSegmentDetail(null)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.menuContentContainer}>
              <Text style={styles.rankPrivacyNotice}>{t.timedSegmentRankingLocal}</Text>
              <View style={styles.lapTimeCard}>
                <Text style={styles.lapTimeLabel}>{t.timedSegmentRanking}</Text>
                <Text style={styles.bestLapTime}>
                  {timedSegmentDetail
                    ? `${Number(timedSegmentDetail.distanceKm).toFixed(2)} km`
                    : '--'}
                </Text>
              </View>
              {bestLocalTimedSegmentPosition > 0 && (
                <Text style={styles.localPositionText}>
                  {t.localPosition}: #{bestLocalTimedSegmentPosition}
                </Text>
              )}
              {rankedTimedSegmentRecords.length === 0 ? (
                <Text style={styles.emptyVehiclesText}>{t.noLapRecords}</Text>
              ) : (
                rankedTimedSegmentRecords.map((record, index) => (
                  <View key={record.id} style={styles.rankRow}>
                    <Text style={styles.rankPosition}>{index + 1}</Text>
                    <View style={styles.rankDriverDetails}>
                      <Text style={styles.rankVehicleName}>{record.vehicle}</Text>
                      {record.isLocal && (
                        <Text style={styles.localTimeLabel}>{t.myTime}</Text>
                      )}
                    </View>
                    <Text style={styles.rankLapTime}>{formatTime(record.timeMs)}</Text>
                  </View>
                ))
              )}
              {timedSegmentDetail && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
                  onPress={() => handleRunTimedSegment(timedSegmentDetail)}
                >
                  <Text style={styles.menuMasterButtonText}>{t.runTimedSegment} ▶</Text>
                </TouchableOpacity>
              )}
              {timedSegmentDetail && (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.menuOptionItem, { marginTop: 10 }]}
                  onPress={() => handleShareTimedSegment(timedSegmentDetail)}
                >
                  <Ionicons name="share-social-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                  <Text style={styles.menuOptionText}>{t.shareTimedSegment}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={timedSegmentHubVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTimedSegmentHubVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>{t.timedSegments}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setTimedSegmentHubVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.menuContentContainer}>
              <TouchableOpacity
                accessibilityRole="button"
                style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
                disabled={!timedSegmentsReady}
                onPress={handleStartTimedSegmentMode}
              >
                <Text style={styles.menuMasterButtonText}>{t.createTimedSegment} ⏱️</Text>
              </TouchableOpacity>
              <View style={styles.circuitHistorySection}>
                <Text style={styles.circuitHistoryTitle}>{t.timedSegmentRanking}</Text>
                <Text style={styles.rankPrivacyNotice}>{t.timedSegmentRankingLocal}</Text>
                {!timedSegmentsReady ? (
                  <Text style={styles.emptyVehiclesText}>{t.loadingProfile}</Text>
                ) : timedSegments.length === 0 ? (
                  <Text style={styles.emptyVehiclesText}>{t.noTimedSegments}</Text>
                ) : (
                  timedSegments.map((segment) => (
                    <TouchableOpacity
                      key={segment.id}
                      accessibilityRole="button"
                      style={styles.savedCircuitButton}
                      onLongPress={() =>
                        handleLongPressTimedSegment(segment.id, segment.name)
                      }
                      onPress={() => {
                        setTimedSegmentHubVisible(false);
                        setTimedSegmentDetail(segment);
                      }}
                    >
                      <View style={styles.savedCircuitDetails}>
                        <Text style={styles.savedCircuitName}>{segment.name}</Text>
                        <Text style={styles.savedCircuitMeta}>
                          {Number(segment.distanceKm).toFixed(2)} km · {segment.records.length}{' '}
                          {t.rankings.toLowerCase()}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#ff8533" />
                    </TouchableOpacity>
                  ))
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={circuitHubVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCircuitHubVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>{t.circuitMode}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={styles.audioCloseButton}
                onPress={() => setCircuitHubVisible(false)}
              >
                <Ionicons name="close-outline" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView
              contentContainerStyle={styles.menuContentContainer}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.menuMasterButtons}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={handleStartCircuitMode}
                  style={[styles.menuMasterButton, styles.menuMasterButtonAccent]}
                >
                  <Text style={styles.menuMasterButtonText}>Crear circuito 🏁</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={handleCreateDemoCircuit}
                  style={styles.demoCircuitButton}
                >
                  <Text style={styles.menuMasterButtonText}>{t.demoCircuit}</Text>
                  <Text style={styles.demoCircuitHint}>{t.demoCircuitHint}</Text>
                </TouchableOpacity>
              </View>

              {circuitHistoryContent}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={false}
        presentationStyle="fullScreen"
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
        onDismiss={handleMenuDismiss}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.menuContainer}>
            <View style={styles.menuHeader}>
              {subSeccio !== 'principal' && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.back}
                  onPress={() =>
                    setSubSeccio(
                      subSeccio === 'historialCircuits' || subSeccio === 'rankingsCircuits'
                        ? 'circuits'
                        : 'principal',
                    )
                  }
                  style={{ paddingRight: 10 }}
                >
                  <Ionicons name="arrow-back" size={24} color="#FF6600" />
                </TouchableOpacity>
              )}
              {subSeccio === 'principal' ? (
                <View style={styles.menuBrandContainer}>
                  <Image
                    source={require('./assets/logo.png')}
                    style={styles.menuBrandLogo}
                    accessible={false}
                  />
                  <Text style={styles.menuBrandTitle}>{t.menu}</Text>
                </View>
              ) : (
              <Text style={styles.menuTitle}>
                {subSeccio === 'instruccions'
                    ? t.appInstructions
                    : subSeccio === 'perfil'
                      ? t.myProfile
                      : subSeccio === 'circuits'
                        ? t.timerModes
                        : subSeccio === 'historialCircuits'
                          ? t.circuitTimeHistory
                          : subSeccio === 'rankingsCircuits'
                            ? t.circuitRankings
                            : subSeccio === 'compartir'
                              ? t.groupRoutes
                              : subSeccio === 'communityRoutes'
                                ? getCommunityRouteTexts(languageCode).title
                              : subSeccio === 'mural'
                                ? t.socialTabTitle
                                : t.myRoutes}
              </Text>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                style={subSeccio === 'principal' ? styles.menuBrandClose : undefined}
                onPress={() => setMenuVisible(false)}
              >
                <Ionicons name="close" size={28} color="#FF6600" />
              </TouchableOpacity>
            </View>

            {subSeccio === 'communityRoutes' ? (
              <CommunityRoutesScreen language={languageCode} driverName={driverName.trim() || 'Rider'} savedRoutes={savedRoutes}
                historyStatus={routeHistoryStatus} onLoadRoute={handleLoadCommunityRoute} />
            ) : subSeccio === 'mural' ? (
              <View style={[styles.menuOptionsList, { flex: 1 }]}>
                <SocialCrew
                  t={t}
                  idioma={languageCode}
                  driverName={driverName.trim() || 'Rider'}
                  vehicleName={vehicles.find((vehicle) => vehicle.id === selectedVehicleId)?.name?.trim() || 'RoadCrew Rider'}
                  officialCircuits={officialCircuitCountries.flatMap((country) => country.circuits)}
                  savedCircuits={savedCircuits}
                  pendingLapShare={pendingCircuitLapShare}
                  onLapShareHandled={handleCircuitLapShareHandled}
                />
              </View>
            ) : (
            <ScrollView
              style={styles.menuOptionsList}
              keyboardShouldPersistTaps="handled"
            >
              {subSeccio === 'principal' ? (
                <View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionAccent}
                    onPress={() => setSubSeccio('mural')}
                  >
                    <Ionicons name="megaphone-outline" size={22} color="#FF6600" style={styles.menuOptionAccentIcon} />
                    <Text style={styles.menuOptionAccentText}>{t.socialTabTitle}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionAccent}
                    onPress={() => setSubSeccio('circuits')}
                  >
                    <FontAwesome5 name="flag-checkered" size={22} color="#FF6600" style={styles.menuOptionAccentIcon} />
                    <Text style={styles.menuOptionAccentText}>{t.timerModes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" style={[styles.communityRoutesMenuButton, styles.menuOptionMainAppearance]}
                    onPress={openIntercom}>
                    <Ionicons name="mic-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{languageCode === 'en' ? 'Group Intercom' : languageCode === 'fr' ? 'Intercom de groupe' : languageCode === 'de' ? 'Gruppenintercom' : 'Intercomunicador de Grup'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.communityRoutesMenuButton, styles.menuOptionMainAppearance]}
                    onPress={() => {
                      setRouteHistoryStatus('loading');
                      setSubSeccio('communityRoutes');
                    }}
                  >
                    <Ionicons name="map-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{getCommunityRouteTexts(languageCode).title}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" style={[styles.menuOptionItem, styles.menuOptionMainAppearance]}
                    disabled={recordingStatus !== 'idle'} accessibilityState={{ disabled: recordingStatus !== 'idle' }}
                    onPress={startRouteRecording}>
                    <Ionicons name="radio-button-on-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{recordingText.start}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, styles.menuOptionMainAppearance]}
                    onPress={() => {
                      setRouteHistoryStatus('loading');
                      setSubSeccio('rutes');
                    }}
                  >
                    <Ionicons name="map-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.myRoutes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, styles.menuOptionMainAppearance]}
                    onPress={() => setSubSeccio('compartir')}
                  >
                    <Ionicons name="people-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.groupRoutes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, styles.menuOptionMainAppearance]}
                    onPress={() => setSubSeccio('perfil')}
                  >
                    <Ionicons name="person-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.myProfile}</Text>
                  </TouchableOpacity>
                  <View style={[styles.menuOptionItemSwitch, styles.menuOptionMainAppearance]}>
                    <View style={styles.menuSwitchLabel}>
                      <MaterialCommunityIcons name="vector-curve" size={22} color="#FF6600" style={styles.optionIcon} />
                      <Text style={styles.menuOptionText}>{t.curves}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={t.curves}
                      trackColor={{ false: '#333', true: '#FF6600' }}
                      thumbColor={modeCorbes ? '#fff' : '#aaa'}
                      value={modeCorbes}
                      onValueChange={setModeCorbes}
                    />
                  </View>
                  <View style={[styles.menuOptionItemSwitch, styles.menuOptionMainAppearance]}>
                    <View style={styles.menuSwitchLabel}>
                      <MaterialCommunityIcons name="road-variant" size={22} color="#FF6600" style={styles.optionIcon} />
                      <Text style={styles.menuOptionText}>{t.avoidHighways}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={t.avoidHighways}
                      trackColor={{ false: '#333', true: '#FF6600' }}
                      thumbColor={avoidHighways ? '#fff' : '#aaa'}
                      value={avoidHighways}
                      onValueChange={setAvoidHighways}
                    />
                  </View>
                  <View style={[styles.menuOptionItemSwitch, styles.menuOptionMainAppearance]}>
                    <View style={styles.menuSwitchLabel}>
                      <Ionicons name="rainy-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                      <Text style={styles.menuOptionText}>{t.rainAlerts}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={t.rainAlerts}
                      trackColor={{ false: '#333', true: '#FF6600' }}
                      thumbColor={alertesPlujaActives ? '#fff' : '#aaa'}
                      value={alertesPlujaActives}
                      onValueChange={setAlertesPlujaActives}
                    />
                  </View>
                  <View style={[styles.menuOptionItemSwitch, styles.menuOptionMainAppearance]}>
                    <View style={styles.menuSwitchLabel}>
                      <Ionicons name="flag-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                      <Text style={styles.menuOptionText}>{t.showPublicCircuits}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={t.showPublicCircuits}
                      trackColor={{ false: '#333', true: '#FF6600' }}
                      thumbColor={showPublicCircuits ? '#fff' : '#aaa'}
                      value={showPublicCircuits}
                      onValueChange={setShowPublicCircuits}
                    />
                  </View>
                  <View style={[styles.menuOptionItemSwitch, styles.menuOptionMainAppearance]}>
                    <View style={styles.menuSwitchLabel}>
                      <Ionicons name="git-commit-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                      <Text style={styles.menuOptionText}>{t.showPublicSegments}</Text>
                    </View>
                    <Switch
                      accessibilityLabel={t.showPublicSegments}
                      trackColor={{ false: '#333', true: '#FF6600' }}
                      thumbColor={showPublicSegments ? '#fff' : '#aaa'}
                      value={showPublicSegments}
                      onValueChange={setShowPublicSegments}
                    />
                  </View>
                  <Text style={styles.instructionsPrivacyText}>{t.avoidHighwaysUnavailable}</Text>
                  <Text style={styles.instructionsPrivacyText}>{t.rainAlertsUnavailable}</Text>
                  <Text style={styles.instructionsPrivacyText}>{t.publicMapLocalNotice}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, styles.menuOptionMainAppearance]}
                    onPress={() => setSubSeccio('instruccions')}
                  >
                    <Ionicons name="information-circle-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.appInstructions}</Text>
                  </TouchableOpacity>
                </View>
              ) : subSeccio === 'instruccions' ? (
                <View style={styles.instructionsCard}>
                  <View style={styles.instructionsHeader}>
                    <Ionicons name="information-circle-outline" size={20} color="#ff8533" />
                    <Text style={styles.instructionsTitle}>{t.appInstructions}</Text>
                  </View>
                  <Text style={styles.instructionsSectionTitle}>{t.generalInstructionsTitle}</Text>
                  <Text style={styles.instructionsText}>{t.generalInstructions}</Text>
                  <Text style={styles.instructionsSectionTitle}>{t.circuitInstructionsTitle}</Text>
                  <Text style={styles.instructionsText}>{t.circuitInstructions}</Text>
                  <Text style={styles.instructionsSectionTitle}>{t.timedSegmentInstructionsTitle}</Text>
                  <Text style={styles.instructionsText}>{t.timedSegmentInstructions}</Text>
                  <Text style={styles.instructionsText}>{t.mapDisplayInstructions}</Text>
                  <Text style={styles.instructionsPrivacyText}>{t.rankingPrivacyInstructions}</Text>
                  <Text style={styles.instructionsPrivacyText}>{t.groupRoutesUnavailable}</Text>
                </View>
              ) : subSeccio === 'circuits' ? (
                <View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={handleStartCircuitMode}
                  >
                    <Ionicons name="flag-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.record}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !timedSegmentsReady }}
                    disabled={!timedSegmentsReady}
                    style={[styles.menuOptionItem, !timedSegmentsReady && styles.circuitConfirmButtonDisabled]}
                    onPress={handleStartTimedSegmentMode}
                  >
                    <Ionicons name="git-commit-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.createTimedSegment}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, styles.bannerButtonHighlight]}
                    onPress={handleMenuDemoCircuit}
                  >
                    <Ionicons name="play-circle-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.demoCircuit}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('historialCircuits')}
                  >
                    <Ionicons name="time-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.circuitTimeHistory}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('rankingsCircuits')}
                  >
                    <Ionicons name="trophy-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.circuitRankings}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => handleOpenMenuHub('circuits')}
                  >
                    <Ionicons name="flag-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.circuitMode}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => handleOpenMenuHub('segments')}
                  >
                    <Ionicons name="stopwatch-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.timedSegments}</Text>
                  </TouchableOpacity>
                </View>
              ) : subSeccio === 'historialCircuits' ? (
                <View>{circuitHistoryContent}</View>
              ) : subSeccio === 'rankingsCircuits' ? (
                <RanquingsCircuitsComponent t={t} />
              ) : subSeccio === 'rutes' ? (
                <View style={{ paddingBottom: 20 }}>
                  <Text style={styles.formLabel}>{t.routeHistoryTitle}</Text>
                  <Text style={[styles.footerText, { textAlign: 'left', marginBottom: 15 }]}>
                    {t.routeHistoryDescription}
                  </Text>
                  {routeHistoryStatus === 'loading' ? (
                    <Text style={styles.instructionsText}>{t.routeHistoryLoading}</Text>
                  ) : routeHistoryStatus === 'error' ? (
                    <Text style={styles.instructionsText}>{t.routeHistoryError}</Text>
                  ) : savedRoutes.length === 0 ? (
                    <>
                      <Text style={styles.instructionsText}>{t.noRouteHistory}</Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.menuOptionItem}
                        onPress={() => Alert.alert(t.routeHistoryExample, t.routeHistoryExampleNotice)}
                      >
                        <Ionicons name="navigate-circle-outline" size={24} color="#FF6600" style={styles.optionIcon} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.menuOptionText}>{t.routeHistoryExample}</Text>
                          <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>
                            {t.routeHistoryExampleDescription}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </>
                  ) : (
                    savedRoutes.map((route) => (
                      <View key={String(route.id)}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.menuOptionItem}
                        onPress={() => handleSelectSavedRoute(route)}
                      >
                        <Ionicons name="navigate-circle-outline" size={24} color="#FF6600" style={styles.optionIcon} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.menuOptionText}>{route.name}</Text>
                          {route.description ? (
                            <Text style={{ color: '#666', fontSize: 12, marginTop: 2 }}>
                              {route.description}
                            </Text>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                      {validCommunityRoute(route) && (
                        <TouchableOpacity accessibilityRole="button" style={styles.routePublishButton}
                          disabled={publishingRoute} accessibilityState={{ disabled: publishingRoute }}
                          onPress={() => publishSavedRoute(route)}>
                          <Text style={styles.routePublishText}>{recordingText.publish}</Text>
                        </TouchableOpacity>
                      )}
                      </View>
                    ))
                  )}
                </View>
              ) : subSeccio === 'compartir' ? (
                <View style={{ paddingBottom: 20 }}>
                  <Text style={styles.formLabel}>{t.shareCurrentRoute}</Text>
                  <Text style={[styles.footerText, { textAlign: 'left', marginBottom: 15 }]}>
                    {t.groupRoutesDescription}
                  </Text>
                  <Text style={styles.instructionsPrivacyText}>{t.groupRoutesUnavailable}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={handleShareRoute}
                  >
                    <Ionicons name="share-social-outline" size={24} color="#FF6600" style={styles.optionIcon} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.menuOptionText}>{t.createRouteGroup}</Text>
                      <Text style={{ color: '#aaa', fontSize: 12, marginTop: 2 }}>
                        {t.createRouteGroupHint}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <Text style={[styles.formLabel, { marginTop: 20 }]}>{t.joinExistingRoute}</Text>
                  <TextInput
                    accessibilityLabel={t.groupCodePlaceholder}
                    style={styles.formInput}
                    value={groupCode}
                    onChangeText={setGroupCode}
                    placeholder={t.groupCodePlaceholder}
                    placeholderTextColor="#777"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={[styles.menuOptionItem, { backgroundColor: '#FF6600', borderColor: '#FF6600', marginTop: 5 }]}
                    onPress={handleJoinRouteGroup}
                  >
                    <Ionicons name="log-in-outline" size={24} color="#121212" style={styles.optionIcon} />
                    <Text style={[styles.menuOptionText, { color: '#121212', fontWeight: 'bold' }]}>
                      {t.joinRouteGroup}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ paddingBottom: 20 }}>
                  {!profileReady && (
                    <Text style={styles.profileLoadingText}>{t.loadingProfile}</Text>
                  )}
                  <Text style={styles.formLabel}>{t.driverName}:</Text>
                  <TextInput
                    accessibilityLabel={t.driverName}
                    style={styles.formInput}
                    editable={profileReady}
                    value={driverName}
                    onChangeText={setDriverName}
                    placeholder={t.driverName}
                    placeholderTextColor="#777"
                    autoCapitalize="words"
                  />

                  <Text style={[styles.formLabel, { marginTop: 15 }]}>
                    {t.vehicles} ({vehicles.length}/5):
                  </Text>
                  {profileReady && vehicles.length === 0 && (
                    <Text style={styles.emptyVehiclesText}>{t.noVehicles}</Text>
                  )}
                  {vehicles.map((v, index) => (
                    <View key={v.id} style={styles.vehicleRow}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${t.changeVehicleType}: ${v.type === 'moto' ? t.motorcycle : t.car}, ${t.vehicle} ${index + 1}`}
                        accessibilityState={{ disabled: !profileReady }}
                        disabled={!profileReady}
                        style={styles.vehicleTypeButton}
                        onPress={() => handleUpdateVehicle(v.id, { type: v.type === 'moto' ? 'cotxe' : 'moto' })}
                        activeOpacity={0.7}
                      >
                        <MaterialCommunityIcons
                          name={v.type === 'moto' ? 'motorbike' : 'car-outline'}
                          size={24}
                          color="#FF6600"
                        />
                      </TouchableOpacity>
                      <TextInput
                        accessibilityLabel={`${t.vehicleName} ${index + 1}`}
                        style={[styles.formInput, { flex: 1, marginBottom: 0 }]}
                        editable={profileReady}
                        value={v.name}
                        onChangeText={(name) => handleUpdateVehicle(v.id, { name })}
                        placeholder={`${t.vehicleName} ${index + 1}`}
                        placeholderTextColor="#777"
                      />
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${t.useForRoute}: ${v.name || `${t.vehicle} ${index + 1}`}`}
                        accessibilityState={{ selected: selectedVehicleId === v.id, disabled: !profileReady }}
                        disabled={!profileReady}
                        style={styles.vehicleSelectBtn}
                        onPress={() => setSelectedVehicleId(v.id)}
                      >
                        <Ionicons
                          name={selectedVehicleId === v.id ? 'radio-button-on' : 'radio-button-off'}
                          size={24}
                          color="#FF6600"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${t.removeVehicle}: ${v.name || `${t.vehicle} ${index + 1}`}`}
                        disabled={!profileReady}
                        style={styles.vehicleSelectBtn}
                        onPress={() => Alert.alert(t.removeVehicle, t.removeVehicleConfirm, [
                          { text: t.cancel, style: 'cancel' },
                          {
                            text: t.removeVehicle,
                            style: 'destructive',
                            onPress: () => handleRemoveVehicle(v.id),
                          },
                        ])}
                      >
                        <Ionicons name="trash-outline" size={22} color="#aaa" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  {vehicles.length < 5 && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={!profileReady}
                      accessibilityState={{ disabled: !profileReady }}
                      style={styles.addVehicleButton}
                      onPress={handleAddVehicle}
                    >
                      <Ionicons name="add-circle-outline" size={20} color="#ff8533" />
                      <Text style={styles.addVehicleText}>{t.addVehicle}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </ScrollView>
            )}

            <View style={styles.menuFooter}>
              <Text style={styles.footerText}>RoadCrew v2026.1</Text>
            </View>
          </View>
        </View>
      </Modal>
        </>
      )}
      {intercomStarted && (
        <>
          {!intercomVisible && !circuitScreenVisible && (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Intercom" style={styles.intercomReopen}
              onPress={() => setIntercomVisible(true)}>
              <Ionicons name="mic-outline" size={24} color="#fff" />
            </TouchableOpacity>
          )}
          <View style={[styles.intercomOverlay, !intercomVisible && styles.intercomHidden]}
            accessibilityElementsHidden={!intercomVisible} importantForAccessibility={intercomVisible ? 'auto' : 'no-hide-descendants'}>
            <IntercomScreen ref={intercomRef} language={languageCode} driverName={driverName.trim() || 'Rider'}
              onControlChange={setIntercomControl}
              onClose={() => setIntercomVisible(false)} />
          </View>
        </>
      )}
    </View>
  );
}

