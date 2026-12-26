import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  DelayedSuspenseFallback,
  PageTransitionShell,
} from '../components/layout/PageTransitionShell';
import { MythCrest } from '../components/ui/MythPrimitives';
import { trackAdultProductEvent } from '../services/analyticsTracker';
import { useCookieConsentStore } from '../store/useCookieConsentStore';
import { usePlatformStore } from '../store/usePlatformStore';
import {
  DefaultRoleRedirect,
  InviteRouteGuard,
  KidDefaultRedirect,
  ProtectedParentRoute,
  RequireChild,
  RequireGuest,
  RequireParent,
  RequireTeacher,
} from './RouteGuards';
import {
  AlphabetHomeworkScreen,
  AuthCallbackScreen,
  ChildHomeScreen,
  CookiePolicyScreen,
  GcseHubScreen,
  MiddleSchoolHubScreen,
  MiniGamesScreen,
  OdysseyMapScreen,
  OpenWorldVillageScreen,
  PlatformAdminScreen,
  PrivacyPolicyScreen,
  ProfileSwitchScreen,
  ResetPasswordScreen,
  SchoolPrivacySummaryScreen,
  StoryTimeScreen,
  TeacherPortalScreen,
  TermsOfUseScreen,
  WelcomeAuthScreen,
} from './lazyScreens';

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

/**
 * Smooth GPU-composited route wrapper with delayed Suspense fallback
 * so fast/prefetched transitions feel instant without loading-spinner flashes.
 */
export function AppRoutes() {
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
              <RequireParent>
                <ProfileSwitchScreen />
              </RequireParent>
            }
          />
          <Route
            path="/parent"
            element={
              <RequireParent>
                <ProtectedParentRoute />
              </RequireParent>
            }
          />
          <Route
            path="/kid"
            element={
              <RequireChild>
                <KidDefaultRedirect />
              </RequireChild>
            }
          />
          <Route
            path="/kid/home"
            element={
              <RequireChild>
                <ChildHomeScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/map"
            element={
              <RequireChild>
                <OdysseyMapScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/map/:levelId"
            element={
              <RequireChild>
                <OdysseyMapScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/village"
            element={
              <RequireChild>
                <Suspense fallback={<OpenWorldLoadingFallback />}>
                  <OpenWorldVillageScreen />
                </Suspense>
              </RequireChild>
            }
          />
          <Route
            path="/kid/stories"
            element={
              <RequireChild>
                <StoryTimeScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/games"
            element={
              <RequireChild>
                <MiniGamesScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/alphabet"
            element={
              <RequireChild>
                <AlphabetHomeworkScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/alphabet/:letterId"
            element={
              <RequireChild>
                <AlphabetHomeworkScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/middle"
            element={
              <RequireChild>
                <Navigate to="/kid/middle-school" replace />
              </RequireChild>
            }
          />
          <Route
            path="/kid/middle-school"
            element={
              <RequireChild>
                <MiddleSchoolHubScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/middle-school/:levelId"
            element={
              <RequireChild>
                <MiddleSchoolHubScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/gcse"
            element={
              <RequireChild>
                <GcseHubScreen />
              </RequireChild>
            }
          />
          <Route
            path="/kid/gcse/:levelId"
            element={
              <RequireChild>
                <GcseHubScreen />
              </RequireChild>
            }
          />

          {/* Teacher-only Route */}
          <Route
            path="/teacher"
            element={
              <RequireTeacher>
                <TeacherPortalScreen />
              </RequireTeacher>
            }
          />

          {/* Platform Owner / Admin Console (role-agnostic; verified server-side via platform_admins) */}
          <Route path="/admin" element={<PlatformAdminScreen />} />

          {/* Default & Catch-all */}
          <Route path="/" element={<DefaultRoleRedirect />} />
          <Route path="*" element={<DefaultRoleRedirect />} />
        </Routes>
      </Suspense>
    </PageTransitionShell>
  );
}
