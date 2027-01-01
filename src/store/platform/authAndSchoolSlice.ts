import { AESOP_FABLES, CURRICULUM_LEVELS } from '../../core/levelRelease';
import { DEFAULT_VOCABULARY_WORDS } from '../../core/miniGamesEngine';
import { clearLocalChildLearningEvents } from '../../services/analyticsTracker';
import {
  resolveTeacherSchoolAccess,
  submitSchoolOnboardingRequest,
} from '../../services/schoolAccessService';
import {
  createCloudParentInvite,
  createCloudSchool,
  createCloudTeacherClassroom,
  fetchSharedCatalog,
  hydrateCloudAccountState,
  joinCloudSchoolByCode,
  signOutAccount,
  updateCloudSchoolBranding,
  uploadSchoolLogoFile,
} from '../../services/platformSupabase';
import {
  DEFAULT_FAMILY_SETTINGS,
  EMPTY_ACCOUNT_STATE,
  savePendingInvite,
  type PlatformSliceCreator,
  type PlatformStoreState,
} from './types';

type AuthAndSchoolActions = Pick<
  PlatformStoreState,
  | 'hydratePublicCatalog'
  | 'setAuthInitialized'
  | 'setPendingInviteCode'
  | 'refreshCloudState'
  | 'setAuthSession'
  | 'signOutAndReset'
  | 'createSchool'
  | 'updateSchoolBranding'
  | 'joinSchoolByCode'
  | 'requestSchoolOnboarding'
  | 'resolveSchoolAccess'
  | 'createTeacherClassroom'
  | 'selectClassroom'
  | 'createParentInvite'
>;

export const createAuthAndSchoolSlice: PlatformSliceCreator<AuthAndSchoolActions> = (
  set,
  get,
) => {
  let inFlightRefresh: { key: string; promise: Promise<void> } | null = null;

  return {
  hydratePublicCatalog: async () => {
    try {
      const bundle = await fetchSharedCatalog('ages_4_7');
      if (!bundle) return;
      set({
        cloudCatalogReady: true,
        cloudLevels: bundle.levels.length > 0 ? bundle.levels : CURRICULUM_LEVELS,
        cloudFables: bundle.fables.length > 0 ? bundle.fables : AESOP_FABLES,
        cloudVocabularyWords:
          bundle.vocabularyWords.length > 0 ? bundle.vocabularyWords : DEFAULT_VOCABULARY_WORDS,
        cloudWordCount:
          bundle.wordCount > 0 ? bundle.wordCount : DEFAULT_VOCABULARY_WORDS.length,
      });
    } catch {
      // Keep bundled offline fallback catalog when public catalog fetch fails
    }
  },

  setAuthInitialized: (ready) => set({ authInitialized: ready }),

  setPendingInviteCode: (code) => {
    const normalized = code && code.trim() ? code.trim().toUpperCase() : null;
    savePendingInvite(normalized);
    set({ pendingInviteCode: normalized });
  },

  refreshCloudState: async () => {
    const user = get().authUser;
    if (!user) return;
    const preferredClassroomId = get().classroom?.id ?? null;
    const refreshKey = `${user.userId}:${preferredClassroomId ?? ''}`;
    if (inFlightRefresh && inFlightRefresh.key === refreshKey) {
      return inFlightRefresh.promise;
    }

    const promise = (async () => {
      set({ cloudSyncing: true });
      try {
        const snap = await hydrateCloudAccountState(user.userId, preferredClassroomId);
        if (!snap || get().authUser?.userId !== user.userId) return;

        // Preserve any pending invite from sessionStorage or verified auth metadata (until parent links a child)
        const nextPendingInvite =
          get().pendingInviteCode ??
          (snap.accountRole === 'parent' && snap.children.length === 0 ? snap.pendingInviteCode : null);
        if (nextPendingInvite && nextPendingInvite !== get().pendingInviteCode) {
          savePendingInvite(nextPendingInvite);
        }

        set((s) => ({
          accountRole: snap.accountRole,
          isPlatformAdmin: snap.isPlatformAdmin,
          accountDisplayName: snap.displayName,
          pendingInviteCode: nextPendingInvite,
          pendingSchoolRequest: snap.pendingSchoolRequest,
          cloudFamilyId: snap.familyId,
          teacherOwnsCloudClassroom: snap.teacherOwnsClassroom,
          family: snap.familyPatch ? { ...DEFAULT_FAMILY_SETTINGS, ...snap.familyPatch } : s.family,
          children: snap.children,
          activeChildId:
            snap.children.length > 0
              ? snap.children.some((c) => c.id === s.activeChildId)
                ? s.activeChildId
                : snap.children[0].id
              : '',
          school: snap.school,
          classrooms: snap.classrooms,
          classroom: snap.classroom,
          parentInvites: snap.parentInvites,
          laurelEvents: snap.laurelEvents,
          classStoryPosts: snap.classStoryPosts,
        }));

        await Promise.all([
          get().refreshWeeklyQuests(),
          snap.accountRole === 'parent' ? get().refreshParentPinStatus() : Promise.resolve(),
        ]);
      } finally {
        set({ cloudSyncing: false });
      }
    })().finally(() => {
      if (inFlightRefresh?.promise === promise) {
        inFlightRefresh = null;
      }
    });

    inFlightRefresh = { key: refreshKey, promise };
    return promise;
  },

  setAuthSession: async (user) => {
    if (!user) {
      inFlightRefresh = null;
      set({
        ...EMPTY_ACCOUNT_STATE,
        authUser: null,
        authInitialized: true,
        cloudSyncing: false,
      });
      return;
    }
    set({ authUser: user });
    await get().refreshCloudState();
    set({ authInitialized: true });
  },

  signOutAndReset: async () => {
    inFlightRefresh = null;
    try {
      await signOutAccount();
    } catch {
      // Always clear local session state even if remote sign-out fails offline
    } finally {
      savePendingInvite(null);
      clearLocalChildLearningEvents();
      set({
        ...EMPTY_ACCOUNT_STATE,
        authUser: null,
        pendingInviteCode: null,
        authInitialized: true,
        cloudSyncing: false,
      });
    }
  },

  createSchool: async ({ schoolName, countryCode, logoFile }) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }

    let logoUrl: string | null = null;
    if (logoFile) {
      const uploaded = await uploadSchoolLogoFile(user.userId, logoFile);
      if (!uploaded.ok || !uploaded.publicUrl) {
        return { ok: false, error: uploaded.error ?? 'Could not upload school logo.' };
      }
      logoUrl = uploaded.publicUrl;
    }

    const res = await createCloudSchool({ schoolName, countryCode, logoUrl });
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }
    set({ school: res.school });
    return { ok: true, school: res.school };
  },

  updateSchoolBranding: async ({ schoolName, logoFile, clearLogo }) => {
    const { authUser, school } = get();
    if (!authUser || !school) {
      return { ok: false, error: 'Active school required.' };
    }

    let logoUrl: string | null | undefined;
    if (logoFile) {
      const uploaded = await uploadSchoolLogoFile(authUser.userId, logoFile);
      if (!uploaded.ok || !uploaded.publicUrl) {
        return { ok: false, error: uploaded.error ?? 'Could not upload school logo.' };
      }
      logoUrl = uploaded.publicUrl;
    }

    const res = await updateCloudSchoolBranding({
      schoolId: school.id,
      schoolName,
      logoUrl,
      clearLogo,
    });
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }

    const updated = res.school;
    set((s) => ({
      school: updated,
      classroom: s.classroom
        ? {
            ...s.classroom,
            schoolName: updated.name,
            schoolLogoUrl: updated.logoUrl ?? null,
          }
        : null,
      classrooms: s.classrooms.map((c) => ({
        ...c,
        schoolName: updated.name,
        schoolLogoUrl: updated.logoUrl ?? null,
      })),
    }));

    return { ok: true, school: updated };
  },

  joinSchoolByCode: async (joinCode) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await joinCloudSchoolByCode(joinCode);
    if (!res.ok || !res.school) {
      return { ok: false, error: res.error };
    }
    set({ school: res.school, pendingSchoolRequest: null });
    return { ok: true, school: res.school };
  },

  requestSchoolOnboarding: async (input) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await submitSchoolOnboardingRequest(input);
    if (!res.ok || !res.request) {
      return { ok: false, error: res.error };
    }
    set({ pendingSchoolRequest: res.request });
    return { ok: true, request: res.request };
  },

  resolveSchoolAccess: async () => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, matched: false, error: 'Sign in to a Teacher account first.' };
    }
    const res = await resolveTeacherSchoolAccess();
    if (!res.ok) {
      return { ok: false, matched: false, error: res.error };
    }
    if (res.matched && res.school) {
      set({ school: res.school, pendingSchoolRequest: null });
      await get().refreshCloudState();
      return { ok: true, matched: true, autoLinked: res.autoLinked, school: res.school };
    }
    set({ pendingSchoolRequest: res.pendingRequest ?? null });
    return { ok: true, matched: false };
  },

  createTeacherClassroom: async ({ schoolName, className, teacherDisplayName }) => {
    const user = get().authUser;
    if (!user) {
      return { ok: false, error: 'Sign in to a Teacher account first.' };
    }
    const activeSchool = get().school;
    const res = await createCloudTeacherClassroom({
      teacherUserId: user.userId,
      schoolId: activeSchool?.id ?? null,
      schoolName: activeSchool?.name || schoolName,
      schoolLogoUrl: activeSchool?.logoUrl ?? null,
      className,
      teacherDisplayName: teacherDisplayName || get().accountDisplayName || 'Teacher',
    });
    if (!res.ok || !res.classroom) {
      return { ok: false, error: res.error };
    }
    const created = res.classroom;
    set((s) => ({
      classroom: created,
      classrooms: [created, ...s.classrooms.filter((c) => c.id !== created.id)],
      parentInvites: [],
      laurelEvents: [],
      classStoryPosts: [],
      teacherOwnsCloudClassroom: true,
    }));
    return { ok: true, classCode: created.classCode };
  },

  selectClassroom: async (classroomId) => {
    const target = get().classrooms.find((c) => c.id === classroomId);
    if (!target) return;
    set({ classroom: target });
    if (get().authUser) {
      await get().refreshCloudState();
    }
  },

  createParentInvite: async (input) => {
    const { authUser, classroom, school } = get();
    if (!authUser || !classroom) {
      return { ok: false, error: 'Create or select a classroom first.' };
    }
    const res = await createCloudParentInvite({
      classroomId: classroom.id,
      schoolId: classroom.schoolId ?? school?.id ?? null,
      createdByUserId: authUser.userId,
      invitedEmail: input?.invitedEmail,
      childHintName: input?.childHintName,
    });
    if (!res.ok || !res.invite) {
      return { ok: false, error: res.error };
    }
    set((s) => ({
      parentInvites: [res.invite!, ...s.parentInvites],
    }));
    return { ok: true, invite: res.invite };
  },
  };
};
