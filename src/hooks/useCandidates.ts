import { useState, useEffect, useMemo } from 'react';
import { subscribeToCandidates } from '../services/firebase/candidates';
import type { Candidate } from '../types/index';

// ---------------------------------------------------------------------------
// useCandidates Hook
// ---------------------------------------------------------------------------
export function useCandidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToCandidates(
      (data) => {
        setCandidates(data);
        setLoading(false);
        setError(null);
      },
      (error) => {
        console.error('[EVM] useCandidates error:', error);
        setError(error.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  return { candidates, loading, error };
}

// ---------------------------------------------------------------------------
// useCandidatesByHouse Hook
// Computes a derived list from the existing subscription to avoid duplicate listeners
// ---------------------------------------------------------------------------
export function useCandidatesByHouse(houseId: string) {
  const { candidates, loading, error } = useCandidates();

  const filteredCandidates = useMemo(
    () => candidates.filter((c) => c.houseId === houseId),
    [candidates, houseId]
  );

  return { candidates: filteredCandidates, loading, error };
}
