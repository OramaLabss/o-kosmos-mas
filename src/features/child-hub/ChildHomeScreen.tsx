import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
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
import {
  CURRICULUM_LEVELS,
  getDueNextAssignments,
  resolveLevelState,
  type DueAssignment,
} from '../../core/levelRelease';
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

const GREEK_SHORT_WEEKDAYS = ['Κυρ', 'Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ'];
const EN_SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDueBadge(dueAt: string | null): string | null {
  if (!dueAt) return null;
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return null;
  const dayIdx = d.getDay();
  const diffDays = (d.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (diffDays >= -1 && diffDays <= 7) {
    return `Μέχρι ${GREEK_SHORT_WEEKDAYS[dayIdx]} • Due ${EN_SHORT_WEEKDAYS[dayIdx]}`;
  }
  const elDate = new Intl.DateTimeFormat('el-GR', { day: 'numeric', month: 'short' }).format(d);
  const enDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(d);
  return `Μέχρι ${elDate} • Due ${enDate}`;
}

function getAssignmentChipLabel(item: DueAssignment): { primary: string; secondary?: string } {
  if (item.category === 'alphabet') {
    const pair = item.level.skillTopicEl.split('•')[1]?.trim() || item.level.titleEl;
    const nameEl = item.level.titleEl.split('•')[1]?.trim();
    return { primary: pair, secondary: nameEl };
  }
  return { primary: item.level.titleEl };
}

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

  const dueAssignments = useMemo(() => {
    if (!activeChild || !activeChild.classroomId) return [];
    const completedSet = new Set(activeChild.completedLevelIds);
    return getDueNextAssignments({
      releases: classroom?.releases ?? {},
      completedLevelIds: completedSet,
    });
  }, [activeChild, classroom?.releases]);

  const dueNextState = useMemo(() => {
    if (dueAssignments.length === 0) {
      return {
        hasAny: false,
        allLatestCompleted: false,
        highlightItems: [] as DueAssignment[],
      };
    }
    const latestUncompleted = dueAssignments.filter((a) => !a.isCompleted && a.isLatestRelease);
    const hasLatestCompleted = dueAssignments.some((a) => a.isCompleted && a.isLatestRelease);
    const otherUncompleted = dueAssignments.filter((a) => !a.isCompleted && !a.isLatestRelease);

    if (latestUncompleted.length > 0) {
      return {
        hasAny: true,
        allLatestCompleted: false,
        highlightItems: latestUncompleted.slice(0, 4),
      };
    }
    if (hasLatestCompleted || otherUncompleted.length === 0) {
      return {
        hasAny: true,
        allLatestCompleted: true,
        highlightItems: [] as DueAssignment[],
      };
    }
    return {
      hasAny: true,
      allLatestCompleted: false,
      highlightItems: otherUncompleted.slice(0, 4),
    };
  }, [dueAssignments]);

  if (!activeChild) {
    return null;
  }

  const handleOpenDueAssignment = (item: DueAssignment) => {
    if (item.category === 'middle_school') {
      navigate(`/kid/middle-school/${item.level.id}`);
    } else if (item.category === 'gcse') {
      navigate(`/kid/gcse/${item.level.id}`);
    } else if (item.category === 'alphabet') {
      navigate(`/kid/alphabet/${item.level.id}`);
    } else if (item.category === 'odyssey') {
      navigate('/kid/map');
    } else {
      navigate('/kid/games');
    }
  };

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
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#1F7BE0] via-[#409DF2] to-[#9AD7FF]">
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
        className="pointer-events-none select-none absolute bottom-[58px] left-0 z-0 w-[220px] object-contain sm:bottom-[72px] sm:w-[340px] lg:w-[430px]"
      />
      <img
        src="/images/mythiko/scene_hills_right.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 bottom-[58px] z-0 w-[220px] object-contain sm:bottom-[72px] sm:w-[340px] lg:w-[430px]"
      />

      {/* Pinned Slim Top Bar */}
      <header className="relative shrink-0 z-30 w-full px-2.5 pt-[max(0.45rem,env(safe-area-inset-top))] pb-1 sm:px-6 sm:pt-[max(0.65rem,env(safe-area-inset-top))] sm:pb-2">
        <div className="mx-auto flex max-w-[1344px] items-center justify-between gap-2">
          {/* Left: Clickable Child Switch Pill */}
          <button
            type="button"
            onClick={() => navigate('/profiles')}
            aria-label={`Αλλαγή προφίλ από ${activeChild.displayName} (Switch explorer)`}
            className="myth-tactile myth-btn-white inline-flex min-h-[42px] items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 sm:min-h-[50px] sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-4"
          >
            <MythAvatar
              name={activeChild.displayName}
              wearable={activeChild.wearable}
              companion={activeChild.companion}
              size="sm"
            />
            <span className="max-w-[92px] truncate text-[13.5px] font-black text-aegean-navy sm:max-w-none sm:text-[16px]">
              {activeChild.displayName}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-aegean-mist px-1.5 py-0.5 text-[11px] font-extrabold text-aegean-cobalt sm:px-2.5 sm:py-1 sm:text-[12px]">
              <ArrowRightLeft className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
              <span className="hidden min-[400px]:inline">Αλλαγή</span>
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div
              className="inline-flex min-h-[38px] items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 py-1 text-[12.5px] font-black text-aegean-navy tabular-nums sm:min-h-[44px] sm:px-4 sm:py-1.5 sm:text-[15px]"
              aria-label={`Επίπεδο ${currentLevel}, ${activeChild.starBalance} αστέρια (Level ${currentLevel}, ${activeChild.starBalance} stars)`}
            >
              <span className="sm:hidden">Επ. {currentLevel} • {activeChild.starBalance} ★</span>
              <span className="hidden sm:inline">Επίπεδο {currentLevel} • {activeChild.starBalance} ★</span>
            </div>
            <button
              type="button"
              onClick={toggleSoundMuted}
              aria-label={soundMuted ? 'Άνοιγμα ήχου (Unmute sound)' : 'Σίγαση (Mute sound)'}
              aria-pressed={soundMuted}
              className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12"
            >
              {soundMuted ? (
                <VolumeX className="h-5 w-5 stroke-[2.5] text-aegean-navy sm:h-6 sm:w-6" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 stroke-[2.5] text-aegean-cobalt sm:h-6 sm:w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        {activeChild?.classroomId && classroom ? (
          <div className="mt-1 flex w-full justify-center lg:hidden">
            <SchoolBrandPill
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
            />
          </div>
        ) : null}
      </header>

      {/* Scrollable Middle Content */}
      <main className="relative z-10 flex-1 min-h-0 w-full overflow-y-auto px-2.5 py-1 sm:px-6 sm:py-3">
        <div className="mx-auto flex min-h-full w-full max-w-[1140px] flex-col justify-start gap-2 sm:justify-center sm:gap-3.5 [@media(max-height:700px)]:gap-1.5">
          {/* Compact 3-Tier School Section Switcher */}
          <nav
            aria-label="School section switcher"
            className="mx-auto flex w-full max-w-[440px] items-center justify-center rounded-full border-2 border-aegean-navy/85 bg-cycladic-white/95 p-0.5 shadow-[0_2px_0_#0B2545] sm:w-auto sm:p-1"
          >
            <button
              type="button"
              aria-current="page"
              onClick={() => navigate('/kid')}
              className="flex-1 rounded-full bg-aegean-cobalt px-2.5 py-1 text-[11.5px] font-black leading-none text-cycladic-white shadow-xs transition sm:flex-initial sm:px-4 sm:py-1.5 sm:text-[12.5px]"
            >
              Lower (R–Y2)
            </button>
            <button
              type="button"
              onClick={() => navigate('/kid/middle-school')}
              className="flex-1 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold leading-none text-aegean-navy transition hover:bg-aegean-mist sm:flex-initial sm:px-4 sm:py-1.5 sm:text-[12.5px]"
            >
              Middle (Y3–6)
            </button>
            <button
              type="button"
              onClick={() => navigate('/kid/gcse')}
              className="flex-1 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold leading-none text-aegean-navy transition hover:bg-aegean-mist sm:flex-initial sm:px-4 sm:py-1.5 sm:text-[12.5px]"
            >
              GCSE
            </button>
          </nav>

          {/* Compact Hero Welcome Banner (0px vertical shift when tapping companions) */}
          <section
            aria-label="Hero welcome banner"
            className="rounded-[20px] border-[2.5px] border-aegean-navy bg-cycladic-white px-3 py-2 shadow-[0_4px_0_#0B2545] sm:rounded-[28px] sm:border-[3px] sm:px-5 sm:py-3.5 sm:shadow-[0_5px_0_#0B2545]"
          >
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-5">
              {/* Clickable Companions Strip (single compact row on mobile) */}
              <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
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
                      className={`myth-tactile inline-flex min-w-0 items-center gap-1.5 rounded-xl border-2 border-aegean-cobalt bg-olympus-cream p-1 pr-1.5 text-left shadow-[0_2px_0_#0B4F9C] active:translate-y-[2px] active:shadow-[0_1px_0_#0B4F9C] sm:gap-2 sm:rounded-2xl sm:p-1.5 sm:pr-2.5 sm:shadow-[0_3px_0_#0B4F9C] ${
                        isSelected ? 'ring-3 ring-olympus-gold sm:ring-4' : 'hover:bg-[#FEF3C7]'
                      }`}
                    >
                      <img
                        src={companion.imgSrc}
                        alt={companion.en}
                        className="h-8 w-8 shrink-0 rounded-lg object-cover sm:h-11 sm:w-11 sm:rounded-xl"
                        draggable={false}
                      />
                      <span className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate text-[11.5px] font-black text-aegean-navy sm:text-[13px]">
                          {companion.el}
                        </span>
                        <span className="hidden truncate text-[10.5px] font-bold text-aegean-navy-muted sm:inline">
                          {companion.en}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Bold Greek-first Greeting (swaps in-place with 0px layout shift) */}
              <div className="flex flex-1 items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="grid">
                    {/* Invisible height baseline to guarantee 0px vertical shift across breakpoints */}
                    <div
                      aria-hidden="true"
                      className="invisible pointer-events-none select-none col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]"
                    >
                      <span className="text-[17px] font-black leading-[1.15] tracking-tight sm:text-[25px]">
                        Γεια σου, {activeChild.displayName}!
                      </span>
                      <span className="mt-0.5 text-[12px] font-bold sm:text-[14.5px]">
                        Τι θα παίξουμε σήμερα; • What shall we play today?
                      </span>
                    </div>

                    {activeSpeechEntry ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]"
                      >
                        <div className="flex items-center gap-1.5">
                          <Volume2
                            className="h-4 w-4 shrink-0 text-aegean-cobalt sm:h-5 sm:w-5"
                            aria-hidden="true"
                          />
                          <h1 className="truncate text-[16.5px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[23px]">
                            «{activeSpeechEntry.el}!»{' '}
                            <span className="text-[13px] font-extrabold text-aegean-navy-muted sm:text-[17px]">
                              • {activeSpeechEntry.en}
                            </span>
                          </h1>
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] font-bold text-aegean-cobalt sm:text-[14px]">
                          {activeSpeechEntry.phonetic
                            ? `${activeSpeechEntry.phonetic} • Greek companion word`
                            : 'Ελληνικά • Greek companion word'}
                        </p>
                      </div>
                    ) : (
                      <div className="col-start-1 row-start-1 min-h-[42px] flex flex-col justify-center sm:min-h-[54px]">
                        <h1 className="truncate text-[17px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[25px]">
                          Γεια σου, {activeChild.displayName}!
                        </h1>
                        <p className="mt-0.5 truncate text-[12px] font-bold text-aegean-navy-muted sm:text-[14.5px]">
                          Τι θα παίξουμε σήμερα; • What shall we play today?
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/kid/alphabet')}
                  aria-label="Αλφάβητο (Greek Alphabet Practice)"
                  className="myth-tactile myth-btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-[12px] font-black text-aegean-navy sm:px-3.5 sm:py-2 sm:text-[13.5px]"
                >
                  <BookOpen className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                  <span className="leading-tight">
                    Αλφάβητο <span className="hidden sm:inline font-extrabold">• Alphabet</span>
                  </span>
                </button>
              </div>
            </div>
          </section>

          {dueNextState.hasAny ? (
            <section
              aria-label="Εργασία Εβδομάδας — Due Next"
              className="rounded-[18px] border-[2.5px] border-olympus-gold-border bg-olympus-cream px-3 py-2 shadow-[0_3px_0_#B45309] sm:rounded-[22px] sm:border-[3px] sm:px-4 sm:py-2.5 sm:shadow-[0_4px_0_#B45309]"
            >
              {dueNextState.allLatestCompleted ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-olive-green bg-olive-green/15 text-olive-green sm:h-9 sm:w-9">
                      <CheckCircle2 className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-black leading-tight text-aegean-navy sm:text-[15.5px]">
                        Μπράβο! Ολοκλήρωσες την εργασία της εβδομάδας! ★
                      </p>
                      <p className="text-[11px] font-bold text-aegean-navy-muted sm:text-[12px]">
                        Well done! Replay any earlier letter anytime.
                      </p>
                    </div>
                  </div>
                  <MythButton
                    variant="white"
                    size="sm"
                    icon={<BookOpen className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/kid/alphabet')}
                  >
                    Επανάληψη • Replay Letters
                  </MythButton>
                </div>
              ) : (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy sm:h-8 sm:w-8">
                      <Sparkles className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-black uppercase tracking-wider text-terracotta-deep sm:text-[13px]">
                        Εργασία Εβδομάδας • Due Next
                      </p>
                      <p className="hidden text-[11.5px] font-bold text-aegean-navy-muted sm:block">
                        Πάτησε για να ξεκινήσεις • Tap to play now
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2">
                    {dueNextState.highlightItems.map((item) => {
                      const chip = getAssignmentChipLabel(item);
                      const dueLabel = formatDueBadge(item.dueAt);
                      return (
                        <button
                          key={item.level.id}
                          type="button"
                          onClick={() => handleOpenDueAssignment(item)}
                          className="myth-tactile myth-btn-cobalt inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-left sm:min-h-[42px] sm:gap-2 sm:rounded-2xl sm:px-3.5 sm:py-1.5"
                        >
                          <span className="text-[14px] font-black leading-none text-cycladic-white sm:text-[16px]">
                            {chip.primary}
                          </span>
                          {chip.secondary ? (
                            <span className="hidden text-[11.5px] font-bold text-aegean-sky-soft md:inline">
                              {chip.secondary}
                            </span>
                          ) : null}
                          {dueLabel ? (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-black sm:px-2 sm:text-[11px] ${
                                item.isOverdue
                                  ? 'bg-terracotta-deep text-cycladic-white'
                                  : 'bg-olympus-gold text-aegean-navy'
                              }`}
                            >
                              {dueLabel}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          ) : null}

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

        {/* 2x2 Tactile Illustrated Destination Cards — Front & Center Above the Fold */}
        <section
          aria-label="Game destinations"
          className="grid grid-cols-2 gap-2.5 sm:gap-4"
        >
          {/* 1. Odyssey Map */}
          <button
            type="button"
            onClick={() => {
              playGreekAudio('ui_chartis_odysseias');
              navigate('/kid/map');
            }}
            aria-label="Χάρτης Οδύσσειας (Odyssey Map)"
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_6px_0_#0B4F9C]"
          >
            <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Χάρτης Οδύσσειας"
                en={`Odyssey Map • Lvl ${currentLevel}`}
                primary="el"
                primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
                secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
              <img
                src="/images/mythiko/card_odyssey_map.webp"
                alt="Aegean island map with Greek sailboat and dotted adventure path"
                className="h-[82px] w-full rounded-[12px] object-cover sm:h-[126px] sm:w-[190px] sm:rounded-[16px] lg:w-[235px]"
                draggable={false}
              />
              {hasUnplayedUnlockedLevel ? (
                <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
                  <MythBadge tone="olive" className="!px-2 !py-0.5 !text-[10.5px] shadow-sm sm:!px-2.5 sm:!text-[12px]">
                    Νέο!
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
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_6px_0_#0B4F9C]"
          >
            <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Ανοιχτός Κόσμος"
                en="3D Aegean Village"
                primary="el"
                primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
                secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
              <img
                src="/images/mythiko/card_open_world.webp"
                alt="Sunlit Cycladic blue-domed village plaza and olive tree"
                className="h-[82px] w-full rounded-[12px] object-cover sm:h-[126px] sm:w-[190px] sm:rounded-[16px] lg:w-[235px]"
                draggable={false}
              />
              {hasVillageGifts ? (
                <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2">
                  <MythBadge tone="gold" className="!px-2 !py-0.5 !text-[10.5px] shadow-sm sm:!px-2.5 sm:!text-[12px]">
                    Δώρο!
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
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_6px_0_#0B4F9C]"
          >
            <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Ώρα Παραμυθιού"
                en="Story Time • Aesop"
                primary="el"
                primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
                secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
              />
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
              <img
                src="/images/mythiko/card_story_time.webp"
                alt="Moonlit Greek stone amphitheater with Tortoise and Hare around a lantern"
                className="h-[82px] w-full rounded-[12px] object-cover sm:h-[126px] sm:w-[190px] sm:rounded-[16px] lg:w-[235px]"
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
            className="myth-tactile flex w-full flex-col overflow-hidden rounded-[18px] border-[2.5px] border-aegean-cobalt bg-cycladic-white p-1.5 text-left shadow-[0_4px_0_#0B4F9C] hover:bg-[#F8FBFF] active:translate-y-[2px] active:shadow-[0_2px_0_#0B4F9C] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:rounded-[24px] sm:border-[3px] sm:p-2.5 sm:shadow-[0_6px_0_#0B4F9C]"
          >
            <div className="flex flex-1 flex-col justify-center px-1.5 pt-1.5 pb-1 sm:py-2 sm:pl-4 sm:pr-1">
              <BilingualLabel
                el="Μικρά Παιχνίδια"
                en="Mini Games • +★"
                primary="el"
                primaryClassName="text-[14.5px] leading-tight sm:text-[22px]"
                secondaryClassName="mt-0.5 text-[11px] sm:mt-1 sm:text-[14px]"
              />
              <span className="mt-1.5 hidden self-start items-center gap-1 rounded-full border-2 border-olympus-gold-border bg-olympus-cream px-2.5 py-0.5 text-[11.5px] font-black text-aegean-navy sm:inline-flex">
                Άκου & Βρες • +★
              </span>
            </div>
            <div className="relative order-first shrink-0 overflow-hidden rounded-[12px] sm:order-last sm:rounded-[16px]">
              <img
                src="/images/mythiko/card_mini_games.webp"
                alt="Terracotta ABC Greek amphora, 1-2-3 blocks, and Baby Pegasus puzzle"
                className="h-[82px] w-full rounded-[12px] object-cover sm:h-[126px] sm:w-[190px] sm:rounded-[16px] lg:w-[235px]"
                draggable={false}
              />
            </div>
          </button>
        </section>

        {/* Interactive Aegean Vocabulary Strip (compact single-row scroll on tiny phones) */}
        <section
          aria-label="Aegean Greek vocabulary hotspots"
          className="myth-panel-static mx-auto flex w-full max-w-[900px] items-center gap-2 overflow-x-auto rounded-2xl bg-cycladic-white/95 px-3 py-1.5 backdrop-blur-xs sm:flex-wrap sm:justify-between sm:px-4 sm:py-2"
        >
          <span className="shrink-0 text-[12px] font-black text-aegean-cobalt sm:text-[13px]">
            Λέξεις:
            <span className="hidden sm:inline"> • Tap to hear Greek</span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5 sm:flex-wrap sm:justify-center sm:gap-2">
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
