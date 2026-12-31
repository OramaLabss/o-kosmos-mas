import { useState } from 'react';
import { Check, Sparkles, Volume2 } from 'lucide-react';
import { MythBadge } from '../../components/ui/MythPrimitives';
import {
  FRIENDS_OF_I_LETTERS,
  GREEK_DIGRAPHS,
  splitWordByDigraph,
  type DigraphExampleWord,
  type GreekDigraphEntry,
} from '../../core/greekAlphabetCurriculum';
import { playGreekAudio, playTactileSfx } from '../../services/mythAudio';

export function DigraphsExplorerPanel() {
  const [selectedId, setSelectedId] = useState<string>(GREEK_DIGRAPHS[0].id);
  const [spottedWordKeys, setSpottedWordKeys] = useState<Set<string>>(() => new Set());

  const activeDigraph: GreekDigraphEntry =
    GREEK_DIGRAPHS.find((d) => d.id === selectedId) ?? GREEK_DIGRAPHS[0];

  const vowelDigraphs = GREEK_DIGRAPHS.filter((d) => d.category === 'vowel');
  const consonantDigraphs = GREEK_DIGRAPHS.filter((d) => d.category === 'consonant');

  const handleTapExampleWord = (word: DigraphExampleWord) => {
    const key = `${activeDigraph.id}:${word.wordEl}`;
    setSpottedWordKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    if (word.audioId) {
      playGreekAudio(word.audioId);
    } else {
      playTactileSfx('sparkle');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* The 5 Friends of /i/ classroom poster banner */}
      <div className="rounded-[22px] border-2 border-olympus-gold-border bg-olympus-cream px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[12px] font-black text-aegean-navy">
              <Sparkles className="h-3.5 w-3.5 text-olympus-gold-border" aria-hidden="true" />
              <span>Η παρέα του ι • The 5 Friends of /i/</span>
            </div>
            <p className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
              These 5 Greek spellings all make the same &ldquo;ee&rdquo; sound!
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {FRIENDS_OF_I_LETTERS.map((item) => (
              <span
                key={item}
                className="flex h-9 min-w-[36px] items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-cycladic-white px-2 text-[17px] font-black text-aegean-cobalt shadow-sm"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Digraph selector pills (Vowels & Consonants) */}
      <div className="flex flex-col gap-3">
        <div>
          <h3 className="mb-1.5 text-[12.5px] font-black uppercase tracking-wide text-aegean-navy-muted">
            Δίψηφα Φωνήεντα • Vowel Teams
          </h3>
          <div className="flex flex-wrap gap-2">
            {vowelDigraphs.map((entry) => {
              const isSelected = entry.id === activeDigraph.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    playTactileSfx('pop');
                    setSelectedId(entry.id);
                  }}
                  className={`myth-tactile flex h-12 min-w-[58px] items-center justify-center rounded-2xl border-2 px-3 text-[20px] font-black ${
                    isSelected
                      ? 'border-aegean-cobalt bg-aegean-cobalt text-white shadow-[0_4px_0_#1E40AF]'
                      : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
                  }`}
                >
                  {entry.digraph}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-1.5 text-[12.5px] font-black uppercase tracking-wide text-aegean-navy-muted">
            Δίψηφα Σύμφωνα • Consonant Teams
          </h3>
          <div className="flex flex-wrap gap-2">
            {consonantDigraphs.map((entry) => {
              const isSelected = entry.id === activeDigraph.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    playTactileSfx('pop');
                    setSelectedId(entry.id);
                  }}
                  className={`myth-tactile flex h-12 min-w-[58px] items-center justify-center rounded-2xl border-2 px-3 text-[20px] font-black ${
                    isSelected
                      ? 'border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-[0_4px_0_#B45309]'
                      : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_3px_0_#9BC1EE]'
                  }`}
                >
                  {entry.digraph}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Digraph Practice Card */}
      <div className="rounded-[24px] border-2 border-aegean-border bg-cycladic-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream text-[30px] font-black text-aegean-navy">
              {activeDigraph.digraph}
            </span>
            <div>
              <h3 className="text-[17px] font-black text-aegean-navy">{activeDigraph.soundEl}</h3>
              <p className="text-[13px] font-bold text-aegean-navy-muted">
                Sound: {activeDigraph.soundEn}
              </p>
            </div>
          </div>
          {activeDigraph.isFriendOfI ? (
            <MythBadge tone="gold">Παρέα του ι • /i/ Family</MythBadge>
          ) : null}
        </div>

        <p className="mt-3 text-[12px] font-extrabold text-aegean-navy-muted">
          Πάτα κάθε λέξη για να βρεις το «{activeDigraph.digraph}» • Tap each word to hear &amp; spot{' '}
          {activeDigraph.digraph}:
        </p>

        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {activeDigraph.exampleWords.map((word) => {
            const key = `${activeDigraph.id}:${word.wordEl}`;
            const isSpotted = spottedWordKeys.has(key);
            const segments = splitWordByDigraph(word.wordEl, activeDigraph.digraph);
            return (
              <button
                key={word.wordEl}
                type="button"
                onClick={() => handleTapExampleWord(word)}
                className={`myth-tactile flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left ${
                  isSpotted
                    ? 'border-emerald-400 bg-emerald-50/90 text-aegean-navy'
                    : 'border-aegean-border bg-aegean-mist/60 text-aegean-navy'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[26px] leading-none" aria-hidden="true">
                    {word.emoji}
                  </span>
                  <div>
                    <div className="text-[17px] font-black leading-tight">
                      {segments.map((seg, idx) =>
                        seg.isMatch ? (
                          <span
                            key={idx}
                            className="rounded bg-olympus-gold px-0.5 text-aegean-navy"
                          >
                            {seg.text}
                          </span>
                        ) : (
                          <span key={idx}>{seg.text}</span>
                        ),
                      )}
                    </div>
                    <div className="text-[11.5px] font-bold text-aegean-navy-muted">
                      {word.wordEn}
                    </div>
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cycladic-white text-aegean-cobalt shadow-sm">
                  {isSpotted ? (
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ) : word.audioId ? (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-olympus-gold-border" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
