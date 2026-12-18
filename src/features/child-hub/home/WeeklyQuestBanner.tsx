import { Compass, Sparkles } from 'lucide-react';
import { MythButton } from '../../../components/ui/MythPrimitives';
import type { WeeklyQuest } from '../../../core/types';

interface WeeklyQuestBannerProps {
  quest: WeeklyQuest;
  schoolName?: string;
  onPlayQuest: () => void;
}

export function WeeklyQuestBanner({
  quest,
  schoolName,
  onPlayQuest,
}: WeeklyQuestBannerProps) {
  return (
    <section
      aria-label="Weekly class quest"
      className="flex flex-col justify-between gap-3 rounded-[24px] border-[3px] border-olympus-gold-border bg-olympus-cream px-4 py-3.5 sm:flex-row sm:items-center sm:px-6 sm:py-4"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
          <Compass className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-black uppercase tracking-wider text-terracotta-deep">
              Αποστολή Εβδομάδας •{' '}
              {schoolName ? `${schoolName} • Weekly Quest` : "This Week's Quest"}
            </span>
          </div>
          <p className="mt-0.5 text-[17px] font-black leading-tight text-aegean-navy sm:text-[19px]">
            {quest.titleEl}{' '}
            <span className="text-[14.5px] font-extrabold text-aegean-cobalt sm:text-[15.5px]">
              • {quest.titleEn}
            </span>
          </p>
          {quest.teacherNote ? (
            <p className="mt-0.5 text-[13px] font-bold text-aegean-navy-muted">
              “{quest.teacherNote}”
            </p>
          ) : null}
        </div>
      </div>

      <MythButton
        variant="gold"
        size="portal"
        className="shrink-0 self-start sm:self-center"
        icon={<Sparkles className="h-4 w-4" />}
        onClick={onPlayQuest}
      >
        Παίξε • Play Quest
      </MythButton>
    </section>
  );
}
