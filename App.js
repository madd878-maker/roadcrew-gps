import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  Vibration,
  View,
  TouchableOpacity,
} from 'react-native';
import * as Location from 'expo-location';
import { useLocales } from 'expo-localization';
import * as Linking from 'expo-linking';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { sincronitzarRadarsAutomaticament, getCachedRadarCount } from './radarSync';
import ModulSocialRoadCrew from './ModulSocialRoadCrew';

const APP_LINK_SCHEME = 'gpsmotero';
const SHARED_SEGMENT_LINK_PATH = 'tram';
const DRIVER_PROFILE_STORAGE_KEY = '@gps-motero/driver-profile-v1';
const CIRCUIT_HISTORY_STORAGE_KEY = '@gps-motero/circuit-history-v1';
export const ROUTES_HISTORY_STORAGE_KEY = '@gps-motero/routes-history-v1';
const TIMED_SEGMENTS_STORAGE_KEY = '@gps-motero/timed-segments-v1';
const CIRCUIT_START_RADIUS_METERS = 35;
const CIRCUIT_CHECKPOINT_RADIUS_METERS = 45;
const MIN_CIRCUIT_DURATION_MS = 15000;
const TIMED_SEGMENT_RADIUS_METERS = 45;
const MIN_TIMED_SEGMENT_DURATION_MS = 5000;
const CIRCUIT_SPLIT_COUNT = 4;

const translations = {
  ca: {
    menu: 'MENÚ',
    myRoutes: 'Les meves rutes',
    shareTimedSegment: 'Compartir tram',
    shareTimedSegmentMessage: 'Et comparteixo el tram «{name}» per a GPS Motard. Obre l’enllaç per afegir-lo:',
    importTimedSegmentTitle: 'Tram compartit',
    importTimedSegmentInvalid: 'L’enllaç no conté un tram vàlid.',
    importTimedSegmentDuplicate: 'Ja tens aquest tram desat.',
    importTimedSegmentPrompt: 'Vols afegir el tram «{name}» als teus trams? Només inclou el nom i els punts d’inici i final; no inclou cap dada del conductor.',
    importTimedSegmentAction: 'Afegir tram',
    importTimedSegmentDone: 'Tram afegit.',
    groupRoutes: 'Compartir ruta / Rodar en grup',
    shareCurrentRoute: 'Compartir la ruta actual',
    groupRoutesDescription: 'Els grups permetran compartir una ruta i la posició en temps real.',
    groupRoutesUnavailable: 'Els grups i la ubicació en temps real encara no estan disponibles: no hi ha cap servei de sincronització connectat.',
    createRouteGroup: 'Crear grup de ruta',
    createRouteGroupHint: 'Enllaços de grup no disponibles encara',
    joinExistingRoute: 'Unir-se a una ruta existent',
    groupCodePlaceholder: 'Introdueix el codi o enllaç del company...',
    joinRouteGroup: 'Unir-se al grup',
    groupCodeRequired: 'Introdueix un codi o enllaç de grup.',
    circuitTimeHistory: 'Historial de temps i circuits',
    timerModes: 'Mode de Navegació / Cronòmetres',
    rainAlerts: 'Alertes de pluja',
    rainAlertsUnavailable: 'Encara no hi ha cap servei meteorològic connectat.',
    avoidHighwaysUnavailable: 'Evitar autopistes encara no afecta les rutes simulades.',
    routeHistoryTitle: 'Historial de les meves rutes',
    routeHistoryDescription: 'Aquí es mostraran les teves rutes de carrer guardades. En seleccionar-ne una, es recalcula un traçat simulat des de la ubicació actual.',
    noRouteHistory: 'Encara no hi ha rutes desades. Aquesta aplicació encara no permet desar rutes de carrer.',
    routeHistoryLoading: 'Carregant les rutes...',
    routeHistoryError: 'No s’ha pogut carregar l’historial de rutes.',
    routeHistoryExample: 'Ruta de diumenge (exemple)',
    routeHistoryExampleDescription: 'Carreteres secundàries amb corbes',
    routeHistoryExampleNotice: 'Aquesta és només una mostra; no és una ruta desada.',
    back: 'Tornar',
    official: 'Circuits Oficials',
    searchDestinations: 'Cerca un circuit o destí',
    noSearchResults: 'No s’han trobat destinacions.',
    clearRoute: 'Netejar',
    holdToCancelRoute: 'Mantén premut 2 segons per cancel·lar la ruta o sortir del mode circuit o tram.',
    rankings: 'Rànquings',
    anonymousRanking: 'Participar-hi de manera anònima',
    anonymousRankingHint: 'Els teus temps es mostraran sense identificar-te.',
    publicRankingHint: 'El teu perfil serà visible als rànquings.',
    spain: 'Espanya',
    germany: 'Alemanya',
    italy: 'Itàlia',
    unitedKingdom: 'Regne Unit',
    france: 'França',
    portugal: 'Portugal',
    generate: 'Generar Circuit',
    segment: 'Tram Cronometrat',
    myProfile: 'Perfil del conductor',
    driverName: 'Nom del conductor',
    vehicles: 'Vehicles',
    vehicleName: 'Nom o model',
    addVehicle: 'Afegir vehicle',
    removeVehicle: 'Eliminar vehicle',
    removeVehicleConfirm: 'Vols eliminar aquest vehicle del perfil?',
    changeVehicleType: 'Canviar el tipus de vehicle',
    noVehicles: 'Encara no has afegit cap vehicle.',
    vehicle: 'Vehicle',
    noVehicleSelected: 'Sense vehicle seleccionat',
    useForRoute: 'Utilitzar per a la ruta',
    selectedForRoute: 'Seleccionat per a la ruta',
    loadingProfile: 'Carregant el perfil...',
    profileStorageError: 'No s’ha pogut carregar o desar el perfil del conductor.',
    circuitStart: 'Inici del circuit',
    selectCircuitStart: 'Mantén premut el mapa per marcar l’inici. Passa-hi per començar i torna-hi per acabar. Mantén l’app oberta.',
    waitingForCircuitStart: 'Punt d’inici fixat. Passa-hi per començar a gravar. Mantén l’app oberta.',
    recordingCircuit: 'Gravant el circuit. Torna a passar per l’inici per acabar. Mantén l’app oberta.',
    circuitHistory: 'Circuits',
    circuitMode: 'Mode Circuit',
    timedSegments: 'Trams Cronometrats',
    createTimedSegment: 'Crear tram',
    timedSegmentStart: 'Inici',
    timedSegmentFinish: 'Final',
    selectTimedSegmentStart: 'Mantén premut el mapa per marcar l’inici del tram.',
    selectTimedSegmentFinish: 'Ara mantén premut el mapa per marcar el final del tram.',
    waitingForTimedSegmentStart: 'Inici verd i final vermell fixats. En arribar a l’inici verd començarà el crono.',
    recordingTimedSegment: 'Cronometratge en curs. En arribar al final vermell, es desarà el temps.',
    timedSegmentRanking: 'Rànquing anònim',
    timedSegmentRankingLocal: 'Rànquing local d’aquest dispositiu; no es desa el nom del conductor.',
    localPosition: 'La teva millor posició local',
    myTime: 'El teu temps',
    timedSegmentFinished: 'Tram completat. El resultat s’ha desat.',
    startTimedSegmentPrompt: 'La ruta passa pel tram «{name}». Vols cronometrar-lo? El crono començarà automàticament a l’inici.',
    startTimedSegmentAction: 'Sí, cronometrar',
    showPublicCircuits: 'Mostrar circuits públics al mapa',
    showPublicSegments: 'Mostrar trams públics al mapa',
    timedSegmentRouteStarted: 'Cronometratge preparat: començarà en passar per l’inici verd.',
    publicMapLocalNotice: 'La visibilitat pública només és local en aquest dispositiu; encara no hi ha sincronització en línia.',
    runTimedSegment: 'Fer aquest tram',
    noTimedSegments: 'Encara no has creat cap tram.',
    timedSegmentStorageError: 'No s’han pogut carregar o desar els trams cronometrats.',
    appInstructions: 'Instruccions d’ús',
    generalInstructionsTitle: 'Ús general',
    generalInstructions: 'Cerca una destinació a la barra superior i prem Retorn per veure la ruta. Al perfil, introdueix el nom, afegeix fins a cinc vehicles i toca la icona per canviar entre moto i cotxe. Selecciona el cercle del vehicle que faràs servir; els canvis es desen automàticament. Per cancel·lar una ruta o sortir del mode circuit o tram, mantén premuda la X durant 2 segons.',
    circuitInstructionsTitle: 'Mode Circuit',
    circuitInstructions: 'Obre Mode de Navegació / Cronòmetres i prem Gravar Nou Circuit. Mantén premut el mapa per marcar la sortida. Quan passis per la sortida començarà la gravació; torna-hi per acabar-la i desar el circuit. A Historial de temps i circuits podràs consultar-ne els temps i el rànquing. Per provar-ho, prem Circuit simulat de prova, desa’l i selecciona’l a l’historial per simular una volta.',
    timedSegmentInstructionsTitle: 'Trams cronometrats',
    timedSegmentInstructions: 'A Mode de Navegació / Cronòmetres, prem Crear tram. Mantén premut el mapa per marcar l’inici (verd) i torna a mantenir-lo premut per marcar el final (vermell). En arribar a l’inici verd començarà el crono, que s’aturarà en arribar al final vermell; no cal tornar a passar per l’inici. Si crees una ruta que passa pel tram, podràs activar-ne el cronometratge quan t’ho pregunti l’app. A Trams Cronometrats, toca un tram desat per veure el rànquing local o per tornar-lo a fer. Des del detall també pots compartir-lo amb un enllaç; qui el rep ha d’acceptar-lo.',
    mapDisplayInstructions: 'Al menú principal pots mostrar o amagar els circuits i trams públics del mapa. La preferència de corbes modifica els traçats simulats de les noves rutes. Evitar autopistes encara no modifica el traçat: no hi ha cap servei de rutes reals connectat. Les cerques sense coincidències són simulades.',
    rankingPrivacyInstructions: 'Cal permetre l’accés a la ubicació i mantenir l’app oberta mentre graves o cronometres. Els temps dels trams es desen només en aquest dispositiu, sense nom del conductor; s’hi mostra el vehicle. Els circuits marcats com a públics també són locals fins que es configuri la compartició en línia.',
    runCircuit: 'Córrer-hi',
    noSavedCircuits: 'Encara no has desat cap circuit.',
    saveCircuitTitle: 'Desar circuit',
    circuitName: 'Nom del circuit',
    saveCircuit: 'Desar circuit',
    cancel: 'Cancel·lar',
    circuitHistoryStorageError: 'No s’ha pogut carregar o desar l’historial de circuits.',
    circuitGpsAccuracyWarning: 'Cal una ubicació GPS més precisa per gravar el circuit.',
    circuitVisibility: 'Visibilitat del circuit',
    publicCircuit: 'Públic',
    privateCircuit: 'Privat',
    localPublicNotice: 'La publicació entre usuaris requereix configurar Firebase. De moment el circuit només es desa en aquest dispositiu.',
    publicCircuitsLocalOnly: 'Els circuits públics d’aquest mapa són locals fins que es connecti Firebase.',
    circuitRankings: 'Rànquing del circuit',
    generalRanking: 'Rànquing general',
    personalBestLaps: 'Les teves 10 millors voltes',
    noLapRecords: 'Encara no hi ha voltes registrades.',
    demoCircuit: 'Circuit simulat de prova',
    demoCircuitHint: 'Crea un circuit de mostra per provar el desat i els cronòmetres.',
    simulateLap: 'Simular una volta (12 s)',
    simulatedLapRunning: 'Volta simulada en curs...',
    driver: 'Conductor',
    usedVehicle: 'Vehicle',
    downloadCircuit: 'Descarregar al dispositiu',
    circuitDownloaded: 'El circuit ja està desat en aquest dispositiu.',
    localCircuit: 'Només en aquest dispositiu',
    openCircuit: 'Obrir circuit',
    bestLap: 'Millor volta',
    lastLap: 'Última volta',
    currentLap: 'Volta actual',
    waitingForStartLine: 'Surt de la zona d’inici i torna-hi per començar la volta.',
    currentSegment: 'Parcial actual',
    split: 'Parcial',
    bestSplit: 'Millor',
    motorcycle: 'Moto',
    car: 'Cotxe',
    curves: 'Prioritzar carreteres amb corbes',
    record: 'Gravar Nou Circuit',
    simulate: 'Simular Volta Completa',
    publish: 'Publicar a la comunitat',
    newSegment: 'Dibuixar nou Tram',
    tapMap: 'Mantén premut el mapa per marcar el punt A i després el punt B.',
    startLine: 'Mantén premut el mapa per fixar la línia de meta.',
    historyTitle: 'Historial de Rutes',
    portRoute: 'Ruta: Port de la Bonaigua',
    montmelo: 'Tandes: Circuit de Montmeló',
    photos: 'Fotos del dia',
    share: 'Compartir ruta',
    close: 'Tancar',
    lap: 'Volta',
    reset: 'Reiniciar',
    emergency: 'Avaria',
    fuel: 'Benzina',
    hazard: 'Perill',
    menuButton: 'Menú',
    longRoute: 'Avís de ruta llarga',
    searchingFuel: 'Cercant benzinera...',
    recalculate: 'Cerca una benzinera',
    dismiss: 'Ignorar',
    gasRouteNotice: '⛽ Ruta desviada cap a la propera benzinera',
    gasCriticalNotice: '⚠️ Alerta: Benzinera a més de 50km. Reencaminant a la benzinera anterior propera!',
    audioSettings: 'Ajustos d’àudio',
    groupVolume: 'Volum del grup',
    voiceChannel: 'Canal de veu',
    groupChannel: 'Grup',
    ridingChannel: 'Pilotatge',
    avoidHighways: 'Evitar Autopistes ⛔🛣️',
    muteMicrophone: 'Silenciar micròfon',
    unmuteMicrophone: 'Activar micròfon',
    gpsError: 'No s’ha pogut obtenir la ubicació.',
    sectionRadar: 'Radar de tram',
    sectionAverageSpeed: 'Mitjana',
    sectionSpeedLimit: 'Límit',
    sectionRemaining: 'Queden',
    sectionOverLimit: 'Redueix la velocitat: mitjana per sobre del límit',
    localOnly: 'El circuit s’ha desat només durant aquesta sessió.',
    noTrack: 'Primer grava un circuit i simula una volta.',
    private: 'Privat',
  },
  es: {
    menu: 'MENÚ',
    myRoutes: 'Mis Rutas',
    shareTimedSegment: 'Compartir tramo',
    shareTimedSegmentMessage: 'Te comparto el tramo «{name}» para GPS Motard. Abre el enlace para añadirlo:',
    importTimedSegmentTitle: 'Tramo compartido',
    importTimedSegmentInvalid: 'El enlace no contiene un tramo válido.',
    importTimedSegmentDuplicate: 'Ya tienes este tramo guardado.',
    importTimedSegmentPrompt: '¿Quieres añadir el tramo «{name}» a tus tramos? Solo incluye el nombre y los puntos de inicio y final; no incluye ningún dato del conductor.',
    importTimedSegmentAction: 'Añadir tramo',
    importTimedSegmentDone: 'Tramo añadido.',
    groupRoutes: 'Compartir ruta / Rodar en grupo',
    shareCurrentRoute: 'Compartir la ruta actual',
    groupRoutesDescription: 'Los grupos permitirán compartir una ruta y la posición en tiempo real.',
    groupRoutesUnavailable: 'Los grupos y la ubicación en tiempo real aún no están disponibles: no hay ningún servicio de sincronización conectado.',
    createRouteGroup: 'Crear grupo de ruta',
    createRouteGroupHint: 'Enlaces de grupo aún no disponibles',
    joinExistingRoute: 'Unirse a una ruta existente',
    groupCodePlaceholder: 'Introduce el código o enlace de tu compañero...',
    joinRouteGroup: 'Unirse al grupo',
    groupCodeRequired: 'Introduce un código o enlace de grupo.',
    circuitTimeHistory: 'Historial de tiempos y circuitos',
    timerModes: 'Modo de Navegación / Cronómetros',
    rainAlerts: 'Alertas de lluvia',
    rainAlertsUnavailable: 'Todavía no hay ningún servicio meteorológico conectado.',
    avoidHighwaysUnavailable: 'Evitar autopistas todavía no afecta a las rutas simuladas.',
    routeHistoryTitle: 'Historial de Mis Rutas',
    routeHistoryDescription: 'Aquí se mostrarán tus rutas de calle guardadas. Al seleccionar una, se recalcula un trazado simulado desde la ubicación actual.',
    noRouteHistory: 'Todavía no hay rutas guardadas. Esta aplicación aún no permite guardar rutas de calle.',
    routeHistoryLoading: 'Cargando rutas...',
    routeHistoryError: 'No se ha podido cargar el historial de rutas.',
    routeHistoryExample: 'Ruta de domingo (ejemplo)',
    routeHistoryExampleDescription: 'Carreteras secundarias con curvas',
    routeHistoryExampleNotice: 'Esto es solo una muestra; no es una ruta guardada.',
    back: 'Volver',
    official: 'Circuitos Oficiales',
    searchDestinations: 'Busca un circuito o destino',
    noSearchResults: 'No se encontraron destinos.',
    clearRoute: 'Limpiar',
    holdToCancelRoute: 'Mantén pulsado 2 segundos para cancelar la ruta o salir del modo circuito o tramo.',
    rankings: 'Rankings',
    anonymousRanking: 'Participar de forma anónima',
    anonymousRankingHint: 'Tus tiempos se mostrarán sin identificarte.',
    publicRankingHint: 'Tu perfil será visible en los rankings.',
    spain: 'España',
    germany: 'Alemania',
    italy: 'Italia',
    unitedKingdom: 'Reino Unido',
    france: 'Francia',
    portugal: 'Portugal',
    generate: 'Generar Circuito',
    segment: 'Tramo Cronometrado',
    myProfile: 'Perfil del conductor',
    driverName: 'Nombre del conductor',
    vehicles: 'Vehículos',
    vehicleName: 'Nombre o modelo',
    addVehicle: 'Añadir vehículo',
    removeVehicle: 'Eliminar vehículo',
    removeVehicleConfirm: '¿Quieres eliminar este vehículo del perfil?',
    changeVehicleType: 'Cambiar el tipo de vehículo',
    noVehicles: 'Todavía no has añadido ningún vehículo.',
    vehicle: 'Vehículo',
    noVehicleSelected: 'Sin vehículo seleccionado',
    useForRoute: 'Usar para la ruta',
    selectedForRoute: 'Seleccionado para la ruta',
    loadingProfile: 'Cargando el perfil...',
    profileStorageError: 'No se ha podido cargar o guardar el perfil del conductor.',
    circuitStart: 'Inicio del circuito',
    selectCircuitStart: 'Mantén pulsado el mapa para marcar el inicio. Pasa por él para empezar y vuelve para terminar. Mantén la app abierta.',
    waitingForCircuitStart: 'Punto de inicio fijado. Pasa por él para empezar a grabar. Mantén la app abierta.',
    recordingCircuit: 'Grabando el circuito. Vuelve a pasar por el inicio para terminar. Mantén la app abierta.',
    circuitHistory: 'Circuitos',
    circuitMode: 'Modo Circuito',
    timedSegments: 'Tramos cronometrados',
    createTimedSegment: 'Crear tramo',
    timedSegmentStart: 'Inicio',
    timedSegmentFinish: 'Final',
    selectTimedSegmentStart: 'Mantén pulsado el mapa para marcar el inicio del tramo.',
    selectTimedSegmentFinish: 'Ahora mantén pulsado el mapa para marcar el final del tramo.',
    waitingForTimedSegmentStart: 'Inicio verde y final rojo fijados. Al llegar al inicio verde empezará el crono.',
    recordingTimedSegment: 'Cronometraje en curso. Al llegar al final rojo, se guardará el tiempo.',
    timedSegmentRanking: 'Ranking anónimo',
    timedSegmentRankingLocal: 'Ranking local de este dispositivo; no se guarda el nombre del conductor.',
    localPosition: 'Tu mejor puesto local',
    myTime: 'Tu tiempo',
    timedSegmentFinished: 'Tramo completado. El resultado se ha guardado.',
    startTimedSegmentPrompt: 'La ruta pasa por el tramo «{name}». ¿Quieres cronometrarlo? El crono empezará automáticamente en el inicio.',
    startTimedSegmentAction: 'Sí, cronometrar',
    showPublicCircuits: 'Mostrar circuitos públicos en el mapa',
    showPublicSegments: 'Mostrar tramos públicos en el mapa',
    timedSegmentRouteStarted: 'Cronometraje preparado: empezará al pasar por el inicio verde.',
    publicMapLocalNotice: 'La visibilidad pública solo es local en este dispositivo; todavía no hay sincronización en línea.',
    runTimedSegment: 'Hacer este tramo',
    noTimedSegments: 'Todavía no has creado ningún tramo.',
    timedSegmentStorageError: 'No se han podido cargar o guardar los tramos cronometrados.',
    appInstructions: 'Instrucciones de uso',
    generalInstructionsTitle: 'Uso general',
    generalInstructions: 'Busca un destino en la barra superior y pulsa Intro para ver la ruta. En el perfil, introduce el nombre, añade hasta cinco vehículos y toca el icono para cambiar entre moto y coche. Selecciona el círculo del vehículo que usarás; los cambios se guardan automáticamente. Para cancelar una ruta o salir del modo circuito o tramo, mantén pulsada la X durante 2 segundos.',
    circuitInstructionsTitle: 'Modo Circuito',
    circuitInstructions: 'Abre Modo de Navegación / Cronómetros y pulsa Grabar Nuevo Circuito. Mantén pulsado el mapa para marcar la salida. Al pasar por la salida empezará la grabación; vuelve a pasar por ella para terminarla y guardar el circuito. En Historial de tiempos y circuitos podrás consultar sus tiempos y el ranking. Para probarlo, pulsa Circuito simulado de prueba, guárdalo y selecciónalo en el historial para simular una vuelta.',
    timedSegmentInstructionsTitle: 'Tramos cronometrados',
    timedSegmentInstructions: 'En Modo de Navegación / Cronómetros, pulsa Crear tramo. Mantén pulsado el mapa para marcar el inicio (verde) y vuelve a mantenerlo pulsado para marcar el final (rojo). Al llegar al inicio verde empezará el crono y se detendrá al llegar al final rojo; no es necesario volver a pasar por el inicio. Si creas una ruta que pasa por el tramo, podrás activar el cronometraje cuando te lo pregunte la app. En Tramos cronometrados, toca un tramo guardado para ver el ranking local o volver a recorrerlo. Desde su detalle también puedes compartirlo con un enlace; quien lo recibe debe aceptarlo.',
    mapDisplayInstructions: 'En el menú principal puedes mostrar u ocultar los circuitos y tramos públicos del mapa. La preferencia de curvas modifica los trazados simulados de las nuevas rutas. Evitar autopistas todavía no modifica el trazado: no hay ningún servicio de rutas reales conectado. Las búsquedas sin coincidencias son simuladas.',
    rankingPrivacyInstructions: 'Debes permitir el acceso a la ubicación y mantener la app abierta mientras grabas o cronometras. Los tiempos de los tramos se guardan solo en este dispositivo, sin el nombre del conductor; se muestra el vehículo. Los circuitos marcados como públicos también son locales hasta que se configure la publicación en línea.',
    runCircuit: 'Correr en él',
    noSavedCircuits: 'Todavía no has guardado ningún circuito.',
    saveCircuitTitle: 'Guardar circuito',
    circuitName: 'Nombre del circuito',
    saveCircuit: 'Guardar circuito',
    cancel: 'Cancelar',
    circuitHistoryStorageError: 'No se ha podido cargar o guardar el historial de circuitos.',
    circuitGpsAccuracyWarning: 'Se necesita una ubicación GPS más precisa para grabar el circuito.',
    circuitVisibility: 'Visibilidad del circuito',
    publicCircuit: 'Público',
    privateCircuit: 'Privado',
    localPublicNotice: 'La publicación entre usuarios requiere configurar Firebase. Por ahora el circuito solo se guarda en este dispositivo.',
    publicCircuitsLocalOnly: 'Los circuitos públicos de este mapa son locales hasta conectar Firebase.',
    circuitRankings: 'Ranking del circuito',
    generalRanking: 'Ranking general',
    personalBestLaps: 'Tus 10 mejores vueltas',
    noLapRecords: 'Todavía no hay vueltas registradas.',
    demoCircuit: 'Circuito simulado de prueba',
    demoCircuitHint: 'Crea un circuito de muestra para probar el guardado y los cronómetros.',
    simulateLap: 'Simular una vuelta (12 s)',
    simulatedLapRunning: 'Vuelta simulada en curso...',
    driver: 'Conductor',
    usedVehicle: 'Vehículo',
    downloadCircuit: 'Descargar al dispositivo',
    circuitDownloaded: 'El circuito ya está guardado en este dispositivo.',
    localCircuit: 'Solo en este dispositivo',
    openCircuit: 'Abrir circuito',
    bestLap: 'Mejor vuelta',
    lastLap: 'Última vuelta',
    currentLap: 'Vuelta actual',
    waitingForStartLine: 'Sal de la zona de inicio y vuelve a ella para empezar la vuelta.',
    currentSegment: 'Parcial actual',
    split: 'Parcial',
    bestSplit: 'Mejor',
    motorcycle: 'Moto',
    car: 'Coche',
    curves: 'Priorizar carreteras con curvas',
    record: 'Grabar Nuevo Circuito',
    simulate: 'Simular Vuelta Completa',
    publish: 'Publicar en la comunidad',
    newSegment: 'Dibujar nuevo Tramo',
    tapMap: 'Mantén pulsado el mapa para marcar el punto A y después el punto B.',
    startLine: 'Mantén pulsado el mapa para fijar la línea de meta.',
    historyTitle: 'Historial de Rutas',
    portRoute: 'Ruta: Puerto de la Bonaigua',
    montmelo: 'Tandas: Circuito de Montmeló',
    photos: 'Fotos del día',
    share: 'Compartir ruta',
    close: 'Cerrar',
    lap: 'Vuelta',
    reset: 'Reiniciar',
    emergency: 'Avería',
    fuel: 'Gasolina',
    hazard: 'Peligro',
    menuButton: 'Menú',
    longRoute: 'Aviso de ruta larga',
    searchingFuel: 'Buscando gasolinera...',
    recalculate: 'Buscar una gasolinera',
    dismiss: 'Ignorar',
    gasRouteNotice: '⛽ Ruta desviada hacia la próxima gasolinera',
    gasCriticalNotice: '⚠️ Alerta: Gasolinera a más de 50km. ¡Reencaminando a la gasolinera anterior más cercana!',
    audioSettings: 'Ajustes de audio',
    groupVolume: 'Volumen del grupo',
    voiceChannel: 'Canal de voz',
    groupChannel: 'Grupo',
    ridingChannel: 'Pilotaje',
    avoidHighways: 'Evitar autopistas ⛔🛣️',
    muteMicrophone: 'Silenciar micrófono',
    unmuteMicrophone: 'Activar micrófono',
    gpsError: 'No se ha podido obtener la ubicación.',
    sectionRadar: 'Radar de tramo',
    sectionAverageSpeed: 'Media',
    sectionSpeedLimit: 'Límite',
    sectionRemaining: 'Quedan',
    sectionOverLimit: 'Reduce la velocidad: media por encima del límite',
    localOnly: 'El circuito solo se ha guardado durante esta sesión.',
    noTrack: 'Primero graba un circuito y simula una vuelta.',
    private: 'Privado',
  },
  en: {
    menu: 'MENU',
    myRoutes: 'My Routes',
    shareTimedSegment: 'Share segment',
    shareTimedSegmentMessage: 'I’m sharing the segment “{name}” for GPS Motard. Open the link to add it:',
    importTimedSegmentTitle: 'Shared segment',
    importTimedSegmentInvalid: 'The link does not contain a valid segment.',
    importTimedSegmentDuplicate: 'You already have this segment saved.',
    importTimedSegmentPrompt: 'Add the segment “{name}” to your segments? It only contains the name and the start and finish points, with no driver data.',
    importTimedSegmentAction: 'Add segment',
    importTimedSegmentDone: 'Segment added.',
    groupRoutes: 'Share route / Group ride',
    shareCurrentRoute: 'Share current route',
    groupRoutesDescription: 'Groups will allow you to share a route and real-time location.',
    groupRoutesUnavailable: 'Groups and real-time location are not yet available: no synchronization service is connected.',
    createRouteGroup: 'Create route group',
    createRouteGroupHint: 'Group links are not available yet',
    joinExistingRoute: 'Join an existing route',
    groupCodePlaceholder: 'Enter your companion’s group code or link...',
    joinRouteGroup: 'Join group',
    groupCodeRequired: 'Enter a group code or link.',
    circuitTimeHistory: 'Times and circuits history',
    timerModes: 'Navigation Mode / Timers',
    rainAlerts: 'Rain alerts',
    rainAlertsUnavailable: 'No weather service is connected yet.',
    avoidHighwaysUnavailable: 'Avoid highways does not yet affect simulated routes.',
    routeHistoryTitle: 'My Routes history',
    routeHistoryDescription: 'Your saved road routes will appear here. Selecting one recalculates a simulated path from your current location.',
    noRouteHistory: 'There are no saved routes yet. This app cannot save road routes yet.',
    routeHistoryLoading: 'Loading routes...',
    routeHistoryError: 'Could not load route history.',
    routeHistoryExample: 'Sunday route (example)',
    routeHistoryExampleDescription: 'Curvy secondary roads',
    routeHistoryExampleNotice: 'This is only an example, not a saved route.',
    back: 'Back',
    official: 'Official Circuits',
    searchDestinations: 'Search for a circuit or destination',
    noSearchResults: 'No destinations found.',
    clearRoute: 'Clear',
    holdToCancelRoute: 'Press and hold for 2 seconds to cancel the route or exit circuit or segment mode.',
    rankings: 'Rankings',
    anonymousRanking: 'Participate anonymously',
    anonymousRankingHint: 'Your times will be shown without identifying you.',
    publicRankingHint: 'Your profile will be visible in the rankings.',
    spain: 'Spain',
    germany: 'Germany',
    italy: 'Italy',
    unitedKingdom: 'United Kingdom',
    france: 'France',
    portugal: 'Portugal',
    generate: 'Generate Circuit',
    segment: 'Timed Segment',
    myProfile: 'Rider profile',
    driverName: 'Driver name',
    vehicles: 'Vehicles',
    vehicleName: 'Name or model',
    addVehicle: 'Add vehicle',
    removeVehicle: 'Remove vehicle',
    removeVehicleConfirm: 'Remove this vehicle from your profile?',
    changeVehicleType: 'Change vehicle type',
    noVehicles: 'You have not added any vehicles yet.',
    vehicle: 'Vehicle',
    noVehicleSelected: 'No vehicle selected',
    useForRoute: 'Use for this route',
    selectedForRoute: 'Selected for this route',
    loadingProfile: 'Loading profile...',
    profileStorageError: 'Could not load or save the driver profile.',
    circuitStart: 'Circuit start',
    selectCircuitStart: 'Long-press the map to mark the start. Pass it to start recording and return to finish. Keep the app open.',
    waitingForCircuitStart: 'Start point set. Pass it to start recording. Keep the app open.',
    recordingCircuit: 'Recording the circuit. Pass the start point again to finish. Keep the app open.',
    circuitHistory: 'Circuits',
    circuitMode: 'Circuit mode',
    timedSegments: 'Timed segments',
    createTimedSegment: 'Create segment',
    timedSegmentStart: 'Start',
    timedSegmentFinish: 'Finish',
    selectTimedSegmentStart: 'Long-press the map to mark the segment start.',
    selectTimedSegmentFinish: 'Now long-press the map to mark the segment finish.',
    waitingForTimedSegmentStart: 'Green start and red finish set. The timer starts when you reach the green start.',
    recordingTimedSegment: 'Timing in progress. Your time will be saved at the red finish.',
    timedSegmentRanking: 'Anonymous ranking',
    timedSegmentRankingLocal: 'Ranking saved locally on this device; driver names are not stored.',
    localPosition: 'Your best local position',
    myTime: 'Your time',
    timedSegmentFinished: 'Segment complete. The result has been saved.',
    startTimedSegmentPrompt: 'The route passes through “{name}”. Would you like to time it? The timer starts automatically at the start point.',
    startTimedSegmentAction: 'Yes, time it',
    showPublicCircuits: 'Show public circuits on map',
    showPublicSegments: 'Show public timed segments on map',
    timedSegmentRouteStarted: 'Timing is ready and will start when you pass the green start point.',
    publicMapLocalNotice: 'Public visibility is local to this device; online synchronization is not configured.',
    runTimedSegment: 'Run this segment',
    noTimedSegments: 'You have not created any segments yet.',
    timedSegmentStorageError: 'Could not load or save timed segments.',
    appInstructions: 'How to use the app',
    generalInstructionsTitle: 'Getting started',
    generalInstructions: 'Search for a destination in the top bar and press Enter to view the route. In your profile, enter your name, add up to five vehicles and tap the icon to switch between motorcycle and car. Select the circle for the vehicle you will use; changes are saved automatically. To cancel a route or exit circuit or segment mode, press and hold X for 2 seconds.',
    circuitInstructionsTitle: 'Circuit mode',
    circuitInstructions: 'Open Navigation Mode / Timers and tap Record New Circuit. Long-press the map to mark the start. Passing the start begins recording; pass it again to finish and save the circuit. View its times and ranking in Times and circuits history. To try the demo, tap Simulated test circuit, save it and select it in the history to simulate a lap.',
    timedSegmentInstructionsTitle: 'Timed segments',
    timedSegmentInstructions: 'In Navigation Mode / Timers, tap Create segment. Long-press the map to mark the start (green), then long-press again to mark the finish (red). The timer starts when you reach the green start and stops at the red finish; you do not need to cross the start again. If you create a route that passes through a segment, the app can ask whether to time it. In Timed segments, tap a saved segment to view its local ranking or ride it again. From its detail you can also share it with a link; the recipient must accept it.',
    mapDisplayInstructions: 'In the main menu you can show or hide public circuits and segments on the map. The curves preference changes the simulated paths of new routes. Avoid highways does not yet change the path: no real routing service is connected. Searches without a match are simulated.',
    rankingPrivacyInstructions: 'Allow location access and keep the app open while recording or timing. Segment times are saved only on this device without the driver’s name; the vehicle is shown. Circuits marked public are also local until online sharing is configured.',
    runCircuit: 'Run this circuit',
    noSavedCircuits: 'You have not saved any circuits yet.',
    saveCircuitTitle: 'Save circuit',
    circuitName: 'Circuit name',
    saveCircuit: 'Save circuit',
    cancel: 'Cancel',
    circuitHistoryStorageError: 'Could not load or save circuit history.',
    circuitGpsAccuracyWarning: 'A more accurate GPS fix is needed to record this circuit.',
    circuitVisibility: 'Circuit visibility',
    publicCircuit: 'Public',
    privateCircuit: 'Private',
    localPublicNotice: 'Sharing between users requires Firebase setup. For now, the circuit is saved only on this device.',
    publicCircuitsLocalOnly: 'Public circuits on this map are local until Firebase is connected.',
    circuitRankings: 'Circuit ranking',
    generalRanking: 'Overall ranking',
    personalBestLaps: 'Your 10 best laps',
    noLapRecords: 'No laps recorded yet.',
    demoCircuit: 'Simulated test circuit',
    demoCircuitHint: 'Create a sample circuit to test saving and lap timers.',
    simulateLap: 'Simulate a lap (12 s)',
    simulatedLapRunning: 'Simulated lap in progress...',
    driver: 'Driver',
    usedVehicle: 'Vehicle',
    downloadCircuit: 'Download to device',
    circuitDownloaded: 'This circuit is already saved on this device.',
    localCircuit: 'This device only',
    openCircuit: 'Open circuit',
    bestLap: 'Best lap',
    lastLap: 'Last lap',
    currentLap: 'Current lap',
    waitingForStartLine: 'Leave the start area and cross it again to start a lap.',
    currentSegment: 'Current split',
    split: 'Split',
    bestSplit: 'Best',
    motorcycle: 'Motorcycle',
    car: 'Car',
    curves: 'Prefer winding roads',
    record: 'Record New Circuit',
    simulate: 'Simulate Full Lap',
    publish: 'Publish to community',
    newSegment: 'Draw new segment',
    tapMap: 'Long-press the map to set point A, then point B.',
    startLine: 'Long-press the map to set the finish line.',
    historyTitle: 'Route History',
    portRoute: 'Route: Port de la Bonaigua',
    montmelo: 'Track day: Circuit de Barcelona-Catalunya',
    photos: 'Photos from the day',
    share: 'Share route',
    close: 'Close',
    lap: 'Lap',
    reset: 'Reset',
    emergency: 'Breakdown',
    fuel: 'Fuel',
    hazard: 'Hazard',
    menuButton: 'Menu',
    longRoute: 'Long route notice',
    searchingFuel: 'Searching for a fuel stop...',
    recalculate: 'Find a fuel stop',
    dismiss: 'Dismiss',
    gasRouteNotice: '⛽ Route diverted to the next gas station',
    gasCriticalNotice: '⚠️ Alert: Gas station is over 50 km away. Rerouting to the previous nearby station!',
    audioSettings: 'Audio settings',
    groupVolume: 'Group volume',
    voiceChannel: 'Voice channel',
    groupChannel: 'Group',
    ridingChannel: 'Riding',
    avoidHighways: 'Avoid highways ⛔🛣️',
    muteMicrophone: 'Mute microphone',
    unmuteMicrophone: 'Unmute microphone',
    gpsError: 'Could not get your location.',
    sectionRadar: 'Section speed check',
    sectionAverageSpeed: 'Average',
    sectionSpeedLimit: 'Limit',
    sectionRemaining: 'Left',
    sectionOverLimit: 'Slow down: average above the limit',
    localOnly: 'The circuit was saved for this session only.',
    noTrack: 'Record a circuit and simulate a lap first.',
    private: 'Private',
  },
  fr: {
    menu: 'MENU',
    myRoutes: 'Mes itinéraires',
    shareTimedSegment: 'Partager le tronçon',
    shareTimedSegmentMessage: 'Je partage le tronçon « {name} » pour GPS Motard. Ouvre le lien pour l’ajouter :',
    importTimedSegmentTitle: 'Tronçon partagé',
    importTimedSegmentInvalid: 'Le lien ne contient pas de tronçon valide.',
    importTimedSegmentDuplicate: 'Tu as déjà ce tronçon enregistré.',
    importTimedSegmentPrompt: 'Ajouter le tronçon « {name} » à tes tronçons ? Il contient uniquement le nom et les points de départ et d’arrivée, sans données du pilote.',
    importTimedSegmentAction: 'Ajouter le tronçon',
    importTimedSegmentDone: 'Tronçon ajouté.',
    groupRoutes: 'Partager l’itinéraire / Rouler en groupe',
    shareCurrentRoute: 'Partager l’itinéraire actuel',
    groupRoutesDescription: 'Les groupes permettront de partager un itinéraire et la position en temps réel.',
    groupRoutesUnavailable: 'Les groupes et la position en temps réel ne sont pas encore disponibles : aucun service de synchronisation n’est connecté.',
    createRouteGroup: 'Créer un groupe d’itinéraire',
    createRouteGroupHint: 'Les liens de groupe ne sont pas encore disponibles',
    joinExistingRoute: 'Rejoindre un itinéraire existant',
    groupCodePlaceholder: 'Saisis le code ou le lien du groupe de ton partenaire...',
    joinRouteGroup: 'Rejoindre le groupe',
    groupCodeRequired: 'Saisis un code ou un lien de groupe.',
    circuitTimeHistory: 'Historique des temps et circuits',
    timerModes: 'Mode de navigation / Chronomètres',
    rainAlerts: 'Alertes de pluie',
    rainAlertsUnavailable: 'Aucun service météo n’est encore connecté.',
    avoidHighwaysUnavailable: 'Éviter les autoroutes n’affecte pas encore les itinéraires simulés.',
    routeHistoryTitle: 'Historique de Mes itinéraires',
    routeHistoryDescription: 'Tes itinéraires routiers enregistrés apparaîtront ici. En sélectionner un recalcule un trajet simulé depuis ta position actuelle.',
    noRouteHistory: 'Aucun itinéraire enregistré pour le moment. Cette application ne peut pas encore enregistrer d’itinéraires routiers.',
    routeHistoryLoading: 'Chargement des itinéraires...',
    routeHistoryError: 'Impossible de charger l’historique des itinéraires.',
    routeHistoryExample: 'Itinéraire du dimanche (exemple)',
    routeHistoryExampleDescription: 'Routes secondaires sinueuses',
    routeHistoryExampleNotice: 'Ceci n’est qu’un exemple, pas un itinéraire enregistré.',
    back: 'Retour',
    official: 'Circuits officiels',
    searchDestinations: 'Rechercher un circuit ou une destination',
    noSearchResults: 'Aucune destination trouvée.',
    clearRoute: 'Effacer',
    holdToCancelRoute: 'Maintiens appuyé 2 secondes pour annuler l’itinéraire ou quitter le mode circuit ou tronçon.',
    rankings: 'Classements',
    anonymousRanking: 'Participer anonymement',
    anonymousRankingHint: 'Tes temps seront affichés sans t’identifier.',
    publicRankingHint: 'Ton profil sera visible dans les classements.',
    spain: 'Espagne',
    germany: 'Allemagne',
    italy: 'Italie',
    unitedKingdom: 'Royaume-Uni',
    france: 'France',
    portugal: 'Portugal',
    generate: 'Générer un circuit',
    segment: 'Tronçon chronométré',
    myProfile: 'Profil du pilote',
    driverName: 'Nom du pilote',
    vehicles: 'Véhicules',
    vehicleName: 'Nom ou modèle',
    addVehicle: 'Ajouter un véhicule',
    removeVehicle: 'Supprimer le véhicule',
    removeVehicleConfirm: 'Supprimer ce véhicule de ton profil ?',
    changeVehicleType: 'Changer le type de véhicule',
    noVehicles: 'Tu n’as encore ajouté aucun véhicule.',
    vehicle: 'Véhicule',
    noVehicleSelected: 'Aucun véhicule sélectionné',
    useForRoute: 'Utiliser pour cet itinéraire',
    selectedForRoute: 'Sélectionné pour cet itinéraire',
    loadingProfile: 'Chargement du profil...',
    profileStorageError: 'Impossible de charger ou d’enregistrer le profil du pilote.',
    circuitStart: 'Départ du circuit',
    selectCircuitStart: 'Appuie longuement sur la carte pour marquer le départ. Passe-le pour lancer l’enregistrement et reviens pour terminer. Garde l’application ouverte.',
    waitingForCircuitStart: 'Point de départ défini. Passe-le pour lancer l’enregistrement. Garde l’application ouverte.',
    recordingCircuit: 'Enregistrement du circuit. Repasse le point de départ pour terminer. Garde l’application ouverte.',
    circuitHistory: 'Circuits',
    circuitMode: 'Mode circuit',
    timedSegments: 'Tronçons chronométrés',
    createTimedSegment: 'Créer un tronçon',
    timedSegmentStart: 'Départ',
    timedSegmentFinish: 'Arrivée',
    selectTimedSegmentStart: 'Appuie longuement sur la carte pour marquer le départ du tronçon.',
    selectTimedSegmentFinish: 'Appuie maintenant longuement sur la carte pour marquer l’arrivée du tronçon.',
    waitingForTimedSegmentStart: 'Départ vert et arrivée rouge définis. Le chrono démarre en atteignant le départ vert.',
    recordingTimedSegment: 'Chronométrage en cours. Ton temps sera enregistré à l’arrivée rouge.',
    timedSegmentRanking: 'Classement anonyme',
    timedSegmentRankingLocal: 'Classement enregistré localement sur cet appareil ; les noms des pilotes ne sont pas conservés.',
    localPosition: 'Ta meilleure position locale',
    myTime: 'Ton temps',
    timedSegmentFinished: 'Tronçon terminé. Le résultat a été enregistré.',
    startTimedSegmentPrompt: 'L’itinéraire passe par « {name} ». Veux-tu le chronométrer ? Le chrono démarre automatiquement au point de départ.',
    startTimedSegmentAction: 'Oui, chronométrer',
    showPublicCircuits: 'Afficher les circuits publics sur la carte',
    showPublicSegments: 'Afficher les tronçons chronométrés publics sur la carte',
    timedSegmentRouteStarted: 'Le chronométrage est prêt et démarrera quand tu passeras le départ vert.',
    publicMapLocalNotice: 'La visibilité publique est locale à cet appareil ; la synchronisation en ligne n’est pas configurée.',
    runTimedSegment: 'Faire ce tronçon',
    noTimedSegments: 'Tu n’as encore créé aucun tronçon.',
    timedSegmentStorageError: 'Impossible de charger ou d’enregistrer les tronçons chronométrés.',
    appInstructions: 'Mode d’emploi de l’application',
    generalInstructionsTitle: 'Pour commencer',
    generalInstructions: 'Recherche une destination dans la barre du haut et appuie sur Entrée pour voir l’itinéraire. Dans ton profil, saisis ton nom, ajoute jusqu’à cinq véhicules et touche l’icône pour alterner entre moto et voiture. Sélectionne le cercle du véhicule que tu utiliseras ; les modifications sont enregistrées automatiquement. Pour annuler un itinéraire ou quitter le mode circuit ou tronçon, maintiens X appuyé 2 secondes.',
    circuitInstructionsTitle: 'Mode circuit',
    circuitInstructions: 'Ouvre Mode de navigation / Chronomètres et touche Enregistrer un nouveau circuit. Appuie longuement sur la carte pour marquer le départ. Passer le départ lance l’enregistrement ; repasse-le pour terminer et enregistrer le circuit. Consulte ses temps et son classement dans l’historique des temps et circuits. Pour essayer la démo, touche Circuit de test simulé, enregistre-le et sélectionne-le dans l’historique pour simuler un tour.',
    timedSegmentInstructionsTitle: 'Tronçons chronométrés',
    timedSegmentInstructions: 'Dans Mode de navigation / Chronomètres, touche Créer un tronçon. Appuie longuement sur la carte pour marquer le départ (vert), puis à nouveau pour marquer l’arrivée (rouge). Le chrono démarre en atteignant le départ vert et s’arrête à l’arrivée rouge ; il n’est pas nécessaire de repasser le départ. Si tu crées un itinéraire passant par un tronçon, l’application peut demander si tu veux le chronométrer. Dans Tronçons chronométrés, touche un tronçon enregistré pour voir son classement local ou le refaire. Depuis son détail, tu peux aussi le partager par lien ; la personne qui le reçoit doit l’accepter.',
    mapDisplayInstructions: 'Dans le menu principal, tu peux afficher ou masquer les circuits et tronçons publics sur la carte. La préférence pour les virages modifie les trajets simulés des nouveaux itinéraires. Éviter les autoroutes ne modifie pas encore le trajet : aucun service de calcul d’itinéraire réel n’est connecté. Les recherches sans résultat sont simulées.',
    rankingPrivacyInstructions: 'Autorise l’accès à la position et garde l’application ouverte pendant l’enregistrement ou le chronométrage. Les temps des tronçons sont enregistrés uniquement sur cet appareil, sans le nom du pilote ; le véhicule est affiché. Les circuits marqués publics restent aussi locaux tant que le partage en ligne n’est pas configuré.',
    runCircuit: 'Faire ce circuit',
    noSavedCircuits: 'Tu n’as encore enregistré aucun circuit.',
    saveCircuitTitle: 'Enregistrer le circuit',
    circuitName: 'Nom du circuit',
    saveCircuit: 'Enregistrer le circuit',
    cancel: 'Annuler',
    circuitHistoryStorageError: 'Impossible de charger ou d’enregistrer l’historique des circuits.',
    circuitGpsAccuracyWarning: 'Un signal GPS plus précis est nécessaire pour enregistrer ce circuit.',
    circuitVisibility: 'Visibilité du circuit',
    publicCircuit: 'Public',
    privateCircuit: 'Privé',
    localPublicNotice: 'Le partage entre utilisateurs nécessite la configuration de Firebase. Pour l’instant, le circuit est enregistré uniquement sur cet appareil.',
    publicCircuitsLocalOnly: 'Les circuits publics de cette carte sont locaux tant que Firebase n’est pas connecté.',
    circuitRankings: 'Classement du circuit',
    generalRanking: 'Classement général',
    personalBestLaps: 'Tes 10 meilleurs tours',
    noLapRecords: 'Aucun tour enregistré pour le moment.',
    demoCircuit: 'Circuit de test simulé',
    demoCircuitHint: 'Crée un circuit d’exemple pour tester l’enregistrement et les chronos de tour.',
    simulateLap: 'Simuler un tour (12 s)',
    simulatedLapRunning: 'Tour simulé en cours...',
    driver: 'Pilote',
    usedVehicle: 'Véhicule',
    downloadCircuit: 'Télécharger sur l’appareil',
    circuitDownloaded: 'Ce circuit est déjà enregistré sur cet appareil.',
    localCircuit: 'Cet appareil uniquement',
    openCircuit: 'Ouvrir le circuit',
    bestLap: 'Meilleur tour',
    lastLap: 'Dernier tour',
    currentLap: 'Tour en cours',
    waitingForStartLine: 'Quitte la zone de départ et repasse-la pour lancer un tour.',
    currentSegment: 'Secteur en cours',
    split: 'Secteur',
    bestSplit: 'Meilleur',
    motorcycle: 'Moto',
    car: 'Voiture',
    curves: 'Privilégier les routes sinueuses',
    record: 'Enregistrer un nouveau circuit',
    simulate: 'Simuler un tour complet',
    publish: 'Publier à la communauté',
    newSegment: 'Dessiner un nouveau tronçon',
    tapMap: 'Appuie longuement sur la carte pour placer le point A, puis le point B.',
    startLine: 'Appuie longuement sur la carte pour placer la ligne d’arrivée.',
    historyTitle: 'Historique des itinéraires',
    portRoute: 'Itinéraire : Port de la Bonaigua',
    montmelo: 'Journée circuit : Circuit de Barcelona-Catalunya',
    photos: 'Photos de la journée',
    share: 'Partager l’itinéraire',
    close: 'Fermer',
    lap: 'Tour',
    reset: 'Réinitialiser',
    emergency: 'Panne',
    fuel: 'Carburant',
    hazard: 'Danger',
    menuButton: 'Menu',
    longRoute: 'Avis d’itinéraire long',
    searchingFuel: 'Recherche d’une station-service...',
    recalculate: 'Trouver une station-service',
    dismiss: 'Ignorer',
    gasRouteNotice: '⛽ Itinéraire dévié vers la prochaine station-service',
    gasCriticalNotice: '⚠️ Alerte : la station-service est à plus de 50 km. Déviation vers la station proche précédente !',
    audioSettings: 'Réglages audio',
    groupVolume: 'Volume du groupe',
    voiceChannel: 'Canal vocal',
    groupChannel: 'Groupe',
    ridingChannel: 'En route',
    avoidHighways: 'Éviter les autoroutes ⛔🛣️',
    muteMicrophone: 'Couper le microphone',
    unmuteMicrophone: 'Activer le microphone',
    gpsError: 'Impossible d’obtenir ta position.',
    sectionRadar: 'Radar tronçon',
    sectionAverageSpeed: 'Moyenne',
    sectionSpeedLimit: 'Limite',
    sectionRemaining: 'Reste',
    sectionOverLimit: 'Ralentis : moyenne au-dessus de la limite',
    localOnly: 'Le circuit n’a été enregistré que pour cette session.',
    noTrack: 'Enregistre d’abord un circuit et simule un tour.',
    private: 'Privé',
  },
  de: {
    menu: 'MENÜ',
    myRoutes: 'Meine Routen',
    shareTimedSegment: 'Abschnitt teilen',
    shareTimedSegmentMessage: 'Ich teile den Abschnitt „{name}“ für GPS Motard. Öffne den Link, um ihn hinzuzufügen:',
    importTimedSegmentTitle: 'Geteilter Abschnitt',
    importTimedSegmentInvalid: 'Der Link enthält keinen gültigen Abschnitt.',
    importTimedSegmentDuplicate: 'Du hast diesen Abschnitt bereits gespeichert.',
    importTimedSegmentPrompt: 'Den Abschnitt „{name}“ zu deinen Abschnitten hinzufügen? Er enthält nur den Namen sowie Start- und Zielpunkt, keine Fahrerdaten.',
    importTimedSegmentAction: 'Abschnitt hinzufügen',
    importTimedSegmentDone: 'Abschnitt hinzugefügt.',
    groupRoutes: 'Route teilen / Gruppenfahrt',
    shareCurrentRoute: 'Aktuelle Route teilen',
    groupRoutesDescription: 'Mit Gruppen kannst du eine Route und den Live-Standort teilen.',
    groupRoutesUnavailable: 'Gruppen und Live-Standort sind noch nicht verfügbar: Es ist kein Synchronisierungsdienst verbunden.',
    createRouteGroup: 'Routengruppe erstellen',
    createRouteGroupHint: 'Gruppenlinks sind noch nicht verfügbar',
    joinExistingRoute: 'Bestehender Route beitreten',
    groupCodePlaceholder: 'Gruppencode oder Link deines Mitfahrers eingeben...',
    joinRouteGroup: 'Gruppe beitreten',
    groupCodeRequired: 'Gib einen Gruppencode oder Link ein.',
    circuitTimeHistory: 'Zeiten- und Rennstreckenverlauf',
    timerModes: 'Navigationsmodus / Zeitmessung',
    rainAlerts: 'Regenwarnungen',
    rainAlertsUnavailable: 'Es ist noch kein Wetterdienst verbunden.',
    avoidHighwaysUnavailable: 'Autobahnen vermeiden wirkt sich noch nicht auf simulierte Routen aus.',
    routeHistoryTitle: 'Verlauf von Meine Routen',
    routeHistoryDescription: 'Deine gespeicherten Straßenrouten erscheinen hier. Bei Auswahl wird ein simulierter Weg ab deinem aktuellen Standort neu berechnet.',
    noRouteHistory: 'Noch keine Routen gespeichert. Diese App kann Straßenrouten noch nicht speichern.',
    routeHistoryLoading: 'Routen werden geladen...',
    routeHistoryError: 'Routenverlauf konnte nicht geladen werden.',
    routeHistoryExample: 'Sonntagsroute (Beispiel)',
    routeHistoryExampleDescription: 'Kurvige Nebenstraßen',
    routeHistoryExampleNotice: 'Dies ist nur ein Beispiel, keine gespeicherte Route.',
    back: 'Zurück',
    official: 'Offizielle Rennstrecken',
    searchDestinations: 'Rennstrecke oder Ziel suchen',
    noSearchResults: 'Keine Ziele gefunden.',
    clearRoute: 'Löschen',
    holdToCancelRoute: '2 Sekunden gedrückt halten, um die Route abzubrechen oder den Rennstrecken- bzw. Abschnittsmodus zu beenden.',
    rankings: 'Ranglisten',
    anonymousRanking: 'Anonym teilnehmen',
    anonymousRankingHint: 'Deine Zeiten werden ohne Identifikation angezeigt.',
    publicRankingHint: 'Dein Profil ist in den Ranglisten sichtbar.',
    spain: 'Spanien',
    germany: 'Deutschland',
    italy: 'Italien',
    unitedKingdom: 'Vereinigtes Königreich',
    france: 'Frankreich',
    portugal: 'Portugal',
    generate: 'Rennstrecke erzeugen',
    segment: 'Zeitmessabschnitt',
    myProfile: 'Fahrerprofil',
    driverName: 'Fahrername',
    vehicles: 'Fahrzeuge',
    vehicleName: 'Name oder Modell',
    addVehicle: 'Fahrzeug hinzufügen',
    removeVehicle: 'Fahrzeug entfernen',
    removeVehicleConfirm: 'Dieses Fahrzeug aus deinem Profil entfernen?',
    changeVehicleType: 'Fahrzeugtyp ändern',
    noVehicles: 'Du hast noch keine Fahrzeuge hinzugefügt.',
    vehicle: 'Fahrzeug',
    noVehicleSelected: 'Kein Fahrzeug ausgewählt',
    useForRoute: 'Für diese Route verwenden',
    selectedForRoute: 'Für diese Route ausgewählt',
    loadingProfile: 'Profil wird geladen...',
    profileStorageError: 'Fahrerprofil konnte nicht geladen oder gespeichert werden.',
    circuitStart: 'Start der Rennstrecke',
    selectCircuitStart: 'Halte die Karte gedrückt, um den Start zu markieren. Fahre hindurch, um die Aufzeichnung zu starten, und komm zurück, um sie zu beenden. Lass die App geöffnet.',
    waitingForCircuitStart: 'Startpunkt gesetzt. Fahre hindurch, um die Aufzeichnung zu starten. Lass die App geöffnet.',
    recordingCircuit: 'Rennstrecke wird aufgezeichnet. Fahre erneut durch den Startpunkt, um zu beenden. Lass die App geöffnet.',
    circuitHistory: 'Rennstrecken',
    circuitMode: 'Rennstreckenmodus',
    timedSegments: 'Zeitmessabschnitte',
    createTimedSegment: 'Abschnitt erstellen',
    timedSegmentStart: 'Start',
    timedSegmentFinish: 'Ziel',
    selectTimedSegmentStart: 'Halte die Karte gedrückt, um den Abschnittsstart zu markieren.',
    selectTimedSegmentFinish: 'Halte nun die Karte gedrückt, um das Abschnittsziel zu markieren.',
    waitingForTimedSegmentStart: 'Grüner Start und rotes Ziel gesetzt. Die Zeit startet am grünen Start.',
    recordingTimedSegment: 'Zeitmessung läuft. Deine Zeit wird am roten Ziel gespeichert.',
    timedSegmentRanking: 'Anonyme Rangliste',
    timedSegmentRankingLocal: 'Rangliste lokal auf diesem Gerät gespeichert; Fahrernamen werden nicht gespeichert.',
    localPosition: 'Deine beste lokale Platzierung',
    myTime: 'Deine Zeit',
    timedSegmentFinished: 'Abschnitt abgeschlossen. Das Ergebnis wurde gespeichert.',
    startTimedSegmentPrompt: 'Die Route führt durch „{name}“. Möchtest du die Zeit messen? Die Zeit startet automatisch am Startpunkt.',
    startTimedSegmentAction: 'Ja, Zeit messen',
    showPublicCircuits: 'Öffentliche Rennstrecken auf der Karte anzeigen',
    showPublicSegments: 'Öffentliche Zeitmessabschnitte auf der Karte anzeigen',
    timedSegmentRouteStarted: 'Die Zeitmessung ist bereit und startet, wenn du den grünen Startpunkt passierst.',
    publicMapLocalNotice: 'Die öffentliche Sichtbarkeit gilt nur lokal auf diesem Gerät; die Online-Synchronisierung ist nicht eingerichtet.',
    runTimedSegment: 'Diesen Abschnitt fahren',
    noTimedSegments: 'Du hast noch keine Abschnitte erstellt.',
    timedSegmentStorageError: 'Zeitmessabschnitte konnten nicht geladen oder gespeichert werden.',
    appInstructions: 'So benutzt du die App',
    generalInstructionsTitle: 'Erste Schritte',
    generalInstructions: 'Suche in der oberen Leiste nach einem Ziel und drücke die Eingabetaste, um die Route zu sehen. Gib in deinem Profil deinen Namen ein, füge bis zu fünf Fahrzeuge hinzu und tippe auf das Symbol, um zwischen Motorrad und Auto zu wechseln. Wähle den Kreis des Fahrzeugs, das du nutzt; Änderungen werden automatisch gespeichert. Um eine Route abzubrechen oder den Rennstrecken- bzw. Abschnittsmodus zu beenden, halte X 2 Sekunden gedrückt.',
    circuitInstructionsTitle: 'Rennstreckenmodus',
    circuitInstructions: 'Öffne Navigationsmodus / Zeitmessung und tippe auf Neue Rennstrecke aufzeichnen. Halte die Karte gedrückt, um den Start zu markieren. Das Passieren des Starts beginnt die Aufzeichnung; passiere ihn erneut, um die Rennstrecke zu beenden und zu speichern. Zeiten und Rangliste findest du im Zeiten- und Rennstreckenverlauf. Für die Demo tippe auf Simulierte Testrennstrecke, speichere sie und wähle sie im Verlauf aus, um eine Runde zu simulieren.',
    timedSegmentInstructionsTitle: 'Zeitmessabschnitte',
    timedSegmentInstructions: 'Tippe in Navigationsmodus / Zeitmessung auf Abschnitt erstellen. Halte die Karte gedrückt, um den Start (grün) zu markieren, und dann erneut für das Ziel (rot). Die Zeit startet am grünen Start und endet am roten Ziel; du musst den Start nicht erneut passieren. Wenn deine Route durch einen Abschnitt führt, kann die App fragen, ob die Zeit gemessen werden soll. Tippe in Zeitmessabschnitte auf einen gespeicherten Abschnitt, um die lokale Rangliste zu sehen oder ihn erneut zu fahren. In den Details kannst du ihn auch per Link teilen; der Empfänger muss ihn akzeptieren.',
    mapDisplayInstructions: 'Im Hauptmenü kannst du öffentliche Rennstrecken und Abschnitte auf der Karte ein- oder ausblenden. Die Kurvenpräferenz ändert die simulierten Wege neuer Routen. Autobahnen vermeiden ändert den Weg noch nicht: Es ist kein echter Routenberechnungsdienst verbunden. Suchen ohne Treffer werden simuliert.',
    rankingPrivacyInstructions: 'Erlaube den Standortzugriff und lass die App während Aufzeichnung oder Zeitmessung geöffnet. Abschnittszeiten werden nur auf diesem Gerät ohne Fahrernamen gespeichert; das Fahrzeug wird angezeigt. Als öffentlich markierte Rennstrecken bleiben ebenfalls lokal, bis das Online-Teilen eingerichtet ist.',
    runCircuit: 'Diese Rennstrecke fahren',
    noSavedCircuits: 'Du hast noch keine Rennstrecken gespeichert.',
    saveCircuitTitle: 'Rennstrecke speichern',
    circuitName: 'Name der Rennstrecke',
    saveCircuit: 'Rennstrecke speichern',
    cancel: 'Abbrechen',
    circuitHistoryStorageError: 'Rennstreckenverlauf konnte nicht geladen oder gespeichert werden.',
    circuitGpsAccuracyWarning: 'Für die Aufzeichnung dieser Rennstrecke ist ein genaueres GPS-Signal nötig.',
    circuitVisibility: 'Sichtbarkeit der Rennstrecke',
    publicCircuit: 'Öffentlich',
    privateCircuit: 'Privat',
    localPublicNotice: 'Das Teilen zwischen Nutzern erfordert die Einrichtung von Firebase. Vorerst wird die Rennstrecke nur auf diesem Gerät gespeichert.',
    publicCircuitsLocalOnly: 'Öffentliche Rennstrecken auf dieser Karte sind lokal, bis Firebase verbunden ist.',
    circuitRankings: 'Rangliste der Rennstrecke',
    generalRanking: 'Gesamtrangliste',
    personalBestLaps: 'Deine 10 besten Runden',
    noLapRecords: 'Noch keine Runden aufgezeichnet.',
    demoCircuit: 'Simulierte Testrennstrecke',
    demoCircuitHint: 'Erstelle eine Beispielrennstrecke, um Speichern und Rundenzeiten zu testen.',
    simulateLap: 'Runde simulieren (12 s)',
    simulatedLapRunning: 'Simulierte Runde läuft...',
    driver: 'Fahrer',
    usedVehicle: 'Fahrzeug',
    downloadCircuit: 'Auf das Gerät herunterladen',
    circuitDownloaded: 'Diese Rennstrecke ist bereits auf diesem Gerät gespeichert.',
    localCircuit: 'Nur dieses Gerät',
    openCircuit: 'Rennstrecke öffnen',
    bestLap: 'Beste Runde',
    lastLap: 'Letzte Runde',
    currentLap: 'Aktuelle Runde',
    waitingForStartLine: 'Verlasse den Startbereich und passiere ihn erneut, um eine Runde zu starten.',
    currentSegment: 'Aktueller Sektor',
    split: 'Sektor',
    bestSplit: 'Beste',
    motorcycle: 'Motorrad',
    car: 'Auto',
    curves: 'Kurvige Straßen bevorzugen',
    record: 'Neue Rennstrecke aufzeichnen',
    simulate: 'Komplette Runde simulieren',
    publish: 'Für die Community veröffentlichen',
    newSegment: 'Neuen Abschnitt zeichnen',
    tapMap: 'Halte die Karte gedrückt, um Punkt A und dann Punkt B zu setzen.',
    startLine: 'Halte die Karte gedrückt, um die Ziellinie zu setzen.',
    historyTitle: 'Routenverlauf',
    portRoute: 'Route: Port de la Bonaigua',
    montmelo: 'Trackday: Circuit de Barcelona-Catalunya',
    photos: 'Fotos des Tages',
    share: 'Route teilen',
    close: 'Schließen',
    lap: 'Runde',
    reset: 'Zurücksetzen',
    emergency: 'Panne',
    fuel: 'Kraftstoff',
    hazard: 'Gefahr',
    menuButton: 'Menü',
    longRoute: 'Hinweis zur langen Route',
    searchingFuel: 'Tankstelle wird gesucht...',
    recalculate: 'Tankstelle finden',
    dismiss: 'Schließen',
    gasRouteNotice: '⛽ Route zur nächsten Tankstelle umgeleitet',
    gasCriticalNotice: '⚠️ Warnung: Die Tankstelle ist über 50 km entfernt. Umleitung zur vorherigen nahen Tankstelle!',
    audioSettings: 'Audioeinstellungen',
    groupVolume: 'Gruppenlautstärke',
    voiceChannel: 'Sprachkanal',
    groupChannel: 'Gruppe',
    ridingChannel: 'Unterwegs',
    avoidHighways: 'Autobahnen vermeiden ⛔🛣️',
    muteMicrophone: 'Mikrofon stummschalten',
    unmuteMicrophone: 'Mikrofon aktivieren',
    gpsError: 'Dein Standort konnte nicht ermittelt werden.',
    sectionRadar: 'Abschnittskontrolle',
    sectionAverageSpeed: 'Schnitt',
    sectionSpeedLimit: 'Limit',
    sectionRemaining: 'Noch',
    sectionOverLimit: 'Langsamer: Schnitt über dem Limit',
    localOnly: 'Die Rennstrecke wurde nur für diese Sitzung gespeichert.',
    noTrack: 'Zeichne zuerst eine Rennstrecke auf und simuliere eine Runde.',
    private: 'Privat',
  },
};

const officialCircuitCountries = [
  {
    country: 'spain',
    circuits: [
      { name: 'Circuit de Barcelona-Catalunya 🇪🇸', latitude: 41.570, longitude: 2.261 },
      { name: 'MotorLand Aragón 🇪🇸', latitude: 41.078, longitude: -0.202 },
      { name: 'Circuit de Calafat 🇪🇸', latitude: 40.934, longitude: 0.841 },
      { name: 'Parcmotor Castellolí 🇪🇸', latitude: 41.597, longitude: 1.674 },
      { name: 'Circuito del Jarama 🇪🇸', latitude: 40.617, longitude: -3.585 },
      { name: 'Circuit d’Alcarràs 🇪🇸', latitude: 41.602, longitude: 0.455 },
    ],
  },
  {
    country: 'germany',
    circuits: [{ name: 'Nürburgring Nordschleife 🇩🇪', latitude: 50.334, longitude: 6.942 }],
  },
  {
    country: 'italy',
    circuits: [{ name: 'Autodromo Nazionale Monza 🇮🇹', latitude: 45.618, longitude: 9.281 }],
  },
  {
    country: 'unitedKingdom',
    circuits: [{ name: 'Silverstone Circuit 🇬🇧', latitude: 52.078, longitude: -1.016 }],
  },
  {
    country: 'france',
    circuits: [{ name: 'Circuit de la Sarthe (Le Mans) 🇫🇷', latitude: 47.938, longitude: 0.222 }],
  },
  {
    country: 'portugal',
    circuits: [{ name: 'Autódromo Internacional do Algarve 🇵🇹', latitude: 37.231, longitude: -8.628 }],
  },
];

const initialLocation = { latitude: 41.385, longitude: 2.173 };

function buildSimulatedRoadLeg(origin, destination, useCurves) {
  const meanLatitude = ((origin.latitude + destination.latitude) / 2) * (Math.PI / 180);
  const longitudeScale = Math.max(Math.abs(Math.cos(meanLatitude)), 0.01);
  const deltaX = (destination.longitude - origin.longitude) * longitudeScale;
  const deltaY = destination.latitude - origin.latitude;
  const distance = Math.hypot(deltaX, deltaY);

  if (distance === 0) return [origin, destination];

  return Array.from({ length: 11 }, (_, index) => {
    const progress = index / 10;
    const curve =
      distance *
      (useCurves ? 0.13 : 0.004) *
      Math.sin(progress * Math.PI) *
      Math.sin(progress * Math.PI * 3);

    return {
      latitude: origin.latitude + deltaY * progress + (deltaX / distance) * curve,
      longitude:
        origin.longitude + (deltaX * progress - (deltaY / distance) * curve) / longitudeScale,
    };
  });
}

// Dades d'exemple amb coordenades fictícies: substitueix-les per radars reals verificats.
const SECTION_RADARS = [
  {
    id: 'tram_c17_nord',
    limit: 100,
    road: 'C-17',
    start: { latitude: 41.6521, longitude: 2.2543 },
    end: { latitude: 41.6894, longitude: 2.2612 },
  },
];
const SECTION_RADAR_TRIGGER_KM = 0.08;
const SECTION_RADAR_MAX_DURATION_MS = 30 * 60 * 1000;

function getDistanceKm(origin, destination) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(destination.latitude - origin.latitude);
  const longitudeDifference = radians(destination.longitude - origin.longitude);
  const originLatitude = radians(origin.latitude);
  const destinationLatitude = radians(destination.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function createFuelStop(origin, destination) {
  const distanceKm = getDistanceKm(origin, destination);
  if (distanceKm === 0) return origin;

  const progress = (distanceKm - Math.min(3, distanceKm / 2)) / distanceKm;
  return {
    latitude: origin.latitude + (destination.latitude - origin.latitude) * progress,
    longitude: origin.longitude + (destination.longitude - origin.longitude) * progress,
  };
}

function createFuelStopAtDistance(origin, destination, distanceKm) {
  const totalDistanceKm = getDistanceKm(origin, destination);
  if (totalDistanceKm === 0) return origin;

  const progress = Math.min(distanceKm, totalDistanceKm) / totalDistanceKm;
  return {
    latitude: origin.latitude + (destination.latitude - origin.latitude) * progress,
    longitude: origin.longitude + (destination.longitude - origin.longitude) * progress,
  };
}

function formatTime(milliseconds) {
  const safeTime = Math.max(0, milliseconds);
  const minutes = Math.floor(safeTime / 60000);
  const seconds = Math.floor((safeTime % 60000) / 1000);
  const centiseconds = Math.floor((safeTime % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
}

function isValidCoordinate(point) {
  return (
    Number.isFinite(point?.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point?.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}

function createTimedSegmentShareUrl(segment) {
  const data = JSON.stringify({
    v: 1,
    n: segment.name,
    a: [segment.startPoint.latitude, segment.startPoint.longitude],
    b: [segment.endPoint.latitude, segment.endPoint.longitude],
  });
  return Linking.createURL(SHARED_SEGMENT_LINK_PATH, {
    scheme: APP_LINK_SCHEME,
    queryParams: { data },
  });
}

// Returns null for unrelated links and { invalid: true } for malformed segment links.
function parseSharedTimedSegmentUrl(url) {
  let parsed;
  try {
    parsed = Linking.parse(url);
  } catch {
    return null;
  }
  if (parsed.hostname !== SHARED_SEGMENT_LINK_PATH && parsed.path !== SHARED_SEGMENT_LINK_PATH) {
    return null;
  }
  try {
    const shared = JSON.parse(String(parsed.queryParams?.data));
    const name = typeof shared?.n === 'string' ? shared.n.trim() : '';
    const startPoint = { latitude: shared?.a?.[0], longitude: shared?.a?.[1] };
    const endPoint = { latitude: shared?.b?.[0], longitude: shared?.b?.[1] };
    const distanceKm = getDistanceKm(startPoint, endPoint);
    if (
      shared.v !== 1 ||
      !name ||
      name.length > 60 ||
      !isValidCoordinate(startPoint) ||
      !isValidCoordinate(endPoint) ||
      distanceKm < 0.02 ||
      distanceKm > 500
    ) {
      return { invalid: true };
    }
    return { name, startPoint, endPoint, distanceKm };
  } catch {
    return { invalid: true };
  }
}

function createTimedSegmentId(existingIds) {
  return Math.max(Date.now(), ...existingIds);
}

function getClosestPathProgress(point, path) {
  const meanLatitude = (point.latitude * Math.PI) / 180;
  const metersPerLongitudeDegree = 111320 * Math.max(Math.cos(meanLatitude), 0.01);
  const metersPerLatitudeDegree = 110540;
  let totalDistance = 0;
  const distances = path.slice(1).map((coordinate, index) => {
    const previous = path[index];
    const deltaX = (coordinate.longitude - previous.longitude) * metersPerLongitudeDegree;
    const deltaY = (coordinate.latitude - previous.latitude) * metersPerLatitudeDegree;
    const length = Math.hypot(deltaX, deltaY);
    totalDistance += length;
    return length;
  });
  if (totalDistance === 0) return null;

  let traversedDistance = 0;
  let closestDistance = Infinity;
  let closestProgress = null;
  path.slice(1).forEach((coordinate, index) => {
    const previous = path[index];
    const startX = (previous.longitude - point.longitude) * metersPerLongitudeDegree;
    const startY = (previous.latitude - point.latitude) * metersPerLatitudeDegree;
    const deltaX = (coordinate.longitude - previous.longitude) * metersPerLongitudeDegree;
    const deltaY = (coordinate.latitude - previous.latitude) * metersPerLatitudeDegree;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    const fraction = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, -(startX * deltaX + startY * deltaY) / lengthSquared));
    const distance = Math.hypot(startX + fraction * deltaX, startY + fraction * deltaY);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestProgress = (traversedDistance + distances[index] * fraction) / totalDistance;
    }
    traversedDistance += distances[index];
  });

  return { distanceMeters: closestDistance, progress: closestProgress };
}

function normalizeSearchText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function App() {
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

  const [menuVisible, setMenuVisible] = useState(false);
  const [subSeccio, setSubSeccio] = useState('principal');
  const [groupCode, setGroupCode] = useState('');
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [routeHistoryStatus, setRouteHistoryStatus] = useState('loading');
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
  const [compartirObert, setCompartirObert] = useState(false);
  const [profileExpanded, setProfileExpanded] = useState(false);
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
  const [radarsSyncEstat, setRadarsSyncEstat] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const sectionRadarRef = useRef(null);
  const [destination, setDestination] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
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
  const [micMuted, setMicMuted] = useState(false);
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
    if (!menuVisible || subSeccio !== 'rutes') return;
    let active = true;

    const loadRouteHistory = async () => {
      try {
        const storedHistory = await AsyncStorage.getItem(ROUTES_HISTORY_STORAGE_KEY);
        const routes = storedHistory === null ? [] : JSON.parse(storedHistory);
        if (!Array.isArray(routes)) throw new Error('Invalid saved route history.');
        const ids = new Set();
        for (const route of routes) {
          if (
            !route ||
            !['string', 'number'].includes(typeof route.id) ||
            (typeof route.id === 'number' && !Number.isFinite(route.id)) ||
            String(route.id).trim() === '' ||
            ids.has(String(route.id)) ||
            typeof route.name !== 'string' ||
            !route.name.trim() ||
            !Number.isFinite(route.latitude) ||
            Math.abs(route.latitude) > 90 ||
            !Number.isFinite(route.longitude) ||
            Math.abs(route.longitude) > 180 ||
            (route.description !== undefined && typeof route.description !== 'string')
          ) {
            throw new Error('Invalid saved route.');
          }
          ids.add(String(route.id));
        }
        if (active) {
          setSavedRoutes(routes);
          setRouteHistoryStatus('ready');
        }
      } catch (error) {
        if (active) {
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
        const storedProfile = await AsyncStorage.getItem(DRIVER_PROFILE_STORAGE_KEY);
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
        const storedHistory = await AsyncStorage.getItem(CIRCUIT_HISTORY_STORAGE_KEY);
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
        const storedSegments = await AsyncStorage.getItem(TIMED_SEGMENTS_STORAGE_KEY);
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

  useEffect(() => {
    if (!linkingUrl || !timedSegmentsReady || handledSharedLinkRef.current === linkingUrl) return;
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
          onSyncError: (error) => {
            console.error('⚠️ Radar sync error:', error.message);
            setRadarsSyncEstat('error');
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
            setLocation(updatedLocation);
            setUserLocation(updatedLocation);
            const speedMs = position.coords.speed;
            setSpeedKmh(typeof speedMs === 'number' && speedMs > 0 ? Math.round(speedMs * 3.6) : 0);
            handleSectionRadarUpdate(updatedLocation);
            handleCircuitLocationUpdate(updatedLocation, position.coords.accuracy);
            handleTimedSegmentLocationUpdate(updatedLocation, position.coords.accuracy);
          },
          (reason) => {
            if (active) Alert.alert(t.gpsError, reason);
          },
        );
        if (!active) locationSubscription.remove();
      } catch (error) {
        if (active) {
          Alert.alert(t.gpsError, error instanceof Error ? error.message : String(error));
        }
      }
    })();

    return () => {
      active = false;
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

  const handleLongPress = (event) => {
    const coordinates = event.nativeEvent.coordinate;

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

    const route = buildSimulatedRoadLeg(location, coordinates, modeCorbes);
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

  const handleSelectCircuit = (circuit) => {
    const coordinates = { latitude: circuit.latitude, longitude: circuit.longitude };
    setMenuVisible(false);
    searchInputRef.current?.blur();
    setSearchQuery('');
    setMapMode('route');
    const route = buildSimulatedRoadLeg(location, coordinates, modeCorbes);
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

  const handleSearchSubmit = () => {
    const query = searchQuery.trim();
    if (!query) return;

    if (searchResults.length > 0) {
      handleSelectCircuit(searchResults[0]);
      return;
    }

    const queryHash = Array.from(normalizedSearch).reduce(
      (hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0,
      7,
    );
    const bearing = ((queryHash % 360) * Math.PI) / 180;
    const distanceKm = 5 + (queryHash % 56);
    const latitudeRadians = (location.latitude * Math.PI) / 180;
    const coordinates = {
      latitude: location.latitude + (distanceKm * Math.cos(bearing)) / 111,
      longitude:
        location.longitude +
        (distanceKm * Math.sin(bearing)) / (111 * Math.max(Math.abs(Math.cos(latitudeRadians)), 0.1)),
    };

    setMapMode('route');
    const route = buildSimulatedRoadLeg(location, coordinates, modeCorbes);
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

  const handleShareRoute = () => {
    Alert.alert(t.groupRoutes, t.groupRoutesUnavailable);
  };

  const handleJoinRouteGroup = () => {
    if (!groupCode.trim()) {
      Alert.alert(t.joinRouteGroup, t.groupCodeRequired);
      return;
    }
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
    if (hub && typeof hub === 'object' && hub.route) handleSelectCircuit(hub.route);
  };

  const handleSelectSavedRoute = (route) => {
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

  const handleFuelStop = () => {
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
    setRouteCoordinates([
      ...buildSimulatedRoadLeg(location, stop, modeCorbes),
      ...buildSimulatedRoadLeg(stop, destination, modeCorbes).slice(1),
    ]);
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
            </View>
          ))
        )}
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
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
            <Ionicons name="settings-sharp" size={24} color="#FF6600" />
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

      <MapView
        ref={mapRef}
        style={styles.map}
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
                strokeColor="rgba(255,133,51,0.8)"
                strokeWidth={4}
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
        <View style={styles.bannerRadarTram} pointerEvents="none">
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

      <View pointerEvents="none" style={styles.speedBadge}>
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

      <View style={styles.bottomToolBar}>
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
          onPress={() => {
            setDangerMarkers((current) => [
              ...current,
              { latitude: location.latitude + 0.002, longitude: location.longitude + 0.002 },
            ]);
            playShortSafetyAlert(t.hazard);
          }}
        >
          <Ionicons name="warning-outline" size={23} color="#ffcc00" />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={micMuted ? t.unmuteMicrophone : t.muteMicrophone}
          style={[styles.toolBtnRect, micMuted ? styles.micMutedBtn : styles.micEnabledBtn]}
          onPress={() => setMicMuted((muted) => !muted)}
          onLongPress={() => setAudioSettingsVisible(true)}
          delayLongPress={350}
        >
          <Ionicons name={micMuted ? 'mic-off' : 'mic'} size={22} color="#fff" />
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
        transparent={true}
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
                  onPress={() => setSubSeccio(subSeccio === 'historialCircuits' ? 'circuits' : 'principal')}
                  style={{ paddingRight: 10 }}
                >
                  <Ionicons name="arrow-back" size={24} color="#FF6600" />
                </TouchableOpacity>
              )}
              <Text style={styles.menuTitle}>
                {subSeccio === 'principal'
                  ? t.menu
                  : subSeccio === 'perfil'
                    ? t.myProfile
                    : subSeccio === 'circuits'
                      ? t.timerModes
                      : subSeccio === 'historialCircuits'
                        ? t.circuitTimeHistory
                        : subSeccio === 'compartir'
                          ? t.groupRoutes
                          : subSeccio === 'mural'
                            ? 'Mural Social 🏍️'
                            : t.myRoutes}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.close}
                onPress={() => setMenuVisible(false)}
              >
                <Ionicons name="close" size={28} color="#FF6600" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.menuOptionsList}
              keyboardShouldPersistTaps="handled"
            >
              {subSeccio === 'principal' ? (
                <View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('perfil')}
                  >
                    <Ionicons name="person-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.myProfile}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionAccent}
                    onPress={() => setSubSeccio('circuits')}
                  >
                    <Text style={styles.menuOptionAccentText}>🏁 {t.timerModes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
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
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('compartir')}
                  >
                    <Ionicons name="people-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>{t.groupRoutes}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.menuOptionItem}
                    onPress={() => setSubSeccio('mural')}
                  >
                    <Ionicons name="megaphone-outline" size={22} color="#FF6600" style={styles.optionIcon} />
                    <Text style={styles.menuOptionText}>Mural Social 🏍️</Text>
                  </TouchableOpacity>
                  <View style={styles.menuOptionItemSwitch}>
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
                  <View style={styles.menuOptionItemSwitch}>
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
                  <View style={styles.menuOptionItemSwitch}>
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
                  <View style={styles.menuOptionItemSwitch}>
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
                  <View style={styles.menuOptionItemSwitch}>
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
                      <TouchableOpacity
                        key={String(route.id)}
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
              ) : subSeccio === 'mural' ? (
                <ModulSocialRoadCrew />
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

            <View style={styles.menuFooter}>
              <Text style={styles.footerText}>GPS Motard v2026.1</Text>
            </View>
          </View>
        </View>
      </Modal>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  circuitScreen: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: '#080a0c',
  },
  circuitTimingScroll: { flex: 1 },
  circuitDetailContent: { flexGrow: 1, justifyContent: 'center', gap: 12, paddingBottom: 20 },
  circuitScreenHeader: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  circuitBackButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#22272b',
    borderWidth: 1,
    borderColor: '#3a4045',
  },
  circuitScreenTitleWrap: { flex: 1 },
  circuitScreenTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  circuitScreenSubtitle: { color: '#9da5ad', fontSize: 12, marginTop: 3 },
  circuitTimingContent: { flex: 1, justifyContent: 'center', gap: 10 },
  circuitStartNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 11,
    borderRadius: 10,
    backgroundColor: '#282017',
    borderWidth: 1,
    borderColor: '#6f492d',
  },
  circuitStartNoticeText: { flex: 1, color: '#f2c49b', fontSize: 12, lineHeight: 17 },
  lapTimeCard: {
    minHeight: 83,
    paddingHorizontal: 16,
    paddingVertical: 11,
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#161a1e',
    borderWidth: 1,
    borderColor: '#2b3136',
  },
  currentLapCard: { borderColor: '#a44d1d', backgroundColor: '#211711' },
  lapTimeLabel: { color: '#aab2b8', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  bestLapTime: {
    color: '#ffc36b',
    fontSize: 34,
    fontVariant: ['tabular-nums'],
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 2,
  },
  lastLapTime: {
    color: '#fff',
    fontSize: 30,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },
  currentLapTime: {
    color: '#ff8533',
    fontSize: 34,
    fontVariant: ['tabular-nums'],
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 2,
  },
  circuitSplitsPanel: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#161a1e',
    borderWidth: 1,
    borderColor: '#2b3136',
  },
  simulateLapButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
    borderRadius: 9,
    backgroundColor: '#cb5a1d',
  },
  simulateLapButtonRunning: { backgroundColor: '#6f4a35', opacity: 0.8 },
  circuitSplitsTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold', marginBottom: 8 },
  circuitSplitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
  },
  circuitSplitHeaderSpacer: { flex: 1 },
  circuitSplitHeaderCurrent: {
    width: 100,
    color: '#7d858b',
    fontSize: 10,
    textAlign: 'right',
  },
  circuitSplitHeaderBest: {
    width: 88,
    color: '#7d858b',
    fontSize: 10,
    textAlign: 'right',
    marginLeft: 10,
  },
  circuitSplitRow: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#292f34',
  },
  circuitSplitLabel: { flex: 1, color: '#aab2b8', fontSize: 12 },
  circuitSplitTime: {
    width: 100,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    fontWeight: 'bold',
    textAlign: 'right',
  },
  circuitSplitBest: {
    width: 88,
    color: '#7d858b',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
    marginLeft: 10,
  },
  map: { flex: 1 },
  emergencyOverlay: { ...StyleSheet.absoluteFill, zIndex: 2 },
  topControlsContainer: {
    position: 'absolute',
    left: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 999,
  },
  searchWrapper: { flex: 1, marginRight: 10 },
  searchInput: {
    backgroundColor: '#1e1e1e',
    color: '#ffffff',
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#333',
    fontSize: 16,
  },
  searchResults: {
    position: 'absolute',
    top: 148,
    left: 15,
    right: 75,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(20,20,20,0.97)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#444',
    zIndex: 7,
  },
  searchResultItem: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  searchResultCountry: { color: '#ff8533', fontSize: 11 },
  noSearchResults: { color: '#bbb', fontSize: 12, paddingVertical: 12 },
  guideBar: {
    position: 'absolute',
    top: 95,
    left: 15,
    right: 72,
    zIndex: 4,
    backgroundColor: '#ff6600',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  guideText: { color: '#fff', fontWeight: 'bold', fontSize: 12, textAlign: 'center' },
  settingsButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1e1e1e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    elevation: 5,
    zIndex: 1000,
  },
  micTopButton: {
    position: 'absolute',
    top: 95,
    right: 15,
    width: 45,
    height: 45,
    backgroundColor: 'rgba(20,20,20,0.92)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 6,
    borderWidth: 1,
    borderColor: '#444',
  },
  micEnabledBtn: { backgroundColor: '#00aa55', borderColor: '#fff' },
  micMutedBtn: { backgroundColor: '#a94b4b', borderColor: '#e5aaaa' },
  cancelDestinationButton: {
    position: 'absolute',
    left: '87.5%',
    bottom: 160,
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(20,20,20,0.92)',
    borderWidth: 1,
    borderColor: '#444',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 6,
    transform: [{ translateX: -35 }],
  },
  bottomToolBar: {
    position: 'absolute',
    bottom: 55,
    left: 12,
    right: 12,
    flexDirection: 'row',
    zIndex: 5,
  },
  toolBtnRect: {
    flex: 1,
    marginHorizontal: 3,
    height: 52,
    backgroundColor: 'rgba(20,20,20,0.94)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    elevation: 5,
  },
  sectionRadarPanel: {
    position: 'absolute',
    left: 20,
    bottom: 240,
    maxWidth: 260,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(18,18,18,0.88)',
    borderWidth: 1,
    borderColor: '#FF6600',
    zIndex: 5,
  },
  sectionRadarPanelAlert: { borderColor: '#ff3b30', backgroundColor: 'rgba(60,10,10,0.92)' },
  sectionRadarTitle: { color: '#FF6600', fontSize: 12, fontWeight: 'bold', marginBottom: 2 },
  sectionRadarText: { color: '#fff', fontSize: 13 },
  sectionRadarWarning: { color: '#ff6b60', fontSize: 13, fontWeight: 'bold', marginTop: 4 },
  speedBadge: {
    position: 'absolute',
    left: 20,
    bottom: 160,
    minWidth: 90,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18,18,18,0.85)',
    borderWidth: 1,
    borderColor: '#FF6600',
    zIndex: 5,
  },
  speedValue: { color: '#FFFFFF', fontSize: 32, fontWeight: 'bold', fontFamily: 'monospace' },
  speedUnit: { color: '#FF6600', fontSize: 12, fontWeight: '600', marginTop: -2 },
  telemetryPanel: {
    position: 'absolute',
    top: 75,
    left: 15,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(15,15,15,0.92)',
    zIndex: 4,
    minWidth: 150,
  },
  timedSegmentTimerPanel: {
    position: 'absolute',
    top: 154,
    left: 15,
    right: 15,
    padding: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(15,15,15,0.92)',
    borderWidth: 1,
    borderColor: '#555',
    zIndex: 4,
  },
  telemetryLabel: { color: '#bbb', fontSize: 11, textAlign: 'center', marginBottom: 3 },
  timerText: { color: '#fff', fontSize: 25, fontWeight: 'bold', textAlign: 'center' },
  sectorText: { color: '#ddd', fontSize: 11, marginTop: 3 },
  timerActions: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 6 },
  timerButton: { backgroundColor: '#444', borderRadius: 6, paddingVertical: 6, paddingHorizontal: 10 },
  stormBanner: {
    position: 'absolute',
    bottom: 222,
    left: 15,
    right: 15,
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#a34200',
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  stormText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  stormButton: { backgroundColor: '#d95800', padding: 7, borderRadius: 6 },
  dismissButton: { backgroundColor: '#444' },
  gasBannerFix: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 116,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: 'rgba(20,20,20,0.94)',
    borderWidth: 1,
    borderColor: '#80501f',
    zIndex: 5,
  },
  gasBannerFixText: { color: '#ffd08a', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  gasCriticalBanner: {
    position: 'absolute',
    top: '42%',
    left: 20,
    right: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(145,32,20,0.97)',
    borderWidth: 1,
    borderColor: '#ff7b55',
    zIndex: 9,
  },
  gasCriticalText: { color: '#fff', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  resolvedBanner: {
    position: 'absolute',
    bottom: 168,
    left: 30,
    right: 30,
    backgroundColor: '#168a3b',
    height: 45,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  resolvedText: { color: '#fff', fontWeight: 'bold' },
  audioModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  audioSettingsCard: {
    width: '100%',
    maxWidth: 340,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: '#191919',
  },
  circuitSaveCard: {
    width: '100%',
    maxWidth: 380,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#444',
    backgroundColor: '#191919',
  },
  circuitDistanceText: { color: '#aaa', fontSize: 13, marginTop: 8, marginBottom: 14 },
  circuitSaveActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  visibilityLabel: { color: '#eee', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  visibilitySelector: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  visibilityOption: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
    backgroundColor: '#303030',
    borderWidth: 1,
    borderColor: '#454545',
  },
  visibilityOptionSelected: { backgroundColor: '#454545', borderColor: '#aaa' },
  visibilityPublicSelected: { backgroundColor: '#135c42', borderColor: '#36be89' },
  publicLocalNotice: { color: '#f0c27b', fontSize: 11, lineHeight: 16, marginBottom: 8 },
  circuitCancelButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#333',
  },
  circuitConfirmButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#e86721',
  },
  circuitConfirmButtonDisabled: { opacity: 0.45 },
  audioSettingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  audioSettingsTitle: { color: '#ff8533', fontSize: 16, fontWeight: 'bold' },
  audioCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioSettingLabel: { color: '#eee', fontSize: 13, fontWeight: '600', marginTop: 10 },
  volumeControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginTop: 8,
  },
  volumeButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#333',
  },
  volumeValue: { minWidth: 48, color: '#fff', fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  channelOptions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  channelButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#333',
  },
  channelButtonSelected: { backgroundColor: '#168a3b' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  menuContainer: {
    backgroundColor: '#121212',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: '#262626',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 12,
  },
  menuCard: {
    backgroundColor: '#141414',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
    flex: 1,
    marginTop: 35,
    marginBottom: 15,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderColor: '#262626',
  },
  menuTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    flex: 1,
  },
  menuContentContainer: { flexGrow: 1, paddingBottom: 8 },
  menuOptionsList: { marginVertical: 15 },
  menuOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1c1c1c',
    paddingVertical: 16,
    paddingHorizontal: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d2d',
  },
  menuOptionAccent: {
    backgroundColor: '#1E1E1E',
    paddingVertical: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6600',
  },
  menuOptionAccentText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    paddingLeft: 12,
  },
  optionIcon: { marginRight: 15 },
  menuOptionItemSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1c1c1c',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2d2d2d',
  },
  menuSwitchLabel: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  bannerTempesta: {
    position: 'absolute',
    top: 160,
    left: 15,
    right: 15,
    backgroundColor: '#121212',
    borderRadius: 16,
    padding: 15,
    borderWidth: 2,
    borderColor: '#FF6600',
    zIndex: 998,
    elevation: 6,
  },
  bannerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  bannerTitle: {
    color: '#FF6600',
    fontWeight: 'bold',
    fontSize: 14,
    marginLeft: 8,
    letterSpacing: 1,
  },
  bannerSubtitle: { color: '#ffffff', fontSize: 14, marginBottom: 12, lineHeight: 20 },
  bannerActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  bannerButton: {
    flex: 1,
    backgroundColor: '#1c1c1c',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  bannerButtonHighlight: {
    borderColor: '#FF6600',
    backgroundColor: 'rgba(255, 102, 0, 0.1)',
  },
  bannerButtonText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' },
  menuOptionText: { color: '#ffffff', fontSize: 16, fontWeight: '500', flexShrink: 1 },
  formLabel: {
    color: '#FF6600',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  formInput: {
    backgroundColor: '#1c1c1c',
    color: '#ffffff',
    height: 48,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 10,
    fontSize: 15,
  },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  vehicleTypeButton: {
    width: 48,
    height: 48,
    backgroundColor: '#1c1c1c',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#333',
  },
  vehicleSelectBtn: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  menuFooter: {
    alignItems: 'center',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderColor: '#262626',
  },
  footerText: { color: '#666666', fontSize: 12 },
  instructionsCard: {
    marginTop: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#1c1c1c',
    borderWidth: 1,
    borderColor: '#383838',
  },
  instructionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 10,
  },
  instructionsTitle: { color: '#ff8533', fontSize: 15, fontWeight: 'bold' },
  instructionsSectionTitle: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 3,
  },
  instructionsText: { color: '#c4c8cb', fontSize: 11, lineHeight: 16 },
  instructionsPrivacyText: {
    color: '#91989e',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 10,
  },
  menuSection: { backgroundColor: '#1c1c1c', padding: 10, borderRadius: 8, marginBottom: 10 },
  sectionLabel: { color: '#fff', fontSize: 13, fontWeight: 'bold', marginBottom: 6 },
  shareAccordionButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#383838',
  },
  shareAccordionText: { flex: 1, color: '#eee', fontSize: 13, fontWeight: '600' },
  profileAccordionButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#383838',
  },
  profileAccordionTitle: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  profileContent: { marginTop: 12 },
  profileLoadingText: { color: '#ffb478', fontSize: 12, marginBottom: 10 },
  vehicleSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  vehicleCount: { color: '#aaa', fontSize: 12, marginBottom: 6 },
  emptyVehiclesText: { color: '#aaa', fontSize: 12, paddingVertical: 8 },
  vehicleCard: {
    marginTop: 8,
    padding: 9,
    borderRadius: 8,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#383838',
  },
  vehicleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  vehicleCardTitle: { color: '#eee', fontSize: 12, fontWeight: '600' },
  selectVehicleButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 8,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#4a4a4a',
  },
  selectedVehicleButton: { borderColor: '#ff8533', backgroundColor: 'rgba(255,133,51,0.12)' },
  selectVehicleText: { color: '#eee', fontSize: 12, fontWeight: '600' },
  addVehicleButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#555',
    backgroundColor: '#202020',
  },
  addVehicleText: { color: '#ff8533', fontSize: 13, fontWeight: '600' },
  whatsAppButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: '#168a3b',
  },
  whatsAppButtonText: { color: '#fff', fontSize: 13, fontWeight: 'bold', textAlign: 'center' },
  qrCard: {
    width: 216,
    height: 236,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#111',
  },
  qrGraphic: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#161616',
    backgroundColor: '#fff',
  },
  qrCaption: { color: '#161616', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  menuInput: {
    backgroundColor: '#2d2d2d',
    color: '#fff',
    padding: 9,
    borderRadius: 6,
    fontSize: 13,
    marginBottom: 8,
  },
  rowJustify: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#292929',
  },
  rowText: { color: '#eee', fontSize: 12, flexShrink: 1 },
  tabRow: { flexDirection: 'row', backgroundColor: '#222', padding: 3, borderRadius: 8, marginBottom: 8 },
  tabBtn: { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 6 },
  tabText: { color: '#fff', fontSize: 11, marginTop: 2 },
  tabActive: { backgroundColor: '#ff6600' },
  menuMasterButtons: { gap: 10, marginTop: 4 },
  menuMasterButton: {
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#eee',
    backgroundColor: '#202020',
  },
  menuMasterButtonAccent: { borderColor: '#ff6600' },
  menuMasterButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  demoCircuitButton: {
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#5588aa',
    backgroundColor: '#18232b',
  },
  demoCircuitHint: {
    color: '#aab8c2',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 3,
  },
  circuitHistorySection: {
    marginTop: 14,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#1c1c1c',
  },
  circuitHistoryContent: { marginTop: 10 },
  circuitHistoryTitle: { color: '#fff', fontSize: 14, fontWeight: 'bold', marginBottom: 8 },
  savedCircuitButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    marginTop: 7,
    borderRadius: 8,
    backgroundColor: '#242424',
    borderWidth: 1,
    borderColor: '#383838',
  },
  savedCircuitDetails: { flex: 1 },
  savedCircuitName: { color: '#fff', fontSize: 13, fontWeight: '600' },
  savedCircuitMeta: { color: '#aaa', fontSize: 11, marginTop: 3 },
  rankPrivacyNotice: { color: '#898f95', fontSize: 10, marginBottom: 5 },
  localPositionText: {
    color: '#39d98a',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 8,
  },
  localTimeLabel: { color: '#39d98a', fontSize: 10, marginTop: 2 },
  rankRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#292f34',
  },
  rankPosition: { width: 24, color: '#ffb478', fontSize: 13, fontWeight: 'bold' },
  rankDriverDetails: { flex: 1 },
  rankDriverName: { color: '#fff', fontSize: 12, fontWeight: '600' },
  rankVehicleName: { color: '#939ba2', fontSize: 10, marginTop: 2 },
  rankLapTime: { color: '#eee', fontSize: 13, fontVariant: ['tabular-nums'], fontWeight: 'bold' },
  actionText: { color: '#fff', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  bannerRadarTram: {
    position: 'absolute',
    top: 170,
    left: 20,
    right: 20,
    backgroundColor: '#121212',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FF6600',
    zIndex: 999,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  radarTramBannerHeader: {
    backgroundColor: '#1E1E1E',
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D2D',
  },
  txtAlerta: {
    color: '#FF6600',
    fontWeight: 'bold',
    fontSize: 12,
    flex: 1,
  },
  txtLimit: {
    color: '#FFFFFF',
    backgroundColor: '#FF3333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  radarTramBannerBody: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 12,
  },
  columnaDada: {
    flex: 1,
    alignItems: 'center',
  },
  txtEtiqueta: {
    color: '#888888',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  txtValor: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },
});
