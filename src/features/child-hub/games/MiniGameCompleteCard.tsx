import { ArrowLeft, ArrowRight, Award, RefreshCw, Star } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import type { MiniGameResult } from '../../../core/types';
import { usePlatformStore } from '../../../store/usePlatformStore';

interface MiniGameCompleteCardProps {
  titleEl: string;
  titleEn: string;
  result: MiniGameResult;
  statLabel: string;
  levelBadge?: string;
  onNextLevel?: () => void;
  nextLevelLabel?: string;
  onPlayAgain: () => void;
  onExit?: () => void;
  exitLabel?: string;
}

export function MiniGameCompleteCard({
  titleEl,
  titleEn,
  result,
  statLabel,
  levelBadge,
  onNextLevel,
  nextLevelLabel,
  onPlayAgain,
  onExit,
  exitLabel = 'Επιλογή Παιχνιδιού • Back to Games',
}: MiniGameCompleteCardProps) {
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0];
  const childName = activeChild?.displayName?.trim();
  const accuracyPct = Math.round(result.accuracy * 100);

  return (
    <MythCard className="p-6 text-center sm:p-8">
      <div className="mx-auto flex max-w-xl flex-col items-center">
        <div className="flex items-center justify-center gap-3" aria-label={`Earned ${result.starsEarned} of 3 stars`}>
          {[1, 2, 3].map((starNum) => {
            const earned = starNum <= result.starsEarned;
            return (
              <div
                key={starNum}
                className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 sm:h-20 sm:w-20 ${
                  earned
                    ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy'
                    : 'border-aegean-border bg-aegean-mist text-locked-text opacity-50'
                }`}
              >
                <Star
                  className={`h-9 w-9 sm:h-11 sm:w-11 ${
                    earned ? 'fill-aegean-navy text-aegean-navy' : 'text-locked-text'
                  }`}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>

        {levelBadge ? (
          <div className="mt-3">
            <MythBadge tone="cobalt">{levelBadge}</MythBadge>
          </div>
        ) : null}

        <h2 className="mt-3 text-[26px] font-black leading-tight text-aegean-navy sm:text-[30px]">
          {childName ? `Μπράβο, ${childName}!` : 'Φανταστικά!'} • {titleEl}
        </h2>
        <p className="mt-1 text-[15px] font-bold text-aegean-navy-muted">
          {childName ? `Wonderful work, ${childName}!` : 'Quest Complete!'} — {titleEn} (+{result.starsEarned} ★)
        </p>

        {/* Static Metrics Row */}
        <div className="mt-5 grid w-full grid-cols-3 gap-3">
          <div className="myth-panel-static rounded-2xl bg-aegean-mist p-3">
            <div className="text-[12px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              Σκορ • Score
            </div>
            <div className="mt-0.5 text-[22px] font-black text-aegean-navy tabular-nums">
              {result.score}%
            </div>
          </div>
          <div className="myth-panel-static rounded-2xl bg-aegean-mist p-3">
            <div className="text-[12px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              Ακρίβεια • Accuracy
            </div>
            <div className="mt-0.5 text-[22px] font-black text-aegean-navy tabular-nums">
              {accuracyPct}%
            </div>
          </div>
          <div className="myth-panel-static rounded-2xl bg-aegean-mist p-3">
            <div className="text-[12px] font-extrabold uppercase tracking-wide text-aegean-navy-muted">
              Αποστολή • Quest
            </div>
            <div className="mt-0.5 text-[18px] font-black text-aegean-navy tabular-nums sm:text-[20px]">
              {statLabel}
            </div>
          </div>
        </div>

        {/* Souvenir Unlocked Callout (3★ reward) */}
        {result.souvenir ? (
          <div className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream px-4 py-3 text-left">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
              <Award className="h-6 w-6 stroke-[2.5]" aria-hidden="true" />
            </span>
            <div>
              <MythBadge tone="gold">Νέο Ενθύμιο 3★ • Village Souvenir Unlocked</MythBadge>
              <div className="mt-1 text-[16px] font-black text-aegean-navy">
                {result.souvenir.labelEl} • {result.souvenir.labelEn}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border-2 border-aegean-border bg-aegean-mist px-4 py-2.5 text-[13.5px] font-bold text-aegean-navy-muted">
            Κέρδισε 3★ για να ξεκλειδώσεις το Ενθύμιο Χωριού! • Score 3★ to unlock the Village Souvenir!
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onNextLevel ? (
            <MythButton
              variant="gold"
              size="kid"
              audioId="ui_pame"
              icon={<ArrowRight className="h-5 w-5 stroke-[2.6]" />}
              onClick={onNextLevel}
            >
              {nextLevelLabel ?? 'Επόμενο Επίπεδο • Next Level'}
            </MythButton>
          ) : null}
          <MythButton
            variant="olive"
            size="kid"
            audioId="ui_pame"
            icon={<RefreshCw className="h-5 w-5 stroke-[2.6]" />}
            onClick={onPlayAgain}
          >
            Παίξε Ξανά • Play Again
          </MythButton>
          {onExit ? (
            <MythButton
              variant="white"
              size="kid"
              icon={<ArrowLeft className="h-5 w-5 stroke-[2.6]" />}
              onClick={onExit}
            >
              {exitLabel}
            </MythButton>
          ) : null}
        </div>
      </div>
    </MythCard>
  );
}
