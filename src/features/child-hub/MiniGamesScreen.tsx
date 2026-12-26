import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Gamepad2,
  Headphones,
  Layers,
  Puzzle,
  Shuffle,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BilingualLabel, MythCard } from '../../components/ui/MythPrimitives';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  filterWordsByTheme,
  VOCAB_THEMES,
  type VocabThemeDef,
  type VocabThemeKey,
} from '../../core/islandQuests';
import { DEFAULT_VOCABULARY_WORDS } from '../../core/miniGamesEngine';
import type { MiniGameResult, MiniGameType, VocabularyWord } from '../../core/types';
import { playGreekAudio, playTactileSfx, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { AgoraMemoryGame } from './games/AgoraMemoryGame';
import { FocusedGameShell } from './games/FocusedGameShell';
import { GreekLetterBuilderGame } from './games/GreekLetterBuilderGame';
import { ListenAndMatchGame } from './games/ListenAndMatchGame';

interface GameTypeDef {
  id: MiniGameType;
  el: string;
  en: string;
  description: string;
  audioId: GreekAudioId;
  icon: typeof Headphones;
  accentBg: string;
}

const GAME_TYPES: GameTypeDef[] = [
  {
    id: 'listen_match',
    el: 'Ακούω & Βρίσκω',
    en: 'Listen & Match',
    description: 'Hear a Greek word and tap the matching picture.',
    audioId: 'ui_akouo_vrisko',
    icon: Headphones,
    accentBg: 'bg-[#E6F4FE] text-aegean-cobalt border-aegean-border',
  },
  {
    id: 'letter_builder',
    el: 'Φτιάξε τη Λέξη',
    en: 'Greek Letter Builder',
    description: 'Build Greek words letter by letter with audio clues.',
    audioId: 'ui_ftiaxe_lexi',
    icon: Puzzle,
    accentBg: 'bg-olympus-cream text-aegean-navy border-olympus-gold-border',
  },
  {
    id: 'agora_memory',
    el: 'Μνήμη της Αγοράς',
    en: 'Agora Memory Pairs',
    description: 'Flip cards to hear Greek words and progress through Easy, Medium & Challenge levels.',
    audioId: 'ui_mnimi_agoras',
    icon: Layers,
    accentBg: 'bg-olive-tint text-olive-green border-olive-green/40',
  },
];

function parseGameParam(raw: string | null): MiniGameType | null {
  if (raw === 'listen_match' || raw === 'letter_builder' || raw === 'agora_memory') {
    return raw;
  }
  return null;
}

const VALID_THEME_KEYS = new Set<VocabThemeKey>(VOCAB_THEMES.map((t) => t.key));

function parseThemeParam(raw: string | null): VocabThemeKey | null {
  if (raw && VALID_THEME_KEYS.has(raw as VocabThemeKey)) {
    return raw as VocabThemeKey;
  }
  return null;
}

export function MiniGamesScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const cloudVocabularyWords = usePlatformStore((s) => s.cloudVocabularyWords);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  const selectedGame = parseGameParam(searchParams.get('game'));
  const selectedTheme = parseThemeParam(searchParams.get('theme'));
  const levelParam = searchParams.get('level') ?? undefined;

  const activeGameDef = selectedGame ? GAME_TYPES.find((g) => g.id === selectedGame) ?? null : null;
  const activeThemeDef = selectedTheme
    ? VOCAB_THEMES.find((t) => t.key === selectedTheme) ?? VOCAB_THEMES[0]
    : null;

  // Ensure all 86 catalog words are available even if cloud catalog has fewer entries
  const vocabularyWords = useMemo<VocabularyWord[]>(() => {
    const byId = new Map<GreekAudioId, VocabularyWord>();
    for (const w of DEFAULT_VOCABULARY_WORDS) {
      byId.set(w.id, w);
    }
    for (const w of cloudVocabularyWords) {
      byId.set(w.id, w);
    }
    return Array.from(byId.values());
  }, [cloudVocabularyWords]);

  const themedWords = useMemo(
    () => filterWordsByTheme(vocabularyWords, selectedTheme ?? 'all'),
    [vocabularyWords, selectedTheme],
  );

  const [sessionEarnedStars, setSessionEarnedStars] = useState(0);

  const gamesPlayed = activeChild?.miniGameStats?.gamesPlayed ?? 0;
  const averageScore = activeChild?.miniGameStats?.averageScore ?? 0;

  const handleSelectGame = (game: GameTypeDef) => {
    playGreekAudio(game.audioId);
    const nextParams = new URLSearchParams();
    nextParams.set('game', game.id);
    setSearchParams(nextParams);
  };

  const handleSwitchThemeKey = (nextThemeKey: VocabThemeKey) => {
    if (!selectedGame) return;
    playTactileSfx('pop');
    const nextParams = new URLSearchParams();
    nextParams.set('game', selectedGame);
    nextParams.set('theme', nextThemeKey);
    if (levelParam) nextParams.set('level', levelParam);
    setSearchParams(nextParams);
  };

  const handleSelectTheme = (theme: VocabThemeDef) => {
    handleSwitchThemeKey(theme.key);
  };

  const handleSelectRandomTheme = () => {
    if (!selectedGame) return;
    const specificThemes = VOCAB_THEMES.filter((t) => t.key !== 'all');
    const pool = specificThemes.length > 0 ? specificThemes : VOCAB_THEMES;
    const picked = pool[Math.floor(Math.random() * pool.length)] ?? VOCAB_THEMES[0];
    handleSelectTheme(picked);
  };

  const handleExitToGameSelector = () => {
    stopGreekAudio();
    playTactileSfx('pop');
    if (levelParam) {
      navigate('/kid/map');
      return;
    }
    setSearchParams(new URLSearchParams());
  };

  const handleBackToHome = () => {
    stopGreekAudio();
    playGreekAudio('ui_kalos_irthes');
    navigate('/kid/home');
  };

  const handleGameComplete = (result: MiniGameResult) => {
    const finalResult: MiniGameResult = levelParam
      ? { ...result, levelId: levelParam }
      : result;

    if (activeChild) {
      recordMiniGameResult(activeChild.id, finalResult);
    }
    setSessionEarnedStars((prev) => prev + finalResult.starsEarned);

    showToast({
      message: finalResult.souvenir
        ? `+${finalResult.starsEarned} ★ • Νέο Ενθύμιο!`
        : `+${finalResult.starsEarned} ★ Μπράβο!`,
      subMessage: finalResult.souvenir
        ? `${finalResult.souvenir.labelEl} (${finalResult.souvenir.labelEn}) unlocked!`
        : `Score ${finalResult.score}% • ${Math.round(finalResult.accuracy * 100)}% Accuracy`,
      tone: finalResult.souvenir ? 'gold' : 'olive',
    });
  };

  // =========================================================================
  // STEP 3: FOCUSED IN-GAME SCREEN (Shared distraction-free layout)
  // =========================================================================
  if (selectedGame && selectedTheme && activeGameDef && activeThemeDef) {
    const ActiveGameIcon = activeGameDef.icon;
    const exitLabel = levelParam
      ? 'Επιστροφή στον Χάρτη • Back to Map'
      : 'Επιλογή Παιχνιδιού • Back to Games';

    return (
      <FocusedGameShell
        titleEl={activeGameDef.el}
        titleEn={activeGameDef.en}
        titleIcon={<ActiveGameIcon className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />}
        themeBadge={
          selectedTheme !== 'all'
            ? { emoji: activeThemeDef.emoji, label: activeThemeDef.labelEl }
            : null
        }
        starBalance={activeChild?.starBalance}
        sessionEarnedStars={sessionEarnedStars}
        soundMuted={soundMuted}
        onToggleSoundMuted={toggleSoundMuted}
        exitLabel={exitLabel}
        onExit={handleExitToGameSelector}
        maxWidthClass={
          selectedGame === 'letter_builder' || selectedGame === 'agora_memory'
            ? 'max-w-[1220px]'
            : 'max-w-[1040px]'
        }
      >
        {selectedGame === 'listen_match' ? (
          <ListenAndMatchGame
            key={`listen_match-${selectedTheme}`}
            words={themedWords}
            levelId={levelParam}
            onComplete={handleGameComplete}
            onExit={handleExitToGameSelector}
            exitLabel={exitLabel}
          />
        ) : null}

        {selectedGame === 'letter_builder' ? (
          <GreekLetterBuilderGame
            key={`letter_builder-${selectedTheme}`}
            words={themedWords}
            themeKey={selectedTheme}
            levelId={levelParam}
            onComplete={handleGameComplete}
            onExit={handleExitToGameSelector}
            exitLabel={exitLabel}
          />
        ) : null}

        {selectedGame === 'agora_memory' ? (
          <AgoraMemoryGame
            key={`agora_memory-${selectedTheme}`}
            words={themedWords}
            themeKey={selectedTheme}
            levelId={levelParam}
            onComplete={handleGameComplete}
            onSwitchTheme={handleSwitchThemeKey}
            onExit={handleExitToGameSelector}
            exitLabel={exitLabel}
          />
        ) : null}
      </FocusedGameShell>
    );
  }

  // =========================================================================
  // STEP 2: PICK VOCABULARY THEME SCREEN
  // =========================================================================
  if (selectedGame && activeGameDef) {
    const ActiveGameIcon = activeGameDef.icon;

    return (
      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
        <header className="z-30 w-full shrink-0 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 py-2.5 backdrop-blur-xs sm:px-6">
          <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  setSearchParams(new URLSearchParams());
                }}
                aria-label="Back to game selector"
                className="myth-tactile myth-btn-white inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-black text-aegean-navy"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
                <span>Παιχνίδια</span>
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 truncate text-[15px] font-black text-aegean-navy sm:text-[17px]">
                  <ActiveGameIcon className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
                  <span className="truncate">{activeGameDef.el}</span>
                </div>
                <p className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
                  {activeGameDef.en} • Step 2 of 2: Pick a Theme
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {activeChild ? (
                <span className="inline-flex h-10 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3 text-[13px] font-black text-aegean-navy tabular-nums">
                  {activeChild.starBalance} ★
                </span>
              ) : null}
              <button
                type="button"
                onClick={toggleSoundMuted}
                aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
                className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-full"
              >
                {soundMuted ? (
                  <VolumeX className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 w-full overflow-y-auto overscroll-y-contain px-3 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
          <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-[22px] font-black leading-tight text-aegean-navy sm:text-[28px]">
                  Διάλεξε Θέμα • Pick a Theme
                </h1>
                <p className="mt-1 text-[13.5px] font-bold text-aegean-navy-muted">
                  Choose a Greek word set or let us pick a random theme for you!
                </p>
              </div>

              <button
                type="button"
                onClick={handleSelectRandomTheme}
                className="myth-tactile myth-btn-gold inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-[15px] font-black text-aegean-navy sm:w-auto"
              >
                <Shuffle className="h-5 w-5 stroke-[2.6]" aria-hidden="true" />
                <span>Τυχαίο Θέμα • Random Theme</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {VOCAB_THEMES.map((theme) => {
                const count =
                  theme.key === 'all' ? vocabularyWords.length : theme.wordIds.length;
                const progressionTag =
                  selectedGame === 'agora_memory'
                    ? theme.key === 'colors'
                      ? 'Step 1 • Paint Splatters'
                      : theme.key === 'shapes'
                        ? 'Step 2 • Shapes'
                        : theme.key === 'colors_shapes'
                          ? 'Step 3 • Mixed Progression'
                          : null
                    : null;
                return (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => handleSelectTheme(theme)}
                    className="myth-tactile myth-card-clickable flex min-h-[84px] items-center justify-between gap-3 rounded-[22px] border-[2.5px] border-aegean-border bg-cycladic-white p-4 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-border bg-aegean-mist text-2xl"
                        aria-hidden="true"
                      >
                        {theme.emoji}
                      </span>
                      <div className="min-w-0">
                        <BilingualLabel
                          el={theme.labelEl}
                          en={theme.labelEn}
                          primary="el"
                          primaryClassName="text-[16px] leading-tight"
                          secondaryClassName="text-[12.5px]"
                        />
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-aegean-cobalt">
                          <span>
                            {count} λέξεις • {count} words
                          </span>
                          {progressionTag ? (
                            <span className="rounded-full border border-olympus-gold-border bg-olympus-cream px-2 py-0.5 text-[10px] font-black text-aegean-navy">
                              {progressionTag}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-aegean-navy-muted"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // STEP 1: MAIN MINI-GAME SELECTOR (Shows Games Played & Average Score)
  // =========================================================================
  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
      <header className="z-30 w-full shrink-0 border-b-2 border-aegean-border/80 bg-cycladic-white/95 px-3 py-2.5 backdrop-blur-xs sm:px-6">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackToHome}
              aria-label="Αρχική • Home"
              className="myth-tactile myth-btn-white inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-black text-aegean-navy"
            >
              <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
              <span>Αρχική</span>
            </button>
            <div className="min-w-0">
              <div className="truncate text-[16px] font-black text-aegean-navy sm:text-[18px]">
                Μικρά Παιχνίδια
              </div>
              <p className="truncate text-[11.5px] font-bold text-aegean-navy-muted">
                Greek Mini-Games
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeChild ? (
              <span className="inline-flex h-10 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3 text-[13px] font-black text-aegean-navy tabular-nums">
                {activeChild.starBalance} ★
              </span>
            ) : null}
            <button
              type="button"
              onClick={toggleSoundMuted}
              aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
              className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-full"
            >
              {soundMuted ? (
                <VolumeX className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 w-full overflow-y-auto overscroll-y-contain px-3 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
        <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
          {/* Heading + Stats Summary (Games Played & Average Score) */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-[24px] font-black leading-tight text-aegean-navy sm:text-[30px]">
                Διάλεξε Παιχνίδι • Choose a Game
              </h1>
              <p className="mt-1 text-[14px] font-bold text-aegean-navy-muted">
                Pick a game type, then choose your Greek vocabulary theme.
              </p>
            </div>

            <div
              aria-label="Mini-game stats"
              className="grid grid-cols-2 gap-3 sm:w-auto sm:min-w-[320px]"
            >
              <MythCard className="flex items-center gap-3 p-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-aegean-border bg-aegean-mist text-aegean-cobalt">
                  <Gamepad2 className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
                    Games Played
                  </div>
                  <div className="text-[22px] font-black leading-tight text-aegean-navy tabular-nums">
                    {gamesPlayed}
                  </div>
                </div>
              </MythCard>

              <MythCard className="flex items-center gap-3 p-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream text-aegean-navy">
                  <Trophy className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
                    Average Score
                  </div>
                  <div className="text-[22px] font-black leading-tight text-aegean-navy tabular-nums">
                    {gamesPlayed > 0 ? `${averageScore}%` : '—'}
                  </div>
                </div>
              </MythCard>
            </div>
          </div>

          {/* 3 Game-Type Selector Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {GAME_TYPES.map((game) => {
              const Icon = game.icon;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => handleSelectGame(game)}
                  className="myth-tactile myth-card-clickable flex flex-col justify-between gap-4 rounded-[26px] border-[3px] border-aegean-border bg-cycladic-white p-5 text-left"
                >
                  <div>
                    <span
                      className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 ${game.accentBg}`}
                    >
                      <Icon className="h-7 w-7 stroke-[2.4]" aria-hidden="true" />
                    </span>

                    <BilingualLabel
                      el={game.el}
                      en={game.en}
                      primary="el"
                      className="mt-4"
                      primaryClassName="text-[20px] leading-tight"
                      secondaryClassName="text-[13.5px]"
                    />

                    <p className="mt-2 text-[13.5px] font-bold leading-snug text-aegean-navy-muted">
                      {game.description}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-[14px] font-black text-aegean-cobalt">
                    <span>Επιλογή • Select Game</span>
                    <ChevronRight className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
