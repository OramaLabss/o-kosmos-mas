import type {
  Classroom,
  ClassStoryPost,
  LaurelPointEvent,
  ReleaseStatus,
} from '../../core/types';
import {
  checkParentPin,
  createCloudWeeklyQuest,
  deleteCloudWeeklyQuest,
  fetchActiveWeeklyQuests,
  fetchParentPinStatus,
  saveParentPin,
} from '../../services/accountServices';
import { setAudioMuted } from '../../services/mythAudio';
import {
  deleteClassLevelRelease,
  isUuid,
  postCloudClassStory,
  recordCloudLaurelAward,
  updateCloudFamilySettings,
  upsertClassLevelRelease,
} from '../../services/platformSupabase';
import {
  EMPTY_ACCOUNT_STATE,
  saveSoundMuted,
  type PlatformSliceCreator,
  type PlatformStoreState,
} from './types';

type ClassroomAndSettingsActions = Pick<
  PlatformStoreState,
  | 'setClassReleaseStatus'
  | 'unlockLevel'
  | 'scheduleLevelRelease'
  | 'scheduleBatchLevelRelease'
  | 'lockLevel'
  | 'removeLevelRelease'
  | 'awardLaurelPoints'
  | 'postClassStory'
  | 'updateFamilySettings'
  | 'toggleSoundMuted'
  | 'unlockParentGate'
  | 'lockParentGate'
  | 'resetAccountState'
  | 'refreshParentPinStatus'
  | 'verifyParentPin'
  | 'setParentPin'
  | 'refreshWeeklyQuests'
  | 'createWeeklyQuest'
  | 'deleteWeeklyQuest'
>;

export const createClassroomAndSettingsSlice: PlatformSliceCreator<
  ClassroomAndSettingsActions
> = (set, get) => ({
  setClassReleaseStatus: (levelId, status, releaseAt = null, dueAt = null) => {
    if (status === 'locked') {
      get().lockLevel(levelId);
      return;
    }
    const active = get().classroom;
    if (!active) return;

    const resolvedReleaseAt =
      status === 'scheduled' ? (releaseAt ?? '2026-10-14T08:00:00Z') : releaseAt;
    const existingDueAt = active.releases[levelId]?.dueAt ?? null;
    const resolvedDueAt = dueAt ?? existingDueAt;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status: 'locked' as ReleaseStatus,
        releaseAt: null,
        dueAt: null,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status,
            releaseAt: resolvedReleaseAt,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, status, resolvedReleaseAt, resolvedDueAt);
    }
  },

  unlockLevel: (levelId, dueAtIso = null) => {
    const active = get().classroom;
    if (!active) return;

    const releaseAt = new Date().toISOString();
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status: 'unlocked' as ReleaseStatus,
        releaseAt,
        dueAt: resolvedDueAt,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status: 'unlocked',
            releaseAt,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, 'unlocked', releaseAt, resolvedDueAt);
    }
  },

  scheduleLevelRelease: (levelId, releaseAtIso, dueAtIso = null) => {
    const active = get().classroom;
    if (!active || !releaseAtIso || Number.isNaN(new Date(releaseAtIso).getTime())) return;

    const status: ReleaseStatus = new Date(releaseAtIso) <= new Date() ? 'unlocked' : 'scheduled';
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const existing = state.classroom.releases[levelId] ?? {
        levelId,
        status,
        releaseAt: releaseAtIso,
        dueAt: resolvedDueAt,
        completedCount: 0,
        playingCount: 0,
      };
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: {
          ...state.classroom.releases,
          [levelId]: {
            ...existing,
            status,
            releaseAt: releaseAtIso,
            dueAt: resolvedDueAt,
          },
        },
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void upsertClassLevelRelease(active.id, levelId, status, releaseAtIso, resolvedDueAt);
    }
  },

  scheduleBatchLevelRelease: (levelIds, releaseAtIso, dueAtIso = null) => {
    const active = get().classroom;
    if (
      !active ||
      levelIds.length === 0 ||
      !releaseAtIso ||
      Number.isNaN(new Date(releaseAtIso).getTime())
    ) {
      return;
    }

    const status: ReleaseStatus = new Date(releaseAtIso) <= new Date() ? 'unlocked' : 'scheduled';
    const resolvedDueAt = dueAtIso ?? null;

    set((state) => {
      if (!state.classroom) return state;
      const nextReleases = { ...state.classroom.releases };
      for (const levelId of levelIds) {
        const existing = nextReleases[levelId] ?? {
          levelId,
          status,
          releaseAt: releaseAtIso,
          dueAt: resolvedDueAt,
          completedCount: 0,
          playingCount: 0,
        };
        nextReleases[levelId] = {
          ...existing,
          status,
          releaseAt: releaseAtIso,
          dueAt: resolvedDueAt,
        };
      }
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: nextReleases,
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      for (const levelId of levelIds) {
        void upsertClassLevelRelease(active.id, levelId, status, releaseAtIso, resolvedDueAt);
      }
    }
  },

  lockLevel: (levelId) => {
    const active = get().classroom;
    if (!active) return;

    set((state) => {
      if (!state.classroom) return state;
      const nextReleases = { ...state.classroom.releases };
      delete nextReleases[levelId];
      const updatedClassroom: Classroom = {
        ...state.classroom,
        releases: nextReleases,
      };
      return {
        classroom: updatedClassroom,
        classrooms: state.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
      };
    });

    if (get().authUser && isUuid(active.id)) {
      void deleteClassLevelRelease(active.id, levelId);
    }
  },

  removeLevelRelease: (levelId) => {
    get().lockLevel(levelId);
  },

  awardLaurelPoints: (studentId, skillName, points = 1, note) => {
    const state = get();
    if (!state.classroom) return;
    const student = state.classroom.students.find((s) => s.id === studentId);
    if (!student) return;

    const safePoints = Number.isFinite(points) ? Math.max(1, Math.min(50, Math.round(points))) : 1;
    const eventNote = note?.trim() || `Earned +${safePoints} ${skillName} Laurel Points in class!`;
    const newEvent: LaurelPointEvent = {
      id: `evt-${Date.now()}`,
      childId: student.linkedChildId ?? student.id,
      childName: student.displayName,
      skillName,
      points: safePoints,
      note: eventNote,
      createdAtLabel: 'Just now',
    };

    const newPost: ClassStoryPost = {
      id: `post-${Date.now()}`,
      classroomId: state.classroom.id,
      authorName: state.classroom.teacherDisplayName,
      schoolName: state.classroom.schoolName,
      childName: student.displayName,
      message: `${student.displayName} earned +${safePoints} ${skillName} Laurel Points — ${eventNote}`,
      createdAtLabel: 'Just now',
    };

    set((s) => {
      if (!s.classroom) return s;
      const updatedClassroom: Classroom = {
        ...s.classroom,
        students: s.classroom.students.map((st) =>
          st.id === studentId ? { ...st, laurelPoints: st.laurelPoints + safePoints } : st,
        ),
      };
      return {
        classroom: updatedClassroom,
        classrooms: s.classrooms.map((c) =>
          c.id === updatedClassroom.id ? updatedClassroom : c,
        ),
        children: s.children.map((c) =>
          student.linkedChildId && c.id === student.linkedChildId
            ? { ...c, laurelPoints: c.laurelPoints + safePoints }
            : c,
        ),
        laurelEvents: [newEvent, ...s.laurelEvents],
        classStoryPosts: [newPost, ...s.classStoryPosts],
      };
    });

    if (
      state.authUser &&
      isUuid(state.classroom.id) &&
      isUuid(student.linkedChildId ?? student.id)
    ) {
      void recordCloudLaurelAward({
        classroomId: state.classroom.id,
        childId: student.linkedChildId ?? student.id,
        skillName,
        points: safePoints,
        note: newPost.message,
        authorName: state.classroom.teacherDisplayName,
      });
    }
  },

  postClassStory: (message) => {
    const trimmed = typeof message === 'string' ? message.trim() : '';
    const { classroom, authUser } = get();
    if (!trimmed || !classroom) return;

    set((s) => {
      if (!s.classroom) return s;
      return {
        classStoryPosts: [
          {
            id: `post-${Date.now()}`,
            classroomId: s.classroom.id,
            authorName: s.classroom.teacherDisplayName,
            schoolName: s.classroom.schoolName,
            message: trimmed,
            createdAtLabel: 'Just now',
          },
          ...s.classStoryPosts,
        ],
      };
    });

    if (authUser && isUuid(classroom.id)) {
      void postCloudClassStory(classroom.id, classroom.teacherDisplayName, trimmed);
    }
  },

  updateFamilySettings: (patch) => {
    const safePatch = { ...patch };
    if (safePatch.dailyLimitMinutes !== undefined) {
      if (Number.isFinite(safePatch.dailyLimitMinutes)) {
        safePatch.dailyLimitMinutes = Math.max(5, Math.min(240, Math.round(safePatch.dailyLimitMinutes)));
      } else {
        delete safePatch.dailyLimitMinutes;
      }
    }
    set((s) => ({ family: { ...s.family, ...safePatch } }));

    const fid = get().cloudFamilyId;
    if (get().authUser && fid) {
      void updateCloudFamilySettings(fid, safePatch);
    }
  },

  toggleSoundMuted: () => {
    const next = !get().soundMuted;
    saveSoundMuted(next);
    setAudioMuted(next);
    set({ soundMuted: next });
  },

  unlockParentGate: () => set({ parentGateUnlocked: true }),
  lockParentGate: () => set({ parentGateUnlocked: false }),

  resetAccountState: () => {
    set({ ...EMPTY_ACCOUNT_STATE });
  },

  refreshParentPinStatus: async () => {
    if (!get().authUser || get().accountRole !== 'parent') return;
    const res = await fetchParentPinStatus();
    if (res.ok) set({ parentPinSet: Boolean(res.pinSet) });
  },

  verifyParentPin: async (pin) => {
    const res = await checkParentPin(pin);
    if (res.ok) set({ parentGateUnlocked: true, parentPinSet: true });
    else if (res.pinSet === false) set({ parentPinSet: false });
    return res;
  },

  setParentPin: async (newPin, currentPin) => {
    const res = await saveParentPin(newPin, currentPin);
    if (res.ok) set({ parentPinSet: true, parentGateUnlocked: true });
    return res;
  },

  refreshWeeklyQuests: async () => {
    const cid = get().classroom?.id;
    if (!cid || !get().authUser) {
      set({ weeklyQuests: [] });
      return;
    }
    const quests = await fetchActiveWeeklyQuests(cid);
    // Ignore stale responses if the teacher switched class meanwhile
    if (get().classroom?.id === cid) set({ weeklyQuests: quests });
  },

  createWeeklyQuest: async (input) => {
    const { authUser, classroom } = get();
    if (!authUser || !classroom) return { ok: false, error: 'Select a classroom first.' };
    const res = await createCloudWeeklyQuest({
      ...input,
      classroomId: classroom.id,
      createdByUserId: authUser.userId,
    });
    if (res.ok) await get().refreshWeeklyQuests();
    return res;
  },

  deleteWeeklyQuest: async (questId) => {
    const ok = await deleteCloudWeeklyQuest(questId);
    if (ok) set((s) => ({ weeklyQuests: s.weeklyQuests.filter((q) => q.id !== questId) }));
    return ok;
  },
});
