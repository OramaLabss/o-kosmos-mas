import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import { VILLAGE_STAR_PROPS, isVillagePropUnlocked } from '../../core/villageStarShop';
import { VILLAGE_TROPHIES, isTrophyUnlockedForChild } from '../../core/villageTrophies';
import type { ChildProfile } from '../../core/types';
import {
  createCloudChildProfile,
  isUuid,
  linkCloudChildByClassCode,
  persistCloudLevelCompletion,
  persistCloudMiniGameScore,
  unlinkCloudChildFromClass,
} from '../../services/platformSupabase';
import { savePendingInvite, type PlatformSliceCreator, type PlatformStoreState } from './types';

type ChildAndProgressActions = Pick<
  PlatformStoreState,
  | 'selectChild'
  | 'addChild'
  | 'linkChildToClassCode'
  | 'unlinkChildFromClass'
  | 'completeLevel'
  | 'recordMiniGameResult'
  | 'awardStoryCompletion'
  | 'unlockTrophyWithStars'
  | 'unlockVillagePropWithStars'
>;

export const createChildAndProgressSlice: PlatformSliceCreator<ChildAndProgressActions> = (
  set,
  get,
) => ({
  selectChild: (childId) => {
    set({ activeChildId: childId });
  },

  addChild: async ({ displayName, age, wearable, companion, classCode }) => {
    const cleanName = displayName.trim();
    if (!cleanName) {
      return { ok: false, linkedToClass: false, error: 'Please enter a name for your explorer.' };
    }
    const normalizedCode = (classCode ?? '').trim().toUpperCase();
    const { cloudFamilyId, classroom } = get();

    // Cloud-backed parent account path (production)
    if (cloudFamilyId) {
      const cloudChildId = await createCloudChildProfile({
        familyId: cloudFamilyId,
        displayName: cleanName,
        age,
        wearable,
        companion,
      });
      if (!cloudChildId) {
        return {
          ok: false,
          linkedToClass: false,
          error: "We couldn't save your child's profile right now. Please try again in a moment.",
        };
      }

      const newChild: ChildProfile = {
        id: cloudChildId,
        displayName: cleanName,
        age,
        classroomId: null,
        wearable,
        companion,
        starBalance: 0,
        laurelPoints: 0,
        dailyMinutesToday: 0,
        completedLevelIds: [],
        levelStars: {},
        unlockedGifts: [],
      };

      set((state) => ({
        children: [...state.children, newChild],
        activeChildId: cloudChildId,
      }));

      let linkedToClass = false;
      let linkError: string | undefined;
      if (normalizedCode) {
        const linkRes = await linkCloudChildByClassCode(cloudChildId, normalizedCode);
        if (linkRes.ok) {
          linkedToClass = true;
          savePendingInvite(null);
          set({ pendingInviteCode: null });
          await get().refreshCloudState();
        } else {
          linkError = linkRes.error;
        }
      }

      return { ok: true, linkedToClass, error: linkError };
    }

    // Local / unit-test in-memory path (no seed data)
    const matchesLocalClass =
      Boolean(normalizedCode) &&
      Boolean(classroom) &&
      normalizedCode === classroom!.classCode.toUpperCase();

    const tempId = `child-${Date.now()}`;
    const newChild: ChildProfile = {
      id: tempId,
      displayName: cleanName,
      age,
      classroomId: matchesLocalClass && classroom ? classroom.id : null,
      wearable,
      companion,
      starBalance: 0,
      laurelPoints: 0,
      dailyMinutesToday: 0,
      completedLevelIds: [],
      levelStars: {},
      unlockedGifts: [],
    };

    set((state) => ({
      children: [...state.children, newChild],
      activeChildId: newChild.id,
    }));

    return { ok: true, linkedToClass: matchesLocalClass };
  },

  linkChildToClassCode: async (childId, rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return { ok: false, error: 'Please enter a class code or invite code.' };

    const { classroom, authUser } = get();

    // Production cloud linking: validates against BOTH parent_invites.invite_code AND classrooms.class_code
    if (authUser && isUuid(childId)) {
      const res = await linkCloudChildByClassCode(childId, code);
      if (!res.ok) {
        return { ok: false, error: res.error ?? `Code "${code}" not found.` };
      }
      savePendingInvite(null);
      set({ pendingInviteCode: null });
      await get().refreshCloudState();
      return { ok: true };
    }

    // Local / unit-test fallback
    if (!classroom || code !== classroom.classCode.toUpperCase()) {
      return { ok: false, error: `Class code "${code}" not found.` };
    }
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId ? { ...c, classroomId: classroom.id } : c,
      ),
    }));
    return { ok: true };
  },

  unlinkChildFromClass: (childId) => {
    set((state) => ({
      children: state.children.map((c) => (c.id === childId ? { ...c, classroomId: null } : c)),
    }));

    if (get().authUser && isUuid(childId)) {
      void unlinkCloudChildFromClass(childId, get().cloudFamilyId).then(() => {
        void get().refreshCloudState();
      });
    }
  },

  completeLevel: (childId, levelId, stars = 3) => {
    const safeStars = Number.isFinite(stars) ? Math.max(0, Math.min(3, Math.round(stars))) : 3;
    const levels = get().cloudLevels.length > 0 ? get().cloudLevels : CURRICULUM_LEVELS;
    const level = levels.find((l) => l.id === levelId);
    let updatedBalance = 0;
    let matchedChild = false;

    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        matchedChild = true;
        const alreadyDone = c.completedLevelIds.includes(levelId);
        const prevStars = c.levelStars[levelId] ?? 0;
        const nextStars = Math.max(prevStars, safeStars);
        const earnedDelta = Math.max(0, nextStars - prevStars);
        const nextGifts =
          level?.rewardGiftLabel && !c.unlockedGifts.includes(level.rewardGiftLabel)
            ? [...c.unlockedGifts, level.rewardGiftLabel]
            : c.unlockedGifts;
        updatedBalance = c.starBalance + (alreadyDone ? earnedDelta : nextStars);

        return {
          ...c,
          completedLevelIds: alreadyDone ? c.completedLevelIds : [...c.completedLevelIds, levelId],
          levelStars: { ...c.levelStars, [levelId]: nextStars },
          starBalance: updatedBalance,
          unlockedGifts: nextGifts,
        };
      }),
    }));

    if (matchedChild && get().authUser && isUuid(childId)) {
      void persistCloudLevelCompletion({
        childId,
        levelId,
        islandId: level?.islandName.toLowerCase().replace(/\s+/g, '_') ?? levelId,
        starsEarned: safeStars,
        newStarBalance: updatedBalance,
        souvenir: level?.rewardGiftLabel
          ? {
              type: level.id,
              labelEl: level.rewardGiftLabelEl,
              labelEn: level.rewardGiftLabel,
            }
          : undefined,
      });
    }
  },

  recordMiniGameResult: (childId, result) => {
    let updatedBalance = 0;
    let matchedChild = false;
    const starsToAdd = Number.isFinite(result.starsEarned)
      ? Math.max(1, Math.min(3, Math.round(result.starsEarned)))
      : 1;
    const clampedScore = Number.isFinite(result.score)
      ? Math.max(0, Math.min(100, Math.round(result.score)))
      : 0;

    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        matchedChild = true;
        updatedBalance = c.starBalance + starsToAdd;
        const nextGifts =
          result.souvenir && !c.unlockedGifts.includes(result.souvenir.labelEn)
            ? [...c.unlockedGifts, result.souvenir.labelEn]
            : c.unlockedGifts;
        const prevStats = c.miniGameStats ?? { gamesPlayed: 0, totalScore: 0, averageScore: 0 };
        const gamesPlayed = prevStats.gamesPlayed + 1;
        const totalScore = prevStats.totalScore + clampedScore;
        const averageScore = Math.round(totalScore / gamesPlayed);
        return {
          ...c,
          starBalance: updatedBalance,
          unlockedGifts: nextGifts,
          miniGameStats: {
            gamesPlayed,
            totalScore,
            averageScore,
          },
        };
      }),
    }));

    if (result.levelId) {
      get().completeLevel(childId, result.levelId, starsToAdd);
    }

    if (matchedChild && get().authUser && isUuid(childId)) {
      const latestBalance =
        get().children.find((c) => c.id === childId)?.starBalance ?? updatedBalance;
      void persistCloudMiniGameScore({
        childId,
        result,
        newStarBalance: latestBalance,
      });
    }
  },

  awardStoryCompletion: (childId, storyId, stars = 2) => {
    let updatedBalance = 0;
    let matchedChild = false;
    const safeStars = Number.isFinite(stars) ? Math.max(1, Math.min(3, Math.round(stars))) : 2;
    set((state) => ({
      children: state.children.map((c) => {
        if (c.id !== childId) return c;
        matchedChild = true;
        updatedBalance = c.starBalance + safeStars;
        return {
          ...c,
          starBalance: updatedBalance,
        };
      }),
    }));

    if (matchedChild && get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'story_time',
          levelId: `story_${storyId}`,
          starsEarned: safeStars,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 60,
          hintsUsed: 0,
          attempts: 1,
        },
        newStarBalance: updatedBalance,
      });
    }
  },

  unlockTrophyWithStars: (childId, trophyId) => {
    const trophy = VILLAGE_TROPHIES.find((t) => t.id === trophyId);
    if (!trophy) return { ok: false, error: 'Trophy not found.' };
    const child = get().children.find((c) => c.id === childId);
    if (!child) return { ok: false, error: 'Explorer profile not found.' };
    if (isTrophyUnlockedForChild(child, trophy)) {
      return { ok: true };
    }
    if (child.starBalance < trophy.starCost) {
      return {
        ok: false,
        error: `Needs ${trophy.starCost} ★ (you have ${child.starBalance} ★).`,
      };
    }

    const updatedBalance = Math.max(0, child.starBalance - trophy.starCost);
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId
          ? {
              ...c,
              starBalance: updatedBalance,
              unlockedGifts: [...c.unlockedGifts, trophy.giftNameEn],
            }
          : c,
      ),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'open_world_village',
          levelId: `trophy_${trophy.id}`,
          starsEarned: 1,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 1,
          hintsUsed: 0,
          attempts: 1,
          souvenir: {
            type: trophy.id,
            labelEl: trophy.giftNameEl,
            labelEn: trophy.giftNameEn,
          },
        },
        newStarBalance: updatedBalance,
      });
    }

    return { ok: true };
  },

  unlockVillagePropWithStars: (childId, propId) => {
    const prop = VILLAGE_STAR_PROPS.find((p) => p.id === propId);
    if (!prop) return { ok: false, error: 'Village prop not found.' };
    const child = get().children.find((c) => c.id === childId);
    if (!child) return { ok: false, error: 'Explorer profile not found.' };
    if (isVillagePropUnlocked(child, prop)) {
      return { ok: true };
    }
    if (child.starBalance < prop.starCost) {
      return {
        ok: false,
        error: `Needs ${prop.starCost} ★ (you have ${child.starBalance} ★).`,
      };
    }

    const updatedBalance = Math.max(0, child.starBalance - prop.starCost);
    set((state) => ({
      children: state.children.map((c) =>
        c.id === childId
          ? {
              ...c,
              starBalance: updatedBalance,
              unlockedGifts: [...c.unlockedGifts, prop.id],
            }
          : c,
      ),
    }));

    if (get().authUser && isUuid(childId)) {
      void persistCloudMiniGameScore({
        childId,
        result: {
          gameType: 'listen_match',
          islandId: 'open_world_village',
          levelId: `village_prop_${prop.id}`,
          starsEarned: 1,
          score: 100,
          accuracy: 1,
          timeSpentSecs: 1,
          hintsUsed: 0,
          attempts: 1,
          souvenir: {
            type: prop.id,
            labelEl: prop.nameEl,
            labelEn: prop.nameEn,
          },
        },
        newStarBalance: updatedBalance,
      });
    }

    return { ok: true };
  },
});
