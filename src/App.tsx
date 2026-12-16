import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { MythCrest, ParentGateModal } from './components/ui/MythPrimitives';
import { MythToastContainer } from './components/ui/MythToast';
import type { AccountRole } from './core/types';
import { AuthCallbackScreen } from './features/auth/AuthCallbackScreen';
import { WelcomeAuthScreen } from './features/auth/WelcomeAuthScreen';
import { supabase } from './lib/supabase';
import { trackAdultProductEvent } from './services/analyticsTracker';
import {
  getCurrentAuthSession,
  subscribeClassroomRealtime,
} from './services/platformSupabase';
import { useCookieConsentStore } from './store/useCookieConsentStore';
import { usePlatformStore } from './store/usePlatformStore';
import { showToast } from './store/useToastStore';

// Route-level code-split screens (loaded on demand per school tier, portal, or legal route)
const OpenWorldVillageScreen = lazy(
  () => import('./features/open-world/OpenWorldVillageScreen'),
);
const ParentHomeScreen = lazy(() =>
  import('./features/parent-portal/ParentHomeScreen').then((m) => ({
    default: m.ParentHomeScreen,
  })),
);
const TeacherPortalScreen = lazy(() =>
  import('./features/teacher-portal/TeacherPortalScreen').then((m) => ({
    default: m.TeacherPortalScreen,
  })),
);
const StoryTimeScreen = lazy(() =>
  import('./features/story-time/StoryTimeScreen').then((m) => ({
    default: m.StoryTimeScreen,
  })),
);
const AlphabetHomeworkScreen = lazy(() =>
  import('./features/alphabet/AlphabetHomeworkScreen').then((m) => ({
    default: m.AlphabetHomeworkScreen,
  })),
);
const MiddleSchoolHubScreen = lazy(() =>
  import('./features/middle-school/MiddleSchoolHubScreen').then((m) => ({
    default: m.MiddleSchoolHubScreen,
  })),
);
const GcseHubScreen = lazy(() =>
  import('./features/gcse/GcseHubScreen').then((m) => ({
    default: m.GcseHubScreen,
  })),
);
const ChildHomeScreen = lazy(() =>
  import('./features/child-hub/ChildHomeScreen').then((m) => ({
    default: m.ChildHomeScreen,
  })),
);
const OdysseyMapScreen = lazy(() =>
  import('./features/odyssey-map/OdysseyMapScreen').then((m) => ({
    default: m.OdysseyMapScreen,
  })),
);
const MiniGamesScreen = lazy(() =>
  import('./features/child-hub/MiniGamesScreen').then((m) => ({
    default: m.MiniGamesScreen,
  })),
);
const ProfileSwitchScreen = lazy(() =>
  import('./features/profiles/ProfileSwitchScreen').then((m) => ({
    default: m.ProfileSwitchScreen,
  })),
);
const ResetPasswordScreen = lazy(() =>
  import('./features/auth/ResetPasswordScreen').then((m) => ({
    default: m.ResetPasswordScreen,
  })),
);
const PrivacyPolicyScreen = lazy(() =>
  import('./features/legal/PrivacyPolicyScreen').then((m) => ({
    default: m.PrivacyPolicyScreen,
  })),
);
const TermsOfUseScreen = lazy(() =>
  import('./features/legal/TermsOfUseScreen').then((m) => ({
    default: m.TermsOfUseScreen,
  })),
);
const CookiePolicyScreen = lazy(() =>
  import('./features/legal/CookiePolicyScreen').then((m) => ({
    default: m.CookiePolicyScreen,
  })),
);
const SchoolPrivacySummaryScreen = lazy(() =>
  import('./features/legal/SchoolPrivacySummaryScreen').then((m) => ({
    default: m.SchoolPrivacySummaryScreen,
  })),
);

function CycladicLoadingScreen() {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center">
      <div className="myth-panel-static flex flex-col items-center gap-4 rounded-[28px] px-8 py-7">
        <MythCrest />
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-aegean-border border-t-aegean-cobalt"
          aria-hidden="true"
        />
        <p className="text-lg font-black text-aegean-navy">Μυθικό Χωριό • Loading...</p>
      </div>
    </div>
  );
}

function RouteLoadingFallback() {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center">
      <div className="myth-panel-static flex flex-col items-center gap-4 rounded-[28px] px-8 py-7">
        <MythCrest />
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-aegean-border border-t-aegean-cobalt"
          aria-hidden="true"
        />
        <p className="text-lg font-black text-aegean-navy">Φόρτωση... • Loading...</p>
      </div>
    </div>
  );
}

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
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);

  if (parentGateUnlocked) {
    return <ParentHomeScreen />;
  }

  return (
    <div className="h-dvh w-full bg-aegean-mist">
      <ParentGateModal
        open
        title="Parent Corner Gate"
        onSuccess={() => unlockParentGate()}
        onClose={() => navigate('/profiles', { replace: true })}
      />
    </div>
  );
}

function RequireGuest({ children }: { children: ReactNode }) {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);

  if (authUser) {
    return <Navigate to={accountRole === 'teacher' ? '/teacher' : '/profiles'} replace />;
  }

  return <>{children}</>;
}

function InviteRouteGuard() {
  const { code } = useParams<{ code?: string }>();
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const setPendingInviteCode = usePlatformStore((s) => s.setPendingInviteCode);
  const teacherToastShownRef = useRef<boolean>(false);

  useEffect(() => {
    if (!authUser) return;
    if (accountRole === 'teacher') {
      if (!teacherToastShownRef.current) {
        teacherToastShownRef.current = true;
        showToast({
          message: 'Parent invites require a Parent account',
          subMessage:
            'Sign out of your Teacher account or open this link with your personal Parent email.',
          tone: 'gold',
        });
      }
      return;
    }
    if (code) {
      setPendingInviteCode(code);
    }
  }, [accountRole, authUser, code, setPendingInviteCode]);

  if (!authUser) {
    return <WelcomeAuthScreen />;
  }

  if (accountRole === 'teacher') {
    return <Navigate to="/teacher" replace />;
  }

  return <Navigate to="/profiles" replace />;
}

function RequireRole({
  role,
  requireChild = false,
  children,
}: {
  role: AccountRole;
  requireChild?: boolean;
  children: ReactNode;
}) {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const childCount = usePlatformStore((s) => s.children.length);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  if (role === 'teacher') {
    if (accountRole !== 'teacher') {
      return <Navigate to="/profiles" replace />;
    }
    return <>{children}</>;
  }

  if (accountRole === 'teacher') {
    return <Navigate to="/teacher" replace />;
  }

  if (requireChild && childCount === 0) {
    return <Navigate to="/profiles" replace />;
  }

  return <>{children}</>;
}

function DefaultRoleRedirect() {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  return <Navigate to={accountRole === 'teacher' ? '/teacher' : '/profiles'} replace />;
}

/**
 * Smooth cross-fade route wrapper: gently fades out & in between pages
 * without jarring snaps or layout flashes.
 */
function AnimatedRoutes() {
  const location = useLocation();
  const authInitialized = usePlatformStore((s) => s.authInitialized);
  const consentChoice = useCookieConsentStore((s) => s.choice);
  const [displayLocation, setDisplayLocation] = useState(location);
  const [stage, setStage] = useState<'in' | 'out'>('in');

  useEffect(() => {
    trackAdultProductEvent('page_view', location.pathname);
  }, [location.pathname, consentChoice]);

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

  const isImmediatePublicRoute =
    location.pathname === '/preview/story' ||
    location.pathname === '/auth/callback' ||
    location.pathname === '/auth/reset' ||
    location.pathname === '/privacy' ||
    location.pathname === '/terms' ||
    location.pathname === '/schools-privacy' ||
    location.pathname === '/cookies' ||
    displayLocation.pathname === '/preview/story' ||
    displayLocation.pathname === '/auth/callback' ||
    displayLocation.pathname === '/auth/reset' ||
    displayLocation.pathname === '/privacy' ||
    displayLocation.pathname === '/terms' ||
    displayLocation.pathname === '/schools-privacy' ||
    displayLocation.pathname === '/cookies';

  if (!authInitialized && !isImmediatePublicRoute) {
    return <CycladicLoadingScreen />;
  }

  return (
    <div
      className={`h-dvh w-full overflow-hidden transition-opacity duration-150 ease-out ${
        stage === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div key={displayLocation.pathname} className="myth-page-enter h-full w-full">
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes location={displayLocation}>
          {/* Public Routes */}
          <Route
            path="/welcome"
            element={
              <RequireGuest>
                <WelcomeAuthScreen />
              </RequireGuest>
            }
          />
          <Route path="/invite/:code" element={<InviteRouteGuard />} />
          <Route path="/auth/callback" element={<AuthCallbackScreen />} />
          <Route path="/auth/reset" element={<ResetPasswordScreen />} />
          <Route path="/preview/story" element={<StoryTimeScreen guestPreview />} />
          <Route path="/privacy" element={<PrivacyPolicyScreen />} />
          <Route path="/terms" element={<TermsOfUseScreen />} />
          <Route path="/schools-privacy" element={<SchoolPrivacySummaryScreen />} />
          <Route path="/cookies" element={<CookiePolicyScreen />} />

          {/* Parent-only Routes */}
          <Route
            path="/profiles"
            element={
              <RequireRole role="parent">
                <ProfileSwitchScreen />
              </RequireRole>
            }
          />
          <Route
            path="/parent"
            element={
              <RequireRole role="parent">
                <ProtectedParentRoute />
              </RequireRole>
            }
          />
          <Route
            path="/kid"
            element={
              <RequireRole role="parent" requireChild>
                <Navigate to="/kid/home" replace />
              </RequireRole>
            }
          />
          <Route
            path="/kid/home"
            element={
              <RequireRole role="parent" requireChild>
                <ChildHomeScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/map"
            element={
              <RequireRole role="parent" requireChild>
                <OdysseyMapScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/village"
            element={
              <RequireRole role="parent" requireChild>
                <Suspense fallback={<OpenWorldLoadingFallback />}>
                  <OpenWorldVillageScreen />
                </Suspense>
              </RequireRole>
            }
          />
          <Route
            path="/kid/stories"
            element={
              <RequireRole role="parent" requireChild>
                <StoryTimeScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/games"
            element={
              <RequireRole role="parent" requireChild>
                <MiniGamesScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/alphabet"
            element={
              <RequireRole role="parent" requireChild>
                <AlphabetHomeworkScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/alphabet/:letterId"
            element={
              <RequireRole role="parent" requireChild>
                <AlphabetHomeworkScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/middle"
            element={
              <RequireRole role="parent" requireChild>
                <Navigate to="/kid/middle-school" replace />
              </RequireRole>
            }
          />
          <Route
            path="/kid/middle-school"
            element={
              <RequireRole role="parent" requireChild>
                <MiddleSchoolHubScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/middle-school/:levelId"
            element={
              <RequireRole role="parent" requireChild>
                <MiddleSchoolHubScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/gcse"
            element={
              <RequireRole role="parent" requireChild>
                <GcseHubScreen />
              </RequireRole>
            }
          />
          <Route
            path="/kid/gcse/:levelId"
            element={
              <RequireRole role="parent" requireChild>
                <GcseHubScreen />
              </RequireRole>
            }
          />

          {/* Teacher-only Route */}
          <Route
            path="/teacher"
            element={
              <RequireRole role="teacher">
                <TeacherPortalScreen />
              </RequireRole>
            }
          />

          {/* Default & Catch-all */}
          <Route path="/" element={<DefaultRoleRedirect />} />
          <Route path="*" element={<DefaultRoleRedirect />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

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

  return (
    <BrowserRouter>
      <MythToastContainer />
      <CookieConsentBanner />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
