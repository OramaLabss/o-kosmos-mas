import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Compass,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { RoomScene } from '../../components/canvas/RoomScene';
import { KidControls } from '../../components/ui/KidControls';
import { MythAvatar, MythBadge, MythButton, MythModal } from '../../components/ui/MythPrimitives';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import {
  VILLAGE_ZONES,
  buildScavengerHuntRound,
  getVillageZoneById,
  type VillageDiscoveryItem,
  type VillageZoneId,
} from '../../core/villageScavengerHunt';
import {
  VILLAGE_TROPHIES,
  getUnlockedTrophiesForChild,
  isTrophyUnlockedForChild,
  type VillageTrophyDef,
} from '../../core/villageTrophies';
import { trackChildLearningEvent } from '../../services/analyticsTracker';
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
  const [activeZoneId, setActiveZoneId] = useState<VillageZoneId>('home');
  const [tappedWord, setTappedWord] = useState<{ wordId: GreekAudioId; stamp: number } | null>(null);
  const [huntActive, setHuntActive] = useState(true);
  const [huntExpanded, setHuntExpanded] = useState(true);
  const [huntItems, setHuntItems] = useState<VillageDiscoveryItem[]>(() => buildScavengerHuntRound());
  const [huntIndex, setHuntIndex] = useState(0);
  const [huntComplete, setHuntComplete] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const huntAudioTimerRef = useRef<number | null>(null);

  const childrenList = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const authUser = usePlatformStore((s) => s.authUser);
  const unlockTrophyWithStars = usePlatformStore((s) => s.unlockTrophyWithStars);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);
  const activeChild = childrenList.find((c) => c.id === activeChildId) ?? childrenList[0];

  const currentState = useRoomStore((s) => s.currentState);
  const moveCharacter = useRoomStore((s) => s.moveCharacter);
  const loadRoomForChild = useRoomStore((s) => s.loadRoomForChild);
  const clearAuthSession = useRoomStore((s) => s.clearAuthSession);
  const setSyncStatus = useRoomStore((s) => s.setSyncStatus);

  // Auto-clear the floating bilingual word pill after 4.5s
  useEffect(() => {
    if (!tappedWord) return;
    const timer = window.setTimeout(() => {
      setTappedWord(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [tappedWord]);

  // Clean up any delayed celebration cue on unmount
  useEffect(() => {
    return () => {
      if (huntAudioTimerRef.current !== null) {
        window.clearTimeout(huntAudioTimerRef.current);
      }
    };
  }, []);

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
  const currentTarget = !huntComplete ? huntItems[huntIndex] ?? null : null;
  const currentTargetEntry = currentTarget ? GREEK_AUDIO_CATALOG[currentTarget.wordId] : null;
  const currentTargetZone = currentTarget ? getVillageZoneById(currentTarget.zoneId) : null;
  const tappedWordEntry = tappedWord ? GREEK_AUDIO_CATALOG[tappedWord.wordId] : null;

  const scheduleDelayedGreekCue = useCallback((cueId: GreekAudioId) => {
    if (huntAudioTimerRef.current !== null) {
      window.clearTimeout(huntAudioTimerRef.current);
    }
    huntAudioTimerRef.current = window.setTimeout(() => {
      playGreekAudio(cueId);
      huntAudioTimerRef.current = null;
    }, 450);
  }, []);

  const handleVillageWordTap = useCallback(
    (wordId: GreekAudioId) => {
      const entry = GREEK_AUDIO_CATALOG[wordId];
      if (!entry) return;

      playGreekAudio(wordId);
      setTappedWord({ wordId, stamp: Date.now() });

      trackChildLearningEvent({
        childId: activeChild?.id,
        classroomId: activeChild?.classroomId,
        eventType: 'village_interaction',
        targetId: wordId,
      });

      const target = huntActive && !huntComplete ? huntItems[huntIndex] : null;
      if (!target || wordId !== target.wordId) return;

      const isFinalTarget = huntIndex >= huntItems.length - 1;
      showToast({
        message: `Βρήκες: ${entry.el}!`,
        subMessage: `${entry.en} • ${huntIndex + 1}/${huntItems.length}`,
        tone: 'olive',
      });

      if (isFinalTarget) {
        setHuntComplete(true);
        setHintVisible(false);
        if (activeChild?.id) {
          recordMiniGameResult(activeChild.id, {
            gameType: 'listen_match',
            islandId: 'open_world_village',
            levelId: 'village_scavenger_hunt',
            starsEarned: 3,
            score: 100,
            accuracy: 1,
            timeSpentSecs: 90,
            hintsUsed: 0,
            attempts: 4,
          });
        }
        scheduleDelayedGreekCue('ui_telos_paichnidiou');
      } else {
        setHuntIndex((idx) => idx + 1);
        setHintVisible(false);
        scheduleDelayedGreekCue('ui_bravo');
      }
    },
    [
      activeChild?.id,
      activeChild?.classroomId,
      huntActive,
      huntComplete,
      huntItems,
      huntIndex,
      recordMiniGameResult,
      scheduleDelayedGreekCue,
    ],
  );

  const handleStartNewHunt = useCallback(() => {
    playGreekAudio('ui_pame');
    setHuntItems(buildScavengerHuntRound());
    setHuntIndex(0);
    setHuntComplete(false);
    setHintVisible(false);
    setHuntActive(true);
    setHuntExpanded(true);
  }, []);

  const handleJumpToZone = useCallback(
    (zoneId: VillageZoneId, targetPos: [number, number, number]) => {
      playTactileSfx('pop');
      setActiveZoneId(zoneId);
      moveCharacter(targetPos);
    },
    [moveCharacter],
  );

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
      <RoomScene onEnterPlayCorner={handleEnterPlayCorner} onWordTap={handleVillageWordTap} />
      <KidControls playCornerCelebrationCount={playCornerCelebrationCount} hudHidden={hudHidden} />

      {/* Non-shifting floating bilingual Greek word pill at top-center */}
      {tappedWordEntry ? (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-40 flex justify-center px-3 sm:top-[calc(env(safe-area-inset-top)+5.25rem)]">
          <div
            role="status"
            aria-live="polite"
            className="myth-panel-static pointer-events-auto flex max-w-[min(92vw,380px)] items-center gap-3 rounded-full border-aegean-cobalt bg-cycladic-white/95 py-1.5 pr-2 pl-4 shadow-lg backdrop-blur-md"
          >
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-black text-aegean-navy sm:text-[15.5px]">
                {tappedWordEntry.el} • {tappedWordEntry.en}
              </div>
              {tappedWordEntry.phonetic ? (
                <div className="truncate text-[11.5px] font-bold italic text-aegean-cobalt">
                  {tappedWordEntry.phonetic}
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => {
                playGreekAudio(tappedWordEntry.id);
                setTappedWord({ wordId: tappedWordEntry.id, stamp: Date.now() });
              }}
              aria-label={`Άκουσε ξανά: ${tappedWordEntry.el} • Replay ${tappedWordEntry.en}`}
              title="Replay Greek Pronunciation"
              className="myth-tactile myth-btn-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <Volume2 className="h-4 w-4 text-aegean-cobalt" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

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

      {/* Sleek non-overlapping Quick Zone Jump Bar & Greek Scavenger Hunt HUD */}
      {!hudHidden && (
        <>
          {/* 1. Quick Room / Garden Jump Bar */}
          <nav
            aria-label="Γρήγορη Μετάβαση • Quick Village Jump"
            className="pointer-events-none fixed inset-x-3 bottom-[10.25rem] z-20 flex justify-start sm:inset-x-auto sm:bottom-[7.5rem] sm:left-6 sm:max-w-[calc(100vw-18rem)] lg:max-w-[calc(100vw-31rem)]"
          >
            <div className="myth-panel-static pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full bg-cycladic-white/95 p-1.5 backdrop-blur-md">
              {VILLAGE_ZONES.map((zone) => {
                const isActive = activeZoneId === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleJumpToZone(zone.id, zone.targetPos)}
                    aria-label={`${zone.labelEl} • ${zone.labelEn}`}
                    aria-pressed={isActive}
                    title={`${zone.labelEl} • ${zone.labelEn}`}
                    className={`myth-tactile inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-black sm:text-[13px] ${
                      isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                    }`}
                  >
                    <span aria-hidden="true">{zone.emoji}</span>
                    <span>{zone.labelEl}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* 2. Greek Scavenger Hunt Pill (toggleable compact card) */}
          <aside
            aria-label="Κυνήγι Θησαυρού • Greek Scavenger Hunt"
            className="pointer-events-none fixed right-3 bottom-[13.75rem] z-30 flex flex-col items-end md:top-[calc(env(safe-area-inset-top)+5.25rem)] md:right-6 md:bottom-auto"
          >
            {!huntExpanded ? (
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  setHuntExpanded(true);
                  setHuntActive(true);
                }}
                aria-label="Άνοιγμα Κυνηγιού Θησαυρού • Open Greek Scavenger Hunt"
                className="myth-tactile myth-btn-gold pointer-events-auto inline-flex min-h-[42px] items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-black text-aegean-navy"
              >
                <Compass className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                {huntComplete ? (
                  <span>Μπράβο! +3 ★</span>
                ) : currentTarget && currentTargetEntry ? (
                  <span>
                    {currentTarget.emoji} {currentTargetEntry.el} • {huntIndex + 1}/{huntItems.length}
                  </span>
                ) : (
                  <span>Αποστολή • Hunt</span>
                )}
              </button>
            ) : (
              <div className="myth-panel-static pointer-events-auto w-[min(calc(100vw-1.5rem),296px)] rounded-[22px] bg-cycladic-white/95 p-3 backdrop-blur-md">
                {huntComplete ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <MythBadge tone="gold" className="px-2.5 py-0.5 text-[12px]">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        <span>4/4 • Ολοκληρώθηκε!</span>
                      </MythBadge>
                      <button
                        type="button"
                        onClick={() => {
                          playTactileSfx('pop');
                          setHuntExpanded(false);
                        }}
                        aria-label="Ελαχιστοποίηση αποστολής • Minimize Hunt"
                        className="myth-tactile myth-btn-white flex h-8 w-8 items-center justify-center rounded-full"
                      >
                        <ChevronDown className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      role="status"
                      className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold px-3 py-2 text-center text-[14px] font-black text-aegean-navy"
                    >
                      Μπράβο, {activeChild?.displayName ?? 'Εξερευνητή'}! +3 ★
                    </div>

                    <MythButton
                      variant="olive"
                      size="sm"
                      icon={<RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                      onClick={handleStartNewHunt}
                      className="w-full min-h-[40px]"
                    >
                      Νέα Αποστολή • New Hunt
                    </MythButton>
                  </div>
                ) : currentTarget && currentTargetEntry && currentTargetZone ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <MythBadge tone="gold" className="px-2.5 py-0.5 text-[12px] tabular-nums">
                          {huntIndex + 1}/{huntItems.length}
                        </MythBadge>
                        <span className="text-[12px] font-extrabold text-aegean-navy-muted">
                          Κυνήγι • Hunt
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playTactileSfx('pop');
                          setHuntExpanded(false);
                        }}
                        aria-label="Ελαχιστοποίηση αποστολής • Minimize Hunt"
                        title="Minimize"
                        className="myth-tactile myth-btn-white flex h-8 w-8 items-center justify-center rounded-full"
                      >
                        <ChevronDown className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-[14.5px] font-black leading-snug text-aegean-navy">
                      Βρες: {currentTargetEntry.el} • Find: {currentTargetEntry.en} {currentTarget.emoji}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => playGreekAudio(currentTarget.wordId)}
                        aria-label={`Άκουσε στα Ελληνικά: ${currentTargetEntry.el} • Hear Greek`}
                        className="myth-tactile myth-btn-cobalt inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[12px] px-2.5 py-1.5 text-[12.5px] font-extrabold"
                      >
                        <Volume2 className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        <span>Άκου • Hear</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playTactileSfx('pop');
                          setHintVisible((v) => !v);
                        }}
                        aria-expanded={hintVisible}
                        aria-label="Βοήθεια • Hint"
                        className="myth-tactile myth-btn-gold inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[12px] px-3 py-1.5 text-[12.5px] font-extrabold text-aegean-navy"
                      >
                        <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        <span>Βοήθεια</span>
                      </button>
                    </div>

                    {hintVisible ? (
                      <div className="rounded-xl border border-aegean-border bg-aegean-mist px-2.5 py-2 text-[12px] leading-snug text-aegean-navy">
                        <div className="font-black">
                          {currentTargetZone.emoji} {currentTargetZone.labelEl} • {currentTargetZone.labelEn}
                        </div>
                        <div className="mt-0.5 font-bold text-aegean-navy-muted">
                          {currentTarget.hintEl} • {currentTarget.hintEn}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </aside>
        </>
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
