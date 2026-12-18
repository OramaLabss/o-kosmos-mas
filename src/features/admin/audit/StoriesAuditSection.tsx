import { useMemo, useState } from 'react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { AudioPlayButton, FlagBadgeList } from './AuditMediaPreviews';

interface StoriesAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  activeAudioId: string | null;
  onPlayAudio: (id: GreekAudioId) => void;
}

export function StoriesAuditSection({
  snapshot,
  activeAudioId,
  onPlayAudio,
}: StoriesAuditSectionProps) {
  const [selectedStoryId, setSelectedStoryId] = useState<string>(
    () => snapshot.stories[0]?.id ?? '',
  );

  const selectedStory = useMemo(
    () => snapshot.stories.find((s) => s.id === selectedStoryId) ?? snapshot.stories[0] ?? null,
    [snapshot.stories, selectedStoryId],
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {snapshot.stories.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => setSelectedStoryId(story.id)}
            className={`myth-tactile rounded-xl border-2 px-3.5 py-2 text-xs font-black transition-colors ${
              selectedStory?.id === story.id
                ? 'border-aegean-navy bg-aegean-navy text-cycladic-white'
                : 'border-aegean-border bg-cycladic-white text-aegean-navy hover:bg-aegean-mist'
            }`}
          >
            {story.titleEn} ({story.titleEl})
          </button>
        ))}
      </div>

      {selectedStory ? (
        <div className="flex flex-col gap-4">
          <MythCard interactive={false} className="p-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Cover image with visual hotspot pins */}
              <div>
                <p className="mb-2 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
                  Cover Image &amp; Clickable Word Hotspots ({selectedStory.hotspots.length})
                </p>
                <div className="relative overflow-hidden rounded-2xl border-2 border-aegean-border bg-aegean-navy">
                  <img
                    src={selectedStory.imageSrc}
                    alt={selectedStory.titleEn}
                    className="w-full object-cover"
                  />
                  {selectedStory.hotspots.map((hs) => (
                    <div
                      key={hs.id}
                      style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cycladic-white bg-amber-400 px-2 py-0.5 text-[10px] font-black text-aegean-navy shadow-md"
                      title={`${hs.wordEl} (${hs.wordEn}) at (${hs.xPct}%, ${hs.yPct}%)`}
                    >
                      {hs.wordEl} ({hs.xPct}%, {hs.yPct}%)
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-aegean-navy-muted">
                  {selectedStory.imageSrc}
                </p>
              </div>

              {/* Story metadata & moral */}
              <div className="flex flex-col gap-2.5">
                <div>
                  <h2 className="text-xl font-black text-aegean-navy">
                    {selectedStory.titleEl}
                  </h2>
                  <p className="text-sm font-extrabold text-aegean-cobalt">
                    {selectedStory.titleEn} • {selectedStory.durationLabel}
                  </p>
                </div>
                <div className="rounded-xl border border-aegean-border bg-aegean-mist/70 p-3">
                  <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
                    Moral (EL / EN)
                  </p>
                  <p className="mt-1 text-sm font-black text-aegean-navy">
                    {selectedStory.moralEl}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                    {selectedStory.moralEn}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-black uppercase tracking-wider text-aegean-navy-muted">
                    Hotspot Words
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {selectedStory.hotspots.map((hs) => (
                      <div
                        key={hs.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-aegean-border bg-cycladic-white px-2 py-1 text-xs font-bold"
                      >
                        <span>
                          {hs.wordEl} ({hs.wordEn})
                        </span>
                        <AudioPlayButton
                          audioId={hs.wordId}
                          activeAudioId={activeAudioId}
                          onPlay={onPlayAudio}
                          label=""
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <FlagBadgeList flags={selectedStory.flags} />
              </div>
            </div>
          </MythCard>

          {/* Story chapters */}
          <div className="flex flex-col gap-3">
            {selectedStory.nodes.map((node) => (
              <MythCard key={node.nodeKey} interactive={false} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <MythBadge tone="cobalt">Ch. {node.chapterNumber}</MythBadge>
                    <span className="font-mono text-xs font-bold text-aegean-navy-muted">
                      {node.nodeKey}
                    </span>
                    {node.chapterTitleEl ? (
                      <span className="text-sm font-black text-aegean-navy">
                        {node.chapterTitleEl} — {node.chapterTitleEn}
                      </span>
                    ) : null}
                  </div>
                  <AudioPlayButton
                    audioId={node.audioId}
                    activeAudioId={activeAudioId}
                    onPlay={onPlayAudio}
                    label="Play Chapter"
                  />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-aegean-mist/60 p-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-aegean-cobalt">
                      Greek Text
                    </p>
                    <p className="mt-1 text-sm font-bold leading-relaxed text-aegean-navy">
                      {node.textEl}
                    </p>
                  </div>
                  <div className="rounded-xl bg-aegean-mist/60 p-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
                      English Translation
                    </p>
                    <p className="mt-1 text-sm font-semibold leading-relaxed text-aegean-navy-muted">
                      {node.textEn}
                    </p>
                  </div>
                </div>

                {node.imageSrc ? (
                  <div className="mt-3 flex items-center gap-3">
                    <img
                      src={node.imageSrc}
                      alt={node.nodeKey}
                      loading="lazy"
                      className="h-16 w-28 rounded-lg border border-aegean-border object-cover"
                    />
                    <span className="font-mono text-xs text-aegean-navy-muted">
                      {node.imageSrc}
                    </span>
                  </div>
                ) : null}

                {node.choices.length > 0 ? (
                  <div className="mt-3 rounded-xl border border-aegean-border p-2.5">
                    <p className="text-[11px] font-black text-aegean-navy">
                      Branching Choices ({node.promptEl ?? node.promptEn ?? 'Decision'})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {node.choices.map((c) => (
                        <span
                          key={c.id}
                          className="rounded-lg bg-aegean-mist px-2.5 py-1 text-xs font-bold text-aegean-navy"
                        >
                          {c.labelEl} ({c.labelEn}) →{' '}
                          <code className="font-mono text-aegean-cobalt">{c.nextNodeKey}</code>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </MythCard>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
