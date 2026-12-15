import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Lock,
  Maximize2,
  Minimize2,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { MythAvatar, MythBadge, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import {
  VILLAGE_TROPHIES,
  getUnlockedTrophiesForChild,
  isTrophyUnlockedForChild,
  type VillageTrophyDef,
} from '../../core/villageTrophies';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';
import { saveCloudRoomState, saveLocalRoomState } from '../../services/roomPersistence';
import { playPlayCornerFanfare } from '../../services/soundEffects';
import { usePlatformStore } from '../../store/usePlatformStore';
import { useRoomStore } from '../../store/useRoomStore';
import { showToast } from '../../store/useToastStore';

export function OpenWorldVillageScreen() {
  const navigate = useNavigate();
  const [playCornerCelebrationCount, setPlayCornerCelebrationCount] = useState(0);
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);

  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const authUser = usePlatformStore((s) => s.authUser);
  const unlockTrophyWithStars = usePlatformStore((s) => s.unlockTrophyWithStars);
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

  const unlockedCount = getUnlockedTrophiesForChild(activeChild).length;

  const handleUnlockTrophy = (trophy: VillageTrophyDef) => {
    if (!activeChild) return;
    const res = unlockTrophyWithStars(activeChild.id, trophy.id);
    if (res.ok) {
      playGreekAudio('ui_bravo');
      showToast({
        message: `Ξεκλειδώθηκε! • ${trophy.giftNameEl}`,
        subMessage: `${trophy.giftNameEn} added to your 3D Shelf!`,
        tone: 'gold',
      });
    } else {
      playTactileSfx('lock');
      showToast({
        message: 'Χρειάζονται περισσότερα αστέρια • Need More Stars',
        subMessage: res.error,
        tone: 'danger',
      });
    }
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-amber-50">
      <RoomScene onEnterPlayCorner={handleEnterPlayCorner} />
      <KidControls playCornerCelebrationCount={playCornerCelebrationCount} hudHidden={hudHidden} />

      {/* Immersive Hide-HUD corner pills vs. full Mythiko Chorio top bar */}
      {hudHidden ? (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-[max(env(safe-area-inset-left),0.75rem)] pr-[max(env(safe-area-inset-right),0.75rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-6 sm:pt-[calc(env(safe-area-inset-top)+1.25rem)]">
          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              navigate('/kid/home');
            }}
            aria-label="Αρχική • Home"
            title="Home"
            className="myth-tactile pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border-2 border-aegean-cobalt/40 bg-cycladic-white/80 text-aegean-navy shadow-[0_3px_0_#072F63] backdrop-blur-md"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              setHudHidden(false);
            }}
            aria-label="Εμφάνιση • Show HUD"
            title="Show HUD"
            className="myth-tactile pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-aegean-cobalt/40 bg-cycladic-white/80 px-3.5 py-1.5 text-[13px] font-black text-aegean-navy shadow-[0_3px_0_#072F63] backdrop-blur-md"
          >
            <Minimize2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <span>Show HUD</span>
          </button>
        </div>
      ) : (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-start pr-40 pl-[max(env(safe-area-inset-left),0.75rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:pr-56 sm:pl-[max(env(safe-area-inset-left),1.5rem)] sm:pt-[calc(env(safe-area-inset-top)+1.25rem)]"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
            <MythButton
              variant="white"
              size="portal"
              icon={<ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.6} aria-hidden="true" />}
              onClick={() => navigate('/kid/home')}
              title="Home"
              aria-label="Αρχική • Home"
              className="pointer-events-auto min-h-[40px] px-3 py-1.5 text-[13.5px] sm:min-h-[46px] sm:px-5 sm:text-[15px]"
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
                <span className="max-w-[165px] truncate text-[13px] font-black text-aegean-navy sm:max-w-none sm:text-[15px]">
                  {activeChild.displayName} • {activeChild.starBalance} ★
                </span>
              </div>
            ) : null}

            <MythButton
              variant="gold"
              size="portal"
              icon={<Trophy className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} aria-hidden="true" />}
              onClick={() => setTrophiesOpen(true)}
              aria-label={`Έπαθλα • Trophies (${unlockedCount}/${VILLAGE_TROPHIES.length})`}
              title="Village Trophies & Star Shop"
              className="pointer-events-auto min-h-[40px] px-3 py-1.5 text-[13px] text-aegean-navy sm:min-h-[46px] sm:px-4 sm:text-[14.5px]"
            >
              Έπαθλα • Trophies ({unlockedCount}/{VILLAGE_TROPHIES.length})
            </MythButton>

            <button
              type="button"
              onClick={() => {
                playTactileSfx('pop');
                setHudHidden(true);
              }}
              aria-label="Εστίαση • Hide HUD"
              title="Εστίαση • Hide HUD"
              className="myth-tactile myth-btn-white pointer-events-auto inline-flex min-h-[40px] items-center gap-1.5 rounded-[14px] px-2.5 py-1.5 text-[13px] font-extrabold sm:min-h-[46px] sm:px-3.5"
            >
              <Maximize2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span className="hidden md:inline">Εστίαση</span>
            </button>
          </div>
        </div>
      )}

      {/* Village Trophies & Star Shop Modal */}
      <MythModal
        open={trophiesOpen}
        onClose={() => setTrophiesOpen(false)}
        ariaLabelledBy="village-trophies-title"
        maxWidthClass="max-w-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="village-trophies-title"
                className="text-xl font-black text-aegean-navy sm:text-2xl"
              >
                Βιτρίνα Χωριού • Village Trophies
              </h2>
              {activeChild ? (
                <MythBadge tone="gold" className="tabular-nums">
                  <Star className="h-4 w-4 fill-aegean-navy" strokeWidth={2.4} aria-hidden="true" />
                  {activeChild.starBalance} ★
                </MythBadge>
              ) : null}
            </div>
            <p className="mt-1.5 text-sm font-bold text-aegean-navy-muted">
              Κέρδισε έπαθλα στον Χάρτη Οδύσσειας &amp; στα Μικρά Παιχνίδια, ή ξεκλείδωσέ τα με τα αστέρια σου (★) για να λάμψουν στη 3D βιτρίνα σου!
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playTactileSfx('pop');
              setTrophiesOpen(false);
            }}
            aria-label="Κλείσιμο • Close Village Trophies"
            className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {VILLAGE_TROPHIES.map((trophy) => {
            const unlocked = isTrophyUnlockedForChild(activeChild, trophy);
            const canAfford = (activeChild?.starBalance ?? 0) >= trophy.starCost;

            return (
              <div
                key={trophy.id}
                className={`myth-panel-static flex flex-col justify-between gap-3 rounded-[22px] p-4 ${
                  unlocked ? 'bg-olive-tint/60' : 'bg-cycladic-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-aegean-border bg-olympus-cream">
                    <img
                      src={trophy.imageSrc}
                      alt={trophy.giftNameEn}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-[16px] font-black text-aegean-navy">
                          {trophy.giftNameEl}
                        </h3>
                        <p className="truncate text-[13px] font-extrabold text-aegean-cobalt">
                          {trophy.giftNameEn}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => playGreekAudio(trophy.audioId)}
                        aria-label={`Άκουσε στα Ελληνικά • Listen to ${trophy.giftNameEl}`}
                        title="Listen in Greek"
                        className="myth-tactile myth-btn-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      >
                        <Volume2 className="h-4 w-4 text-aegean-cobalt" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
                      {trophy.sourceLabelEl} • {trophy.sourceLabelEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  {unlocked ? (
                    <MythBadge tone="olive" className="w-full justify-center py-1.5">
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                      <span>✓ Στη 3D Βιτρίνα • On 3D Shelf</span>
                    </MythBadge>
                  ) : canAfford ? (
                    <MythButton
                      variant="gold"
                      size="portal"
                      icon={<Sparkles className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                      onClick={() => handleUnlockTrophy(trophy)}
                      className="w-full min-h-[42px] py-2 text-[14px] text-aegean-navy"
                    >
                      Ξεκλείδωσε • {trophy.starCost} ★
                    </MythButton>
                  ) : (
                    <span className="myth-locked-flat inline-flex w-full items-center justify-center gap-1.5 rounded-[14px] px-3 py-2 text-[13px] font-extrabold">
                      <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                      <span>Χρειάζονται {trophy.starCost} ★ • Play Games/Map</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </MythModal>
    </main>
  );
}

export default OpenWorldVillageScreen;
