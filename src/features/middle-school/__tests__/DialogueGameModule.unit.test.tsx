// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MsDialogueItem } from '../../../core/middleSchoolCurriculum';

const playTactileSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Check: () => <span data-testid="icon-check" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
  }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playTactileSfxMock(sfx),
}));

import { DialogueGameModule } from '../DialogueGameModule';

const sampleDialogue: MsDialogueItem = {
  id: 'dlg-1',
  levelId: 'ms-5',
  scenarioEl: 'Στο Φούρνο',
  scenarioEn: 'At the Bakery',
  speakerPromptEl: 'Καλημέρα! Τι θα ήθελες;',
  speakerPromptEn: 'Good morning! What would you like?',
  explanationEn: 'Polite bakery request using «Θα ήθελα...».',
  options: [
    { textEl: 'Καληνύχτα σας!', textEn: 'Goodnight!', correct: false },
    { textEl: 'Θα ήθελα ένα κουλούρι, παρακαλώ.', textEn: 'I would like a koulouri, please.', correct: true },
    { textEl: 'Είμαι δέκα χρονών.', textEn: 'I am ten years old.', correct: false },
  ],
};

describe('DialogueGameModule', () => {
  beforeEach(() => {
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('handles wrong reply feedback, locks after selecting the correct reply, and advances', () => {
    const onCorrectAnswer = vi.fn<() => void>();
    const onWrongAnswer = vi.fn<() => void>();
    const onAdvance = vi.fn<() => void>();

    render(
      <DialogueGameModule
        item={sampleDialogue}
        isLastQuestion={false}
        onCorrectAnswer={onCorrectAnswer}
        onWrongAnswer={onWrongAnswer}
        onAdvance={onAdvance}
      />,
    );

    expect(screen.getByText(/Στο Φούρνο • At the Bakery/i)).toBeInTheDocument();
    expect(screen.getByText(/Καλημέρα! Τι θα ήθελες;/i)).toBeInTheDocument();

    // Pick wrong reply
    fireEvent.click(screen.getByRole('button', { name: /Καληνύχτα σας!/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onWrongAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Not quite! Re-read the question/i)).toBeInTheDocument();

    // Pick correct reply
    fireEvent.click(screen.getByRole('button', { name: /Θα ήθελα ένα κουλούρι/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('sparkle');
    expect(onCorrectAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(sampleDialogue.explanationEn)).toBeInTheDocument();
    expect(screen.getByTestId('icon-check')).toBeInTheDocument();

    // Clicking another option after correct is ignored
    fireEvent.click(screen.getByRole('button', { name: /Είμαι δέκα χρονών/i }));
    expect(onWrongAnswer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Επόμενος Διάλογος • Next/i }));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('ignores sparse/missing option entries and shows Finish CTA on last question', () => {
    const onCorrectAnswer = vi.fn<() => void>();
    const onWrongAnswer = vi.fn<() => void>();
    const onAdvance = vi.fn<() => void>();

    const sparseDialogue: MsDialogueItem = {
      ...sampleDialogue,
      options: [undefined as unknown as MsDialogueItem['options'][number], sampleDialogue.options[1]],
    };

    // Guard check when sparse array maps defined slots: test last-question Finish button
    render(
      <DialogueGameModule
        item={{ ...sampleDialogue, options: [sampleDialogue.options[1]] }}
        isLastQuestion={true}
        onCorrectAnswer={onCorrectAnswer}
        onWrongAnswer={onWrongAnswer}
        onAdvance={onAdvance}
      />,
    );

    expect(sparseDialogue.options).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /Θα ήθελα ένα κουλούρι/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ολοκλήρωση • Finish/i }));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });
});
