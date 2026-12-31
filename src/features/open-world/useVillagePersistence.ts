import { useCallback, useEffect, useState } from 'react';
import { saveCloudRoomState, saveLocalRoomState } from '../../services/roomPersistence';
import { playPlayCornerFanfare } from '../../services/soundEffects';
import { useRoomStore } from '../../store/useRoomStore';

interface UseVillagePersistenceOptions {
  childId: string | undefined;
  authUserEmail: string | null;
  isAuthenticated: boolean;
}

export function useVillagePersistence({
  childId,
  authUserEmail,
  isAuthenticated,
}: UseVillagePersistenceOptions) {
  const [playCornerCelebrationCount, setPlayCornerCelebrationCount] = useState(0);

  const currentState = useRoomStore((s) => s.currentState);
  const loadRoomForChild = useRoomStore((s) => s.loadRoomForChild);
  const clearAuthSession = useRoomStore((s) => s.clearAuthSession);
  const setSyncStatus = useRoomStore((s) => s.setSyncStatus);

  // Lock viewport scroll and browser gestures only while inside the 3D Open World
  useEffect(() => {
    document.documentElement.dataset.surface = 'open-world';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);

  // Load each child's isolated 3D village room (localStorage + EU Supabase public.child_rooms)
  useEffect(() => {
    if (!childId) return;
    void loadRoomForChild(childId, authUserEmail).catch(() => {
      // Defensive guard against unexpected async rejection
    });
    return () => {
      if (!isAuthenticated) clearAuthSession();
    };
  }, [childId, authUserEmail, isAuthenticated, loadRoomForChild, clearAuthSession]);

  // Auto-save per-child room locally immediately and debounce EU cloud saves when signed in
  useEffect(() => {
    if (!childId) return;
    saveLocalRoomState(currentState, childId);

    if (!isAuthenticated) return;
    let cancelled = false;
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void saveCloudRoomState(childId, currentState)
        .then((ok) => {
          if (!cancelled) {
            setSyncStatus(ok ? 'synced' : 'local');
          }
        })
        .catch(() => {
          if (!cancelled) {
            setSyncStatus('error');
          }
        });
    }, 700);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentState, childId, isAuthenticated, setSyncStatus]);

  const handleEnterPlayCorner = useCallback(() => {
    playPlayCornerFanfare(useRoomStore.getState().soundMuted);
    setPlayCornerCelebrationCount((count) => count + 1);
  }, []);

  return {
    playCornerCelebrationCount,
    handleEnterPlayCorner,
  };
}
