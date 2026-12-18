import { useMemo, useState, type FormEvent } from 'react';
import { Calendar } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import { ALPHABET_LEVELS, isReleaseCurrentlyActive } from '../../core/levelRelease';
import type { Classroom, CurriculumLevel } from '../../core/types';
import { playTactileSfx } from '../../services/mythAudio';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import {
  dateInputToDueIso,
  dateInputToReleaseIso,
  formatScheduledBadgeDate,
  getIsoDateOffset,
  getLevelShortBadge,
} from './teacherPortalUtils';

interface AlphabetPairSchedulerProps {
  classroom: Classroom;
}

export function AlphabetPairScheduler({ classroom }: AlphabetPairSchedulerProps) {
  const scheduleBatchLevelRelease = usePlatformStore((s) => s.scheduleBatchLevelRelease);

  const [pairOverride, setPairOverride] = useState<{
    suggestedKey: string;
    a: string;
    b: string;
  } | null>(null);
  const [pairReleaseDate, setPairReleaseDate] = useState<string>(() => getIsoDateOffset(0));
  const [pairDueDate, setPairDueDate] = useState<string>(() => getIsoDateOffset(7));

  const suggestedLetterPair = useMemo(() => {
    const releases = classroom.releases;
    const unreleased = ALPHABET_LEVELS.filter((lvl) => {
      const rel = releases[lvl.id];
      return !rel || rel.status === 'locked';
    });
    const first = unreleased[0]?.id ?? ALPHABET_LEVELS[0].id;
    const second =
      unreleased[1]?.id ??
      ALPHABET_LEVELS.find((lvl) => lvl.id !== first)?.id ??
      ALPHABET_LEVELS[1].id;
    return [first, second] as const;
  }, [classroom.releases]);

  const suggestedKey = `${suggestedLetterPair[0]}|${suggestedLetterPair[1]}`;
  const pairLetterA =
    pairOverride?.suggestedKey === suggestedKey ? pairOverride.a : suggestedLetterPair[0];
  const pairLetterB =
    pairOverride?.suggestedKey === suggestedKey ? pairOverride.b : suggestedLetterPair[1];

  const handleScheduleLetterPair = (e: FormEvent) => {
    e.preventDefault();
    const ids = Array.from(new Set([pairLetterA, pairLetterB].filter(Boolean)));
    if (ids.length === 0) return;

    const releaseIso = dateInputToReleaseIso(pairReleaseDate || getIsoDateOffset(0));
    const dueIso = dateInputToDueIso(pairDueDate);
    scheduleBatchLevelRelease(ids, releaseIso, dueIso);
    playTactileSfx('sparkle');

    const letterLabels = ids
      .map((id) => {
        const lvl = ALPHABET_LEVELS.find((l) => l.id === id);
        return lvl ? getLevelShortBadge(lvl) : id;
      })
      .join(' & ');
    const opensNow = new Date(releaseIso) <= new Date();

    showToast({
      message: `${letterLabels} ${opensNow ? 'opened for class!' : 'scheduled!'}`,
      subMessage: dueIso
        ? `${opensNow ? 'Open now' : `Opens ${formatScheduledBadgeDate(releaseIso)}`} • Due ${formatScheduledBadgeDate(dueIso)}`
        : opensNow
          ? 'Open now and stays available for revision.'
          : `Opens ${formatScheduledBadgeDate(releaseIso)}.`,
      tone: 'olive',
    });
  };

  const renderAlphabetOption = (lvl: CurriculumLevel) => {
    const rel = classroom.releases[lvl.id];
    const statusTag =
      rel && rel.status !== 'locked'
        ? isReleaseCurrentlyActive(rel)
          ? ' (Open)'
          : ' (Scheduled)'
        : '';
    return (
      <option key={lvl.id} value={lvl.id}>
        {lvl.titleEl} • {lvl.title.split('•')[1]?.trim() ?? ''}
        {statusTag}
      </option>
    );
  };

  return (
    <form
      onSubmit={handleScheduleLetterPair}
      className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-cobalt/40 bg-aegean-sky-soft/45 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15.5px] sm:text-[17px] font-black text-aegean-navy">
            Πλάνο Εβδομάδας: 2 Γράμματα • Plan 2-Letter Lesson
          </h3>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Auto-suggests your next 2 unreleased letters. Set today&apos;s lesson release &amp;
            next week&apos;s due date.
          </p>
        </div>
        <MythBadge tone="cobalt">2-Letter Batch</MythBadge>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
        <div className="flex flex-col">
          <label
            htmlFor="pair-letter-a"
            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Γράμμα 1 • Letter 1
          </label>
          <select
            id="pair-letter-a"
            value={pairLetterA}
            onChange={(e) =>
              setPairOverride({ suggestedKey, a: e.target.value, b: pairLetterB })
            }
            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            {ALPHABET_LEVELS.map(renderAlphabetOption)}
          </select>
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="pair-letter-b"
            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Γράμμα 2 • Letter 2
          </label>
          <select
            id="pair-letter-b"
            value={pairLetterB}
            onChange={(e) =>
              setPairOverride({ suggestedKey, a: pairLetterA, b: e.target.value })
            }
            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            {ALPHABET_LEVELS.map(renderAlphabetOption)}
          </select>
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="pair-release-date"
            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Ημερομηνία Ανοίγματος • Release Date
          </label>
          <input
            id="pair-release-date"
            type="date"
            required
            value={pairReleaseDate}
            onChange={(e) => setPairReleaseDate(e.target.value)}
            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-col">
          <label
            htmlFor="pair-due-date"
            className="mb-1 flex min-h-[20px] items-center text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Προθεσμία • Due Date
          </label>
          <input
            id="pair-due-date"
            type="date"
            value={pairDueDate}
            onChange={(e) => setPairDueDate(e.target.value)}
            className="h-11 w-full rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
        <MythButton
          type="submit"
          variant="gold"
          size="portal"
          icon={<Calendar className="h-4 w-4" />}
        >
          Προγραμματισμός 2 Γραμμάτων • Schedule Pair
        </MythButton>
      </div>
    </form>
  );
}
