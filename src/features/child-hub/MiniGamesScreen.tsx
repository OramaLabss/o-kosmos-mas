import { useState } from 'react';
import { ArrowLeft, Headphones, Layers, Puzzle, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BilingualLabel,
  MythBadge,
  MythButton,
} from '../../components/ui/MythPrimitives';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import type { MiniGameResult, MiniGameType } from '../../core/types';
import { playGreekAudio } from '../../services/mythAudio';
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

export function MiniGamesScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const cloudVocabularyWords = usePlatformStore((s) => s.cloudVocabularyWords);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];

  const activeGame = parseGameParam(searchParams.get('game'));
  const levelParam = searchParams.get('level') ?? undefined;

  const [sessionEarnedStars, setSessionEarnedStars] = useState(0);

  const handleSelectTab = (tab: GameTabDef) => {
    playGreekAudio(tab.audioId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('game', tab.id);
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
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-b from-[#E6F4FE] via-[#EDF5FF] to-[#FFFFFF]">
      {/* Pinned Top Header */}
      <header className="z-30 w-full shrink-0 border-b border-aegean-border/60 bg-[#E6F4FE]/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
          <MythButton
            variant="white"
            size="kid"
            audioId={levelParam ? 'ui_chartis_odysseias' : 'ui_kalos_irthes'}
            icon={<ArrowLeft className="h-5 w-5 stroke-[2.8]" />}
            onClick={() => navigate(levelParam ? '/kid/map' : '/kid/home')}
          >
            {levelParam ? 'Χάρτης • Map' : 'Αρχική • Home'}
          </MythButton>

          <div className="flex flex-wrap items-center gap-2.5">
            {sessionEarnedStars > 0 ? (
              <MythBadge tone="olive" className="tabular-nums">
                <Sparkles className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />+
                {sessionEarnedStars} ★
              </MythBadge>
            ) : null}
            <MythBadge tone="cobalt">
              {levelParam ? 'Αποστολή Νησιού • Island Quest' : 'Ελληνική Αρένα • Greek Arena'}
            </MythBadge>
            {activeChild ? (
              <span className="inline-flex min-h-[40px] items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3.5 py-1 text-[14px] font-black text-aegean-navy tabular-nums">
                {activeChild.starBalance} ★
              </span>
            ) : null}
          </div>
        </div>
      </header>

      {/* Scrollable Middle Content */}
      <main className="min-h-0 flex-1 w-full overflow-y-auto px-4 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[26px] font-black leading-[1.15] text-aegean-navy sm:text-[32px]">
                Μικρά Παιχνίδια • Greek Mini-Games
              </h1>
              <p className="mt-1 text-[14.5px] font-bold text-aegean-navy-muted">
                Play 5-round Greek quests to earn 1–3 ★ and unlock Aegean Village Souvenirs!
              </p>
            </div>
          </div>

          {/* 3-Tab Tactile Game Selector Bar */}
          <nav
            aria-label="Greek mini-games selector"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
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
                  className={`myth-tactile flex min-h-[64px] items-center gap-3 rounded-[20px] px-4 py-3 text-left ${
                    isActive ? 'myth-btn-gold' : 'myth-btn-white'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 ${
                      isActive
                        ? 'border-olympus-gold-dark bg-cycladic-white text-aegean-navy'
                        : 'border-aegean-border bg-aegean-mist text-aegean-cobalt'
                    }`}
                  >
                    <Icon className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                  <BilingualLabel
                    el={tab.el}
                    en={tab.en}
                    primary="el"
                    primaryClassName="text-[17px]"
                    secondaryClassName="text-[12.5px]"
                  />
                </button>
              );
            })}
          </nav>

          {/* Active Mini-Game Stage */}
          {activeGame === 'listen_match' ? (
            <ListenAndMatchGame
              words={cloudVocabularyWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}

          {activeGame === 'letter_builder' ? (
            <GreekLetterBuilderGame
              words={cloudVocabularyWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}

          {activeGame === 'agora_memory' ? (
            <AgoraMemoryGame
              words={cloudVocabularyWords}
              levelId={levelParam}
              onComplete={handleGameComplete}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}
