import { RefreshCw, UserCheck } from 'lucide-react';
import { ADULT_CHECK_QUESTIONS } from './adultGateQuestions';

interface AdultGateChallengeCardProps {
  birthYearInput: string;
  onBirthYearChange: (value: string) => void;
  adultQuestionIdx: number;
  adultAnswerInput: string;
  onAdultAnswerChange: (value: string) => void;
  onRefreshQuestion: () => void;
}

export function AdultGateChallengeCard({
  birthYearInput,
  onBirthYearChange,
  adultQuestionIdx,
  adultAnswerInput,
  onAdultAnswerChange,
  onRefreshQuestion,
}: AdultGateChallengeCardProps) {
  const activeQuestion = ADULT_CHECK_QUESTIONS[adultQuestionIdx] ?? ADULT_CHECK_QUESTIONS[0];

  return (
    <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5">
      <div className="flex items-center gap-2">
        <UserCheck className="h-4 w-4 shrink-0 text-aegean-cobalt" />
        <span className="text-[13px] font-black text-aegean-navy">
          Adult Verification (18+)
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
        <div className="flex flex-col">
          <div className="flex min-h-[28px] items-center">
            <label
              htmlFor="auth-birth-year"
              className="block text-[12.5px] font-extrabold text-aegean-navy"
            >
              Year of Birth
            </label>
          </div>
          <input
            id="auth-birth-year"
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={birthYearInput}
            onChange={(e) => onBirthYearChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="e.g. 1988"
            className="mt-1 h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-[14.5px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex min-h-[28px] items-center justify-between gap-2">
            <label
              htmlFor="auth-adult-check"
              className="block text-[12.5px] font-extrabold text-aegean-navy"
            >
              Quick Adult Check: {activeQuestion.a} &times; {activeQuestion.b} = ?
            </label>
            <button
              type="button"
              onClick={onRefreshQuestion}
              aria-label="New adult verification question"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-aegean-border bg-cycladic-white text-aegean-cobalt hover:border-aegean-cobalt focus-visible:outline-2 focus-visible:outline-olympus-gold"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
          <input
            id="auth-adult-check"
            type="text"
            inputMode="numeric"
            maxLength={3}
            value={adultAnswerInput}
            onChange={(e) => onAdultAnswerChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="Answer"
            className="mt-1 h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-[14.5px] font-bold text-aegean-navy placeholder:text-aegean-navy-muted/60 focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
      </div>
      <p className="mt-2 text-[11px] font-bold leading-snug text-aegean-navy-muted">
        Checked locally to confirm you are 18+ — never saved.
      </p>
    </div>
  );
}
