// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ClassLevelRelease } from '../../../core/types';

const mockGetGreekLetterById = vi.hoisted(() =>
  vi.fn<(id: string) => GreekLetterCurriculum | undefined>(),
);
const mockIsReleaseCurrentlyActive = vi.hoisted(() =>
  vi.fn<(release: ClassLevelRelease | undefined) => boolean>(),
);
const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());
const mockFormatShortDateEl = vi.hoisted(() => vi.fn<(iso: string | null) => string>(() => '20 Ιαν'));
const mockFormatShortDateEn = vi.hoisted(() => vi.fn<(iso: string | null) => string>(() => 'Jan 20'));

const mockCurriculum = vi.hoisted<GreekLetterCurriculum[]>(() => [
  {
    id: 'alpha-01',
    index: 1,
    upper: 'Α',
    lower: 'α',
    nameEl: 'Άλφα',
    nameEn: 'Alpha',
    phoneticHint: '"ah"',
    audioPath: '/audio/el/letters/alpha-01.mp3',
    guideStrokes: [],
    targetWords: [],
    distractorWords: [],
    spotInWords: [],
  },
  {
    id: 'alpha-02',
    index: 2,
    upper: 'Β',
    lower: 'β',
    nameEl: 'Βήτα',
    nameEn: 'Beta',
    phoneticHint: '"v"',
    audioPath: '/audio/el/letters/alpha-02.mp3',
    guideStrokes: [],
    targetWords: [],
    distractorWords: [],
    spotInWords: [],
  },
  {
    id: 'alpha-03',
    index: 3,
    upper: 'Γ',
    lower: 'γ',
    nameEl: 'Γάμμα',
    nameEn: 'Gamma',
    phoneticHint: '"g"',
    audioPath: '/audio/el/letters/alpha-03.mp3',
    guideStrokes: [],
    targetWords: [],
    distractorWords: [],
    spotInWords: [],
  },
]);

vi.mock('lucide-react', () => ({
  Calendar: () => <span data-testid="icon-calendar" />,
  Check: () => <span data-testid="icon-check" />,
  Lock: () => <span data-testid="icon-lock" />,
  Play: () => <span data-testid="icon-play" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../core/greekAlphabetCurriculum', () => ({
  GREEK_ALPHABET_CURRICULUM: mockCurriculum,
  getGreekLetterById: mockGetGreekLetterById,
  getOrderedAlphabetCurriculum: () => mockCurriculum,
}));

vi.mock('../../../core/levelRelease', () => ({
  isReleaseCurrentlyActive: mockIsReleaseCurrentlyActive,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatShortDateEl: mockFormatShortDateEl,
  formatShortDateEn: mockFormatShortDateEn,
}));

vi.mock('../DigraphsExplorerPanel', () => ({
  DigraphsExplorerPanel: () => <div data-testid="digraphs-explorer" />,
}));

import { AlphabetOverviewGrid } from '../AlphabetOverviewGrid';

function makeDue(id: string, isCompleted: boolean, isLatestRelease = true, dueAt: string | null = '2026-01-20T00:00:00Z'): DueAssignment {
  return {
    level: { id, levelIndex: 1, title: id, description: '', wordTarget: 3 } as DueAssignment['level'],
    release: { status: 'released', releaseAt: null, dueAt },
    category: 'alphabet',
    isLatestRelease,
    isCompleted,
    isOverdue: false,
    releaseAt: null,
    dueAt,
  };
}

describe('AlphabetOverviewGrid', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetGreekLetterById.mockImplementation((id) => mockCurriculum.find((l) => l.id === id));
    mockIsReleaseCurrentlyActive.mockImplementation((rel) => rel?.status === 'released');
    mockFormatShortDateEl.mockReturnValue('20 Ιαν');
    mockFormatShortDateEn.mockReturnValue('Jan 20');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders family self-paced mode with completed, due-next, and locked letters', () => {
    const onSelectLetter = vi.fn<(id: string) => void>();

    render(
      <AlphabetOverviewGrid
        isSchoolLinked={false}
        pinnedDueLetters={[]}
        nextFamilyLetter={mockCurriculum[1]}
        completedLevelIds={new Set(['alpha-01'])}
        releases={undefined}
        dueMap={new Map()}
        onSelectLetter={onSelectLetter}
      />,
    );

    expect(screen.getByText(/Family Self-Paced Mode/)).toBeTruthy();
    expect(screen.getByText(/1\/24 γράμματα/)).toBeTruthy();
    expect(screen.getByLabelText('Α α Alpha completed')).toBeTruthy();
    expect(screen.getByLabelText('Β β Beta unlocked')).toBeTruthy();
    const gammaBtn = screen.getByLabelText('Γ γ Gamma locked') as HTMLButtonElement;
    expect(gammaBtn.disabled).toBe(true);

    // Pinned Start button launches nextFamilyLetter
    fireEvent.click(screen.getByRole('button', { name: /Πάμε! • Start/ }));
    expect(onSelectLetter).toHaveBeenCalledWith('alpha-02');

    // Clicking unlocked grid letter calls playTactileSfx('pop') + onSelectLetter
    fireEvent.click(screen.getByLabelText('Α α Alpha completed'));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(onSelectLetter).toHaveBeenCalledWith('alpha-01');
  });

  it('renders school-linked pinned due card with uncompleted assignments, due date badge, and scheduled locked letter', () => {
    const onSelectLetter = vi.fn<(id: string) => void>();
    const due1 = makeDue('alpha-01', true, true, '2026-01-20T00:00:00Z');
    const due2 = makeDue('alpha-02', false, true, '2026-01-20T00:00:00Z');
    const unknownDue = makeDue('unknown-id', false, true, null);

    render(
      <AlphabetOverviewGrid
        isSchoolLinked={true}
        pinnedDueLetters={[due1, due2, unknownDue]}
        nextFamilyLetter={mockCurriculum[1]}
        completedLevelIds={new Set(['alpha-01'])}
        releases={{
          'alpha-01': { status: 'released', releaseAt: null, dueAt: '2026-01-20T00:00:00Z' },
          'alpha-02': { status: 'released', releaseAt: null, dueAt: '2026-01-20T00:00:00Z' },
          'alpha-03': { status: 'scheduled', releaseAt: '2026-02-01T00:00:00Z', dueAt: null },
        }}
        dueMap={new Map([['alpha-01', due1], ['alpha-02', due2]])}
        onSelectLetter={onSelectLetter}
      />,
    );

    expect(screen.getByText(/Τα γράμματα που έχεις αυτή την εβδομάδα!/)).toBeTruthy();
    expect(screen.getByText(/Μέχρι 20 Ιαν • Due Jan 20/)).toBeTruthy();
    expect(screen.getByText(/Ανοίγει 20 Ιαν/)).toBeTruthy();

    // Start CTA picks first uncompleted due letter (alpha-02)
    fireEvent.click(screen.getByRole('button', { name: /Πάμε! • Start/ }));
    expect(onSelectLetter).toHaveBeenCalledWith('alpha-02');

    // Pinned chip click
    fireEvent.click(screen.getAllByRole('button', { name: /Β β/ })[0]);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
  });

  it('renders school-linked completed message when all pinned letters are done and falls back to first on Start', () => {
    const onSelectLetter = vi.fn<(id: string) => void>();
    const dueDone = makeDue('alpha-01', true, true, null);

    render(
      <AlphabetOverviewGrid
        isSchoolLinked={true}
        pinnedDueLetters={[dueDone]}
        nextFamilyLetter={mockCurriculum[0]}
        completedLevelIds={new Set(['alpha-01'])}
        releases={{ 'alpha-01': { status: 'released', releaseAt: null, dueAt: null } }}
        dueMap={new Map([['alpha-01', dueDone]])}
        onSelectLetter={onSelectLetter}
      />,
    );

    expect(screen.getByText(/Μπράβο! Ολοκλήρωσες τα γράμματα της εβδομάδας!/)).toBeTruthy();
    expect(screen.queryByText(/Μέχρι/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Πάμε! • Start/ }));
    expect(onSelectLetter).toHaveBeenCalledWith('alpha-01');
  });

  it('renders waiting message when school-linked class has no released letters yet', () => {
    render(
      <AlphabetOverviewGrid
        isSchoolLinked={true}
        pinnedDueLetters={[]}
        nextFamilyLetter={mockCurriculum[0]}
        completedLevelIds={new Set()}
        releases={{}}
        dueMap={new Map()}
        onSelectLetter={vi.fn<(id: string) => void>()}
      />,
    );

    expect(screen.getByText(/Περιμένουμε τα επόμενα γράμματα από τον δάσκαλο!/)).toBeTruthy();
    expect(screen.getByText(/Ask your teacher to release/)).toBeTruthy();
  });

  it('renders plain unlocked non-latest school letter and hides empty scheduled date', () => {
    mockFormatShortDateEl.mockReturnValue('');
    render(
      <AlphabetOverviewGrid
        isSchoolLinked={true}
        pinnedDueLetters={[]}
        nextFamilyLetter={mockCurriculum[0]}
        completedLevelIds={new Set()}
        releases={{
          'alpha-01': { status: 'released', releaseAt: null, dueAt: null },
          'alpha-02': { status: 'scheduled', releaseAt: 'invalid-date', dueAt: null },
        }}
        dueMap={new Map()}
        onSelectLetter={vi.fn<(id: string) => void>()}
      />,
    );

    expect(screen.getByLabelText('Α α Alpha unlocked')).toBeTruthy();
    expect(screen.getByLabelText('Β β Beta locked')).toBeTruthy();
    expect(screen.queryByText(/Ανοίγει/)).toBeNull();
  });
});
