import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MythCrest, ParentGateModal } from './components/ui/MythPrimitives';
import { MythToastContainer } from './components/ui/MythToast';
import { ChildHomeScreen } from './features/child-hub/ChildHomeScreen';
import { MiniGamesScreen } from './features/child-hub/MiniGamesScreen';
import { OdysseyMapScreen } from './features/odyssey-map/OdysseyMapScreen';
import { ParentHomeScreen } from './features/parent-portal/ParentHomeScreen';
import { ProfileSwitchScreen } from './features/profiles/ProfileSwitchScreen';
import { StoryTimeScreen } from './features/story-time/StoryTimeScreen';
import { TeacherPortalScreen } from './features/teacher-portal/TeacherPortalScreen';
import { supabase } from './lib/supabase';
import { subscribeClassroomRealtime } from './services/platformSupabase';
import { usePlatformStore } from './store/usePlatformStore';

const OpenWorldVillageScreen = lazy(
  () => import('./features/open-world/OpenWorldVillageScreen'),
);

function OpenWorldLoadingFallback() {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center">
      <div className="myth-panel-static flex flex-col items-center gap-4 rounded-[28px] px-8 py-7">
        <MythCrest />
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-aegean-border border-t-aegean-cobalt"
          aria-hidden="true"
        />
        <p className="text-lg font-black text-aegean-navy">
          Άνοιγμα του Μυθικού Χωριού...
        </p>
        <p className="text-sm font-bold text-aegean-navy-muted">
          Opening My Mythiko Village...
        </p>
      </div>
    </div>
  );
}

function ProtectedParentRoute() {
  const navigate = useNavigate();
  const parentGateUnlocked = usePlatformStore((s) => s.parentGateUnlocked);
  const expectedPin = usePlatformStore((s) => s.family.parentPin);
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);

  if (parentGateUnlocked) {
    return <ParentHomeScreen />;
  }

  return (
    <div className="h-dvh w-full bg-aegean-mist">
      <ParentGateModal
        open
        expectedPin={expectedPin}
        title="Parent Corner Gate"
        onSuccess={() => unlockParentGate()}
        onClose={() => navigate('/profiles', { replace: true })}
      />
    </div>
  );
}

/**
 * Smooth cross-fade route wrapper: gently fades out & in between pages
 * without jarring snaps or layout flashes.
 */
function AnimatedRoutes() {
  const location = useLocation();
  const [displayLocation, setDisplayLocation] = useState(location);
  const [stage, setStage] = useState<'in' | 'out'>('in');

  useEffect(() => {
    if (location.pathname !== displayLocation.pathname) {
      setStage('out');
      const timer = window.setTimeout(() => {
        setDisplayLocation(location);
        setStage('in');
      }, 130);
      return () => window.clearTimeout(timer);
    }
    if (location.search !== displayLocation.search) {
      setDisplayLocation(location);
    }
  }, [location, displayLocation]);

  return (
    <div
      className={`h-dvh w-full overflow-hidden transition-opacity duration-150 ease-out ${
        stage === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div key={displayLocation.pathname} className="myth-page-enter h-full w-full">
        <Routes location={displayLocation}>
          <Route path="/" element={<Navigate to="/profiles" replace />} />
          <Route path="/profiles" element={<ProfileSwitchScreen />} />
          <Route path="/kid/home" element={<ChildHomeScreen />} />
          <Route path="/kid/map" element={<OdysseyMapScreen />} />
          <Route
            path="/kid/village"
            element={
              <Suspense fallback={<OpenWorldLoadingFallback />}>
                <OpenWorldVillageScreen />
              </Suspense>
            }
          />
          <Route path="/kid/stories" element={<StoryTimeScreen />} />
          <Route path="/kid/games" element={<MiniGamesScreen />} />
          <Route path="/parent" element={<ProtectedParentRoute />} />
          <Route path="/teacher" element={<TeacherPortalScreen />} />
          <Route path="*" element={<Navigate to="/profiles" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export function App() {
  const hydratePublicCatalog = usePlatformStore((s) => s.hydratePublicCatalog);
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);
  const refreshCloudState = usePlatformStore((s) => s.refreshCloudState);
  const authUser = usePlatformStore((s) => s.authUser);
  const classroomId = usePlatformStore((s) => s.classroom.id);

  useEffect(() => {
    void hydratePublicCatalog();

    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        void setAuthSession({ userId: user.id, email: user.email ?? '' });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      void setAuthSession(user ? { userId: user.id, email: user.email ?? '' } : null);
    });

    return () => listener.subscription.unsubscribe();
  }, [hydratePublicCatalog, setAuthSession]);

  // Live Supabase Realtime sync for teacher level unlocks & Class Story posts
  useEffect(() => {
    if (!authUser) return;
    const unsubscribe = subscribeClassroomRealtime(classroomId, () => {
      void refreshCloudState();
    });
    return () => {
      unsubscribe?.();
    };
  }, [authUser, classroomId, refreshCloudState]);

  return (
    <BrowserRouter>
      <MythToastContainer />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
