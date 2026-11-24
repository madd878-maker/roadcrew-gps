import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, getFirestore, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { ensureFirebaseUser } from './firebaseAuth';
import { initializeFirebase } from './firebaseConfig';
import { validRoute } from './communityRoutes';

function database() {
  return getFirestore(initializeFirebase());
}

function readWallMedia(uri) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', uri, true);
    request.responseType = 'blob';
    request.onload = () => {
      const blob = request.response;
      const localSuccess = request.status === 0 && !/^https?:/i.test(uri);
      if ((!localSuccess && (request.status < 200 || request.status >= 300)) || !blob) {
        blob?.close?.();
        reject(new Error(`Failed to read wall media (status ${request.status}). Select the file again and retry.`));
        return;
      }
      resolve(blob);
    };
    request.onerror = () => reject(new Error('Failed to read wall media. Select the file again and retry.'));
    request.onabort = () => reject(new Error('Reading wall media was cancelled.'));
    request.send();
  });
}

export async function subscribeCollection(path, onData, onError) {
  await ensureFirebaseUser();
  return onSnapshot(collection(database(), ...path), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })));
  }, onError);
}

export async function createWallPost({ text, authorName, vehicleName, circuitLap, circuitOficial, multimedia }) {
  const user = await ensureFirebaseUser();
  const message = text.trim();
  if (!message && !circuitLap && !multimedia) throw new Error('Empty post');
  if (multimedia && (!multimedia.uri || !['image', 'video'].includes(multimedia.type))) {
    throw new Error('Invalid wall media');
  }
  const db = database();
  let uploadedRef;
  try {
    let remoteMedia = null;
    if (multimedia) {
      const blob = await readWallMedia(multimedia.uri);
      try {
        const uniqueId = doc(collection(db, 'wall_posts')).id;
        const mediaRef = ref(getStorage(initializeFirebase()), `wall_media/${user.uid}/${Date.now()}-${uniqueId}`);
        const contentType = multimedia.mimeType || blob.type;
        await uploadBytes(mediaRef, blob, contentType ? { contentType } : undefined);
        uploadedRef = mediaRef;
      } finally {
        blob.close?.();
      }
      remoteMedia = { type: multimedia.type, uri: await getDownloadURL(uploadedRef) };
    }
    return await addDoc(collection(db, 'wall_posts'), {
      authorId: user.uid, authorName, vehicleName, text: message,
      circuitLap: circuitLap ? Object.fromEntries(Object.entries(circuitLap).filter(([, value]) => value !== undefined)) : null,
      circuitOficial: circuitOficial || null, multimedia: remoteMedia,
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
  const value = text.trim();
  if (!value || value.length > (parent === 'wall_posts' ? 500 : 1000)) throw new Error('Invalid comment');
  return addDoc(collection(database(), parent, parentId, 'comments'), {
    authorId: user.uid, authorName, text: value, createdAt: serverTimestamp(),
  });
}

export async function deleteComment(parent, parentId, commentId, authorId) {
  const user = await ensureFirebaseUser();
  if (user.uid !== authorId) throw new Error('Not the comment author');
  return deleteDoc(doc(database(), parent, parentId, 'comments', commentId));
}

export async function deleteWallPost(postId, authorId) {
  const user = await ensureFirebaseUser();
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
  return updateDoc(doc(database(), 'wall_posts', postId), {
    likedBy: liked ? arrayUnion(user.uid) : arrayRemove(user.uid),
  });
}

export async function publishOnlineRoute(route) {
  const user = await ensureFirebaseUser();
  if (!validRoute(route)) throw new Error('Route has no valid saved geometry');
  const data = {
    authorId: user.uid, sourceId: String(route.id), name: route.name,
    coordinates: route.coordinates.map(({ latitude, longitude }) => ({ latitude, longitude })),
    createdAt: serverTimestamp(),
  };
  for (const key of ['description', 'zone', 'distanceKm', 'durationMinutes', 'places']) {
    if (route[key] !== undefined && route[key] !== null) data[key] = route[key];
  }
  return addDoc(collection(database(), 'community_routes'), data);
}

export async function rateOnlineRoute(routeId, value) {
  const user = await ensureFirebaseUser();
  if (!Number.isInteger(value) || value < 1 || value > 5) throw new Error('Invalid rating');
  const parent = await getDoc(doc(database(), 'community_routes', routeId));
  if (!parent.exists()) throw new Error('Route not found');
  if (parent.data().authorId === user.uid) throw new Error('Cannot rate your own route');
  return setDoc(doc(database(), 'community_routes', routeId, 'ratings', user.uid), {
    authorId: user.uid, value, updatedAt: serverTimestamp(),
  });
}
