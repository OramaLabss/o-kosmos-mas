import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { GreekAudioId } from '../../core/greekAudioCatalog';
import {
  filterWordsByTheme,
  VOCAB_THEMES,
  type VocabThemeDef,
  type VocabThemeKey,
} from '../../core/islandQuests';
import { DEFAULT_VOCABULARY_WORDS } from '../../core/miniGamesEngine';
import {
  resolveChildSchoolTier,
  type MiniGameResult,
  type MiniGameType,
  type VocabularyWord,
} from '../../core/types';
import { playGreekAudio, playTactileSfx, stopGreekAudio } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { GAME_TYPES, MiniGamePickerView, type GameTypeDef } from './MiniGamePickerView';
import { MiniGameStage } from './MiniGameStage';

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
  const classroom = usePlatformStore((s) => s.classroom);
  const cloudVocabularyWords = usePlatformStore((s) => s.cloudVocabularyWords);
  const recordMiniGameResult = usePlatformStore((s) => s.recordMiniGameResult);
  const soundMuted = usePlatformStore((s) => s.soundMuted);
  const toggleSoundMuted = usePlatformStore((s) => s.toggleSoundMuted);

  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];
  const requireTonos = resolveChildSchoolTier(activeChild, classroom) !== 'lower_school';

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

  const handleBackToGames = () => {
    playTactileSfx('pop');
    setSearchParams(new URLSearchParams());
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

  if (selectedGame && selectedTheme && activeGameDef && activeThemeDef) {
    return (
      <MiniGameStage
        selectedGame={selectedGame}
        selectedTheme={selectedTheme}
        activeGameDef={activeGameDef}
        activeThemeDef={activeThemeDef}
        themedWords={themedWords}
        requireTonos={requireTonos}
        levelParam={levelParam}
        starBalance={activeChild?.starBalance}
        sessionEarnedStars={sessionEarnedStars}
        soundMuted={soundMuted}
        onToggleSoundMuted={toggleSoundMuted}
        onComplete={handleGameComplete}
        onSwitchTheme={handleSwitchThemeKey}
        onExit={handleExitToGameSelector}
      />
    );
  }

  return (
    <MiniGamePickerView
      selectedGame={selectedGame}
      activeGameDef={activeGameDef}
      totalVocabularyCount={vocabularyWords.length}
      starBalance={activeChild?.starBalance}
      gamesPlayed={gamesPlayed}
      averageScore={averageScore}
      soundMuted={soundMuted}
      onToggleSoundMuted={toggleSoundMuted}
      onSelectGame={handleSelectGame}
      onSelectTheme={handleSelectTheme}
      onSelectRandomTheme={handleSelectRandomTheme}
      onBackToGames={handleBackToGames}
      onBackToHome={handleBackToHome}
    />
  );
}
