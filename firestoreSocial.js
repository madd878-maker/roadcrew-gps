import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, increment, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';
import { validRoute } from './communityRoutes';
import { enviarPushRemota } from './pushNotifications';

function database() {
  return getFirestore(initializeFirebase());
}

function readWallMedia(uri) {
  return new Promise((resolve, reject) => {
    // Validar URI
    if (!uri || typeof uri !== 'string') {
      reject(new Error('Invalid media URI'));
      return;
    }
    
    const request = new XMLHttpRequest();
    request.open('GET', uri, true);
    request.responseType = 'blob';
    request.timeout = 30000; // 30 segundo timeout
    request.onload = () => {
      const blob = request.response;
      const localSuccess = request.status === 0 && !/^https?:/i.test(uri);
      
      // Validar MIME type
      const mimeType = blob?.type || request.getResponseHeader('content-type') || '';
      const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime'];
      const isValidMime = allowedMimes.some(mime => mimeType.includes(mime));
      
      // Validar tamaño (max 100MB para media)
      const maxSize = 100 * 1024 * 1024;
      if (blob && blob.size > maxSize) {
        blob?.close?.();
        reject(new Error(`Media file too large (${(blob.size / 1024 / 1024).toFixed(2)}MB). Maximum size is ${maxSize / 1024 / 1024}MB.`));
        return;
      }
      
      if ((!localSuccess && (request.status < 200 || request.status >= 300)) || !blob) {
        blob?.close?.();
        reject(new Error(`Failed to read wall media (status ${request.status}). Select the file again and retry.`));
        return;
      }
      
      if (!isValidMime && /^https?:/i.test(uri)) {
        console.warn('Warning: Unexpected MIME type for media:', mimeType);
      }
      
      resolve(blob);
    };
    request.onerror = () => reject(new Error('Failed to read wall media. Select the file again and retry.'));
    request.onabort = () => reject(new Error('Reading wall media was cancelled.'));
    request.ontimeout = () => reject(new Error('Media request timed out. Check your connection and try again.'));
    request.send();
  });
}

export async function subscribeCollection(path, onData, onError) {
  await ensureFirebaseUser();
  return onSnapshot(collection(database(), ...path), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })));
  }, onError);
}

export async function createWallPost({ text, authorName, vehicleName, circuitLap, circuitOficial, multimedia, multimediaList, sharedRoute, participants, meetupId, locationTag, photoTags, visibility = 'public' }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const message = text.trim();
  const mediaItems = Array.isArray(multimediaList) && multimediaList.length > 0 ? multimediaList : (multimedia ? [multimedia] : []);
  if (!message && !circuitLap && mediaItems.length === 0) throw new Error('Empty post');
  if (multimedia && (!multimedia.uri || !['image', 'video'].includes(multimedia.type))) {
    throw new Error('Invalid wall media');
  }
  const db = database();
  let uploadedRef;
  try {
    const remoteMediaList = [];
    for (const item of mediaItems) {
      const blob = await readWallMedia(item.uri);
      try {
        const uniqueId = doc(collection(db, 'wall_posts')).id;
        const mediaRef = ref(getStorage(initializeFirebase()), `wall_media/${user.uid}/${Date.now()}-${uniqueId}`);
        const contentType = item.mimeType || blob.type;
        await uploadBytes(mediaRef, blob, contentType ? { contentType } : undefined);
        uploadedRef = mediaRef;
      } finally {
        blob.close?.();
      }
      remoteMediaList.push({ type: item.type || 'image', uri: await getDownloadURL(uploadedRef), ...(item.filter && item.filter !== 'none' ? { filter: item.filter } : {}), ...(item.isReel ? { isReel: true } : {}), ...(item.sticker ? { sticker: item.sticker, stickerX: item.stickerX ?? 0.68, stickerY: item.stickerY ?? 0.64, stickerScale: item.stickerScale ?? 0.14 } : {}) });
    }
    const remoteMedia = remoteMediaList.at(0) || null;
    return await addDoc(collection(db, 'wall_posts'), {
      authorId: user.uid, authorName, vehicleName, text: message,
      ...(meetupId ? { meetupId } : {}),
      circuitLap: circuitLap ? Object.fromEntries(Object.entries(circuitLap).filter(([, value]) => value !== undefined)) : null,
      circuitOficial: circuitOficial || null, multimedia: remoteMedia,
      multimediaList: remoteMediaList.length > 0 ? remoteMediaList : null,
      sharedRoute: sharedRoute || null,
      participants: Array.isArray(participants) && participants.length > 0 ? participants : null,
      locationTag: locationTag || null,
      photoTags: Array.isArray(photoTags) && photoTags.length > 0 ? photoTags : null,
      visibility: visibility || 'public',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (uploadedRef) {
      try {
        await deleteObject(uploadedRef);
      } catch (cleanupError) {
        console.warn('Wall media cleanup failed:', cleanupError);
      }
    }
    throw error;
  }
}

export async function createComment(parent, parentId, text, authorName) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const value = text.trim();
  if (!value || value.length > (parent === 'wall_posts' ? 500 : 1000)) throw new Error('Invalid comment');
  const res = await addDoc(collection(database(), parent, parentId, 'comments'), {
    authorId: user.uid, authorName, text: value, createdAt: serverTimestamp(),
  });
  await updateDoc(doc(database(), parent, parentId), { commentsCount: increment(1) }).catch(() => {});
  return res;
}

export async function deleteComment(parent, parentId, commentId, authorId) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (user.uid !== authorId) throw new Error('Not the comment author');
  const res = await deleteDoc(doc(database(), parent, parentId, 'comments', commentId));
  await updateDoc(doc(database(), parent, parentId), { commentsCount: increment(-1) }).catch(() => {});
  return res;
}

export async function deleteWallPost(postId, authorId) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (user.uid !== authorId) throw new Error('Not the post author');
  const db = database();
  const comments = await getDocs(collection(db, 'wall_posts', postId, 'comments'));
  for (let offset = 0; offset < comments.docs.length; offset += 400) {
    const batch = writeBatch(db);
    comments.docs.slice(offset, offset + 400).forEach((comment) => batch.delete(comment.ref));
    await batch.commit();
  }
  return deleteDoc(doc(db, 'wall_posts', postId));
}

export async function setWallLike(postId, liked) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  return updateDoc(doc(database(), 'wall_posts', postId), {
    likedBy: liked ? arrayUnion(user.uid) : arrayRemove(user.uid),
  });
}

export async function publishOnlineRoute(route) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!validRoute(route)) throw new Error('Route has no valid saved geometry');
  const data = {
    authorId: user.uid, sourceId: String(route.id), name: route.name,
    coordinates: route.coordinates.map(({ latitude, longitude }) => ({ latitude, longitude })),
    createdAt: serverTimestamp(),
  };
  for (const key of ['description', 'zone', 'distanceKm', 'durationMinutes', 'places', 'isCircular', 'routeType', 'participants', 'photoUrl']) {
    if (route[key] !== undefined && route[key] !== null) data[key] = route[key];
  }
  return addDoc(collection(database(), 'community_routes'), data);
}

export async function rateOnlineRoute(routeId, value) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!Number.isInteger(value) || value < 1 || value > 5) throw new Error('Invalid rating');
  const parent = await getDoc(doc(database(), 'community_routes', routeId));
  if (!parent.exists()) throw new Error('Route not found');
  if (parent.data().authorId === user.uid) throw new Error('Cannot rate your own route');
  return setDoc(doc(database(), 'community_routes', routeId, 'ratings', user.uid), {
    authorId: user.uid, value, updatedAt: serverTimestamp(),
  });
}

export async function backupSavedRoutesToCloud(localRoutes) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!Array.isArray(localRoutes)) return;
  
  const db = database();
  const batch = writeBatch(db);
  
  for (const route of localRoutes) {
    if (route && route.id) {
      const docRef = doc(db, 'users', user.uid, 'saved_routes', String(route.id));
      batch.set(docRef, {
        ...route,
        backupAt: serverTimestamp(),
        deviceBackup: true,
      }, { merge: true });
    }
  }
  
  await batch.commit();
}

export async function restoreSavedRoutesFromCloud() {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  
  try {
    const snapshot = await getDocs(collection(db, 'users', user.uid, 'saved_routes'));
    const routes = snapshot.docs.map((doc) => {
      const data = doc.data();
      const { backupAt, deviceBackup, ...routeData } = data;
      return routeData;
    });
    
    return routes;
  } catch (error) {
    console.error('Error restoring routes from cloud:', error);
    return null;
  }
}

export async function subscribeToSavedRoutesSync(onRoutesChanged, onError) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  
  return onSnapshot(
    collection(db, 'users', user.uid, 'saved_routes'),
    (snapshot) => {
      const routes = snapshot.docs.map((doc) => {
        const data = doc.data();
        const { backupAt, deviceBackup, ...routeData } = data;
        return routeData;
      });
      onRoutesChanged(routes);
    },
    (error) => {
      console.error('Error syncing routes:', error);
      onError?.(error);
    }
  );
}

export function normalizePhoneDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

export async function syncUserProfile({ name, vehicle, phone }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const cleanName = (name || 'Rider').trim();
  const cleanVehicle = (vehicle || 'RoadCrew Rider').trim();
  const friendCode = user.uid.slice(0, 6).toUpperCase();
  const payload = {
    uid: user.uid,
    name: cleanName,
    nameLower: cleanName.toLowerCase(),
    vehicle: cleanVehicle,
    friendCode,
    updatedAt: serverTimestamp(),
  };
  if (phone !== undefined) {
    payload.phoneDigits = normalizePhoneDigits(phone);
  }
  const userRef = doc(database(), 'users', user.uid);
  await setDoc(userRef, payload, { merge: true });
  return { uid: user.uid, name: cleanName, vehicle: cleanVehicle, friendCode, phoneDigits: payload.phoneDigits };
}

export async function setProfilePrivacy(isPrivate) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  await setDoc(doc(database(), 'users', user.uid), {
    isPrivate: Boolean(isPrivate),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function toggleCloseFriend(friendUid, isClose) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!friendUid || friendUid === user.uid) return;
  await setDoc(doc(database(), 'users', user.uid, 'close_friends', friendUid), {
    uid: friendUid,
    active: Boolean(isClose),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function blockOnlineUser(targetUser) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!targetUser?.uid || targetUser.uid === user.uid) return;
  await Promise.all([
    setDoc(doc(database(), 'users', user.uid, 'blocked_users', targetUser.uid), {
      uid: targetUser.uid,
      name: targetUser.name || 'Rider',
      blockedAt: serverTimestamp(),
    }),
    deleteDoc(doc(database(), 'users', user.uid, 'friends', targetUser.uid)),
    deleteDoc(doc(database(), 'users', targetUser.uid, 'friends', user.uid)),
  ]);
}

export async function unblockOnlineUser(targetUid) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!targetUid) return;
  await deleteDoc(doc(database(), 'users', user.uid, 'blocked_users', targetUid));
}

export async function respondFriendRequest(fromUser, accept, myProfile = {}) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!fromUser?.uid) return;
  const reqRef = doc(database(), 'users', user.uid, 'friend_requests', fromUser.uid);
  await deleteDoc(reqRef);
  if (accept) {
    await addOnlineFriend(fromUser, myProfile);
  }
}

export async function addOnlineFriend(friendUser, myProfile = {}) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  if (!friendUser?.uid || friendUser.uid === user.uid) {
    throw new Error('No et pots afegir a tu mateix.');
  }
  const targetSnap = await getDoc(doc(database(), 'users', friendUser.uid));
  const targetIsPrivate = Boolean(targetSnap.exists() && targetSnap.data()?.isPrivate);
  if (targetIsPrivate) {
    await setDoc(doc(database(), 'users', friendUser.uid, 'friend_requests', user.uid), {
      uid: user.uid,
      name: myProfile.name || 'Rider',
      vehicle: myProfile.vehicle || '',
      createdAt: serverTimestamp(),
    });
    void enviarPushRemota([friendUser.uid], {
      title: "🔒 Nova sol·licitud d'amistat",
      body: `${myProfile.name || "Un pilot"} vol seguir-te a RoadCrew.`,
      data: { type: "friend_request" },
    });
    return { requested: true };
  }

  const myCode = user.uid.slice(0, 6).toUpperCase();
  const friendCode = friendUser.friendCode || friendUser.uid.slice(0, 6).toUpperCase();
  await Promise.all([
    setDoc(doc(database(), 'users', user.uid, 'friends', friendUser.uid), {
      uid: friendUser.uid,
      name: friendUser.name || 'Rider',
      vehicle: friendUser.vehicle || '',
      friendCode,
      addedAt: serverTimestamp(),
    }),
    setDoc(doc(database(), 'users', friendUser.uid, 'friends', user.uid), {
      uid: user.uid,
      name: myProfile.name || 'Rider',
      vehicle: myProfile.vehicle || '',
      friendCode: myCode,
      addedAt: serverTimestamp(),
    }),
  ]);
  void enviarPushRemota([friendUser.uid], {
    title: "🏍️ Nou amic a RoadCrew",
    body: `${myProfile.name || "Un pilot"} t'ha afegit com a amic.`,
    data: { type: "friend" },
  });
}

export async function removeOnlineFriend(friendUid) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  await Promise.all([
    deleteDoc(doc(database(), 'users', user.uid, 'friends', friendUid)),
    deleteDoc(doc(database(), 'users', friendUid, 'friends', user.uid)),
  ]);
}

export async function createOnlineMeetup(meetup, organizerName) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  return addDoc(collection(database(), 'meetups'), {
    ...meetup,
    organizerId: user.uid,
    organizerName: organizerName || 'Rider',
    attendees: [{ uid: user.uid, name: organizerName || 'Rider' }],
    pendingRequests: [],
    createdAt: serverTimestamp(),
  });
}

export async function joinOnlineMeetup(meetup, userName) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const meetupRef = doc(database(), 'meetups', meetup.id);
  const participant = { uid: user.uid, name: userName || 'Rider' };
  if (meetup.requereixAprovacio) {
    await updateDoc(meetupRef, {
      pendingRequests: arrayUnion(participant),
    });
    if (meetup.organizerId) {
      void enviarPushRemota([meetup.organizerId], {
        title: `🏁 Sol·licitud a ${meetup.zona}`,
        body: `${participant.name} vol unir-se a la teva sortida.`,
        data: { type: "meetup", meetupId: meetup.id },
      });
    }
    return;
  }
  await updateDoc(meetupRef, {
    attendees: arrayUnion(participant),
  });
  await ensureOnlineChat({
    chatId: `meetup_${meetup.id}`,
    name: `${meetup.tipusVehicle === 'cotxe' ? '🏎️' : '🏍️'} ${meetup.zona}`,
    isGroup: true,
    memberIds: [meetup.organizerId, user.uid].filter(Boolean),
  }).catch(() => {});
}

export async function approveMeetupRequest(meetup, applicant) {
  if (!applicant?.uid) throw new Error('Invalid applicant');
  await ensureFirebaseUser();
  const meetupRef = doc(database(), 'meetups', meetup.id);
  const updatedPending = (meetup.pendingRequests || []).filter((p) => p.uid !== applicant.uid);
  const alreadyIn = (meetup.attendees || []).some((a) => a.uid === applicant.uid);
  const updatedAttendees = alreadyIn ? (meetup.attendees || []) : [...(meetup.attendees || []), applicant];
  await updateDoc(meetupRef, { pendingRequests: updatedPending, attendees: updatedAttendees });
  await ensureOnlineChat({
    chatId: `meetup_${meetup.id}`,
    name: `${meetup.tipusVehicle === 'cotxe' ? '🏎️' : '🏍️'} ${meetup.zona}`,
    isGroup: true,
    memberIds: [meetup.organizerId, applicant.uid].filter(Boolean),
  }).catch(() => {});
}

export async function rejectMeetupRequest(meetup, applicantUid) {
  await ensureFirebaseUser();
  const meetupRef = doc(database(), 'meetups', meetup.id);
  const updatedPending = (meetup.pendingRequests || []).filter((p) => p.uid !== applicantUid);
  await updateDoc(meetupRef, { pendingRequests: updatedPending });
}

export async function leaveOnlineMeetup(meetup) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const meetupRef = doc(database(), 'meetups', meetup.id);
  const updatedAttendees = (meetup.attendees || []).filter((a) => a.uid !== user.uid);
  const updatedPending = (meetup.pendingRequests || []).filter((p) => p.uid !== user.uid);
  await updateDoc(meetupRef, { attendees: updatedAttendees, pendingRequests: updatedPending });
}

export async function deleteOnlineMeetup(meetupId) {
  await ensureFirebaseUser();
  await deleteDoc(doc(database(), 'meetups', meetupId));
}

export async function uploadChatAttachment(chatId, uri, kind = 'media', mimeType = '') {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const blob = await readWallMedia(uri);
  try {
    const ext = (mimeType.split('/')[1] || (kind === 'audio' ? 'm4a' : kind === 'video' ? 'mp4' : 'jpg')).replace(/[^a-z0-9]/gi, '') || 'bin';
    const path = `chats/${chatId}/${Date.now()}-${user.uid.slice(0, 6)}.${ext}`;
    const storageRef = ref(getStorage(initializeFirebase()), path);
    await uploadBytes(storageRef, blob, mimeType ? { contentType: mimeType } : undefined);
    return await getDownloadURL(storageRef);
  } finally {
    blob.close?.();
  }
}

export async function ensureOnlineChat({ chatId, name, isGroup = false, memberIds = [] }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const uniqueMembers = Array.from(new Set([user.uid, ...memberIds.filter(Boolean)]));
  const targetRef = chatId
    ? doc(database(), 'chats', chatId)
    : doc(collection(database(), 'chats'));
  const snap = await getDoc(targetRef).catch(() => null);
  if (!snap || !snap.exists()) {
    await setDoc(targetRef, {
      name: name || 'Xat RoadCrew',
      isGroup,
      memberIds: uniqueMembers,
      joinedOrder: uniqueMembers,
      ...(isGroup ? { adminId: user.uid, createdBy: user.uid } : {}),
      lastMessage: '',
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } else {
    await updateDoc(targetRef, {
      memberIds: arrayUnion(...uniqueMembers),
      joinedOrder: arrayUnion(...uniqueMembers),
      updatedAt: serverTimestamp(),
    });
  }
  return targetRef.id;
}

export async function markOnlineChatRead(chatId) {
  if (!chatId) return;
  try {
    const user = await ensureFirebaseUser();
    if (!user?.uid) throw new Error('User not authenticated');
    await updateDoc(doc(database(), 'chats', String(chatId)), { [`readBy.${user.uid}`]: serverTimestamp() });
  } catch {}
}

export async function sendOnlineChatMessage(chatId, text, senderName, extra = {}) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const cleanText = (text || '').trim();
  if (!cleanText && !extra.circuitLap && !extra.forwardedPost && !extra.sharedRoute && !extra.media && !extra.audio && !extra.document) return;
  const db = database();
  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    senderId: user.uid,
    usuari: senderName || 'Rider',
    text: cleanText,
    ...extra,
    createdAt: serverTimestamp(),
  });
  const fallbackLabel = extra.audio ? '🎤 Nota de veu'
    : extra.media?.type === 'video' ? '🎥 Vídeo'
    : extra.media ? '📷 Foto'
    : extra.document ? `📄 ${extra.document.name || 'Document'}`
    : extra.sharedRoute ? '🗺️ Ruta compartida'
    : extra.circuitLap ? '⏱️ Temps de circuit'
    : '📎 Publicació';
  const chatRef = doc(db, 'chats', chatId);
  await updateDoc(chatRef, {
    lastMessage: cleanText || fallbackLabel,
    lastSenderId: user.uid,
    updatedAt: serverTimestamp(),
  });
  const chatSnap = await getDoc(chatRef).catch(() => null);
  const members = (chatSnap?.exists?.() ? (chatSnap.data()?.memberIds || []) : [])
    .filter((uid) => uid && uid !== user.uid);
  const chatTitle = chatSnap?.exists?.() ? chatSnap.data()?.name : null;
  void enviarPushRemota(members, {
    title: chatTitle ? `💬 ${chatTitle}` : `💬 ${senderName || "RoadCrew"}`,
    body: `${senderName || "Pilot"}: ${cleanText || fallbackLabel}`,
    data: { type: "chat", chatId },
  });
}

export async function addGroupMembers(chatId, newUids = []) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  
  // Fix 5: Validar UIDs antes de agregar
  const clean = newUids.filter((uid) => {
    if (!uid) return false;
    if (uid === user.uid) return false; // No agregar a sí mismo
    if (typeof uid !== 'string' || uid.length < 15) return false; // UID de Firebase mínimo 15 chars
    return true;
  });
  
  if (!clean.length) return;
  
  // Verificar permisos
  const chatRef = doc(database(), 'chats', chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) throw new Error('Chat not found');
  
  const data = snap.data();
  if (data.isGroup && data.adminId && data.adminId !== user.uid) {
    throw new Error('Only admin can add members');
  }
  
  await updateDoc(chatRef, {
    memberIds: arrayUnion(...clean),
    joinedOrder: arrayUnion(...clean),
    updatedAt: serverTimestamp(),
  });
}

export async function removeGroupMember(chatId, targetUid) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  
  // Fix 5: Validar que targetUid sea válido
  if (!targetUid || typeof targetUid !== 'string') {
    throw new Error('Invalid user ID');
  }
  
  const chatRef = doc(database(), 'chats', chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) return;
  
  const data = snap.data();
  if (data.adminId && data.adminId !== user.uid) throw new Error("Només l'administrador pot expulsar membres.");
  
  // No permitir que se auto-elimine como admin
  if (data.adminId === targetUid && user.uid !== targetUid) {
    throw new Error('Cannot remove admin from group');
  }
  
  await updateDoc(chatRef, {
    memberIds: arrayRemove(targetUid),
    joinedOrder: arrayRemove(targetUid),
    updatedAt: serverTimestamp(),
  });
}

export async function promoteGroupAdmin(chatId, newAdminUid) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const chatRef = doc(database(), 'chats', chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) return;
  const data = snap.data();
  if (data.adminId && data.adminId !== user.uid) throw new Error("Només l'administrador pot nomenar un nou administrador.");
  await updateDoc(chatRef, { adminId: newAdminUid, updatedAt: serverTimestamp() });
}

export async function leaveOnlineChat(chatId) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const chatRef = doc(database(), 'chats', chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) return;
  const data = snap.data();
  const remainingMembers = (data.memberIds || []).filter((id) => id !== user.uid);
  const remainingOrder = (data.joinedOrder || data.memberIds || []).filter((id) => id !== user.uid);
  if (data.isGroup && remainingMembers.length === 0) {
    await deleteOnlineChat(chatId);
    return;
  }
  const updates = {
    memberIds: arrayRemove(user.uid),
    joinedOrder: arrayRemove(user.uid),
    updatedAt: serverTimestamp(),
  };
  if (data.isGroup && data.adminId === user.uid) {
    updates.adminId = remainingOrder[0] || remainingMembers[0] || null;
  }
  await updateDoc(chatRef, updates);
}

export async function clearOnlineChatMessages(chatId) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  
  // Fix 6: Verificar que sea admin antes de borrar todos los mensajes
  const chatSnap = await getDoc(doc(db, 'chats', chatId));
  if (!chatSnap.exists()) throw new Error('Chat not found');
  
  const data = chatSnap.data();
  if (data.isGroup && data.adminId && data.adminId !== user.uid) {
    throw new Error('Only admin can clear messages');
  }
  
  const msgsSnap = await getDocs(collection(db, 'chats', chatId, 'messages'));
  const batch = writeBatch(db);
  msgsSnap.forEach((m) => batch.delete(m.ref));
  batch.update(doc(db, 'chats', chatId), { lastMessage: '', updatedAt: serverTimestamp() });
  await batch.commit();
}

export async function purgeExpiredChatMessages(chatId, maxAgeDays = 30) {
  try {
    await ensureFirebaseUser();
    const db = database();
    const cutoffMs = Date.now() - maxAgeDays * 86400000;
    const msgsSnap = await getDocs(collection(db, 'chats', chatId, 'messages'));
    const batch = writeBatch(db);
    let count = 0;
    msgsSnap.forEach((m) => {
      const ms = m.data()?.createdAt?.toMillis?.() ?? 0;
      if (ms > 0 && ms < cutoffMs) { batch.delete(m.ref); count += 1; }
    });
    if (count > 0) await batch.commit();
  } catch {}
}

export async function purgeExpiredWallPosts(maxAgeDays = 30) {
  try {
    const user = await ensureFirebaseUser();
    if (!user?.uid) return;
    const db = database();
    const cutoffMs = Date.now() - maxAgeDays * 86400000;
    const snap = await getDocs(collection(db, 'wall_posts'));
    const batch = writeBatch(db);
    let count = 0;
    snap.forEach((d) => {
      const data = d.data();
      const ms = data?.createdAt?.toMillis?.() ?? 0;
      if (data?.authorId === user.uid && ms > 0 && ms < cutoffMs) {
        batch.delete(d.ref);
        count += 1;
      }
    });
    if (count > 0) await batch.commit();
  } catch {}
}

export async function deleteOnlineChat(chatId) {
  await ensureFirebaseUser();
  const db = database();
  const msgsSnap = await getDocs(collection(db, 'chats', chatId, 'messages'));
  const batch = writeBatch(db);
  msgsSnap.forEach((m) => batch.delete(m.ref));
  batch.delete(doc(db, 'chats', chatId));
  await batch.commit();
}
export const updateLiveRiderLocation = async ({ latitude, longitude, name, groupId = null, visibleInGroup = true }) => {
  const user = await ensureFirebaseUser();
  if (!user?.uid) return;
  await setDoc(
    doc(database(), 'live_riders', user.uid),
    {
      uid: user.uid,
      name: name || 'Pilot',
      latitude,
      longitude,
      groupId: groupId || null,
      visibleInGroup: Boolean(groupId && visibleInGroup),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
};

export const subscribeLiveRiders = (onData, options = {}) => {
  const targetGroupId = typeof options === 'string' ? options : options?.groupId || null;
  if (!targetGroupId) {
    onData([]);
    return () => {};
  }
  let active = true;
  let unsub = () => {};
  ensureFirebaseUser()
    .then(() => {
      if (!active) return;
      unsub = onSnapshot(
        collection(database(), 'live_riders'),
        (snapshot) => {
          const now = Date.now();
          const activeRiders = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter(
              (r) =>
                typeof r.latitude === 'number' &&
                typeof r.longitude === 'number' &&
                now - (r.updatedAt || 0) < 120000 &&
                r.groupId === targetGroupId &&
                r.visibleInGroup !== false,
            );
          onData(activeRiders);
        },
        () => onData([]),
      );
    })
    .catch(() => onData([]));

  return () => {
    active = false;
    unsub();
  };
};
export const ensureAuthenticatedUid = async () => {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  return user?.uid ?? null;
};

export async function setRouteEmergencyAlert({ groupId, driverName, latitude, longitude }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  const docId = `${groupId || 'global'}_${user.uid}`;
  await setDoc(doc(db, 'route_emergencies', docId), {
    id: docId,
    groupId: groupId || 'global',
    uid: user.uid,
    driverName: driverName || 'Rider',
    latitude,
    longitude,
    active: true,
    updatedAt: serverTimestamp(),
  });
}

export async function clearRouteEmergencyAlert(groupId) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  const docId = `${groupId || 'global'}_${user.uid}`;
  await setDoc(doc(db, 'route_emergencies', docId), {
    active: false,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function setRouteFuelStop({ groupId, station, requestedBy }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  await setDoc(doc(db, 'route_fuel_stops', groupId), {
    groupId,
    uid: user.uid,
    station,
    requestedBy: requestedBy || 'Rider',
    active: true,
    updatedAt: serverTimestamp(),
  });
}

export async function clearRouteFuelStop(groupId) {
  await ensureFirebaseUser();
  const db = database();
  await setDoc(doc(db, 'route_fuel_stops', groupId), {
    active: false,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function publishRouteHazard({ groupId, driverName, latitude, longitude, label, hazardType }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  const hazardId = `${groupId || 'global'}_${user.uid}_${Date.now()}`;
  await setDoc(doc(db, 'route_hazards', hazardId), {
    id: hazardId,
    groupId: groupId || 'global',
    uid: user.uid,
    driverName: driverName || 'Rider',
    label: label || 'Perill a la via',
    hazardType: hazardType || 'hazard',
    latitude,
    longitude,
    active: true,
    createdAt: serverTimestamp(),
  });
  return hazardId;
}

export async function removeRouteHazard(hazardId) {
  if (!hazardId) return;
  const db = database();
  await setDoc(doc(db, 'route_hazards', hazardId), {
    active: false,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function deleteOnlineRoute(routeId) {
  if (!routeId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  
  const routeDoc = await getDoc(doc(db, 'community_routes', String(routeId)));
  if (!routeDoc.exists()) throw new Error('Route not found');
  if (routeDoc.data().authorId !== user.uid) {
    throw new Error('Only the route author can delete this route');
  }
  
  await deleteDoc(doc(db, 'community_routes', String(routeId)));
}

export async function clearAllCommunityRoutes() {
  throw new Error('clearAllCommunityRoutes is deprecated and disabled for safety. Use deleteOnlineRoute for individual routes.');
}

export async function publishCommunityCircuit({ name, countryCode = 'ES', countryFlag = '🇪🇸', countryLabel = 'España', distanceKm = 0, coordinates = [], authorName = 'Pilot' }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  const cleanCoords = (Array.isArray(coordinates) ? coordinates : []).map((p) => ({ latitude: Number(p.latitude), longitude: Number(p.longitude) })).filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
  const docRef = await addDoc(collection(db, 'community_circuits'), {
    name: String(name || '').trim(), countryCode, countryFlag, countryLabel,
    distanceKm: Number(distanceKm) || 0, coordinates: cleanCoords,
    authorId: user.uid, authorName: authorName || 'Pilot',
    verifiedBy: [user.uid], reportedBy: [], verified: false, hiddenAsFake: false,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function verifyCommunityCircuit(circuitId) {
  if (!circuitId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const ref = doc(database(), 'community_circuits', String(circuitId));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const data = snap.data() || {};
  const verifiedBy = Array.from(new Set([...(data.verifiedBy || []), user.uid]));
  const reportedBy = (data.reportedBy || []).filter((id) => id !== user.uid);
  await updateDoc(ref, { verifiedBy, reportedBy, verified: verifiedBy.length >= 3, updatedAt: serverTimestamp() });
}

export async function reportFakeCommunityCircuit(circuitId) {
  if (!circuitId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const ref = doc(database(), 'community_circuits', String(circuitId));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const data = snap.data() || {};
  const reportedBy = Array.from(new Set([...(data.reportedBy || []), user.uid]));
  if (reportedBy.length >= 5) {
    await deleteDoc(ref);
    return;
  }
  const verifiedBy = (data.verifiedBy || []).filter((id) => id !== user.uid);
  await updateDoc(ref, { reportedBy, verifiedBy, verified: verifiedBy.length >= 3, hiddenAsFake: false, updatedAt: serverTimestamp() });
}

export async function publishCircuitLapRecord({ circuitKey, circuitName, timeMs, driverName, vehicle }) {
  if (!circuitKey || !timeMs || timeMs <= 0) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  await addDoc(collection(database(), 'circuit_lap_records'), {
    circuitKey: String(circuitKey),
    circuitName: String(circuitName || ''),
    timeMs: Number(timeMs),
    driverId: user.uid,
    driverName: driverName || 'Pilot',
    vehicle: vehicle || 'Moto',
    createdAt: serverTimestamp(),
    createdAtIso: new Date().toISOString(),
  });
}

export async function addCircuitReview({ circuitKey, rating, comment, authorName }) {
  if (!circuitKey || !rating) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  await setDoc(doc(database(), 'circuit_reviews', `${circuitKey}_${user.uid}`), {
    circuitKey: String(circuitKey),
    authorId: user.uid,
    authorName: authorName || 'Pilot',
    rating: Math.max(1, Math.min(5, Number(rating))),
    comment: String(comment || '').trim(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function inviteFriendsToActiveRoute({ groupId, hostName, routeData, invitedUids = [] }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  const cleanInvited = Array.from(new Set((invitedUids || []).filter((uid) => uid && uid !== user.uid)));
  const memberIds = Array.from(new Set([user.uid, ...cleanInvited]));
  await setDoc(doc(db, 'active_route_groups', String(groupId)), {
    groupId: String(groupId),
    hostId: user.uid,
    hostName: hostName || 'Pilot',
    memberIds,
    invitedUids: cleanInvited,
    routeData: routeData || null,
    active: true,
    updatedAt: serverTimestamp(),
  }, { merge: true });

  if (cleanInvited.length > 0) {
    void enviarPushRemota(cleanInvited, {
      title: `🏍️ ${hostName || 'Pilot'} t'ha convidat a una ruta`,
      body: `Uneix-te ara per compartir traçat, ubicació en viu i avisos de grup.`,
      data: { type: 'active_route_invite', groupId: String(groupId) },
    });
  }
  return memberIds;
}

export async function leaveActiveRouteGroup(groupId) {
  if (!groupId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const ref = doc(database(), 'active_route_groups', String(groupId));
  const snap = await getDoc(ref).catch(() => null);
  if (!snap?.exists?.()) return;
  const data = snap.data() || {};
  const nextMembers = (data.memberIds || []).filter((id) => id !== user.uid);
  const nextInvited = (data.invitedUids || []).filter((id) => id !== user.uid);
  await updateDoc(ref, {
    memberIds: nextMembers,
    invitedUids: nextInvited,
    active: nextMembers.length > 1,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function uploadUserAvatar(localUri) {
  if (!localUri) return null;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const blob = await readWallMedia(localUri);
  try {
    const storage = getStorage(initializeFirebase());
    const avatarRef = ref(storage, `avatars/${user.uid}.jpg`);
    await uploadBytes(avatarRef, blob, { contentType: 'image/jpeg' });
    const downloadUrl = await getDownloadURL(avatarRef);
    await setDoc(doc(database(), 'users', user.uid), {
      uid: user.uid,
      photoURL: downloadUrl,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return downloadUrl;
  } finally {
    blob?.close?.();
  }
}

// 🗺️ ROUTE NAVIGATION STATE SYNC - Share navigation state with group
export async function syncRouteNavigationStart({ groupId, route, destination, routeInfo }) {
  if (!groupId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  await setDoc(doc(db, 'route_navigation', groupId), {
    groupId,
    navigationActive: true,
    navigationStartedBy: user.uid,
    navigationStartedAt: serverTimestamp(),
    route: route || [],
    destination: destination || null,
    routeInfo: routeInfo || {},
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function syncRouteNavigationStop(groupId) {
  if (!groupId) return;
  const db = database();
  await setDoc(doc(db, 'route_navigation', groupId), {
    navigationActive: false,
    navigationStoppedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function syncRoutePauseState({ groupId, paused }) {
  if (!groupId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  await setDoc(doc(db, 'route_navigation', groupId), {
    routePaused: Boolean(paused),
    pausedBy: paused ? user.uid : null,
    pausedAt: paused ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function syncNextStepIndex({ groupId, stepIndex, totalSteps }) {
  if (!groupId) return;
  const db = database();
  await setDoc(doc(db, 'route_navigation', groupId), {
    nextStepIndex: stepIndex || 0,
    totalSteps: totalSteps || 0,
    stepUpdatedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function syncRouteReroute({ groupId, newRoute, reason }) {
  if (!groupId) return;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = database();
  await setDoc(doc(db, 'route_navigation', groupId), {
    route: newRoute || [],
    reroute: {
      rerouteAt: serverTimestamp(),
      rerouteBy: user.uid,
      reason: reason || 'off_route',
    },
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export const subscribeRouteNavigationState = (groupId, onData) => {
  if (!groupId) {
    onData(null);
    return () => {};
  }
  let active = true;
  let unsub = () => {};
  ensureFirebaseUser()
    .then(() => {
      if (!active) return;
      unsub = onSnapshot(
        doc(database(), 'route_navigation', groupId),
        (snapshot) => {
          if (!active) return;
          if (snapshot.exists()) {
            onData(snapshot.data());
          } else {
            onData(null);
          }
        },
        (error) => {
          console.warn('Error subscribing to route navigation state:', error.message);
          if (active) onData(null);
        }
      );
    })
    .catch((err) => {
      console.warn('Error ensuring Firebase user for route nav subscription:', err.message);
      if (active) onData(null);
    });
  
  return () => {
    active = false;
    unsub();
  };
}

// ============================================================================
// INTERCOM GROUP INTEGRATION
// ============================================================================

export async function createGroupIntercomRoom({ groupId, creatorName }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  
  // Generate a code-safe room ID from groupId (take first 4 chars of groupId hash)
  const roomCode = groupId.substring(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, 'A');
  
  try {
    await setDoc(doc(db, 'groups', groupId), {
      intercomRoomCode: roomCode,
      intercomRoomCreatedAt: serverTimestamp(),
      intercomRoomCreatedBy: user.uid,
      intercomRoomCreatorName: creatorName,
    }, { merge: true });
    
    return roomCode;
  } catch (error) {
    console.error('Error creating group intercom room:', error.message);
    throw error;
  }
}

export async function getGroupIntercomCode(groupId) {
  const db = getFirestore(initializeFirebase());
  
  try {
    const groupDoc = await getDoc(doc(db, 'groups', groupId));
    if (groupDoc.exists() && groupDoc.data().intercomRoomCode) {
      return groupDoc.data().intercomRoomCode;
    }
    return null;
  } catch (error) {
    console.error('Error getting group intercom code:', error.message);
    return null;
  }
}

export function subscribeToGroupIntercomCode(groupId, onCode) {
  const db = getFirestore(initializeFirebase());
  
  return onSnapshot(
    doc(db, 'groups', groupId),
    (snapshot) => {
      if (snapshot.exists()) {
        onCode(snapshot.data().intercomRoomCode || null);
      }
    },
    (error) => {
      console.warn('Error subscribing to group intercom code:', error.message);
      onCode(null);
    }
  );
}

export async function updateGroupMemberIntercomStatus({ groupId, memberId, intercomJoined, intercomMuted }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const db = getFirestore(initializeFirebase());
  
  try {
    const memberRef = doc(db, 'groups', groupId, 'members', memberId || user.uid);
    await setDoc(memberRef, {
      intercomJoined: intercomJoined,
      intercomMuted: intercomMuted ?? null,
      intercomStatusUpdatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.warn('Error updating member intercom status:', error.message);
  }
}

export function subscribeToGroupMembersIntercomStatus(groupId, onMembers) {
  const db = getFirestore(initializeFirebase());
  
  return onSnapshot(
    collection(db, 'groups', groupId, 'members'),
    (snapshot) => {
      const members = {};
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        members[doc.id] = {
          intercomJoined: data.intercomJoined ?? false,
          intercomMuted: data.intercomMuted ?? null,
        };
      });
      onMembers(members);
    },
    (error) => {
      console.warn('Error subscribing to group members intercom status:', error.message);
      onMembers({});
    }
  );
}


export async function uploadVehiclePhoto(vehicleId, localUri) {
  if (!localUri) return null;
  const user = await ensureFirebaseUser();
  if (!user?.uid) throw new Error('User not authenticated');
  const blob = await readWallMedia(localUri);
  try {
    const storage = getStorage(initializeFirebase());
    const photoRef = ref(storage, `wall_media/${user.uid}/garage_${vehicleId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`);
    await uploadBytes(photoRef, blob, { contentType: 'image/jpeg' });
    return await getDownloadURL(photoRef);
  } finally {
    blob.close?.();
  }
}

export async function syncUserGarageToCloud({ name, vehicle, vehicles, selectedVehicleId }) {
  const user = await ensureFirebaseUser();
  if (!user?.uid) return;
  const cleanVehicles = (Array.isArray(vehicles) ? vehicles : []).map((v) => ({
    id: v.id,
    type: v.type || 'moto',
    name: (v.name || '').trim(),
    alias: (v.alias || '').trim(),
    specs: (v.specs || '').trim(),
    visibleOnWall: v.visibleOnWall !== false,
    coverPhoto: v.coverPhoto || (Array.isArray(v.photos) && v.photos[0]) || '',
    photos: Array.isArray(v.photos) ? v.photos.filter(Boolean) : [],
    mods: typeof v.mods === 'string' ? v.mods.trim() : '',
  }));
  await setDoc(doc(database(), 'users', user.uid), {
    uid: user.uid,
    ...(name ? { name: name.trim() } : {}),
    ...(vehicle ? { vehicle: vehicle.trim() } : {}),
    vehicles: cleanVehicles,
    selectedVehicleId: selectedVehicleId ?? null,
    updatedAt: serverTimestamp(),
  }, { merge: true });
}
