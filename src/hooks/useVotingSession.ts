import { useState, useEffect, useCallback } from 'react';
import { subscribeToCurrentSession } from '../services/firebase/voting';
import { useElection } from './useElection';

// ---------------------------------------------------------------------------
// useVotingSession Hook
// Subscribes to ALL currently ENABLED sessions for the active election.
// Returns a map of houseId → sessionId for every enabled house.
// ---------------------------------------------------------------------------
export function useVotingSession() {
  const { election } = useElection();

  const [enabledSessions, setEnabledSessions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // No election active — no sessions to listen for
    if (!election) {
      setEnabledSessions({});
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToCurrentSession(
      election.id,
      (sessions) => {
        const map: Record<string, string> = {};
        sessions.forEach((s) => {
          map[s.houseId] = s.sessionId;
        });
        setEnabledSessions(map);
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

  const isHouseEnabled = useCallback(
    (houseId: string): boolean => houseId in enabledSessions,
    [enabledSessions]
  );

  const getSessionForHouse = useCallback(
    (houseId: string): string | null => enabledSessions[houseId] ?? null,
    [enabledSessions]
  );

  return { enabledSessions, loading, error, isHouseEnabled, getSessionForHouse };
}
