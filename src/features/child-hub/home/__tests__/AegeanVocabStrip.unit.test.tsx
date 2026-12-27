// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  GreekWordChip: ({ audioId, showPhonetic }: { audioId: string; showPhonetic?: boolean }) => (
    <span data-testid={`chip-${audioId}`} data-phonetic={String(Boolean(showPhonetic))}>
      {audioId}
    </span>
  ),
}));

import { AegeanVocabStrip } from '../AegeanVocabStrip';

describe('AegeanVocabStrip', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the labeled vocabulary section with all four Aegean word chips and phonetics enabled', () => {
    render(<AegeanVocabStrip />);

    const section = screen.getByRole('region', { name: 'Aegean Greek vocabulary hotspots' });
    expect(section).toBeTruthy();
    expect(section.textContent).toContain('Λέξεις:');
    expect(section.textContent).toContain('Tap to hear Greek');

    for (const id of ['word_elia', 'word_karavi', 'word_ilios', 'word_thalassa']) {
      const chip = screen.getByTestId(`chip-${id}`);
      expect(chip).toBeTruthy();
      expect(chip.getAttribute('data-phonetic')).toBe('true');
    }
  });
});
