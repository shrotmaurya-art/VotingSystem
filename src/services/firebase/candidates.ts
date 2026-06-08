import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from '../../constants/collections';
import type { Candidate } from '../../types/index';

// ---------------------------------------------------------------------------
// subscribeToCandidates
// Listens to candidates where isDeleted == false, ordered by houseId then name.
// ---------------------------------------------------------------------------
export function subscribeToCandidates(
  onData: (candidates: Candidate[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.CANDIDATES),
    where('isDeleted', '==', false),
    orderBy('houseId', 'asc'),
    orderBy('name', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const candidates = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      })) as Candidate[];
      onData(candidates);
    },
    (error) => {
      console.error('[EVM] subscribeToCandidates error:', error.code, error.message);
      if (onError) onError(error);
    }
  );
}

// ---------------------------------------------------------------------------
// addCandidate
// Forces voteCount to 0 and isDeleted to false on creation.
// ---------------------------------------------------------------------------
export async function addCandidate(
  data: Omit<Candidate, 'id' | 'createdAt' | 'voteCount' | 'isDeleted'>
): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.CANDIDATES), {
    ...data,
    voteCount: 0,
    isDeleted: false,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// ---------------------------------------------------------------------------
// updateCandidate
// ---------------------------------------------------------------------------
export async function updateCandidate(id: string, data: Partial<Candidate>): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CANDIDATES, id);
  await updateDoc(docRef, data);
}

// ---------------------------------------------------------------------------
// deleteCandidate (Soft Delete)
// We set isDeleted to true instead of physically deleting to preserve logs.
// ---------------------------------------------------------------------------
export async function deleteCandidate(id: string): Promise<void> {
  const docRef = doc(db, COLLECTIONS.CANDIDATES, id);
  await updateDoc(docRef, { isDeleted: true });
}
