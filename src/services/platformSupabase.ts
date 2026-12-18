/**
 * Mythiko Chorio EU Supabase Service (eu-west-3 Paris)
 * Backwards-compatible barrel re-exporting domain services under `src/services/supabase/`.
 */
export { isUuid, type AudienceTier } from './supabase/shared';
export { fetchSharedCatalog, type CloudCatalogBundle } from './supabase/catalogService';
export {
  ensureAdultBootstrap,
  getCurrentAuthSession,
  resendVerificationEmail,
  signInWithEmail,
  signOutAccount,
  signUpAdultAccount,
  type AuthSessionSummary,
} from './supabase/authService';
export {
  createCloudParentInvite,
  createCloudSchool,
  createCloudTeacherClassroom,
  joinCloudSchoolByCode,
  previewCloudClassInvite,
  updateCloudSchoolBranding,
  uploadSchoolLogoFile,
} from './supabase/schoolAndClassroomService';
export {
  createCloudChildProfile,
  deleteClassLevelRelease,
  deleteCloudFamilyData,
  exportCloudFamilyData,
  linkCloudChildByClassCode,
  persistCloudLevelCompletion,
  persistCloudMiniGameScore,
  postCloudClassStory,
  recordCloudLaurelAward,
  recordCloudStorySession,
  subscribeClassroomRealtime,
  unlinkCloudChildFromClass,
  updateCloudFamilySettings,
  upsertClassLevelRelease,
  upsertCloudLevelRelease,
} from './supabase/familyAndProgressService';
export {
  hydrateCloudAccountState,
  type HydratedCloudState,
} from './supabase/hydrationService';
export {
  fetchClassroomAnalytics,
  fetchClassroomHomeworkProgress,
  type ClassroomAnalyticsBundle,
  type StudentAnalyticsSummary,
} from './supabase/classroomAnalyticsService';
