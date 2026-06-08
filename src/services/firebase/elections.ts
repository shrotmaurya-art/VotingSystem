import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  onSnapshot,
  query,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from '../../constants/collections';
import type { Election } from '../../types/index';

// ---------------------------------------------------------------------------
// subscribeToElection
// Listens for the current election doc (limit 1) regardless of state.
// ---------------------------------------------------------------------------
export function subscribeToElection(
  onData: (election: Election | null) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, COLLECTIONS.ELECTIONS), limit(1));

  return onSnapshot(
    q,
    (snapshot) => {
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        onData({ id: docSnap.id, ...docSnap.data() } as Election);
      } else {
        onData(null);
      }
    },
    (error) => {
      console.error('[EVM] subscribeToElection error:', error.code, error.message);
      if (onError) onError(error);
    }
  );
}

// ---------------------------------------------------------------------------
// Helper: Get Current Election ID
// ---------------------------------------------------------------------------
async function getCurrentElectionId(): Promise<string | null> {
  const q = query(collection(db, COLLECTIONS.ELECTIONS), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return snap.docs[0].id;
}

// ---------------------------------------------------------------------------
// Lifecycle Methods
// ---------------------------------------------------------------------------

export async function startElection(name: string): Promise<void> {
  const electionId = await getCurrentElectionId();
  if (!electionId) {
    // Create new
    await addDoc(collection(db, COLLECTIONS.ELECTIONS), {
      name,
      status: 'ACTIVE',
      totalVotes: 0,
      startTime: serverTimestamp(),
    });
  } else {
    // Update existing
    const ref = doc(db, COLLECTIONS.ELECTIONS, electionId);
    await updateDoc(ref, {
      name,
      status: 'ACTIVE',
      startTime: serverTimestamp(),
    });
  }
}

export async function pauseElection(): Promise<void> {
  const electionId = await getCurrentElectionId();
  if (!electionId) throw new Error('No election found to pause.');
  const ref = doc(db, COLLECTIONS.ELECTIONS, electionId);
  await updateDoc(ref, { status: 'PAUSED' });
}

export async function resumeElection(): Promise<void> {
  const electionId = await getCurrentElectionId();
  if (!electionId) throw new Error('No election found to resume.');
  const ref = doc(db, COLLECTIONS.ELECTIONS, electionId);
  await updateDoc(ref, { status: 'ACTIVE' });
}

export async function endElection(): Promise<void> {
  const electionId = await getCurrentElectionId();
  if (!electionId) throw new Error('No election found to end.');
  const ref = doc(db, COLLECTIONS.ELECTIONS, electionId);
  await updateDoc(ref, {
    status: 'ENDED',
    endTime: serverTimestamp(),
  });
}

// ---------------------------------------------------------------------------
// Reset Election (DANGER ZONE)
// ---------------------------------------------------------------------------
export async function resetElection(): Promise<void> {
  const electionId = await getCurrentElectionId();
  if (!electionId) throw new Error('No election found to reset.');

  // Note: Firestore batched writes are limited to 500 operations.
  // In a massive election, this would require chunking.
  // For this application scale, we use simple batches.
  const batch = writeBatch(db);

  // 1. Delete all votes
  const votesSnap = await getDocs(collection(db, COLLECTIONS.VOTES));
  votesSnap.forEach((voteDoc) => {
    batch.delete(voteDoc.ref);
  });

  // 2. Delete all sessions
  const sessionsSnap = await getDocs(collection(db, COLLECTIONS.SESSIONS));
  sessionsSnap.forEach((sessionDoc) => {
    batch.delete(sessionDoc.ref);
  });

  // 3. Reset candidate vote counts
  const candidatesSnap = await getDocs(collection(db, COLLECTIONS.CANDIDATES));
  candidatesSnap.forEach((candidateDoc) => {
    batch.update(candidateDoc.ref, { voteCount: 0 });
  });

  // 4. Reset election doc
  const electionRef = doc(db, COLLECTIONS.ELECTIONS, electionId);
  batch.update(electionRef, {
    status: 'IDLE',
    totalVotes: 0,
    endTime: null,
  });

  await batch.commit();
}
