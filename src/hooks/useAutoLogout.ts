import { useEffect, useRef, useCallback } from 'react';

// ---------------------------------------------------------------------------
// useAutoLogout
//
// Resets a countdown timer on user activity events.
// When the timer expires, calls the provided onTimeout callback.
//
// NOTE: This hook is created in Step 3 but intentionally NOT wired inside
// AdminLogin.tsx. The auto-logout timer protects an active admin session —
// not the login page itself. Calling it on the login page means it fires with
// no active token or session, which is both meaningless and a bug.
//
// TO BE WIRED IN: AdminLayout.tsx (Step 8)
// ---------------------------------------------------------------------------

const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
];

/**
 * @param onTimeout - Callback to run when inactivity timeout expires.
 *                    Should: clearToken() + signOutAdmin() + navigate('/admin/login')
 * @param timeoutMs - Inactivity duration in ms. Default: 30 minutes.
 */
export function useAutoLogout(
  onTimeout: () => void,
  timeoutMs: number = 30 * 60 * 1000
): void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keep a stable ref to onTimeout so we don't re-register events on every render
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onTimeoutRef.current();
    }, timeoutMs);
  }, [timeoutMs]);

  useEffect(() => {
    // Start the timer immediately
    resetTimer();

    // Reset on any user activity
    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, resetTimer, { passive: true });
    });

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [resetTimer]);
}
