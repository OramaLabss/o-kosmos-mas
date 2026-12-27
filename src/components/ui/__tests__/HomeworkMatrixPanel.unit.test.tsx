// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HomeworkMatrixResult } from '../../../core/homeworkMatrix';
import type { ClassLevelRelease, ClassroomStudentSummary, CurriculumLevel } from '../../../core/types';

const buildHomeworkMatrixMock = vi.fn<(input: unknown) => HomeworkMatrixResult>();

vi.mock('lucide-react', () => ({
  Calendar: () => <svg data-testid="icon-calendar" />,
  CheckCircle2: () => <svg data-testid="icon-check" />,
  ClipboardList: () => <svg data-testid="icon-clipboard" />,
  GraduationCap: () => <svg data-testid="icon-cap" />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_DIFFICULTY_META: {
    basic: { labelEl: 'Βασικό' },
    intermediate: { labelEl: 'Μέσο' },
    advanced: { labelEl: 'Προχωρ.' },
    extra: { labelEl: 'Επιπλέον' },
  },
}));

vi.mock('../../../core/homeworkMatrix', () => ({
  buildHomeworkMatrix: (input: unknown) => buildHomeworkMatrixMock(input),
}));

vi.mock('../MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children, className }: { children: ReactNode; className?: string }) => (
    <section className={className}>{children}</section>
  ),
}));

import { HomeworkMatrixPanel } from '../HomeworkMatrixPanel';

const STUDENT_1: ClassroomStudentSummary = {
  id: 'stu-1',
  displayName: 'Eleni',
  avatarId: 'owl',
} as ClassroomStudentSummary;

const ALPHA_LEVEL: CurriculumLevel = {
  id: 'alpha-1',
  category: 'alphabet',
  title: 'Letter • Alpha',
  titleEl: 'Γράμμα • Άλφα',
  skillTopicEl: 'Αλφάβητο • Α',
} as CurriculumLevel;

const ALPHA_NO_BULLET: CurriculumLevel = {
  id: 'alpha-2',
  category: 'alphabet',
  title: 'Plain Alpha Title',
  titleEl: 'Απλό',
  skillTopicEl: 'Αλφάβητο',
} as CurriculumLevel;

const GCSE_LEVEL: CurriculumLevel = {
  id: 'gcse-1',
  category: 'gcse',
  title: 'GCSE Identity & Culture',
  titleEl: 'Ταυτότητα',
  skillTopicEl: 'Θέμα 1',
} as CurriculumLevel;

const ODYSSEY_LEVEL: CurriculumLevel = {
  id: 'od-1',
  category: 'odyssey',
  title: 'Ithaca Harbor',
  titleEl: 'Ιθάκη',
  skillTopicEl: 'Νησί 1',
} as CurriculumLevel;

const BASE_RELEASE: ClassLevelRelease = {
  status: 'released',
  releaseAt: '2026-01-10T09:00:00Z',
  dueAt: '2026-01-17T09:00:00Z',
} as ClassLevelRelease;

function makeEmptyMatrix(overrides: Partial<HomeworkMatrixResult> = {}): HomeworkMatrixResult {
  return {
    columns: [],
    rows: [],
    overallCompletionPercent: 0,
    totalOnTime: 0,
    totalLate: 0,
    totalOverdue: 0,
    totalDueSoon: 0,
    totalActiveAssignments: 0,
    gcseGradeBands: [],
    hasGcseActivity: false,
    ...overrides,
  };
}

describe('HomeworkMatrixPanel', () => {
  beforeEach(() => {
    buildHomeworkMatrixMock.mockReturnValue(makeEmptyMatrix());
  });

  afterEach(() => {
    cleanup();
    buildHomeworkMatrixMock.mockReset();
  });

  it('shows empty state with CTA when no homework has been released yet', () => {
    const onOpenReleases = vi.fn<() => void>();
    render(
      <HomeworkMatrixPanel
        students={[STUDENT_1]}
        releases={{ 'alpha-1': { ...BASE_RELEASE, status: 'locked' } as ClassLevelRelease }}
        progressRecords={[]}
        onOpenReleases={onOpenReleases}
      />,
    );

    expect(screen.getByText(/No homework released yet/)).toBeInTheDocument();
    expect(screen.getByText('0 Assignments')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Go to Lesson Releases' }));
    expect(onOpenReleases).toHaveBeenCalledTimes(1);
  });

  it('shows empty state without CTA when onOpenReleases is omitted', () => {
    render(<HomeworkMatrixPanel students={[]} releases={{}} progressRecords={[]} />);
    expect(screen.getByText(/No homework released yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go to Lesson Releases' })).not.toBeInTheDocument();
  });

  it('shows loading badges and dashes in KPI strip while syncing', () => {
    buildHomeworkMatrixMock.mockReturnValue(
      makeEmptyMatrix({ totalOverdue: 2, overallCompletionPercent: 50, totalOnTime: 4 }),
    );
    render(
      <HomeworkMatrixPanel
        students={[STUDENT_1]}
        releases={{ 'alpha-1': BASE_RELEASE }}
        progressRecords={[]}
        loading
      />,
    );

    expect(screen.getByText('Syncing…')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(3);
  });

  it('shows category empty message when releases exist globally but not in selected filter', () => {
    render(
      <HomeworkMatrixPanel
        students={[STUDENT_1]}
        releases={{ 'alpha-1': BASE_RELEASE }}
        progressRecords={[]}
      />,
    );
    expect(screen.getByText('No released lessons in this category yet')).toBeInTheDocument();
  });

  it('shows waiting-for-students message for singular and plural assignment counts', () => {
    buildHomeworkMatrixMock.mockReturnValue(
      makeEmptyMatrix({
        columns: [
          {
            level: ODYSSEY_LEVEL,
            release: BASE_RELEASE,
            isActive: true,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 0,
          },
        ],
      }),
    );

    const { rerender } = render(
      <HomeworkMatrixPanel
        students={[]}
        releases={{ 'od-1': BASE_RELEASE }}
        progressRecords={[]}
      />,
    );
    expect(screen.getByText('1 Assignment')).toBeInTheDocument();
    expect(screen.getByText(/1 released assignment ready/)).toBeInTheDocument();

    buildHomeworkMatrixMock.mockReturnValue(
      makeEmptyMatrix({
        columns: [
          {
            level: ODYSSEY_LEVEL,
            release: BASE_RELEASE,
            isActive: true,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 0,
          },
          {
            level: ALPHA_LEVEL,
            release: BASE_RELEASE,
            isActive: true,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 0,
          },
        ],
      }),
    );

    rerender(
      <HomeworkMatrixPanel
        students={[]}
        releases={{ 'od-1': BASE_RELEASE, 'alpha-1': BASE_RELEASE }}
        progressRecords={[]}
      />,
    );
    expect(screen.getByText('2 Assignments')).toBeInTheDocument();
    expect(screen.getByText(/2 released assignments ready/)).toBeInTheDocument();
  });

  it('renders matrix table headers, compact titles, date labels, invalid dates, and all cell statuses', () => {
    buildHomeworkMatrixMock.mockReturnValue(
      makeEmptyMatrix({
        overallCompletionPercent: 67,
        totalOnTime: 1,
        totalOverdue: 1,
        columns: [
          {
            level: ALPHA_LEVEL,
            release: BASE_RELEASE,
            isActive: true,
            completedCount: 1,
            completionPercent: 100,
            overdueCount: 0,
          },
          {
            level: ALPHA_NO_BULLET,
            release: { status: 'released', releaseAt: 'invalid-date', dueAt: null } as ClassLevelRelease,
            isActive: true,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 1,
          },
          {
            level: GCSE_LEVEL,
            release: { status: 'scheduled', releaseAt: '2026-02-14T10:00:00Z', dueAt: null } as ClassLevelRelease,
            isActive: false,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 0,
          },
          {
            level: ODYSSEY_LEVEL,
            release: { status: 'scheduled', releaseAt: null, dueAt: null } as ClassLevelRelease,
            isActive: false,
            completedCount: 0,
            completionPercent: 0,
            overdueCount: 0,
          },
        ],
        rows: [
          {
            student: STUDENT_1,
            completedCount: 1,
            activeCount: 2,
            overdueCount: 1,
            completionPercent: 50,
            cells: {
              'alpha-1': {
                levelId: 'alpha-1',
                status: 'done_on_time',
                starsEarned: 3,
                bestScore: 95,
                completedAt: '2026-01-12T10:00:00Z',
              },
              'alpha-2': {
                levelId: 'alpha-2',
                status: 'overdue',
                starsEarned: 0,
                bestScore: null,
                completedAt: null,
              },
              'gcse-1': {
                levelId: 'gcse-1',
                status: 'scheduled',
                starsEarned: 0,
                bestScore: null,
                completedAt: null,
              },
              'od-1': {
                levelId: 'od-1',
                status: 'scheduled',
                starsEarned: 0,
                bestScore: null,
                completedAt: null,
              },
            },
          },
        ],
      }),
    );

    render(
      <HomeworkMatrixPanel
        students={[STUDENT_1]}
        releases={{ 'alpha-1': BASE_RELEASE }}
        progressRecords={[]}
      />,
    );

    expect(screen.getByText('67%')).toBeInTheDocument();
    expect(screen.getByText('Α Alpha')).toBeInTheDocument();
    expect(screen.getByText('Plain Alpha Title')).toBeInTheDocument();
    expect(screen.getByText('Identity & Culture')).toBeInTheDocument();
    expect(screen.getByText('Ithaca Harbor')).toBeInTheDocument();
    expect(screen.getByText('Eleni')).toBeInTheDocument();
    expect(screen.getByText('1/2 done • 50%')).toBeInTheDocument();
    expect(screen.getByText('✓ On Time')).toHaveAttribute('title', 'Completed on time • Score 95%');
    expect(screen.getByText('! Overdue')).toHaveAttribute('title', 'Overdue');
    expect(screen.getByText('◷ 14 Feb')).toBeInTheDocument();
    expect(screen.getByText('◷ Opens')).toBeInTheDocument();
  });

  it('switches category tabs and renders GCSE grade-band tracker with singular/plural attempts', () => {
    buildHomeworkMatrixMock.mockReturnValue(
      makeEmptyMatrix({
        hasGcseActivity: false,
        gcseGradeBands: [
          { band: 'basic', labelEn: 'Foundation', gradeRange: '1–3', attempts: 1, averageScore: 82, completedModules: 1 },
          { band: 'intermediate', labelEn: 'Core', gradeRange: '4–5', attempts: 2, averageScore: null, completedModules: 0 },
          { band: 'advanced', labelEn: 'Higher', gradeRange: '6–7', attempts: 3, averageScore: 91, completedModules: 2 },
          { band: 'extra', labelEn: 'Extension', gradeRange: '8–9', attempts: 0, averageScore: null, completedModules: 0 },
        ],
      }),
    );

    render(
      <HomeworkMatrixPanel
        students={[STUDENT_1]}
        releases={{ 'gcse-1': BASE_RELEASE }}
        progressRecords={[]}
      />,
    );

    expect(screen.queryByText(/GCSE Grade Bands/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'GCSE' }));
    expect(buildHomeworkMatrixMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: 'gcse' }),
    );
    expect(screen.getByText(/GCSE Grade Bands/)).toBeInTheDocument();
    expect(screen.getByText('1–3 Foundation')).toBeInTheDocument();
    expect(screen.getByText('8–9 Extra')).toBeInTheDocument();
    expect(screen.getByText('82%')).toBeInTheDocument();
    expect(screen.getByText('1 attempt')).toBeInTheDocument();
    expect(screen.getByText('2 attempts')).toBeInTheDocument();
  });
});
