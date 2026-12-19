import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  DelayedSuspenseFallback,
  PageTransitionShell,
} from './components/layout/PageTransitionShell';
import { CookieConsentBanner } from './components/ui/CookieConsentBanner';
import { MythCrest, ParentGateModal } from './components/ui/MythPrimitives';
import { MythToastContainer } from './components/ui/MythToast';
import { ROUTE_LOADERS, scheduleIdlePrefetch } from './core/routePrefetch';
import { getChildHomePath, type AccountRole } from './core/types';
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

// Route-level code-split screens wired through shared ROUTE_LOADERS so prefetchRoute()
// warms the exact same ES module cache before navigation commits.
const OpenWorldVillageScreen = lazy(ROUTE_LOADERS.OpenWorldVillageScreen);
const ParentHomeScreen = lazy(ROUTE_LOADERS.ParentHomeScreen);
const TeacherPortalScreen = lazy(ROUTE_LOADERS.TeacherPortalScreen);
const PlatformAdminScreen = lazy(ROUTE_LOADERS.PlatformAdminScreen);
const StoryTimeScreen = lazy(ROUTE_LOADERS.StoryTimeScreen);
const AlphabetHomeworkScreen = lazy(ROUTE_LOADERS.AlphabetHomeworkScreen);
const MiddleSchoolHubScreen = lazy(ROUTE_LOADERS.MiddleSchoolHubScreen);
const GcseHubScreen = lazy(ROUTE_LOADERS.GcseHubScreen);
const ChildHomeScreen = lazy(ROUTE_LOADERS.ChildHomeScreen);
const OdysseyMapScreen = lazy(ROUTE_LOADERS.OdysseyMapScreen);
const MiniGamesScreen = lazy(ROUTE_LOADERS.MiniGamesScreen);
const ProfileSwitchScreen = lazy(ROUTE_LOADERS.ProfileSwitchScreen);
const ResetPasswordScreen = lazy(ROUTE_LOADERS.ResetPasswordScreen);
const PrivacyPolicyScreen = lazy(ROUTE_LOADERS.PrivacyPolicyScreen);
const TermsOfUseScreen = lazy(ROUTE_LOADERS.TermsOfUseScreen);
const CookiePolicyScreen = lazy(ROUTE_LOADERS.CookiePolicyScreen);
const SchoolPrivacySummaryScreen = lazy(ROUTE_LOADERS.SchoolPrivacySummaryScreen);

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

function KidDefaultRedirect() {
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0] ?? null;

  return <Navigate to={getChildHomePath(activeChild, classroom)} replace />;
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
 * Smooth GPU-composited route wrapper with delayed Suspense fallback
 * so fast/prefetched transitions feel instant without loading-spinner flashes.
 */
function AnimatedRoutes() {
  const location = useLocation();
  const authInitialized = usePlatformStore((s) => s.authInitialized);
  const consentChoice = useCookieConsentStore((s) => s.choice);

  useEffect(() => {
    trackAdultProductEvent('page_view', location.pathname);
  }, [location.pathname, consentChoice]);

  const isImmediatePublicRoute =
    location.pathname === '/preview/story' ||
    location.pathname === '/auth/callback' ||
    location.pathname === '/auth/reset' ||
    location.pathname === '/privacy' ||
    location.pathname === '/terms' ||
    location.pathname === '/schools-privacy' ||
    location.pathname === '/cookies';

  if (!authInitialized && !isImmediatePublicRoute) {
    return <CycladicLoadingScreen />;
  }

  return (
    <PageTransitionShell>
      <Suspense fallback={<DelayedSuspenseFallback delayMs={180} />}>
        <Routes>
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
                <KidDefaultRedirect />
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
            path="/kid/map/:levelId"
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

          {/* Platform Owner / Admin Console (role-agnostic; verified server-side via platform_admins) */}
          <Route
            path="/admin"
            element={<PlatformAdminScreen />}
          />

          {/* Default & Catch-all */}
          <Route path="/" element={<DefaultRoleRedirect />} />
          <Route path="*" element={<DefaultRoleRedirect />} />
        </Routes>
      </Suspense>
    </PageTransitionShell>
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

  // Quietly warm the most common next screens during browser idle time after first paint
  useEffect(() => {
    return scheduleIdlePrefetch(['/preview/story', '/kid', '/kid/alphabet']);
  }, []);

  return (
    <BrowserRouter>
      <MythToastContainer />
      <CookieConsentBanner />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
