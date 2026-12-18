import { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { AudioPlayButton, FlagBadgeList } from './AuditMediaPreviews';

interface QuestsAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
  activeAudioId: string | null;
  onPlayAudio: (id: GreekAudioId) => void;
}

export function QuestsAuditSection({
  snapshot,
  searchQuery,
  activeAudioId,
  onPlayAudio,
}: QuestsAuditSectionProps) {
  const filteredQuests = useMemo(() => {
    if (!searchQuery) return snapshot.islandQuestSteps;
    return snapshot.islandQuestSteps.filter(
      (s) =>
        s.levelId.toLowerCase().includes(searchQuery) ||
        s.promptEl.toLowerCase().includes(searchQuery) ||
        s.promptEn.toLowerCase().includes(searchQuery) ||
        s.options.some(
          (o) => o.el.toLowerCase().includes(searchQuery) || o.en.toLowerCase().includes(searchQuery),
        ),
    );
  }, [snapshot.islandQuestSteps, searchQuery]);

  const filteredVillage = useMemo(() => {
    if (!searchQuery) return snapshot.villageItems;
    return snapshot.villageItems.filter(
      (v) =>
        v.wordEl.toLowerCase().includes(searchQuery) ||
        v.wordEn.toLowerCase().includes(searchQuery) ||
        v.zoneLabelEn.toLowerCase().includes(searchQuery) ||
        v.hintEn.toLowerCase().includes(searchQuery) ||
        v.hintEl.toLowerCase().includes(searchQuery),
    );
  }, [snapshot.villageItems, searchQuery]);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-black text-aegean-navy">
          Island Quest Questions ({filteredQuests.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredQuests.map((step) => (
            <MythCard key={step.stepId} interactive={false} className="flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MythBadge tone="cobalt">{step.levelId}</MythBadge>
                  <span className="font-mono text-xs font-bold text-aegean-navy-muted">
                    {step.stepId}
                  </span>
                </div>
                <AudioPlayButton
                  audioId={step.audioId}
                  activeAudioId={activeAudioId}
                  onPlay={onPlayAudio}
                  label="Prompt Audio"
                />
              </div>
              <p className="text-sm font-black text-aegean-navy">{step.promptEl}</p>
              <p className="text-xs font-bold text-aegean-navy-muted">{step.promptEn}</p>
              <div className="mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {step.options.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border-2 p-2 text-xs ${
                      opt.isCorrect
                        ? 'border-olive-green bg-emerald-50 text-aegean-navy'
                        : 'border-aegean-border bg-aegean-mist/60 text-aegean-navy-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base">{opt.emoji}</span>
                      {opt.isCorrect ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-olive-green px-1.5 py-0.5 text-[10px] font-black text-cycladic-white">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Answer
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold">Distractor</span>
                      )}
                    </div>
                    <p className="mt-1 font-black text-aegean-navy">{opt.el}</p>
                    <p className="text-[11px] font-bold">{opt.en}</p>
                  </div>
                ))}
              </div>
              <div className="mt-1 rounded-lg bg-aegean-mist px-2.5 py-1.5 text-[11px]">
                <p className="font-bold text-aegean-navy">Hint (EL): {step.hintEl}</p>
                <p className="font-semibold text-aegean-navy-muted">Hint (EN): {step.hintEn}</p>
              </div>
              <FlagBadgeList flags={step.flags} />
            </MythCard>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-black text-aegean-navy">
          Open-World Village Scavenger Hunt ({filteredVillage.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredVillage.map((item) => (
            <MythCard key={`${item.zoneId}-${item.wordId}`} interactive={false} className="flex gap-3 p-3.5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-aegean-border bg-aegean-mist">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.wordEn}
                    loading="lazy"
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <span className="text-3xl">{item.emoji}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <MythBadge tone="gold">
                    {item.zoneLabelEn} ({item.zoneLabelEl})
                  </MythBadge>
                  <AudioPlayButton
                    audioId={item.wordId}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                  />
                </div>
                <p className="mt-1 text-sm font-black text-aegean-navy">
                  {item.wordEl}{' '}
                  <span className="font-bold text-aegean-cobalt">— {item.wordEn}</span>
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-aegean-navy-muted">
                  {item.hintEl}
                </p>
                <p className="text-[11px] font-semibold text-aegean-navy-muted/80">
                  {item.hintEn}
                </p>
                <FlagBadgeList flags={item.flags} />
              </div>
            </MythCard>
          ))}
        </div>
      </div>
    </section>
  );
}
