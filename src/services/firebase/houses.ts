import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  getDocs,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from '../../constants/collections';
import type { House } from '../../types/index';

// ---------------------------------------------------------------------------
// subscribeToHouses
// Returns an unsubscribe function. Always sorts by createdAt.
export function subscribeToHouses(
  onData: (houses: House[]) => void,
  onError?: (error: Error) => void
): () => void {
  return onSnapshot(
    collection(db, COLLECTIONS.HOUSES),
    (snapshot) => {
      console.log('[DEBUG] houses snapshot size:', snapshot.size);
      console.log('[DEBUG] houses docs:', snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      const houses = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      })) as House[];
      onData(houses);
    },
    (error) => {
      console.error('[EVM] subscribeToHouses error:', error.code, error.message);
      if (onError) onError(error);
    }
  );
}

// ---------------------------------------------------------------------------
// addHouse
// ---------------------------------------------------------------------------
export async function addHouse(data: Omit<House, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.HOUSES), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// ---------------------------------------------------------------------------
// updateHouse
// ---------------------------------------------------------------------------
export async function updateHouse(id: string, data: Partial<House>): Promise<void> {
  const docRef = doc(db, COLLECTIONS.HOUSES, id);
  await updateDoc(docRef, data);
}

// ---------------------------------------------------------------------------
// deleteHouse
// Validates no active candidates exist before physically deleting the House.
// ---------------------------------------------------------------------------
export async function deleteHouse(id: string): Promise<void> {
  // Pre-delete safety check: are there candidates using this houseId?
  const candidatesQuery = query(
    collection(db, COLLECTIONS.CANDIDATES),
    where('houseId', '==', id),
    where('isDeleted', '==', false)
  );

  const snap = await getDocs(candidatesQuery);
  if (!snap.empty) {
    throw new Error(`This house has ${snap.size} active candidate(s). Reassign or delete them first.`);
  }

  const docRef = doc(db, COLLECTIONS.HOUSES, id);
  await deleteDoc(docRef);
}


