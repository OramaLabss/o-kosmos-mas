import { useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { GreekArticle, MsArticleItem } from '../../core/middleSchoolCurriculum';
import { playTactileSfx } from '../../services/mythAudio';
import { ARTICLE_OPTIONS, type GameAnswerStatus } from './middleSchoolHelpers';

interface ArticlesGameModuleProps {
  item: MsArticleItem;
  isLastQuestion: boolean;
  onCorrectAnswer: () => void;
  onWrongAnswer: () => void;
  onAdvance: () => void;
}

export function ArticlesGameModule({
  item,
  isLastQuestion,
  onCorrectAnswer,
  onWrongAnswer,
  onAdvance,
}: ArticlesGameModuleProps) {
  const [selectedArticle, setSelectedArticle] = useState<GreekArticle | null>(null);
  const [articleStatus, setArticleStatus] = useState<GameAnswerStatus>('idle');
  const [showArticleHint, setShowArticleHint] = useState(true);

  const handlePickArticle = (article: GreekArticle) => {
    if (articleStatus === 'correct') return;
    setSelectedArticle(article);
    if (article === item.article) {
      playTactileSfx('sparkle');
      setArticleStatus('correct');
      onCorrectAnswer();
    } else {
      playTactileSfx('pop');
      setArticleStatus('wrong');
      onWrongAnswer();
    }
  };

  const handleNext = () => {
    setSelectedArticle(null);
    setArticleStatus('idle');
    onAdvance();
  };

  return (
    <div className="myth-panel-static flex flex-col gap-4 rounded-[26px] bg-white p-5 sm:p-6">
      <div className="flex flex-col items-center text-center">
        <span className="text-5xl sm:text-6xl" aria-hidden="true">
          {item.emoji}
        </span>

        <div className="mt-3 flex items-baseline justify-center gap-2.5">
          <span
            className={`inline-flex min-w-[54px] items-center justify-center rounded-2xl border-2 border-dashed px-3 py-1 text-[28px] font-black sm:text-[32px] ${
              articleStatus === 'correct'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-aegean-cobalt/50 bg-sky-50 text-aegean-cobalt'
            }`}
          >
            {articleStatus === 'correct' ? item.article : '___'}
          </span>
          <span className="text-[32px] font-black tracking-tight text-aegean-navy sm:text-[38px]">
            {item.nounEl}
          </span>
        </div>

        <p className="mt-1.5 text-[15px] font-extrabold text-aegean-navy-muted">
          {item.wordEn}
        </p>
      </div>

      {/* Ending-Rule Hint */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setShowArticleHint((v) => !v)}
          className="flex w-full items-center justify-between text-left text-[12px] font-black text-amber-900"
        >
          <span className="inline-flex items-center gap-1.5">
            <Lightbulb className="h-4 w-4 text-amber-600" />
            <span>Κανόνας Κατάληξης • Ending Rule Hint</span>
          </span>
          <span className="text-[11px] font-bold text-amber-700">
            {showArticleHint ? 'Hide' : 'Show'}
          </span>
        </button>
        {showArticleHint && (
          <div className="mt-1.5 text-[12.5px] font-bold leading-snug text-amber-950">
            <div>{item.ruleHintEl}</div>
            <div className="text-amber-800">{item.ruleHintEn}</div>
          </div>
        )}
      </div>

      {/* 3 Big Tactile Article Buttons */}
      <div className="grid grid-cols-3 gap-3">
        {ARTICLE_OPTIONS.map((opt) => {
          const isSelected = selectedArticle === opt.article;
          const isCorrectChoice =
            articleStatus === 'correct' && opt.article === item.article;
          const isWrongChoice = articleStatus === 'wrong' && isSelected;

          return (
            <button
              key={opt.article}
              type="button"
              onClick={() => handlePickArticle(opt.article)}
              className={`myth-tactile flex flex-col items-center justify-center rounded-[20px] border-2 px-2 py-4 transition ${
                isCorrectChoice
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                  : isWrongChoice
                    ? 'border-rose-400 bg-rose-100 text-rose-900'
                    : opt.colorClass
              }`}
            >
              <span className="text-[32px] font-black leading-none">{opt.article}</span>
              <span className="mt-1.5 text-[11.5px] font-extrabold">{opt.labelEn}</span>
              <span className="text-[10.5px] font-bold opacity-80">
                {opt.endingsHint}
              </span>
            </button>
          );
        })}
      </div>

      {/* Instant Bilingual Feedback */}
      {articleStatus === 'wrong' && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-2.5 text-center text-[13px] font-extrabold text-amber-900">
          Δοκίμασε ξανά! Κοίτα την κατάληξη της λέξης «{item.nounEl}». • Try again! Look at
          the ending of {item.nounEl}.
        </div>
      )}

      {articleStatus === 'correct' && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4 text-center">
          <div className="text-[15px] font-black text-emerald-900">
            Σωστά! «{item.article} {item.nounEl}» = {item.wordEn} ✓
          </div>
          <MythButton
            variant="olive"
            size="kid"
            className="w-full sm:w-auto"
            icon={<ArrowRight className="h-5 w-5" />}
            onClick={handleNext}
          >
            {isLastQuestion ? 'Ολοκλήρωση • Finish' : 'Επόμενο • Next'}
          </MythButton>
        </div>
      )}
    </div>
  );
}
