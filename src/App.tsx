import { useCallback, useEffect, useState } from 'react';
import { RoomScene } from './components/canvas/RoomScene';
import { KidControls } from './components/ui/KidControls';
import { supabase } from './lib/supabase';
import { saveCloudRoomState, saveLocalRoomState } from './services/roomPersistence';
import { playPlayCornerFanfare } from './services/soundEffects';
import { useRoomStore } from './store/useRoomStore';

export function App() {
  const [playCornerCelebrationCount, setPlayCornerCelebrationCount] = useState(0);

  const currentState = useRoomStore((s) => s.currentState);
  const authUserId = useRoomStore((s) => s.authUserId);
  const hydrateFromCloud = useRoomStore((s) => s.hydrateFromCloud);
  const clearAuthSession = useRoomStore((s) => s.clearAuthSession);
  const setSyncStatus = useRoomStore((s) => s.setSyncStatus);

  const handleEnterPlayCorner = useCallback(() => {
    playPlayCornerFanfare(useRoomStore.getState().soundMuted);
    setPlayCornerCelebrationCount((count) => count + 1);
  }, []);

  // Connect Supabase Auth session lifecycle when configured
  useEffect(() => {
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        void hydrateFromCloud(user.id, user.email ?? null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (user) {
        void hydrateFromCloud(user.id, user.email ?? null);
      } else {
        clearAuthSession();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromCloud, clearAuthSession]);

  // Auto-save room state locally immediately and debounce cloud saves when authenticated
  useEffect(() => {
    saveLocalRoomState(currentState);

    if (!authUserId) return;
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void saveCloudRoomState(authUserId, currentState).then((ok) => {
        setSyncStatus(ok ? 'synced' : 'error');
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [currentState, authUserId, setSyncStatus]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-amber-50">
      <RoomScene onEnterPlayCorner={handleEnterPlayCorner} />
      <KidControls playCornerCelebrationCount={playCornerCelebrationCount} />
    </main>
  );
}

export default App;
