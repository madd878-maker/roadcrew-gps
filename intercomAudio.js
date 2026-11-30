import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

export function intercomNativeAvailable() {
  return Platform.OS !== 'web' && !!NativeModules.WebRTCModule && !!NativeModules.InCallManager;
}

export async function createIntercomAudio(onError, onAudioRouteChange = () => {}, onRouteError = onError) {
  if (!intercomNativeAvailable()) throw new Error('Development Build required');
  if (Platform.OS === 'android' && Number(Platform.Version) >= 31) {
    const permission = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
    if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
      onError(new Error('Bluetooth permission denied; headset routing may not work'));
    }
  }
  const rtc = require('react-native-webrtc');
  const callManager = require('react-native-incall-manager').default;
  let routeSubscription;
  let closed = false;
  const updateRoute = (status) => {
    if (closed) return;
    if (!status || typeof status.availableAudioDeviceList !== 'string' || typeof status.selectedAudioDevice !== 'string') {
      throw new Error('Invalid audio route status');
    }
    const devices = JSON.parse(status.availableAudioDeviceList);
    if (!Array.isArray(devices)) throw new Error('Invalid audio device list');
    const hasHandsFree = devices.includes('BLUETOOTH') || devices.includes('WIRED_HEADSET');
    const route = { bluetoothAvailable: hasHandsFree, selected: status.selectedAudioDevice === 'WIRED_HEADSET' ? 'BLUETOOTH' : status.selectedAudioDevice, devices };
    onAudioRouteChange(route);
    return route;
  };
  const stream = await rtc.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  const tracks = stream.getAudioTracks();
  if (!tracks.length) {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error('No microphone track');
  }
  tracks.forEach((track) => { track.enabled = false; });
  try {
    if (Platform.OS === 'android') {
      routeSubscription = DeviceEventEmitter.addListener('onAudioDeviceChanged', (status) => {
        try { updateRoute(status); } catch (error) { onRouteError(error); }
      });
    }
    callManager.start({ media: 'audio' });
  } catch (error) {
    routeSubscription?.remove();
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
  const peers = new Map();
  let room;
  let members = {};

  const removePeer = (id) => {
    const peer = peers.get(id);
    if (peer) peer.connection.close();
    peers.delete(id);
  };
  const createPeer = (id) => {
    if (peers.has(id)) return peers.get(id);
    const connection = new rtc.RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const peer = { connection, pending: [], queue: Promise.resolve() };
    peers.set(id, peer);
    tracks.forEach((track) => connection.addTrack(track, stream));
    connection.addEventListener('icecandidate', (event) => {
      if (event.candidate && !closed) room.send(id, 'ice', event.candidate.toJSON()).catch(onError);
    });
    connection.addEventListener('connectionstatechange', () => {
      if (connection.connectionState === 'failed') onError(new Error('Voice connection failed; this network may require TURN'));
    });
    return peer;
  };
  const enqueue = (peer, action) => {
    const next = peer.queue.then(action);
    peer.queue = next.catch((error) => { if (!closed) onError(error); });
    return next;
  };
  const reconcile = () => {
    if (!room || closed) return;
    for (const id of peers.keys()) if (!members[id]?.live) removePeer(id);
    Object.entries(members).forEach(([id, member]) => {
      if (id === room.sessionId || !member.live || peers.has(id)) return;
      const peer = createPeer(id);
      if (room.sessionId < id) enqueue(peer, async () => {
        const offer = await peer.connection.createOffer();
        await peer.connection.setLocalDescription(offer);
        await room.send(id, 'offer', { type: offer.type, sdp: offer.sdp });
      }).catch(onError);
    });
  };
  return {
    attach(value) { room = value; reconcile(); },
    updateMembers(value) { members = value; reconcile(); },
    async signal(message) {
      if (closed || !room || !message?.from || message.from === room.sessionId) return;
      const peer = createPeer(message.from);
      return enqueue(peer, async () => {
        if (message.type === 'ice') {
          if (!peer.connection.remoteDescription) peer.pending.push(message.data);
          else await peer.connection.addIceCandidate(message.data);
        } else if (message.type === 'offer' || message.type === 'answer') {
          await peer.connection.setRemoteDescription(message.data);
          while (peer.pending.length) await peer.connection.addIceCandidate(peer.pending.shift());
          if (message.type === 'offer') {
            const answer = await peer.connection.createAnswer();
            await peer.connection.setLocalDescription(answer);
            await room.send(message.from, 'answer', { type: answer.type, sdp: answer.sdp });
          }
        } else throw new Error('Unknown intercom signal');
      });
    },
    setEnabled(enabled) { tracks.forEach((track) => { track.enabled = enabled; }); },
    async refreshAudioRoute() {
      if (Platform.OS !== 'android') throw new Error('Audio route detection is not available on this platform');
      return updateRoute(await callManager.chooseAudioRoute(''));
    },
    async selectAudioRoute(route) {
      if (Platform.OS !== 'android') throw new Error('Audio route selection is not available on this platform');
      if (route !== 'BLUETOOTH' && route !== 'SPEAKER_PHONE') throw new Error('Invalid audio route');
      const current = updateRoute(await callManager.chooseAudioRoute(''));
      const target = route === 'BLUETOOTH' && current?.devices?.includes('WIRED_HEADSET') && !current?.devices?.includes('BLUETOOTH') ? 'WIRED_HEADSET' : route;
      return updateRoute(await callManager.chooseAudioRoute(target));
    },
    async audioLevel() {
      for (const peer of peers.values()) {
        const stats = await peer.connection.getStats();
        for (const report of stats.values()) {
          if ((report.type === 'media-source' || report.type === 'track') && report.kind === 'audio'
            && typeof report.audioLevel === 'number') return report.audioLevel;
        }
      }
      return null;
    },
    close() {
      closed = true;
      routeSubscription?.remove();
      for (const id of peers.keys()) removePeer(id);
      stream.getTracks().forEach((track) => track.stop());
      callManager.stop();
    },
  };
}
