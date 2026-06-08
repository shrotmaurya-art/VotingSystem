import { useState, useEffect } from 'react';
import { subscribeToHouses } from '../services/firebase/houses';
import type { House } from '../types/index';

// ---------------------------------------------------------------------------
// useHouses Hook
// Subscribes to the houses collection and manages loading/error states.
// ---------------------------------------------------------------------------
export function useHouses() {
  const [houses, setHouses] = useState<House[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Setup real-time listener
    const unsubscribe = subscribeToHouses(
      (data) => {
        setHouses(data);
        setLoading(false);
        setError(null); // Clear errors on successful fetch
      },
      (error) => {
        console.error('[EVM] useHouses error:', error);
        setError(error.message);
        setLoading(false);
      }
    );

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, []);

  return { houses, loading, error };
}
