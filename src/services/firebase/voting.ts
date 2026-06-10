import {
  collection,
  doc,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  runTransaction,
  increment,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from '../../constants/collections';

// ---------------------------------------------------------------------------
// castVote
// Atomic 7-step Firestore transaction. If ANY step fails, everything rolls back.
// Now verifies that the session's houseId matches the candidate's houseId.
// ---------------------------------------------------------------------------
export async function castVote(
  sessionId: string,
  candidateId: string,
  electionId: string
): Promise<{ success: boolean }> {
  try {
    await runTransaction(db, async (transaction) => {
      const sessionRef = doc(db, COLLECTIONS.SESSIONS, sessionId);
      const electionRef = doc(db, COLLECTIONS.ELECTIONS, electionId);
      const candidateRef = doc(db, COLLECTIONS.CANDIDATES, candidateId);

      // Step 1 — Read session, verify ENABLED
      const sessionSnap = await transaction.get(sessionRef);
      if (!sessionSnap.exists()) {
        throw new Error('Session not found.');
      }
      if (sessionSnap.data().status !== 'ENABLED') {
        throw new Error('Session already used or closed.');
      }

      // Step 2 — Read election, verify ACTIVE
      const electionSnap = await transaction.get(electionRef);
      if (!electionSnap.exists()) {
        throw new Error('Election not found.');
      }
      if (electionSnap.data().status !== 'ACTIVE') {
        throw new Error('Voting is not active.');
      }

      // Step 3 — Read candidate, verify not deleted
      const candidateSnap = await transaction.get(candidateRef);
      if (!candidateSnap.exists()) {
        throw new Error('Candidate not found.');
      }
      if (candidateSnap.data().isDeleted === true) {
        throw new Error('Candidate not found or deleted.');
      }

      // Step 3b — Verify session belongs to the candidate's house
      const houseId = candidateSnap.data().houseId as string;
      if (sessionSnap.data().houseId !== houseId) {
        throw new Error('This session is not valid for this candidate\'s house');
      }

      // Step 4 — Mark session as USED
      transaction.update(sessionRef, {
        status: 'USED',
        usedAt: serverTimestamp(),
      });

      // Step 5 — Increment candidate vote count
      transaction.update(candidateRef, {
        voteCount: increment(1),
      });

      // Step 6 — Increment election total votes
      transaction.update(electionRef, {
        totalVotes: increment(1),
      });

      // Step 7 — Create immutable vote audit record
      const voteRef = doc(collection(db, COLLECTIONS.VOTES));
      transaction.set(voteRef, {
        candidateId,
        houseId,
        sessionId,
        electionId,
        timestamp: serverTimestamp(),
      });
    });

    return { success: true };
  } catch (error) {
    console.error('[EVM] castVote transaction failed:', error);
    try {
      await disableCurrentSession(sessionId);
    } catch (disableErr) {
      console.error('[EVM] Failed to disable session after transaction failure:', disableErr);
    }
    throw new Error('Vote failed. Please ask admin to retry.');
  }
}

// ---------------------------------------------------------------------------
// disableCurrentSession
// Automatically flags a session as DISABLED if a vote transaction fails halfway.
// ---------------------------------------------------------------------------
export async function disableCurrentSession(sessionId: string): Promise<void> {
  const sessionRef = doc(db, COLLECTIONS.SESSIONS, sessionId);
  await updateDoc(sessionRef, { status: 'DISABLED' });
}

// ---------------------------------------------------------------------------
// enableNewSession
// Admin creates a new ENABLED session for a specific house.
// ---------------------------------------------------------------------------
export async function enableNewSession(electionId: string, houseId: string): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.SESSIONS), {
    status: 'ENABLED',
    enabledAt: serverTimestamp(),
    electionId,
    houseId,
  });
  return docRef.id;
}

// ---------------------------------------------------------------------------
// closeHouseSession
// Closes all ENABLED sessions for a specific house.
// ---------------------------------------------------------------------------
export async function closeHouseSession(houseId: string): Promise<void> {
  const q = query(
    collection(db, COLLECTIONS.SESSIONS),
    where('houseId', '==', houseId),
    where('status', '==', 'ENABLED')
  );
  const snapshot = await getDocs(q);
  const updates = snapshot.docs.map((d) => {
    const ref = doc(db, COLLECTIONS.SESSIONS, d.id);
    return updateDoc(ref, { status: 'DISABLED' });
  });
  await Promise.all(updates);
}

// ---------------------------------------------------------------------------
// subscribeToCurrentSession
// Real-time listener for ALL currently ENABLED sessions for a given election.
// Returns an array of { sessionId, houseId } for every enabled session.
// ---------------------------------------------------------------------------
export function subscribeToCurrentSession(
  electionId: string,
  onData: (sessions: { sessionId: string; houseId: string }[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.SESSIONS),
    where('electionId', '==', electionId),
    where('status', '==', 'ENABLED')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const sessions = snapshot.docs.map((d) => ({
        sessionId: d.id,
        houseId: d.data().houseId as string,
      }));
      onData(sessions);
    },
    (error) => {
      console.error('[EVM] subscribeToCurrentSession error:', error.code, error.message);
      if (onError) onError(error);
    }
  );
}

// ---------------------------------------------------------------------------
// subscribeToRecentSessions
// Real-time listener for the last 5 sessions for the log.
// Now includes houseId in each returned document.
// ---------------------------------------------------------------------------
export function subscribeToRecentSessions(
  electionId: string,
  onData: (sessions: any[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, COLLECTIONS.SESSIONS),
    where('electionId', '==', electionId)
  );
  
  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort manually to avoid composite index requirement for now
      docs.sort((a: any, b: any) => {
        const tA = a.enabledAt?.toMillis() || 0;
        const tB = b.enabledAt?.toMillis() || 0;
        return tB - tA;
      });
      onData(docs.slice(0, 5));
    },
    (error) => {
      console.error('[EVM] subscribeToRecentSessions error:', error);
      if (onError) onError(error);
    }
  );
}
