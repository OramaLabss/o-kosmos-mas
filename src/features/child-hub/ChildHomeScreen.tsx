import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Compass,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { KidBottomNav } from '../../components/navigation/KidBottomNav';
import {
  BilingualLabel,
  GreekWordChip,
  MythAvatar,
  MythBadge,
  MythButton,
  MythCrest,
} from '../../components/ui/MythPrimitives';
import { SchoolBrandPill } from '../../components/ui/SchoolBrandBadge';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';
import { CURRICULUM_LEVELS, resolveLevelState } from '../../core/levelRelease';
import { playGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';

const HERO_COMPANIONS: {
  id: 'pegasus' | 'owl' | 'dolphin';
  audioId: GreekAudioId;
  imgSrc: string;
  el: string;
  en: string;
}[] = [
  {
    id: 'pegasus',
    audioId: 'word_pigasos',
    imgSrc: '/images/mythiko/pegasus.png',
    el: 'Πήγασος',
    en: 'Pegasus',
  },
  {
    id: 'owl',
    audioId: 'word_koukouvagia',
    imgSrc: '/images/mythiko/owl.png',
    el: 'Κουκουβάγια',
    en: 'Owl',
  },
  {
    id: 'dolphin',
    audioId: 'word_delfini',
    imgSrc: '/images/mythiko/dolphin.png',
    el: 'Δελφίνι',
    en: 'Dolphin',
  },
];

export function ChildHomeScreen() {
  const navigate = useNavigate();
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);

  const [activeCompanionAudio, setActiveCompanionAudio] = useState<GreekAudioId | null>(null);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  const { currentLevel, hasUnplayedUnlockedLevel } = useMemo(() => {
    if (!activeChild) {
      return { currentLevel: 1, hasUnplayedUnlockedLevel: false };
    }

    const completedSet = new Set(activeChild.completedLevelIds);
    let resolvedCurrent: number | null = null;
    let foundUnplayedUnlocked = false;

    CURRICULUM_LEVELS.forEach((level, idx) => {
      const prevLevelId = idx > 0 ? CURRICULUM_LEVELS[idx - 1].id : undefined;
      const state = resolveLevelState({
        classroomId: activeChild.classroomId,
        level,
        completedLevelIds: completedSet,
        prevLevelId,
        classRelease: activeChild.classroomId ? classroom?.releases[level.id] : undefined,
      });

      if (state === 'current' || state === 'unlocked') {
        foundUnplayedUnlocked = true;
        if (resolvedCurrent === null || state === 'current') {
          resolvedCurrent = level.levelIndex;
        }
      }
    });

    const fallbackLevel = Math.min(
      CURRICULUM_LEVELS.length,
      activeChild.completedLevelIds.length + 1,
    );

    return {
      currentLevel: resolvedCurrent ?? fallbackLevel,
      hasUnplayedUnlockedLevel: foundUnplayedUnlocked,
    };
  }, [activeChild, classroom?.releases]);

  if (!activeChild) {
    return null;
  }

  const hasVillageGifts = activeChild.unlockedGifts.length > 0;
  const activeSpeechEntry = activeCompanionAudio
    ? GREEK_AUDIO_CATALOG[activeCompanionAudio]
    : null;
  const activeWeeklyQuest =
    activeChild.classroomId && weeklyQuests.length > 0 ? weeklyQuests[0] : null;

  const handlePlayWeeklyQuest = () => {
    if (!activeWeeklyQuest) return;
    if (activeWeeklyQuest.questType === 'story') {
      navigate('/kid/stories');
    } else if (activeWeeklyQuest.questType === 'mini_game') {
      navigate(`/kid/games?game=${activeWeeklyQuest.targetId}`);
    } else {
      navigate('/kid/map');
    }
  };

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#1F7BE0] via-[#409DF2] to-[#9AD7FF]">
      {/* Fluffy white SVG clouds along left and right edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 z-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="xMidYMin slice"
          className="h-[260px] w-full sm:h-[340px]"
        >
          <path
            d="M-24,132 C-24,114 -6,100 16,102 C28,78 60,72 82,88 C96,80 118,88 124,104 C142,106 154,120 152,134 Z"
            fill="#FFFFFF"
            opacity="0.34"
          />
          <path
            d="M28,236 C28,224 40,214 54,216 C64,200 88,196 102,208 C114,202 130,208 134,220 C148,222 156,232 154,242 Z"
            fill="#FFFFFF"
            opacity="0.26"
          />
          <path
            d="M1284,128 C1284,110 1302,96 1324,98 C1338,72 1374,64 1396,82 C1412,74 1434,82 1442,100 C1458,104 1466,118 1464,132 Z"
            fill="#FFFFFF"
            opacity="0.38"
          />
          <path
            d="M1260,256 C1260,242 1274,230 1290,232 C1302,214 1328,208 1344,222 C1358,216 1376,224 1382,238 C1396,240 1404,252 1402,262 Z"
            fill="#FFFFFF"
            opacity="0.28"
          />
        </svg>
      </div>

      {/* Smooth green sunlit meadow base strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-44 bg-gradient-to-t from-[#75B257] via-[#95CA69] to-transparent sm:h-56"
      />

      {/* Real illustrated Cycladic blue-domed villages & olive hills */}
      <img
        src="/images/mythiko/scene_hills_left.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-[78px] left-0 z-0 w-[260px] object-contain sm:bottom-[86px] sm:w-[360px] lg:w-[430px]"
      />
      <img
        src="/images/mythiko/scene_hills_right.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 bottom-[78px] z-0 w-[260px] object-contain sm:bottom-[86px] sm:w-[360px] lg:w-[430px]"
      />

      {/* Pinned Top Bar */}
      <header className="relative shrink-0 z-30 w-full px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 sm:px-6">
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2.5">
          {/* Left: Clickable Child Switch Pill */}
          <button
            type="button"
            onClick={() => navigate('/profiles')}
            aria-label={`Αλλαγή προφίλ από ${activeChild.displayName} (Switch explorer)`}
            className="myth-tactile myth-btn-white inline-flex min-h-[56px] items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 sm:gap-2.5 sm:pr-4"
          >
            <MythAvatar
              name={activeChild.displayName}
              wearable={activeChild.wearable}
              companion={activeChild.companion}
              size="sm"
            />
            <span className="text-[15px] font-black text-aegean-navy sm:text-[16px]">
              {activeChild.displayName}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-aegean-mist px-2.5 py-1 text-[12px] font-extrabold text-aegean-cobalt">
              <ArrowRightLeft className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
              <span>Αλλαγή</span>
              <span className="hidden text-[11px] font-bold text-aegean-navy-muted sm:inline">
                • Switch
              </span>
            </span>
          </button>

          {/* Center: Clickable Mythiko Chorio Wordmark on Tablet/Desktop + Optional School Co-Brand Pill */}
          <div className="hidden min-w-0 items-center gap-2 md:inline-flex">
            <div className="myth-panel-static inline-flex shrink-0 items-center rounded-full px-4 py-1.5">
              <MythCrest clickable primary="el" />
            </div>
            {activeChild?.classroomId && classroom ? (
              <SchoolBrandPill
                schoolName={classroom.schoolName}
                logoUrl={classroom.schoolLogoUrl}
                className="hidden max-w-[240px] lg:inline-flex"
              />
            ) : null}
          </div>

          {/* Right: Olympus Gold Level/Stars Pill + Sound Mute Toggle */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div
              className="inline-flex min-h-[46px] items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3.5 py-1.5 text-[14px] font-black text-aegean-navy tabular-nums sm:px-4 sm:text-[15px]"
              aria-label={`Επίπεδο ${currentLevel}, ${activeChild.starBalance} αστέρια (Level ${currentLevel}, ${activeChild.starBalance} stars)`}
            >
              Επίπεδο {currentLevel} • {activeChild.starBalance} ★
            </div>
            <button
              type="button"
              onClick={toggleSoundMuted}
              aria-label={soundMuted ? 'Άνοιγμα ήχου (Unmute sound)' : 'Σίγαση (Mute sound)'}
              aria-pressed={soundMuted}
              className="myth-tactile myth-btn-white flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
            >
              {soundMuted ? (
                <VolumeX className="h-6 w-6 stroke-[2.5] text-aegean-navy" aria-hidden="true" />
              ) : (
                <Volume2 className="h-6 w-6 stroke-[2.5] text-aegean-cobalt" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        {activeChild?.classroomId && classroom ? (
          <div className="mt-1.5 flex w-full justify-center lg:hidden">
            <SchoolBrandPill
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
            />
          </div>
        ) : null}
      </header>

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto px-3.5 py-3 sm:px-6 sm:py-4">
        <div className="mx-auto flex min-h-full w-full max-w-[1140px] flex-col justify-center gap-4 sm:gap-5">
          {/* Hero Welcome Banner */}
          <section
            aria-label="Hero welcome banner"
            className="rounded-[28px] border-[3px] border-aegean-navy bg-cycladic-white px-4 py-3.5 shadow-[0_5px_0_#0B2545] sm:px-6 sm:py-4"
          >
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:gap-6">
              {/* Clickable Companions on the Left */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                {HERO_COMPANIONS.map((companion) => {
                  const isSelected = activeCompanionAudio === companion.audioId;
                  return (
                    <button
                      key={companion.id}
                      type="button"
                      onClick={() => {
                        setActiveCompanionAudio(companion.audioId);
                        playGreekAudio(companion.audioId);
                      }}
                      aria-label={`Hear ${companion.el} (${companion.en}) in Greek`}
                      className={`myth-tactile inline-flex items-center gap-2 rounded-2xl border-2 border-aegean-cobalt bg-olympus-cream p-1.5 pr-2.5 text-left shadow-[0_3px_0_#0B4F9C] active:translate-y-[2px] active:shadow-[0_1px_0_#0B4F9C] ${
                        isSelected ? 'ring-4 ring-olympus-gold' : 'hover:bg-[#FEF3C7]'
                      }`}
                    >
                      <img
                        src={companion.imgSrc}
                        alt={companion.en}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover sm:h-12 sm:w-12"
                        draggable={false}
                      />
                      <span className="flex flex-col leading-tight">
                        <span className="text-[13px] font-black text-aegean-navy">
                          {companion.el}
                        </span>
                        <span className="text-[11px] font-bold text-aegean-navy-muted">
                          {companion.en}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Bold Greek-first Greeting (swaps in-place with 0px layout shift) */}
              <div className="flex flex-1 items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 md:hidden">
                    <MythCrest clickable primary="el" />
                  </div>
                  <div className="grid">
                    {/* Invisible height baseline to guarantee 0px vertical shift across breakpoints */}
                    <div
                      aria-hidden="true"
                      className="invisible pointer-events-none select-none col-start-1 row-start-1 min-h-[60px] flex flex-col justify-center"
                    >
                      <span className="text-[21px] font-black leading-[1.15] tracking-tight sm:text-[28px]">
                        Γεια σου, {activeChild.displayName}!
                      </span>
                      <span className="mt-0.5 text-[13.5px] font-bold sm:text-[15.5px]">
                        Τι θα παίξουμε σήμερα; • What shall we play today, {activeChild.displayName}?
                      </span>
                    </div>

                    {activeSpeechEntry ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="col-start-1 row-start-1 min-h-[60px] flex flex-col justify-center"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Volume2
                            className="h-5 w-5 shrink-0 text-aegean-cobalt"
                            aria-hidden="true"
                          />
                          <h1 className="text-[20px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[25px]">
                            «{activeSpeechEntry.el}!»{' '}
                            <span className="text-[15px] font-extrabold text-aegean-navy-muted sm:text-[18px]">
                              • {activeSpeechEntry.en}
                              {activeSpeechEntry.phonetic ? ` (${activeSpeechEntry.phonetic})` : ''}
                            </span>
                          </h1>
                        </div>
                        <p className="mt-1 text-[13.5px] font-bold text-aegean-cobalt sm:text-[15px]">
                          Ελληνικά • Greek companion word
                        </p>
                      </div>
                    ) : (
                      <div className="col-start-1 row-start-1 min-h-[60px] flex flex-col justify-center">
                        <h1 className="text-[21px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[28px]">
                          Γεια σου, {activeChild.displayName}!
                        </h1>
                        <p className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted sm:text-[15.5px]">
                          Τι θα παίξουμε σήμερα; • What shall we play today, {activeChild.displayName}?
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <Sparkles
                  className="hidden h-7 w-7 shrink-0 text-olympus-gold-border sm:block"
                  aria-hidden="true"
                />
              </div>
            </div>
          </section>

          {activeWeeklyQuest ? (
            <section
              aria-label="Weekly class quest"
              className="flex flex-col justify-between gap-3 rounded-[24px] border-[3px] border-olympus-gold-border bg-olympus-cream px-4 py-3.5 sm:flex-row sm:items-center sm:px-6 sm:py-4"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                  <Compass className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-black uppercase tracking-wider text-terracotta-deep">
                      Αποστολή Εβδομάδας •{' '}
                      {classroom ? `${classroom.schoolName} • Weekly Quest` : "This Week's Quest"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[17px] font-black leading-tight text-aegean-navy sm:text-[19px]">
                    {activeWeeklyQuest.titleEl}{' '}
                    <span className="text-[14.5px] font-extrabold text-aegean-cobalt sm:text-[15.5px]">
                      • {activeWeeklyQuest.titleEn}
                    </span>
                  </p>
                  {activeWeeklyQuest.teacherNote ? (
                    <p className="mt-0.5 text-[13px] font-bold text-aegean-navy-muted">
                      “{activeWeeklyQuest.teacherNote}”
                    </p>
                  ) : null}
                </div>
              </div>

              <MythButton
                variant="gold"
                size="portal"
                className="shrink-0 self-start sm:self-center"
                icon={<Sparkles className="h-4 w-4" />}
                onClick={handlePlayWeeklyQuest}
              >
                Παίξε • Play Quest
              </MythButton>
            </section>
          ) : null}

        {/* 2x2 Tactile Illustrated Destination Cards */}
        <section
          aria-label="Game destinations"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-5"
        >
          {/* 1. Odyssey Map */}
          <button
            type="button"
            onClick={() => {
              playGreekAudio('ui_chartis_odysseias');
              navigate('/kid/map');
            }}
            aria-label="Χάρτης Οδύσσειας (Odyssey Map)"
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-2.5 text-left shadow-[0_6px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[3px] active:shadow-[0_3px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="flex flex-1 flex-col justify-center px-2.5 py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Χάρτης Οδύσσειας"
                en={`Odyssey Map • Level ${currentLevel}`}
                primary="el"
                primaryClassName="text-[20px] sm:text-[23px] leading-tight"
                secondaryClassName="mt-1 text-[13.5px] sm:text-[14.5px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[16px] sm:order-last">
              <img
                src="/images/mythiko/card_odyssey_map.jpg"
                alt="Aegean island map with Greek sailboat and dotted adventure path"
                className="h-[112px] w-full rounded-[16px] object-cover sm:h-[132px] sm:w-[210px] lg:w-[235px]"
                draggable={false}
              />
              {hasUnplayedUnlockedLevel ? (
                <div className="absolute top-2 right-2">
                  <MythBadge tone="olive" className="shadow-sm">
                    Νέο! • New Level!
                  </MythBadge>
                </div>
              ) : null}
            </div>
          </button>

          {/* 2. Open World — My Village */}
          <button
            type="button"
            onClick={() => {
              playGreekAudio('ui_anoichtos_kosmos');
              navigate('/kid/village');
            }}
            aria-label="Ανοιχτός Κόσμος (Open World, My Village)"
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-2.5 text-left shadow-[0_6px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[3px] active:shadow-[0_3px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="flex flex-1 flex-col justify-center px-2.5 py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Ανοιχτός Κόσμος"
                en="Open World • My Village"
                primary="el"
                primaryClassName="text-[20px] sm:text-[23px] leading-tight"
                secondaryClassName="mt-1 text-[13.5px] sm:text-[14.5px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[16px] sm:order-last">
              <img
                src="/images/mythiko/card_open_world.jpg"
                alt="Sunlit Cycladic blue-domed village plaza and olive tree"
                className="h-[112px] w-full rounded-[16px] object-cover sm:h-[132px] sm:w-[210px] lg:w-[235px]"
                draggable={false}
              />
              {hasVillageGifts ? (
                <div className="absolute top-2 right-2">
                  <MythBadge tone="gold" className="shadow-sm">
                    Δώρο! • NEW
                  </MythBadge>
                </div>
              ) : null}
            </div>
          </button>

          {/* 3. Story Time — Aesop's Fables */}
          <button
            type="button"
            onClick={() => {
              playGreekAudio('ui_ora_paramythiou');
              navigate('/kid/stories');
            }}
            aria-label="Ώρα Παραμυθιού (Story Time, Aesop's Fables)"
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-2.5 text-left shadow-[0_6px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[3px] active:shadow-[0_3px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="flex flex-1 flex-col justify-center px-2.5 py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Ώρα Παραμυθιού"
                en="Story Time • Aesop's Fables"
                primary="el"
                primaryClassName="text-[20px] sm:text-[23px] leading-tight"
                secondaryClassName="mt-1 text-[13.5px] sm:text-[14.5px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[16px] sm:order-last">
              <img
                src="/images/mythiko/card_story_time.jpg"
                alt="Moonlit Greek stone amphitheater with Tortoise and Hare around a lantern"
                className="h-[112px] w-full rounded-[16px] object-cover sm:h-[132px] sm:w-[210px] lg:w-[235px]"
                draggable={false}
              />
            </div>
          </button>

          {/* 4. Mini Games — Quick Quests */}
          <button
            type="button"
            onClick={() => {
              playGreekAudio('ui_mikra_paichnidia');
              navigate('/kid/games');
            }}
            aria-label="Μικρά Παιχνίδια (Mini Games, Quick Quests)"
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[24px] border-[3px] border-aegean-cobalt bg-cycladic-white p-2.5 text-left shadow-[0_6px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[3px] active:shadow-[0_3px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="flex flex-1 flex-col justify-center px-2.5 py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Μικρά Παιχνίδια"
                en="Mini Games • Quick Quests"
                primary="el"
                primaryClassName="text-[20px] sm:text-[23px] leading-tight"
                secondaryClassName="mt-1 text-[13.5px] sm:text-[14.5px]"
              />
              <span className="mt-2 inline-flex self-start items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-0.5 text-[11.5px] font-black text-aegean-navy">
                Άκου & Βρες • +★
              </span>
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[16px] sm:order-last">
              <img
                src="/images/mythiko/card_mini_games.jpg"
                alt="Terracotta ABC Greek amphora, 1-2-3 blocks, and Baby Pegasus puzzle"
                className="h-[112px] w-full rounded-[16px] object-cover sm:h-[132px] sm:w-[210px] lg:w-[235px]"
                draggable={false}
              />
            </div>
          </button>
        </section>

        {/* Interactive Aegean Vocabulary Strip neatly centered over the hills above KidBottomNav */}
        <section
          aria-label="Aegean Greek vocabulary hotspots"
          className="myth-panel-static mx-auto flex w-full max-w-[900px] flex-wrap items-center justify-center gap-2 rounded-2xl bg-cycladic-white/95 px-4 py-2.5 backdrop-blur-xs sm:justify-between"
        >
          <span className="text-[13px] font-black text-aegean-cobalt">
            Ελληνικές Λέξεις • Tap to hear Greek:
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <GreekWordChip audioId="word_elia" showPhonetic />
            <GreekWordChip audioId="word_karavi" showPhonetic />
            <GreekWordChip audioId="word_ilios" showPhonetic />
            <GreekWordChip audioId="word_thalassa" showPhonetic />
          </div>
        </section>
        </div>
      </main>

      <KidBottomNav />
    </div>
  );
}
