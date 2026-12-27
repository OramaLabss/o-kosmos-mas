import { useMemo, useState } from 'react';
import { ArrowRight, Check, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { MsSentenceItem } from '../../core/middleSchoolCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import {
  buildShuffledSentenceTiles,
  normalizeGreekText,
  type GameAnswerStatus,
} from './middleSchoolHelpers';

interface SentencesGameModuleProps {
  item: MsSentenceItem;
  isLastQuestion: boolean;
  onCorrectAnswer: () => void;
  onWrongAnswer: () => void;
  onAdvance: () => void;
}

export function SentencesGameModule({
  item,
  isLastQuestion,
  onCorrectAnswer,
  onWrongAnswer,
  onAdvance,
}: SentencesGameModuleProps) {
  const [placedTileIds, setPlacedTileIds] = useState<string[]>([]);
  const [sentenceStatus, setSentenceStatus] = useState<GameAnswerStatus>('idle');

  const shuffledSentenceTiles = useMemo(
    () => buildShuffledSentenceTiles(item),
    [item],
  );

  const handleAddTile = (tileId: string) => {
    if (sentenceStatus === 'correct' || placedTileIds.includes(tileId)) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => [...prev, tileId]);
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleRemoveTile = (tileId: string) => {
    if (sentenceStatus === 'correct') return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => prev.filter((id) => id !== tileId));
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleUndoTile = () => {
    if (sentenceStatus === 'correct' || placedTileIds.length === 0) return;
    playTactileSfx('pop');
    setPlacedTileIds((prev) => prev.slice(0, -1));
    if (sentenceStatus === 'wrong') setSentenceStatus('idle');
  };

  const handleClearTiles = () => {
    if (sentenceStatus === 'correct' || placedTileIds.length === 0) return;
    playTactileSfx('pop');
    setPlacedTileIds([]);
    setSentenceStatus('idle');
  };

  const handleCheckSentence = () => {
    if (sentenceStatus === 'correct') return;
    const tileMap = new Map(shuffledSentenceTiles.map((t) => [t.tileId, t.token]));
    const builtTokens = placedTileIds.map((id) => tileMap.get(id) ?? '');
    const isExact =
      builtTokens.length === item.tokensEl.length &&
      builtTokens.every(
        (tok, idx) => normalizeGreekText(tok) === normalizeGreekText(item.tokensEl[idx]),
      );

    if (isExact) {
      playTactileSfx('sparkle');
      setSentenceStatus('correct');
      onCorrectAnswer();
    } else {
      playTactileSfx('pop');
      setSentenceStatus('wrong');
      onWrongAnswer();
    }
  };

  return (
    <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
      <div className="flex items-center gap-3 rounded-2xl bg-sky-50/90 p-3.5">
        <span className="text-4xl" aria-hidden="true">
          {item.emoji}
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-black uppercase tracking-wider text-aegean-cobalt">
            Build this sentence in Greek
          </div>
          <div className="text-[18px] font-black text-aegean-navy sm:text-[20px]">
            {item.english}
          </div>
        </div>
      </div>

      {/* Grammar Tip */}
      <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 px-3 py-2 text-[12px] font-bold text-amber-900">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <span>{item.grammarTipEn}</span>
      </div>

      {/* Answer Drop Area */}
      <div
        className={`min-h-[76px] rounded-2xl border-2 border-dashed p-3 transition ${
          sentenceStatus === 'correct'
            ? 'border-emerald-400 bg-emerald-50/70'
            : sentenceStatus === 'wrong'
              ? 'border-rose-300 bg-rose-50/60'
              : 'border-aegean-border bg-aegean-surface/60'
        }`}
      >
        {placedTileIds.length === 0 ? (
          <div className="flex h-[50px] items-center justify-center text-[13px] font-bold text-aegean-navy-muted">
            Πάτησε τις λέξεις με τη σωστή σειρά • Tap word tiles below in order
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {placedTileIds.map((tileId) => {
              const tile = shuffledSentenceTiles.find((t) => t.tileId === tileId);
              if (!tile) return null;
              return (
                <button
                  key={tile.tileId}
                  type="button"
                  onClick={() => handleRemoveTile(tile.tileId)}
                  className="myth-tactile rounded-xl border-2 border-aegean-cobalt bg-aegean-cobalt px-3.5 py-2 text-[16px] font-black text-white"
                >
                  {tile.token}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Shuffled Word Tiles */}
      <div className="flex flex-wrap justify-center gap-2.5">
        {shuffledSentenceTiles.map((tile) => {
          const isUsed = placedTileIds.includes(tile.tileId);
          return (
            <button
              key={tile.tileId}
              type="button"
              disabled={isUsed || sentenceStatus === 'correct'}
              onClick={() => handleAddTile(tile.tileId)}
              className={`rounded-xl border-2 px-4 py-2.5 text-[16px] font-black transition ${
                isUsed
                  ? 'border-slate-200 bg-slate-100 text-slate-300'
                  : 'myth-tactile myth-btn-white border-aegean-border text-aegean-navy hover:border-aegean-cobalt'
              }`}
            >
              {tile.token}
            </button>
          );
        })}
      </div>

      {/* Action Controls: Undo, Clear, Check */}
      {sentenceStatus !== 'correct' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <MythButton
              variant="white"
              size="sm"
              disabled={placedTileIds.length === 0}
              icon={<Undo2 className="h-4 w-4" />}
              onClick={handleUndoTile}
            >
              Undo
            </MythButton>
            <MythButton
              variant="white"
              size="sm"
              disabled={placedTileIds.length === 0}
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={handleClearTiles}
            >
              Clear
            </MythButton>
          </div>

          <MythButton
            variant="cobalt"
            size="portal"
            disabled={placedTileIds.length !== item.tokensEl.length}
            icon={<Check className="h-4 w-4" />}
            onClick={handleCheckSentence}
          >
            Έλεγχος • Check
          </MythButton>
        </div>
      )}

      {sentenceStatus === 'wrong' && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
          Σχεδόν! Έλεγξε τη σειρά των λέξεων και δοκίμασε ξανά. • Almost! Check the word
          order and try again.
        </div>
      )}

      {sentenceStatus === 'correct' && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
          <div className="text-[16px] font-black text-emerald-900">
            Τέλεια! «{item.tokensEl.join(' ')}» ✓
          </div>
          <MythButton
            variant="olive"
            size="kid"
            className="w-full sm:w-auto"
            icon={<ArrowRight className="h-5 w-5" />}
            onClick={onAdvance}
          >
            {isLastQuestion ? 'Ολοκλήρωση • Finish' : 'Επόμενη Πρόταση • Next'}
          </MythButton>
        </div>
      )}
    </div>
  );
}
