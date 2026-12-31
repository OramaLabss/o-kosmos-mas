import { useState } from 'react';
import { MythBadge, MythButton, MythCard } from '../../../components/ui/MythPrimitives';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import { normalizeGreekLetters } from '../../../core/miniGamesEngine';

interface ScoringRulesSectionProps {
  snapshot: ContentAuditSnapshot;
}

export function ScoringRulesSection({ snapshot }: ScoringRulesSectionProps) {
  const [normalizerInput, setNormalizerInput] = useState('Καλημέρα! Γεια σου, λαγός');

  return (
    <section className="flex flex-col gap-4">
      <MythCard interactive={false} className="p-4">
        <h3 className="text-sm font-black text-aegean-navy">
          Interactive Greek Letter Builder Normalizer Dry-Run
        </h3>
        <p className="mt-0.5 text-xs font-semibold text-aegean-navy-muted">
          Test how <code className="font-mono">normalizeGreekLetters()</code> strips accents,
          lowercases letters, preserves final sigma (<code className="font-mono">ς</code>), and
          builds answer tiles.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={normalizerInput}
            onChange={(e) => setNormalizerInput(e.target.value)}
            aria-label="Test Greek word normalization"
            className="flex-1 rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-sm font-bold text-aegean-navy"
          />
          <MythButton
            variant="white"
            size="sm"
            onClick={() => setNormalizerInput('Καλημέρα! Γεια σου, λαγός')}
          >
            Reset Sample
          </MythButton>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-black text-aegean-navy-muted">Accepted tiles:</span>
          {Array.from(normalizeGreekLetters(normalizerInput)).map((ch, idx) => (
            <span
              key={idx}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 border-aegean-cobalt bg-aegean-mist font-black text-aegean-navy"
            >
              {ch}
            </span>
          ))}
        </div>
      </MythCard>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {snapshot.scoringRules.map((rule) => (
          <MythCard key={rule.id} interactive={false} className="flex flex-col gap-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-aegean-navy">{rule.gameArea}</h3>
              <MythBadge tone="cobalt">{rule.ruleName}</MythBadge>
            </div>
            <p className="font-mono text-[11px] font-bold text-aegean-navy-muted">
              {rule.sourceFile}
            </p>
            <div className="rounded-xl bg-aegean-mist/70 p-2.5 text-xs">
              <p className="font-black text-aegean-navy">Validation Logic</p>
              <p className="mt-0.5 font-semibold text-aegean-navy-muted">
                {rule.howAnswersAreValidated}
              </p>
            </div>
            <div className="rounded-xl border border-aegean-border p-2.5 text-xs">
              <p className="font-black text-aegean-navy">Scoring / Stars</p>
              <p className="mt-0.5 font-semibold text-aegean-navy-muted">
                {rule.scoringThresholds}
              </p>
            </div>
            <p className="text-[11px] font-bold text-amber-800">Audit note: {rule.notes}</p>
          </MythCard>
        ))}
      </div>
    </section>
  );
}
