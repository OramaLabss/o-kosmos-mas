import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { MythToastContainer } from './components/ui/MythToast';
import { scheduleIdlePrefetch } from './core/routePrefetch';
import { supabase } from './lib/supabase';
import { AppRoutes } from './routes/AppRoutes';
import {
  getCurrentAuthSession,
  subscribeClassroomRealtime,
} from './services/platformSupabase';
import { usePlatformStore } from './store/usePlatformStore';

export function App() {
  const hydratePublicCatalog = usePlatformStore((s) => s.hydratePublicCatalog);
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);
  const refreshCloudState = usePlatformStore((s) => s.refreshCloudState);
  const authUser = usePlatformStore((s) => s.authUser);
  const classroomId = usePlatformStore((s) => s.classroom?.id ?? null);

  useEffect(() => {
    let active = true;
    void hydratePublicCatalog();

    void getCurrentAuthSession().then((session) => {
      if (!active) return;
      void setAuthSession(session);
    });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return;
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        const user = session?.user;
        void setAuthSession(user ? { userId: user.id, email: user.email ?? '' } : null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydratePublicCatalog, setAuthSession]);

  // Live Supabase Realtime sync for teacher level unlocks & Class Story posts
  useEffect(() => {
    if (!authUser || !classroomId) return;
    const unsubscribe = subscribeClassroomRealtime(classroomId, () => {
      void refreshCloudState();
    });
    return () => {
      unsubscribe?.();
    };
  }, [authUser, classroomId, refreshCloudState]);

  // Quietly warm the most common next screens during browser idle time after first paint
  useEffect(() => {
    return scheduleIdlePrefetch(['/preview/story', '/kid', '/kid/alphabet']);
  }, []);

  return (
    <BrowserRouter>
      <MythToastContainer />
      <CookieConsentBanner />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
