import { useCallback, useEffect, useRef, useState } from 'react';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useScavengerHunt } from './useScavengerHunt';
import { useVillagePersistence } from './useVillagePersistence';
import { useVillageRewards } from './useVillageRewards';

const HUD_INITIAL_AUTOHIDE_MS = 4000;

export function useVillageRoomSession() {
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [starShopOpen, setStarShopOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Start visible briefly on open, then auto-hide after a few seconds so the 3D village is unobstructed
  const [hudHidden, setHudHidden] = useState(false);
  const autoHideTimerRef = useRef<number | null>(null);

  const cancelAutoHide = useCallback(() => {
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    autoHideTimerRef.current = window.setTimeout(() => {
      autoHideTimerRef.current = null;
      setHudHidden(true);
    }, HUD_INITIAL_AUTOHIDE_MS);

    return () => {
      cancelAutoHide();
    };
  }, [cancelAutoHide]);

  // Pause auto-hide if the user opens any modal
  useEffect(() => {
    if (settingsOpen || trophiesOpen || starShopOpen) {
      cancelAutoHide();
    }
  }, [settingsOpen, trophiesOpen, starShopOpen, cancelAutoHide]);

  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const authUser = usePlatformStore((s) => s.authUser);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);
  const activeChild = childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  const { playCornerCelebrationCount, handleEnterPlayCorner } = useVillagePersistence({
    childId: activeChild?.id,
    authUserEmail: authUser?.email ?? null,
    isAuthenticated: Boolean(authUser),
  });

  const hunt = useScavengerHunt({
    childId: activeChild?.id,
    classroomId: activeChild?.classroomId ?? undefined,
    recordMiniGameResult,
  });

  const rewards = useVillageRewards({
    activeChild,
    setStarShopOpen,
  });

  // Auto-hide HUD whenever the player taps/interacts with the 3D world on compact screens
  const handleWorldInteract = useCallback(() => {
    cancelAutoHide();
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setHudHidden(true);
    }
  }, [cancelAutoHide]);

  const handleToggleHud = useCallback(() => {
    cancelAutoHide();
    setHudHidden((prev) => !prev);
  }, [cancelAutoHide]);

  const handleHideHud = useCallback(() => {
    cancelAutoHide();
    setHudHidden(true);
  }, [cancelAutoHide]);

  const handleOpenSettings = useCallback(() => {
    cancelAutoHide();
    setHudHidden(true);
    setSettingsOpen(true);
  }, [cancelAutoHide]);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleOpenTrophies = useCallback(() => {
    cancelAutoHide();
    setTrophiesOpen(true);
  }, [cancelAutoHide]);

  const handleCloseTrophies = useCallback(() => {
    setTrophiesOpen(false);
  }, []);

  const handleOpenStarShop = useCallback(() => {
    cancelAutoHide();
    setStarShopOpen(true);
  }, [cancelAutoHide]);

  const handleCloseStarShop = useCallback(() => {
    setStarShopOpen(false);
  }, []);

  const handleExpandHunt = useCallback(() => {
    hunt.setHuntExpanded(true);
    hunt.setHuntActive(true);
  }, [hunt]);

  const handleMinimizeHunt = useCallback(() => {
    hunt.setHuntExpanded(false);
  }, [hunt]);

  const handleToggleHint = useCallback(() => {
    hunt.setHintVisible((visible) => !visible);
  }, [hunt]);

  return {
    activeChild,
    trophiesOpen,
    starShopOpen,
    settingsOpen,
    hudHidden,
    playCornerCelebrationCount,
    handleEnterPlayCorner,
    hunt,
    rewards,
    handleWorldInteract,
    handleToggleHud,
    handleHideHud,
    handleOpenSettings,
    handleCloseSettings,
    handleOpenTrophies,
    handleCloseTrophies,
    handleOpenStarShop,
    handleCloseStarShop,
    handleExpandHunt,
    handleMinimizeHunt,
    handleToggleHint,
  };
}
