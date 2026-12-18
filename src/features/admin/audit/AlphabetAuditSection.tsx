import { useMemo } from 'react';
import { MythBadge, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { AudioPlayButton, FlagBadgeList, LetterStrokePreview } from './AuditMediaPreviews';

interface AlphabetAuditSectionProps {
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
  activeAudioId: string | null;
  onPlayAudio: (id: GreekAudioId) => void;
}

export function AlphabetAuditSection({
  snapshot,
  searchQuery,
  activeAudioId,
  onPlayAudio,
}: AlphabetAuditSectionProps) {
  const filteredAlphabet = useMemo(() => {
    if (!searchQuery) return snapshot.alphabet;
    return snapshot.alphabet.filter(
      (a) =>
        a.upper.toLowerCase().includes(searchQuery) ||
        a.nameEl.toLowerCase().includes(searchQuery) ||
        a.nameEn.toLowerCase().includes(searchQuery) ||
        a.targetWords.some(
          (w) => w.wordEl.toLowerCase().includes(searchQuery) || w.wordEn.toLowerCase().includes(searchQuery),
        ),
    );
  }, [snapshot.alphabet, searchQuery]);

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {filteredAlphabet.map((letter) => (
        <MythCard key={letter.id} interactive={false} className="flex flex-col gap-3 p-4">
          <div className="flex items-start gap-3.5">
            <LetterStrokePreview strokes={letter.guideStrokes} upper={letter.upper} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xl font-black text-aegean-navy">
                  {letter.upper} {letter.lower}
                </span>
                <span className="text-base font-black text-aegean-cobalt">
                  {letter.nameEl} ({letter.nameEn})
                </span>
                <MythBadge tone="olive">#{letter.index}</MythBadge>
              </div>
              <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
                Phonetic: {letter.phoneticHint} • {letter.guideStrokes.length} guide stroke
                {letter.guideStrokes.length === 1 ? '' : 's'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-aegean-navy-muted">
                {letter.audioPath}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-olive-green/40 bg-emerald-50/70 p-2.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-olive-green">
                Target Words (Correct)
              </p>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {letter.targetWords.map((w) => (
                  <li key={w.wordEl} className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-aegean-navy">
                      {w.emoji} {w.wordEl}{' '}
                      <span className="text-aegean-navy-muted">({w.wordEn})</span>
                    </span>
                    <AudioPlayButton
                      audioId={w.audioId}
                      activeAudioId={activeAudioId}
                      onPlay={onPlayAudio}
                      label=""
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-aegean-border bg-aegean-mist/60 p-2.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
                Distractor Words
              </p>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {letter.distractorWords.map((w) => (
                  <li key={w.wordEl} className="text-xs font-bold text-aegean-navy-muted">
                    {w.emoji} {w.wordEl} ({w.wordEn})
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-aegean-border bg-cycladic-white p-2.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-aegean-cobalt">
                Spot-in-Word Drills
              </p>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {letter.spotInWords.map((w) => (
                  <li key={w.wordEl} className="text-xs font-bold text-aegean-navy">
                    {w.emoji} {w.wordEl}{' '}
                    <span className="text-aegean-navy-muted">({w.wordEn})</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <FlagBadgeList flags={letter.flags} />
        </MythCard>
      ))}
    </section>
  );
}
