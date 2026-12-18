import { useMemo, useState, type FormEvent } from 'react';
import { Compass, Sparkles, Trash2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import { CURRICULUM_LEVELS } from '../../core/levelRelease';
import type { Classroom, WeeklyQuestType } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { MINI_GAME_QUEST_OPTIONS, getIsoDateOffset } from './teacherPortalUtils';

interface QuestsTabProps {
  classroom: Classroom;
}

export function QuestsTab({ classroom }: QuestsTabProps) {
  const weeklyQuests = usePlatformStore((s) => s.weeklyQuests);
  const cloudFables = usePlatformStore((s) => s.cloudFables);
  const createWeeklyQuest = usePlatformStore((s) => s.createWeeklyQuest);
  const deleteWeeklyQuest = usePlatformStore((s) => s.deleteWeeklyQuest);

  const [questType, setQuestType] = useState<WeeklyQuestType>('story');
  const [questTargetId, setQuestTargetId] = useState<string>(
    () => cloudFables[0]?.id ?? 'tortoise-and-hare',
  );
  const [questNote, setQuestNote] = useState('');
  const [questEndsOn, setQuestEndsOn] = useState(() => getIsoDateOffset(6));
  const [savingQuest, setSavingQuest] = useState(false);
  const [deletingQuestId, setDeletingQuestId] = useState<string | null>(null);

  const questTargetOptions = useMemo(() => {
    if (questType === 'story') {
      return cloudFables.map((f) => ({
        id: f.id,
        titleEl: f.titleEl,
        titleEn: f.title,
        label: `${f.title} • ${f.titleEl}`,
      }));
    }
    if (questType === 'mini_game') {
      return MINI_GAME_QUEST_OPTIONS.map((g) => ({
        id: g.id,
        titleEl: g.titleEl,
        titleEn: g.titleEn,
        label: `${g.titleEn} • ${g.titleEl}`,
      }));
    }
    return CURRICULUM_LEVELS.map((lvl) => ({
      id: lvl.id,
      titleEl: lvl.titleEl,
      titleEn: lvl.title,
      label: `Level ${lvl.levelIndex}: ${lvl.title} • ${lvl.titleEl}`,
    }));
  }, [questType, cloudFables]);

  const effectiveTargetId = questTargetOptions.some((opt) => opt.id === questTargetId)
    ? questTargetId
    : (questTargetOptions[0]?.id ?? '');

  const handleCreateQuestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingQuest) return;
    const selected =
      questTargetOptions.find((opt) => opt.id === effectiveTargetId) ?? questTargetOptions[0];
    if (!selected) return;

    setSavingQuest(true);
    try {
      const res = await createWeeklyQuest({
        questType,
        targetId: selected.id,
        titleEl: selected.titleEl,
        titleEn: selected.titleEn,
        teacherNote: questNote.trim() || undefined,
        startsOn: getIsoDateOffset(0),
        endsOn: questEndsOn || getIsoDateOffset(6),
      });
      if (!res.ok) {
        showToast({
          message: 'Could not pin Weekly Quest',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setQuestNote('');
      showToast({
        message: 'Weekly Quest pinned!',
        subMessage: `${selected.titleEn} (${selected.titleEl}) is live for ${classroom.className}.`,
        tone: 'olive',
      });
    } finally {
      setSavingQuest(false);
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    if (deletingQuestId) return;
    setDeletingQuestId(questId);
    try {
      const ok = await deleteWeeklyQuest(questId);
      if (ok) {
        showToast({
          message: 'Weekly Quest removed',
          subMessage: 'Students and parents will no longer see this quest.',
          tone: 'cobalt',
        });
      } else {
        showToast({
          message: 'Could not remove quest',
          subMessage: 'Please try again.',
          tone: 'danger',
        });
      }
    } finally {
      setDeletingQuestId(null);
    }
  };

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <MythCard interactive={false} className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[20px] font-black text-aegean-navy">
                This Week&apos;s Quest • Αποστολή Εβδομάδας
              </h2>
              <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                Pin a featured Aesop&apos;s Fable, Greek Mini-Game, or Odyssey Island to Kid Home
                and Parent Hub.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleCreateQuestSubmit(e)}
            className="mt-4 flex flex-col gap-3.5"
          >
            <div>
              <label
                htmlFor="quest-type-select"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Quest Type
              </label>
              <select
                id="quest-type-select"
                value={questType}
                onChange={(e) => setQuestType(e.target.value as WeeklyQuestType)}
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              >
                <option value="story">Aesop&apos;s Fable (Παραμύθι Αισώπου)</option>
                <option value="mini_game">Greek Mini-Game (Μικρό Παιχνίδι)</option>
                <option value="odyssey_level">Odyssey Island (Νησί Οδύσσειας)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quest-target-select"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Select Activity
              </label>
              <select
                id="quest-target-select"
                value={effectiveTargetId}
                onChange={(e) => setQuestTargetId(e.target.value)}
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              >
                {questTargetOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quest-teacher-note"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Teacher Note (Optional)
              </label>
              <input
                id="quest-teacher-note"
                type="text"
                value={questNote}
                onChange={(e) => setQuestNote(e.target.value)}
                placeholder="e.g. Read together before bedtime!"
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="quest-end-date"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                End Date
              </label>
              <input
                id="quest-end-date"
                type="date"
                required
                value={questEndsOn}
                onChange={(e) => setQuestEndsOn(e.target.value)}
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-extrabold text-aegean-navy tabular-nums focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <MythButton
              type="submit"
              variant="gold"
              size="portal"
              disabled={savingQuest}
              icon={<Sparkles className="h-4 w-4" />}
              className="mt-1 w-full"
            >
              {savingQuest ? 'Pinning Quest...' : 'Pin Weekly Quest'}
            </MythButton>
          </form>
        </MythCard>
      </div>

      <div className="flex flex-col gap-3.5 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[20px] font-black text-aegean-navy">
            Active Weekly Quests ({weeklyQuests.length})
          </h2>
          <MythBadge tone="gold" className="tabular-nums">
            {classroom.className}
          </MythBadge>
        </div>

        {weeklyQuests.length === 0 ? (
          <MythCard interactive={false} className="p-6 text-center">
            <p className="text-base font-black text-aegean-navy">No active weekly quests pinned</p>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Use the form on the left to highlight this week&apos;s fable, mini-game, or Odyssey
              island.
            </p>
          </MythCard>
        ) : (
          weeklyQuests.map((q) => {
            const typeLabel =
              q.questType === 'story'
                ? "Aesop's Fable"
                : q.questType === 'mini_game'
                  ? 'Greek Mini-Game'
                  : 'Odyssey Island';
            return (
              <MythCard
                interactive={false}
                key={q.id}
                className="flex flex-col justify-between gap-3 border-olympus-gold-border bg-olympus-cream p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <MythBadge tone="cobalt">{typeLabel}</MythBadge>
                    <span className="text-xs font-extrabold text-aegean-navy-muted tabular-nums">
                      {q.startsOn} → {q.endsOn}
                    </span>
                  </div>
                  <p className="mt-2 text-[17px] font-black text-aegean-navy">
                    {q.titleEl}{' '}
                    <span className="text-sm font-extrabold text-aegean-cobalt">• {q.titleEn}</span>
                  </p>
                  {q.teacherNote ? (
                    <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
                      “{q.teacherNote}”
                    </p>
                  ) : null}
                </div>

                <MythButton
                  variant="white"
                  size="sm"
                  disabled={deletingQuestId === q.id}
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => void handleDeleteQuest(q.id)}
                  className="shrink-0 self-start sm:self-center"
                >
                  {deletingQuestId === q.id ? 'Removing...' : 'Remove'}
                </MythButton>
              </MythCard>
            );
          })
        )}
      </div>
    </section>
  );
}
