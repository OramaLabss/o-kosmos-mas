import { beforeEach, describe, expect, it } from 'vitest';
import { CURRICULUM_LEVELS, resolveLevelState } from '../../core/levelRelease';
import { usePlatformStore } from '../usePlatformStore';

describe('usePlatformStore — Family, School Sync & Controlled Level Release', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetDemoData();
  });

  it('initializes with dual-mode siblings (Elena linked to OAK-204, Nikos in Family Mode)', () => {
    const state = usePlatformStore.getState();
    const elena = state.children.find((c) => c.displayName === 'Elena');
    const nikos = state.children.find((c) => c.displayName === 'Nikos');
    expect(elena?.classroomId).toBe(state.classroom.id);
    expect(nikos?.classroomId).toBeNull();
  });

  it('immediately unlocks Level 6 for Elena when teacher toggles release status', () => {
    const level6 = CURRICULUM_LEVELS[5];
    const store = usePlatformStore.getState();
    store.completeLevel('child-elena', 'level-5', 3);

    // Before teacher unlock, Level 6 is scheduled in the future -> teacher_locked
    let s = usePlatformStore.getState();
    let elena = s.children.find((c) => c.id === 'child-elena')!;
    expect(
      resolveLevelState({
        classroomId: elena.classroomId,
        level: level6,
        completedLevelIds: new Set(elena.completedLevelIds),
        prevLevelId: 'level-5',
        classRelease: s.classroom.releases['level-6'],
        now: new Date('2026-10-01T08:00:00Z'),
      }),
    ).toBe('teacher_locked');

    // Teacher clicks Unlock Now -> immediately playable!
    s.setClassReleaseStatus('level-6', 'unlocked');
    s = usePlatformStore.getState();
    elena = s.children.find((c) => c.id === 'child-elena')!;
    expect(
      resolveLevelState({
        classroomId: elena.classroomId,
        level: level6,
        completedLevelIds: new Set(elena.completedLevelIds),
        prevLevelId: 'level-5',
        classRelease: s.classroom.releases['level-6'],
        now: new Date('2026-10-01T08:00:00Z'),
      }),
    ).toBe('current');
  });

  it('links and unlinks a child via Class Code OAK-204', () => {
    const store = usePlatformStore.getState();
    const bad = store.linkChildToClassCode('child-nikos', 'WRONG-999');
    expect(bad.ok).toBe(false);

    const good = store.linkChildToClassCode('child-nikos', 'oak-204');
    expect(good.ok).toBe(true);
    expect(usePlatformStore.getState().children.find((c) => c.id === 'child-nikos')?.classroomId).toBe(
      usePlatformStore.getState().classroom.id,
    );

    usePlatformStore.getState().unlinkChildFromClass('child-nikos');
    expect(
      usePlatformStore.getState().children.find((c) => c.id === 'child-nikos')?.classroomId,
    ).toBeNull();
  });

  it('awards Laurel Points and publishes directly to Class Story', () => {
    const beforePts = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!.laurelPoints;
    const beforePosts = usePlatformStore.getState().classStoryPosts.length;

    usePlatformStore
      .getState()
      .awardLaurelPoints('stu-elena', 'Curiosity', 2, 'Loved exploring Delphi!');

    const after = usePlatformStore.getState();
    expect(after.children.find((c) => c.id === 'child-elena')!.laurelPoints).toBe(beforePts + 2);
    expect(after.classStoryPosts.length).toBe(beforePosts + 1);
    expect(after.classStoryPosts[0].message).toContain('Curiosity');
  });

  it('awards stars and Village Gifts when completing an Odyssey level', () => {
    const beforeStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!.starBalance;

    usePlatformStore.getState().completeLevel('child-elena', 'level-5', 3);

    const elena = usePlatformStore.getState().children.find((c) => c.id === 'child-elena')!;
    expect(elena.completedLevelIds).toContain('level-5');
    expect(elena.starBalance).toBe(beforeStars + 3);
    expect(elena.unlockedGifts).toContain('Athena Owl Perch');
  });

  it('guards Parent Gate lock and unlock transitions', () => {
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(false);
    usePlatformStore.getState().unlockParentGate();
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(true);
    usePlatformStore.getState().lockParentGate();
    expect(usePlatformStore.getState().parentGateUnlocked).toBe(false);
  });

  it('records mini-game stars, unlocks souvenirs, and completes linked Odyssey levels', () => {
    const before = usePlatformStore.getState().children.find((c) => c.id === 'child-nikos')!;
    const beforeStars = before.starBalance;

    usePlatformStore.getState().recordMiniGameResult('child-nikos', {
      gameType: 'letter_builder',
      levelId: 'level-3',
      starsEarned: 3,
      score: 95,
      accuracy: 0.95,
      timeSpentSecs: 42,
      hintsUsed: 0,
      attempts: 5,
      souvenir: {
        type: 'olympus_scroll',
        labelEl: 'Πάπυρος Σοφίας',
        labelEn: 'Scroll of Wisdom',
      },
    });

    const after = usePlatformStore.getState().children.find((c) => c.id === 'child-nikos')!;
    expect(after.starBalance).toBeGreaterThanOrEqual(beforeStars + 3);
    expect(after.unlockedGifts).toContain('Scroll of Wisdom');
    expect(after.completedLevelIds).toContain('level-3');
  });

  it('awards story completion stars when a child reaches Aesop moral', () => {
    const beforeStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!.starBalance;

    usePlatformStore.getState().awardStoryCompletion('child-elena', 'tortoise-and-hare', 2);

    const afterStars = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!.starBalance;
    expect(afterStars).toBe(beforeStars + 2);
  });

  it('unlocks a 3D Village Trophy using earned stars and guards insufficient balances', () => {
    const beforeElena = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!;
    const beforeStars = beforeElena.starBalance; // 24 ★

    const okRes = usePlatformStore
      .getState()
      .unlockTrophyWithStars('child-elena', 'trophy_golden_lyre'); // costs 6 ★
    expect(okRes.ok).toBe(true);

    const afterElena = usePlatformStore
      .getState()
      .children.find((c) => c.id === 'child-elena')!;
    expect(afterElena.starBalance).toBe(beforeStars - 6);
    expect(afterElena.unlockedGifts).toContain('Golden Lyre');

    // Insufficient star balance check on Nikos (14 ★ vs 16 ★ Odyssey Ship)
    const failRes = usePlatformStore
      .getState()
      .unlockTrophyWithStars('child-nikos', 'trophy_odyssey_ship');
    expect(failRes.ok).toBe(false);
  });
});
