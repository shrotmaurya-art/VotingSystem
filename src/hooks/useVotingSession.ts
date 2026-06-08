import { useState, useEffect } from 'react';
import { subscribeToCurrentSession } from '../services/firebase/voting';
import { useElection } from './useElection';

// ---------------------------------------------------------------------------
// useVotingSession Hook
// Subscribes to the current ENABLED session for the active election.
// ---------------------------------------------------------------------------
export function useVotingSession() {
  const { election } = useElection();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isVotingEnabled, setIsVotingEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // No election active — no session to listen for
    if (!election) {
      setSessionId(null);
      setIsVotingEnabled(false);
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToCurrentSession(
      election.id,
      (data) => {
        setSessionId(data.sessionId);
        setIsVotingEnabled(data.isVotingEnabled);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('[EVM] useVotingSession error:', err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [election?.id]);

  return { sessionId, isVotingEnabled, loading, error };
}
