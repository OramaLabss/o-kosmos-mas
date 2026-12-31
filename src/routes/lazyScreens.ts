import { lazy } from 'react';
import { ROUTE_LOADERS } from '../core/routePrefetch';

export { AuthCallbackScreen } from '../features/auth/AuthCallbackScreen';
export { WelcomeAuthScreen } from '../features/auth/WelcomeAuthScreen';

// Route-level code-split screens wired through shared ROUTE_LOADERS so prefetchRoute()
// warms the exact same ES module cache before navigation commits.
export const OpenWorldVillageScreen = lazy(ROUTE_LOADERS.OpenWorldVillageScreen);
export const ParentHomeScreen = lazy(ROUTE_LOADERS.ParentHomeScreen);
export const TeacherPortalScreen = lazy(ROUTE_LOADERS.TeacherPortalScreen);
export const PlatformAdminScreen = lazy(ROUTE_LOADERS.PlatformAdminScreen);
export const StoryTimeScreen = lazy(ROUTE_LOADERS.StoryTimeScreen);
export const AlphabetHomeworkScreen = lazy(ROUTE_LOADERS.AlphabetHomeworkScreen);
export const MiddleSchoolHubScreen = lazy(ROUTE_LOADERS.MiddleSchoolHubScreen);
export const GcseHubScreen = lazy(ROUTE_LOADERS.GcseHubScreen);
export const ChildHomeScreen = lazy(ROUTE_LOADERS.ChildHomeScreen);
export const OdysseyMapScreen = lazy(ROUTE_LOADERS.OdysseyMapScreen);
export const MiniGamesScreen = lazy(ROUTE_LOADERS.MiniGamesScreen);
export const ProfileSwitchScreen = lazy(ROUTE_LOADERS.ProfileSwitchScreen);
export const ResetPasswordScreen = lazy(ROUTE_LOADERS.ResetPasswordScreen);
export const PrivacyPolicyScreen = lazy(ROUTE_LOADERS.PrivacyPolicyScreen);
export const TermsOfUseScreen = lazy(ROUTE_LOADERS.TermsOfUseScreen);
export const CookiePolicyScreen = lazy(ROUTE_LOADERS.CookiePolicyScreen);
export const SchoolPrivacySummaryScreen = lazy(ROUTE_LOADERS.SchoolPrivacySummaryScreen);
