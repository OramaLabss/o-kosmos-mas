import type { VocabThemeDef, VocabThemeKey } from '../../core/islandQuests';
import type { MiniGameResult, MiniGameType, VocabularyWord } from '../../core/types';
import { AgoraMemoryGame } from './games/AgoraMemoryGame';
import { FocusedGameShell } from './games/FocusedGameShell';
import { GreekLetterBuilderGame } from './games/GreekLetterBuilderGame';
import { ListenAndMatchGame } from './games/ListenAndMatchGame';
import type { GameTypeDef } from './MiniGamePickerView';

export interface MiniGameStageProps {
  selectedGame: MiniGameType;
  selectedTheme: VocabThemeKey;
  activeGameDef: GameTypeDef;
  activeThemeDef: VocabThemeDef;
  themedWords: readonly VocabularyWord[];
  requireTonos?: boolean;
  levelParam?: string;
  starBalance?: number;
  sessionEarnedStars: number;
  soundMuted: boolean;
  onToggleSoundMuted: () => void;
  onComplete: (result: MiniGameResult) => void;
  onSwitchTheme: (nextThemeKey: VocabThemeKey) => void;
  onExit: () => void;
}

export function MiniGameStage({
  selectedGame,
  selectedTheme,
  activeGameDef,
  activeThemeDef,
  themedWords,
  requireTonos,
  levelParam,
  starBalance,
  sessionEarnedStars,
  soundMuted,
  onToggleSoundMuted,
  onComplete,
  onSwitchTheme,
  onExit,
}: MiniGameStageProps) {
  const ActiveGameIcon = activeGameDef.icon;
  const exitLabel = levelParam
    ? 'Επιστροφή στον Χάρτη • Back to Map'
    : 'Επιλογή Παιχνιδιού • Back to Games';

  return (
    <FocusedGameShell
      titleEl={activeGameDef.el}
      titleEn={activeGameDef.en}
      titleIcon={
        <ActiveGameIcon className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />
      }
      themeBadge={
        selectedTheme !== 'all'
          ? { emoji: activeThemeDef.emoji, label: activeThemeDef.labelEl }
          : null
      }
      starBalance={starBalance}
      sessionEarnedStars={sessionEarnedStars}
      soundMuted={soundMuted}
      onToggleSoundMuted={onToggleSoundMuted}
      exitLabel={exitLabel}
      onExit={onExit}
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
          onComplete={onComplete}
          onExit={onExit}
          exitLabel={exitLabel}
        />
      ) : null}

      {selectedGame === 'letter_builder' ? (
        <GreekLetterBuilderGame
          key={`letter_builder-${selectedTheme}`}
          words={themedWords}
          themeKey={selectedTheme}
          levelId={levelParam}
          requireTonos={requireTonos}
          onComplete={onComplete}
          onExit={onExit}
          exitLabel={exitLabel}
        />
      ) : null}

      {selectedGame === 'agora_memory' ? (
        <AgoraMemoryGame
          key={`agora_memory-${selectedTheme}`}
          words={themedWords}
          themeKey={selectedTheme}
          levelId={levelParam}
          onComplete={onComplete}
          onSwitchTheme={onSwitchTheme}
          onExit={onExit}
          exitLabel={exitLabel}
        />
      ) : null}
    </FocusedGameShell>
  );
}
