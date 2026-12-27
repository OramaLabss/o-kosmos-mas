// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { CurriculumLevel } from '../../../core/types';

const playSfxMock = vi.fn<(sfx: string) => void>();
const formatElMock = vi.fn<(d: string | null) => string | null>(() => null);
const formatEnMock = vi.fn<(d: string | null) => string | null>(() => null);

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span />,
  BookOpen: () => <span />,
  Calendar: () => <span />,
  CheckCircle2: () => <span />,
  FileText: () => <span />,
  Lock: () => <span />,
  Table2: () => <span />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_ALL_LEVEL_IDS: ['gcse-theme-1', 'gcse-theme-2', 'gcse-verbs-present', 'gcse-exam-foundation', 'gcse-exam-higher'],
  GCSE_THEMES: [
    { levelId: 'gcse-theme-1', themeNumber: 1, titleEl: 'Ταυτότητα', titleEn: 'Identity', subtopicsEn: 'Family & friends' },
    { levelId: 'gcse-theme-2', themeNumber: 2, titleEl: 'Περιοχή', titleEn: 'Local Area', subtopicsEn: 'Town & travel' },
  ],
  GCSE_VERB_TENSES: [
    { levelId: 'gcse-verbs-present', tense: 'present', titleEl: 'Ενεστώτας', titleEn: 'Present', subtitleEn: 'Now' },
  ],
  GCSE_EXAM_TASKS: {
    'gcse-exam-foundation': { levelId: 'gcse-exam-foundation', gradeBand: 'G1–5', tierLabelEl: 'Βασικό', tierLabelEn: 'Foundation', paperRef: 'Paper 3' },
    'gcse-exam-higher': { levelId: 'gcse-exam-higher', gradeBand: 'G6–9', tierLabelEl: 'Ανώτερο', tierLabelEn: 'Higher', paperRef: 'Paper 4' },
  },
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatShortDateEl: (d: string | null) => formatElMock(d),
  formatShortDateEn: (d: string | null) => formatEnMock(d),
}));

import { GcseOverviewGrid } from '../GcseOverviewGrid';

const makeLevel = (id: string, title: string, titleEl: string): CurriculumLevel => ({
  id,
  islandId: 'agora',
  levelIndex: 1,
  termNumber: 1,
  title,
  titleEl,
  skillTopic: 't',
  skillTopicEl: 't',
  category: 'gcse',
});

describe('GcseOverviewGrid', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    formatElMock.mockReset().mockReturnValue(null);
    formatEnMock.mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders open study mode with all 3 sections and forwards selection SFX', () => {
    const onSelect = vi.fn<(id: string) => void>();

    render(
      <GcseOverviewGrid
        isSchoolLinked={false}
        classroom={null}
        masteredCount={1}
        dueAssignments={[]}
        dueMap={new Map()}
        completedLevelIds={new Set(['gcse-theme-1'])}
        levelStars={{ 'gcse-theme-1': 3 }}
        isModuleUnlocked={(id) => id !== 'gcse-exam-higher'}
        onSelectModule={onSelect}
      />,
    );

    expect(screen.getByText(/Open Study Mode/i)).toBeInTheDocument();
    expect(screen.getByText('1/5')).toBeInTheDocument();
    expect(screen.getByText(/Done • ★★★/i)).toBeInTheDocument();
    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(screen.getAllByText('Open Study').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: /Identity/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('pop');
    expect(onSelect).toHaveBeenCalledWith('gcse-theme-1');

    fireEvent.click(screen.getByRole('button', { name: /Present/i }));
    expect(onSelect).toHaveBeenCalledWith('gcse-verbs-present');

    fireEvent.click(screen.getByRole('button', { name: /Foundation/i }));
    expect(onSelect).toHaveBeenCalledWith('gcse-exam-foundation');

    fireEvent.click(screen.getByRole('button', { name: /Higher/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('lock');
    expect(onSelect).toHaveBeenCalledWith('gcse-exam-higher');
  });

  it('plays lock SFX when theme and verb cards are locked', () => {
    const onSelect = vi.fn<(id: string) => void>();
    render(
      <GcseOverviewGrid
        isSchoolLinked={false}
        classroom={null}
        masteredCount={0}
        dueAssignments={[]}
        dueMap={new Map()}
        completedLevelIds={new Set()}
        levelStars={{}}
        isModuleUnlocked={() => false}
        onSelectModule={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Identity/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('lock');
    fireEvent.click(screen.getByRole('button', { name: /Present/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('lock');
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('renders school-linked pinned homework, overdue, due date, assigned, and done without stars', () => {
    formatElMock.mockImplementation((d) => (d ? `EL:${d}` : null));
    formatEnMock.mockImplementation((d) => (d ? `EN:${d}` : null));
    const onSelect = vi.fn<(id: string) => void>();

    const due: DueAssignment[] = [
      { level: makeLevel('gcse-theme-1', 'Identity', 'Ταυτότητα'), release: { levelId: 'gcse-theme-1', status: 'unlocked', releaseAt: null, dueAt: '2026-12-20' }, dueAt: '2026-12-20', isCompleted: true, isOverdue: false },
      { level: makeLevel('gcse-theme-2', 'Local Area', 'Περιοχή'), release: { levelId: 'gcse-theme-2', status: 'unlocked', releaseAt: null, dueAt: '2026-12-10' }, dueAt: '2026-12-10', isCompleted: false, isOverdue: true },
      { level: makeLevel('gcse-verbs-present', 'Present', 'Ενεστώτας'), release: { levelId: 'gcse-verbs-present', status: 'unlocked', releaseAt: null, dueAt: '2026-12-28' }, dueAt: '2026-12-28', isCompleted: false, isOverdue: false },
      { level: makeLevel('gcse-exam-foundation', 'Foundation', 'Βασικό'), release: { levelId: 'gcse-exam-foundation', status: 'unlocked', releaseAt: null, dueAt: null }, dueAt: null, isCompleted: false, isOverdue: false },
    ];
    const dueMap = new Map(due.map((d) => [d.level.id, d]));

    render(
      <GcseOverviewGrid
        isSchoolLinked={true}
        classroom={{ schoolName: 'St. Sophia', className: 'Year 10' }}
        masteredCount={1}
        dueAssignments={due}
        dueMap={dueMap}
        completedLevelIds={new Set(['gcse-theme-1'])}
        levelStars={{}}
        isModuleUnlocked={() => true}
        onSelectModule={onSelect}
      />,
    );

    expect(screen.getByText(/St\. Sophia • Year 10/i)).toBeInTheDocument();
    expect(screen.getByText('3 pending')).toBeInTheDocument();
    expect(screen.getAllByText('Overdue').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Due EN:2026-12-28').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Assigned').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Replay')).toBeInTheDocument();
    expect(screen.getAllByText('Start').length).toBe(3);

    fireEvent.click(screen.getAllByRole('button', { name: /Local Area/i })[0]);
    expect(onSelect).toHaveBeenCalledWith('gcse-theme-2');
  });
});
