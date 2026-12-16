import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Headphones,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Puzzle,
  Sparkles,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BilingualLabel,
  MythBadge,
  MythButton,
} from '../../components/ui/MythPrimitives';
import {
  isCompactViewport,
  isFoldableUnfoldedViewport,
} from '../../core/deviceViewportMatrix';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  filterWordsByTheme,
  VOCAB_THEMES,
  type VocabThemeDef,
  type VocabThemeKey,
} from '../../core/islandQuests';
import { DEFAULT_VOCABULARY_WORDS } from '../../core/miniGamesEngine';
import type { MiniGameResult, MiniGameType, VocabularyWord } from '../../core/types';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { AgoraMemoryGame } from './games/AgoraMemoryGame';
import { GreekLetterBuilderGame } from './games/GreekLetterBuilderGame';
import { ListenAndMatchGame } from './games/ListenAndMatchGame';

interface GameTabDef {
  id: MiniGameType;
  el: string;
  en: string;
  audioId: GreekAudioId;
  icon: typeof Headphones;
}

const GAME_TABS: GameTabDef[] = [
  {
    id: 'listen_match',
    el: 'Ακούω & Βρίσκω',
    en: 'Listen & Match',
    audioId: 'ui_akouo_vrisko',
    icon: Headphones,
  },
  {
    id: 'letter_builder',
    el: 'Φτιάξε τη Λέξη',
    en: 'Greek Letter Builder',
    audioId: 'ui_ftiaxe_lexi',
    icon: Puzzle,
  },
  {
    id: 'agora_memory',
    el: 'Μνήμη της Αγοράς',
    en: 'Agora Memory Pairs',
    audioId: 'ui_mnimi_agoras',
    icon: Layers,
  },
];

function parseGameParam(raw: string | null): MiniGameType {
  if (raw === 'listen_match' || raw === 'letter_builder' || raw === 'agora_memory') {
    return raw;
  }
  return 'listen_match';
}

const VALID_THEME_KEYS = new Set<VocabThemeKey>(VOCAB_THEMES.map((t) => t.key));

function parseThemeParam(raw: string | null): VocabThemeKey {
  if (raw && VALID_THEME_KEYS.has(raw as VocabThemeKey)) {
    return raw as VocabThemeKey;
  }
  return 'all';
}

function shouldAutoHideNav(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isCompactViewport(window.innerWidth, window.innerHeight) ||
    isFoldableUnfoldedViewport(window.innerWidth, window.innerHeight) ||
    window.innerWidth < 900
  );
}

export function MiniGamesScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const cloudVocabularyWords = usePlatformStore((s) => s.cloudVocabularyWords);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  const activeGame = parseGameParam(searchParams.get('game'));
  const selectedTheme = parseThemeParam(searchParams.get('theme'));
  const activeThemeDef = VOCAB_THEMES.find((t) => t.key === selectedTheme) ?? VOCAB_THEMES[0];
  const activeTab = GAME_TABS.find((t) => t.id === activeGame) ?? GAME_TABS[0];
  const ActiveGameIcon = activeTab.icon;
  const levelParam = searchParams.get('level') ?? undefined;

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
    () => filterWordsByTheme(vocabularyWords, selectedTheme),
    [vocabularyWords, selectedTheme],
  );

  const [sessionEarnedStars, setSessionEarnedStars] = useState(0);
  const [navHidden, setNavHidden] = useState<boolean>(() => shouldAutoHideNav());

  const handleBack = () => {
    playGreekAudio(levelParam ? 'ui_chartis_odysseias' : 'ui_kalos_irthes');
    navigate(levelParam ? '/kid/map' : '/kid/home');
  };

  const handleSelectTab = (tab: GameTabDef) => {
    playGreekAudio(tab.audioId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('game', tab.id);
    setSearchParams(nextParams, { replace: true });
    if (shouldAutoHideNav()) {
      setNavHidden(true);
    }
  };

  const handleSelectTheme = (theme: VocabThemeDef) => {
    playTactileSfx('pop');
    const nextParams = new URLSearchParams(searchParams);
    if (theme.key === 'all') {
      nextParams.delete('theme');
    } else {
      nextParams.set('theme', theme.key);
    }
    setSearchParams(nextParams, { replace: true });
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

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
      {navHidden ? (
        /* Ultra-Slim Single-Row Immersive Top Bar */
        <div className="z-30 w-full shrink-0 px-2.5 pt-[max(0.4rem,env(safe-area-inset-top))] pb-1 sm:px-4">
          <div className="mx-auto flex h-10 w-full max-w-[1160px] items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleBack}
                aria-label={levelParam ? 'Χάρτης • Map' : 'Αρχική • Home'}
                className="myth-tactile myth-btn-white flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
              </button>
              <MythBadge tone="cobalt" className="min-w-0 truncate py-1 text-[12px] sm:text-[12.5px]">
                <ActiveGameIcon className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />
                <span className="truncate">{activeTab.el}</span>
              </MythBadge>
              {selectedTheme !== 'all' ? (
                <MythBadge tone="gold" className="hidden min-w-0 truncate py-1 text-[12px] sm:inline-flex">
                  <span aria-hidden="true">{activeThemeDef.emoji}</span>
                  <span className="truncate">{activeThemeDef.labelEl}</span>
                </MythBadge>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {sessionEarnedStars > 0 ? (
                <MythBadge tone="olive" className="hidden tabular-nums sm:inline-flex">
                  <Sparkles className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />+
                  {sessionEarnedStars} ★
                </MythBadge>
              ) : null}
              {activeChild ? (
                <span className="inline-flex h-9 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 text-[12.5px] font-black text-aegean-navy tabular-nums sm:text-[13px]">
                  {activeChild.starBalance} ★
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  playTactileSfx('pop');
                  setNavHidden(false);
                }}
                aria-label="Παιχνίδια • Games Menu"
                className="myth-tactile myth-btn-white inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-extrabold sm:px-3 sm:text-[12.5px]"
              >
                <LayoutGrid className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />
                <span className="sm:hidden">Μενού</span>
                <span className="hidden sm:inline">Παιχνίδια • Menu</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Pinned Compact Single-Row Top Header */
        <header className="z-30 w-full shrink-0 border-b border-aegean-border/60 bg-[#E6F4FE]/90 px-2.5 pt-[max(0.45rem,env(safe-area-inset-top))] pb-1.5 backdrop-blur-md sm:px-6 sm:pt-[max(0.65rem,env(safe-area-inset-top))] sm:pb-2">
          <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                aria-label={levelParam ? 'Χάρτης • Map' : 'Αρχική • Home'}
                className="myth-tactile myth-btn-white inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-black sm:h-10 sm:px-4 sm:text-[14px]"
              >
                <ArrowLeft className="h-4 w-4 stroke-[2.8]" aria-hidden="true" />
                <span>{levelParam ? 'Χάρτης' : 'Αρχική'}</span>
              </button>
              <span className="truncate text-[14px] font-black text-aegean-navy sm:hidden">
                Μικρά Παιχνίδια
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {sessionEarnedStars > 0 ? (
                <MythBadge tone="olive" className="hidden tabular-nums sm:inline-flex">
                  <Sparkles className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />+
                  {sessionEarnedStars} ★
                </MythBadge>
              ) : null}
              <MythBadge tone="cobalt" className="hidden md:inline-flex">
                {levelParam ? 'Αποστολή Νησιού • Island Quest' : 'Ελληνική Αρένα • Greek Arena'}
              </MythBadge>
              {activeChild ? (
                <span className="inline-flex h-9 items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2.5 text-[13px] font-black text-aegean-navy tabular-nums sm:h-10 sm:px-3.5 sm:text-[14px]">
                  {activeChild.starBalance} ★
                </span>
              ) : null}
              <MythButton
                variant="white"
                size="sm"
                onClick={() => setNavHidden(true)}
                icon={
                  <>
                    <Maximize2 className="hidden h-4 w-4 stroke-[2.5] lg:block" aria-hidden="true" />
                    <Minimize2 className="h-4 w-4 stroke-[2.5] lg:hidden" aria-hidden="true" />
                  </>
                }
                aria-label="Κρύψε Μενού • Hide Nav"
                className="!min-h-[36px] !px-2.5 sm:!min-h-[40px] sm:!px-3"
              >
                <span className="hidden lg:inline">Εστίαση • Focus</span>
                <span className="text-[12px] lg:hidden">Εστίαση</span>
              </MythButton>
            </div>
          </div>
        </header>
      )}

      {/* Scrollable Middle Content */}
      <main
        className={`min-h-0 flex-1 w-full overflow-y-auto ${
          navHidden
            ? 'px-2.5 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-2'
            : 'px-2.5 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3'
        }`}
      >
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-2.5 sm:gap-3.5">
          {!navHidden ? (
            <>
              <div className="hidden flex-col gap-1 sm:flex sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="text-[24px] font-black leading-[1.15] text-aegean-navy lg:text-[30px]">
                    Μικρά Παιχνίδια • Greek Mini-Games
                  </h1>
                  <p className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted">
                    Play 5-round Greek quests to earn 1–3 ★ and unlock Aegean Village Souvenirs!
                  </p>
                </div>
              </div>

              {/* 3-Tab Tactile Game Selector Bar (single 3-col compact row on mobile) */}
              <nav
                aria-label="Greek mini-games selector"
                className="grid grid-cols-3 gap-1.5 sm:gap-3"
              >
                {GAME_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeGame === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectTab(tab)}
                      aria-pressed={isActive}
                      className={`myth-tactile flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[16px] px-2 py-1.5 text-center sm:min-h-[58px] sm:flex-row sm:justify-start sm:gap-3 sm:rounded-[20px] sm:px-4 sm:py-2 sm:text-left ${
                        isActive ? 'myth-btn-gold' : 'myth-btn-white'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 sm:h-10 sm:w-10 sm:rounded-xl ${
                          isActive
                            ? 'border-olympus-gold-dark bg-cycladic-white text-aegean-navy'
                            : 'border-aegean-border bg-aegean-mist text-aegean-cobalt'
                        }`}
                      >
                        <Icon className="h-4 w-4 stroke-[2.5] sm:h-5 sm:w-5" aria-hidden="true" />
                      </span>
                      <BilingualLabel
                        el={tab.el}
                        en={tab.en}
                        primary="el"
                        primaryClassName="text-[11.5px] leading-tight sm:text-[16px]"
                        secondaryClassName="hidden sm:block text-[12px]"
                      />
                    </button>
                  );
                })}
              </nav>

              {/* Curriculum Theme Pill Bar (All 86 Words + 8 Island Themes) */}
              <div
                role="tablist"
                aria-label="Greek vocabulary theme filter"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 sm:gap-2"
              >
                {VOCAB_THEMES.map((theme) => {
                  const isActive = selectedTheme === theme.key;
                  return (
                    <button
                      key={theme.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectTheme(theme)}
                      className={`myth-tactile inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11.5px] font-extrabold sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-[12.5px] ${
                        isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                      }`}
                    >
                      <span aria-hidden="true" className="text-[14px] leading-none sm:text-[15px]">
                        {theme.emoji}
                      </span>
                      <span>{theme.labelEl}</span>
                      <span className={`hidden sm:inline ${isActive ? 'text-cycladic-white/85' : 'text-aegean-navy-muted'}`}>
                        • {theme.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}

          {/* Active Mini-Game Stage */}
          {activeGame === 'listen_match' ? (
            <ListenAndMatchGame
              key={`listen_match-${selectedTheme}`}
              words={themedWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}

          {activeGame === 'letter_builder' ? (
            <GreekLetterBuilderGame
              key={`letter_builder-${selectedTheme}`}
              words={themedWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}

          {activeGame === 'agora_memory' ? (
            <AgoraMemoryGame
              key={`agora_memory-${selectedTheme}`}
              words={themedWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}
