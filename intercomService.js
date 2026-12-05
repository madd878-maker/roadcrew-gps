import { addDoc, collection, deleteDoc, doc, getFirestore, onSnapshot, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';

const LEASE_MS = 45000;
const MAX_PILOTS = 12;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function activeParticipants(participants, now = Date.now()) {
  return Object.fromEntries(Object.entries(participants || {}).filter(([, participant]) =>
    participant && Number.isFinite(participant.expiresAt) && participant.expiresAt > now));
}

function codeCandidate() {
  return Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
}

export async function connectIntercom({ code, create, name, live, onParticipants, onSignal, onError }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  const sessionId = doc(collection(db, 'intercom_sessions')).id;
  const participant = { uid: user.uid, name: name.trim() || 'Rider', live, isSpeaking: false, isAudioOpen: false };
  let roomCode = code?.trim().toUpperCase();
  if (!create && !/^[A-Z2-9]{4}$/.test(roomCode || '')) throw new Error('Invalid room code');
  let roomRef;
  for (let attempt = 0; attempt < (create ? 12 : 1); attempt += 1) {
    if (create) roomCode = codeCandidate();
    roomRef = doc(db, 'intercom_rooms', roomCode);
    const joined = await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(roomRef);
      if (create && snapshot.exists()) return false;
      if (!create && !snapshot.exists()) throw new Error('Room not found');
      const participants = activeParticipants(snapshot.exists() ? snapshot.data().participants : {});
      if (Object.keys(participants).length >= MAX_PILOTS) throw new Error('Room is full');
      participants[sessionId] = { ...participant, expiresAt: Date.now() + LEASE_MS };
      if (snapshot.exists()) transaction.update(roomRef, { participants });
      else transaction.set(roomRef, { participants });
      return true;
    });
    if (joined) break;
    roomRef = null;
  }
  if (!roomRef) throw new Error('Could not create a unique room code');

  let stopped = false;
  let speaking = false;
  let audioOpen = false;
  let pendingUpdate = Promise.resolve();
  const updatePresence = async () => {
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(roomRef);
      if (!snapshot.exists() || !snapshot.data().participants?.[sessionId]) throw new Error('Room session expired');
      const participants = activeParticipants(snapshot.data().participants);
      participants[sessionId] = { ...participant, isSpeaking: speaking, isAudioOpen: audioOpen, expiresAt: Date.now() + LEASE_MS };
      transaction.update(roomRef, { participants });
    });
  };
  const report = (error) => { if (!stopped) onError(error); };
  const queuePresence = () => {
    const operation = pendingUpdate.then(() => {
      if (!stopped) return updatePresence();
    });
    pendingUpdate = operation.catch(report);
    return operation;
  };
  const signals = collection(db, 'intercom_rooms', roomCode, 'signals');
  const stopSignals = onSnapshot(query(signals, where('to', '==', sessionId)), (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type !== 'added') return;
      Promise.resolve(onSignal(change.doc.data())).then(() => deleteDoc(change.doc.ref)).catch(report);
    });
  }, report);
  const heartbeat = setInterval(() => { queuePresence().catch(report); }, 15000);
  let latestParticipants = {};
  const onParticipantsRefresh = () => onParticipants(activeParticipants(latestParticipants));
  const expiry = setInterval(onParticipantsRefresh, 5000);
  const stopPresence = onSnapshot(roomRef, (snapshot) => {
    if (!snapshot.exists()) return report(new Error('Room no longer exists'));
    latestParticipants = snapshot.data().participants || {};
    if (!activeParticipants(latestParticipants)[sessionId]) return report(new Error('Room session expired'));
    onParticipantsRefresh();
  }, report);

  return {
    roomCode, sessionId,
    send: (to, type, data) => addDoc(signals, { from: sessionId, to, type, data, createdAt: serverTimestamp() }),
    setSpeaking: async (value) => {
      if (speaking === value) return;
      speaking = value;
      await queuePresence();
    },
    setAudioOpen: async (value) => {
      if (audioOpen === value) return;
      audioOpen = value;
      await queuePresence();
    },
    leave: async () => {
      if (stopped) return;
      stopped = true;
      clearInterval(heartbeat);
      clearInterval(expiry);
      stopPresence();
      stopSignals();
      await pendingUpdate;
      await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(roomRef);
        if (!snapshot.exists()) return;
        const participants = activeParticipants(snapshot.data().participants);
        delete participants[sessionId];
        transaction.update(roomRef, { participants });
      });
    },
  };
}
