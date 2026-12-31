// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../../core/contentAuditCatalog';

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../../core/miniGamesEngine', () => ({
  normalizeGreekLetters: (raw: string) =>
    raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^α-ως]/g, '')
      .replace(/([α-ω])σ$/g, '$1ς'),
}));

import { ScoringRulesSection } from '../ScoringRulesSection';

const snapshot = {
  scoringRules: [
    {
      id: 'rule-1',
      gameArea: 'Listen & Match',
      ruleName: 'Exact Match',
      sourceFile: 'src/core/miniGamesEngine.ts',
      howAnswersAreValidated: 'Matches word ID',
      scoringThresholds: '3 stars for 100%',
      notes: 'No timer penalty',
    },
  ],
} as unknown as ContentAuditSnapshot;

describe('ScoringRulesSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders normalizer dry-run tiles, updates on input, resets sample, and lists scoring rules', () => {
    render(<ScoringRulesSection snapshot={snapshot} />);

    const input = screen.getByLabelText('Test Greek word normalization') as HTMLInputElement;
    expect(input.value).toBe('Καλημέρα! Γεια σου, λαγός');
    expect(screen.getByText('Listen & Match')).toBeTruthy();
    expect(screen.getByText('Exact Match')).toBeTruthy();
    expect(screen.getByText('Audit note: No timer penalty')).toBeTruthy();

    fireEvent.change(input, { target: { value: 'ΑΒ' } });
    expect(input.value).toBe('ΑΒ');
    expect(screen.getByText('α')).toBeTruthy();
    expect(screen.getByText('β')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Sample' }));
    expect(input.value).toBe('Καλημέρα! Γεια σου, λαγός');
  });
});
