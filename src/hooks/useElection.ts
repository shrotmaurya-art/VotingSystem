import { useState, useEffect } from 'react';
import { subscribeToElection } from '../services/firebase/elections';
import type { Election } from '../types/index';

// ---------------------------------------------------------------------------
// useElection Hook
// Subscribes to the current election in Firestore, regardless of state.
// ---------------------------------------------------------------------------
export function useElection() {
  const [election, setElection] = useState<Election | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToElection(
      (data) => {
        setElection(data);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('[EVM] useElection error:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { election, loading, error };
}
