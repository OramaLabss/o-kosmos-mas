import { MINI_GAME_LEVEL_META, type MiniGameLevel } from '../../../core/miniGamesEngine';
import { playTactileSfx } from '../../../services/mythAudio';

const LEVELS: readonly MiniGameLevel[] = [1, 2, 3];

interface MiniGameLevelSelectorProps {
  gameLevel: MiniGameLevel;
  onSelectLevel: (nextLevel: MiniGameLevel) => void;
}

export function MiniGameLevelSelector({
  gameLevel,
  onSelectLevel,
}: MiniGameLevelSelectorProps) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border-2 border-aegean-border bg-aegean-mist p-0.5"
      role="group"
      aria-label="Difficulty level"
    >
      {LEVELS.map((lvl) => {
        const meta = MINI_GAME_LEVEL_META[lvl];
        const isActive = lvl === gameLevel;
        return (
          <button
            key={lvl}
            type="button"
            onClick={() => {
              if (lvl !== gameLevel) {
                playTactileSfx('pop');
                onSelectLevel(lvl);
              }
            }}
            aria-pressed={isActive}
            className={`rounded-full px-2.5 py-1 text-[11.5px] font-black transition-colors sm:px-3 sm:text-[12px] ${
              isActive
                ? 'bg-aegean-cobalt text-cycladic-white'
                : 'text-aegean-navy-muted hover:text-aegean-navy'
            }`}
          >
            {meta.shortEl} • {meta.shortEn}
          </button>
        );
      })}
    </div>
  );
}
