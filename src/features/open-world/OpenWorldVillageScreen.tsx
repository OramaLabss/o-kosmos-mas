import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gift } from 'lucide-react';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { MythAvatar, MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import { saveCloudRoomState, saveLocalRoomState } from '../../services/roomPersistence';
import { playPlayCornerFanfare } from '../../services/soundEffects';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useRoomStore } from '../../store/useRoomStore';

export function OpenWorldVillageScreen() {
  const navigate = useNavigate();
  const [playCornerCelebrationCount, setPlayCornerCelebrationCount] = useState(0);

  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const authUser = usePlatformStore((s) => s.authUser);
  const activeChild = childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  const currentState = useRoomStore((s) => s.currentState);
  const loadRoomForChild = useRoomStore((s) => s.loadRoomForChild);
  const clearAuthSession = useRoomStore((s) => s.clearAuthSession);
  const setSyncStatus = useRoomStore((s) => s.setSyncStatus);

  // Lock viewport scroll and browser gestures only while inside the 3D Open World
  useEffect(() => {
    document.documentElement.dataset.surface = 'open-world';
    return () => {
      delete document.documentElement.dataset.surface;
    };
  }, []);

  const handleEnterPlayCorner = useCallback(() => {
    playPlayCornerFanfare(useRoomStore.getState().soundMuted);
    setPlayCornerCelebrationCount((count) => count + 1);
  }, []);

  // Load each child's isolated 3D village room (localStorage + EU Supabase public.child_rooms)
  useEffect(() => {
    if (!activeChild?.id) return;
    void loadRoomForChild(activeChild.id, authUser?.email ?? null);
    return () => {
      if (!authUser) clearAuthSession();
    };
  }, [activeChild?.id, authUser, loadRoomForChild, clearAuthSession]);

  // Auto-save per-child room locally immediately and debounce EU cloud saves when signed in
  useEffect(() => {
    if (!activeChild?.id) return;
    saveLocalRoomState(currentState, activeChild.id);

    if (!authUser) return;
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void saveCloudRoomState(activeChild.id, currentState).then((ok) => {
        setSyncStatus(ok ? 'synced' : 'local');
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [currentState, activeChild?.id, authUser, setSyncStatus]);

  const giftCount = activeChild?.unlockedGifts.length ?? 0;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-amber-50">
      <RoomScene onEnterPlayCorner={handleEnterPlayCorner} />
      <KidControls playCornerCelebrationCount={playCornerCelebrationCount} />

      {/* Floating Mythiko Chorio top-left navigation overlay (cleanly above KidControls Wearable Rack) */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-start pr-36 pl-[max(env(safe-area-inset-left),0.75rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:pr-56 sm:pl-[max(env(safe-area-inset-left),1.5rem)] sm:pt-[calc(env(safe-area-inset-top)+1.25rem)]"
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <MythButton
            variant="white"
            size="portal"
            icon={<ArrowLeft className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />}
            onClick={() => navigate('/kid/home')}
            title="Home"
            aria-label="Αρχική • Home"
            className="pointer-events-auto min-h-[42px] px-3.5 py-2 text-[14px] sm:min-h-[46px] sm:px-5 sm:text-[15px]"
          >
            Αρχική
          </MythButton>

          {activeChild ? (
            <div className="myth-panel-static pointer-events-auto flex items-center gap-2 rounded-full bg-cycladic-white/95 py-1 pr-3 pl-1.5 backdrop-blur-xs">
              <MythAvatar
                name={activeChild.displayName}
                wearable={activeChild.wearable}
                companion={activeChild.companion}
                size="sm"
              />
              <span className="max-w-[140px] truncate text-[13.5px] font-black text-aegean-navy sm:max-w-none sm:text-[15px]">
                {activeChild.displayName} • Το Χωριό μου
              </span>
              {giftCount > 0 ? (
                <MythBadge tone="gold" className="hidden tabular-nums md:inline-flex" >
                  <Gift className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  {giftCount} {giftCount === 1 ? 'Δώρο' : 'Δώρα'}
                </MythBadge>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export default OpenWorldVillageScreen;
