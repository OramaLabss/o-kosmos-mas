import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  isUuid: vi.fn<() => boolean>(() => true),
  fetchSharedCatalog: vi.fn<() => void>(),
  ensureAdultBootstrap: vi.fn<() => void>(),
  getCurrentAuthSession: vi.fn<() => void>(),
  resendVerificationEmail: vi.fn<() => void>(),
  signInWithEmail: vi.fn<() => void>(),
  signOutAccount: vi.fn<() => void>(),
  signUpAdultAccount: vi.fn<() => void>(),
  createCloudParentInvite: vi.fn<() => void>(),
  createCloudSchool: vi.fn<() => void>(),
  createCloudTeacherClassroom: vi.fn<() => void>(),
  joinCloudSchoolByCode: vi.fn<() => void>(),
  previewCloudClassInvite: vi.fn<() => void>(),
  updateCloudSchoolBranding: vi.fn<() => void>(),
  uploadSchoolLogoFile: vi.fn<() => void>(),
  createCloudChildProfile: vi.fn<() => void>(),
  deleteClassLevelRelease: vi.fn<() => void>(),
  deleteCloudFamilyData: vi.fn<() => void>(),
  exportCloudFamilyData: vi.fn<() => void>(),
  linkCloudChildByClassCode: vi.fn<() => void>(),
  persistCloudLevelCompletion: vi.fn<() => void>(),
  persistCloudMiniGameScore: vi.fn<() => void>(),
  postCloudClassStory: vi.fn<() => void>(),
  recordCloudLaurelAward: vi.fn<() => void>(),
  recordCloudStorySession: vi.fn<() => void>(),
  subscribeClassroomRealtime: vi.fn<() => void>(),
  unlinkCloudChildFromClass: vi.fn<() => void>(),
  updateCloudFamilySettings: vi.fn<() => void>(),
  upsertClassLevelRelease: vi.fn<() => void>(),
  upsertCloudLevelRelease: vi.fn<() => void>(),
  hydrateCloudAccountState: vi.fn<() => void>(),
  fetchClassroomAnalytics: vi.fn<() => void>(),
  fetchClassroomHomeworkProgress: vi.fn<() => void>(),
}));

vi.mock('../supabase/shared', () => ({ isUuid: mocks.isUuid }));
vi.mock('../supabase/catalogService', () => ({ fetchSharedCatalog: mocks.fetchSharedCatalog }));
vi.mock('../supabase/authService', () => ({
  ensureAdultBootstrap: mocks.ensureAdultBootstrap,
  getCurrentAuthSession: mocks.getCurrentAuthSession,
  resendVerificationEmail: mocks.resendVerificationEmail,
  signInWithEmail: mocks.signInWithEmail,
  signOutAccount: mocks.signOutAccount,
  signUpAdultAccount: mocks.signUpAdultAccount,
}));
vi.mock('../supabase/schoolAndClassroomService', () => ({
  createCloudParentInvite: mocks.createCloudParentInvite,
  createCloudSchool: mocks.createCloudSchool,
  createCloudTeacherClassroom: mocks.createCloudTeacherClassroom,
  joinCloudSchoolByCode: mocks.joinCloudSchoolByCode,
  previewCloudClassInvite: mocks.previewCloudClassInvite,
  updateCloudSchoolBranding: mocks.updateCloudSchoolBranding,
  uploadSchoolLogoFile: mocks.uploadSchoolLogoFile,
}));
vi.mock('../supabase/familyAndProgressService', () => ({
  createCloudChildProfile: mocks.createCloudChildProfile,
  deleteClassLevelRelease: mocks.deleteClassLevelRelease,
  deleteCloudFamilyData: mocks.deleteCloudFamilyData,
  exportCloudFamilyData: mocks.exportCloudFamilyData,
  linkCloudChildByClassCode: mocks.linkCloudChildByClassCode,
  persistCloudLevelCompletion: mocks.persistCloudLevelCompletion,
  persistCloudMiniGameScore: mocks.persistCloudMiniGameScore,
  postCloudClassStory: mocks.postCloudClassStory,
  recordCloudLaurelAward: mocks.recordCloudLaurelAward,
  recordCloudStorySession: mocks.recordCloudStorySession,
  subscribeClassroomRealtime: mocks.subscribeClassroomRealtime,
  unlinkCloudChildFromClass: mocks.unlinkCloudChildFromClass,
  updateCloudFamilySettings: mocks.updateCloudFamilySettings,
  upsertClassLevelRelease: mocks.upsertClassLevelRelease,
  upsertCloudLevelRelease: mocks.upsertCloudLevelRelease,
}));
vi.mock('../supabase/hydrationService', () => ({
  hydrateCloudAccountState: mocks.hydrateCloudAccountState,
}));
vi.mock('../supabase/classroomAnalyticsService', () => ({
  fetchClassroomAnalytics: mocks.fetchClassroomAnalytics,
  fetchClassroomHomeworkProgress: mocks.fetchClassroomHomeworkProgress,
}));

import * as platformSupabase from '../platformSupabase';

describe('platformSupabase barrel re-exports', () => {
  it('re-exports every domain service symbol faithfully', () => {
    const exportedMap: Record<string, unknown> = { ...platformSupabase };
    for (const [key, fn] of Object.entries(mocks)) {
      expect(exportedMap[key]).toBe(fn);
    }
  });
});
