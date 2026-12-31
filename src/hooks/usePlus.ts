/**
 * Loads the signed-in student's Plus plan once and shares the result.
 * Offline or a failed read keeps the last cached plan and reports the state
 * plainly so each screen can show loading, empty, offline or error.
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchMyPlus, readCachedPlus } from '../services/plusService';
import { resolvePlusEntitlement, type PlusEntitlement, type PlusSubscription } from '../lib/plusEntitlement';

export interface PlusState {
  loading: boolean;
  subscription: PlusSubscription | null;
  entitlement: PlusEntitlement;
  offline: boolean;
  error: string | null;
  refresh: () => void;
}

export function usePlus(uid: string | null | undefined): PlusState {
  const [loading, setLoading] = useState(Boolean(uid));
  const [subscription, setSubscription] = useState<PlusSubscription | null>(() => readCachedPlus(uid));
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    if (!uid) {
      setSubscription(null);
      setLoading(false);
      setOffline(false);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    fetchMyPlus(uid)
      .then((snapshot) => {
        if (!alive) return;
        setSubscription(snapshot.subscription);
        setOffline(snapshot.offline);
        setError(snapshot.error);
      })
      .catch(() => {
        if (!alive) return;
        setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
        setError('Could not load your plan.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [uid, tick]);

  return {
    loading,
    subscription,
    entitlement: resolvePlusEntitlement(subscription),
    offline,
    error,
    refresh,
  };
}
