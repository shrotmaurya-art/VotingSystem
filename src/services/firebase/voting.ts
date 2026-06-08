import {
  collection,
  doc,
  addDoc,
  onSnapshot,
  query,
  where,
  runTransaction,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './config';
import { COLLECTIONS } from '../../constants/collections';

// ---------------------------------------------------------------------------
// castVote
// Atomic 7-step Firestore transaction. If ANY step fails, everything rolls back.
// ---------------------------------------------------------------------------
export async function castVote(
  sessionId: string,
  candidateId: string,
  electionId: string
): Promise<{ success: boolean }> {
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
      throw new Error('Session already used.');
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

    // Read houseId from candidate for the vote audit record
    const houseId = candidateSnap.data().houseId as string;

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
}

// ---------------------------------------------------------------------------
// enableNewSession
// Admin creates a new ENABLED session for the next voter.
// ---------------------------------------------------------------------------
export async function enableNewSession(electionId: string): Promise<string> {
  const docRef = await addDoc(collection(db, COLLECTIONS.SESSIONS), {
    status: 'ENABLED',
    enabledAt: serverTimestamp(),
    electionId,
  });
  return docRef.id;
}

// ---------------------------------------------------------------------------
// subscribeToCurrentSession
// Real-time listener for the currently ENABLED session for a given election.
// ---------------------------------------------------------------------------
export function subscribeToCurrentSession(
  electionId: string,
  onData: (data: { sessionId: string | null; isVotingEnabled: boolean }) => void,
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
      if (!snapshot.empty) {
        const firstDoc = snapshot.docs[0];
        onData({ sessionId: firstDoc.id, isVotingEnabled: true });
      } else {
        onData({ sessionId: null, isVotingEnabled: false });
      }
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
