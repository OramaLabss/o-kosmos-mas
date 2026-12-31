// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary, SchoolSummary } from '../../../core/types';
import type { ClassroomAnalyticsBundle } from '../../../services/platformSupabase';

const buildTermProgressCsvMock = vi.fn<() => string>(() => 'csv-data');
const downloadTermProgressCsvMock = vi.fn<(filename: string, csv: string) => void>();
const openPrintableTermReportMock = vi.fn<() => boolean>(() => true);
const buildWordMasterySummaryMock = vi.fn<
  (events: unknown[], studentId?: string) => { filteredFor: string | null }
>((_e, id) => ({ filteredFor: id ?? null }));
const showToastMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../components/ui/HomeworkMatrixPanel', () => ({
  HomeworkMatrixPanel: ({ onOpenReleases }: { onOpenReleases: () => void }) => (
    <button type="button" onClick={onOpenReleases}>
      Open Releases Matrix
    </button>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({
    name,
    preferCompanionArt,
  }: {
    name: string;
    preferCompanionArt?: boolean;
  }) => <div data-testid={`avatar-${name}`} data-prefer={String(preferCompanionArt)} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  getCompanionLabel: (c: string) => `EN:${c}`,
  getCompanionLabelEl: (c: string) => `EL:${c}`,
}));

vi.mock('../../../components/ui/WordMasteryPanel', () => ({
  WordMasteryPanel: ({
    subjectName,
    headerRight,
  }: {
    subjectName: string;
    headerRight: ReactNode;
  }) => (
    <div data-testid="word-mastery">
      <span>{subjectName}</span>
      {headerRight}
    </div>
  ),
}));

vi.mock('../../../core/termReportExport', () => ({
  buildTermProgressCsv: () => buildTermProgressCsvMock(),
  downloadTermProgressCsv: (filename: string, csv: string) =>
    downloadTermProgressCsvMock(filename, csv),
  openPrintableTermReport: () => openPrintableTermReportMock(),
}));

vi.mock('../../../core/wordMasteryInsights', () => ({
  buildWordMasterySummary: (events: unknown[], studentId?: string) =>
    buildWordMasterySummaryMock(events, studentId),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../StudentInsightsModal', () => ({
  StudentInsightsModal: ({
    student,
    onClose,
    onAwardLaurel,
  }: {
    student: ClassroomStudentSummary | null;
    onClose: () => void;
    onAwardLaurel: (s: ClassroomStudentSummary) => void;
  }) =>
    student ? (
      <div data-testid="insights-modal">
        <span>{student.displayName}</span>
        <button type="button" onClick={onClose}>
          Close Insights
        </button>
        <button type="button" onClick={() => onAwardLaurel(student)}>
          Award From Insights
        </button>
      </div>
    ) : null,
}));

import { ClassOverviewTab } from '../ClassOverviewTab';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  logoUrl: 'https://example.com/logo.png',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'teacher',
  accessStatus: 'active',
};

const student1: ClassroomStudentSummary = {
  id: 's1',
  displayName: 'Elena',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  laurelPoints: 5,
  statusLabel: 'Active',
};

const student2: ClassroomStudentSummary = {
  id: 's2',
  displayName: 'Nikos',
  wearable: 'olive_pin',
  companion: 'pegasus_foal',
  laurelPoints: 2,
  statusLabel: 'Practising',
};

const analytics: ClassroomAnalyticsBundle = {
  source: 'cloud',
  avgAccuracyPct: 92,
  totalLevelsCompleted: 14,
  totalGamesPlayed: 22,
  totalStoriesCompleted: 6,
  students: [
    {
      studentId: 's1',
      displayName: 'Elena',
      levelsCompleted: 4,
      totalStars: 12,
      gamesPlayed: 6,
      bestScore: 100,
      avgAccuracyPct: 94,
      favoriteGame: 'Listen & Match',
      storiesCompleted: 2,
      lastActiveLabel: 'Now',
      souvenirLabels: ['Owl'],
    },
  ],
};

function makeClassroom(overrides: Partial<Classroom> = {}): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'St. Sophia',
    className: 'Year 1 Owls!',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-42',
    activeTerm: 2,
    totalStudents: 2,
    connectedFamilies: 2,
    releases: {},
    students: [student1, student2],
    ...overrides,
  };
}

describe('ClassOverviewTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders empty state when classroom has no students and analytics is null', () => {
    const onSelectTab = vi.fn<(tab: string) => void>();
    render(
      <ClassOverviewTab
        school={school}
        classroom={makeClassroom({ students: [], totalStudents: 0 })}
        analytics={null}
        effectiveHomeworkProgress={[]}
        learningEvents={[]}
        loadingAnalytics={false}
        loadingWordMastery={false}
        onRefreshAnalytics={vi.fn<() => void>()}
        onSelectTab={onSelectTab}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('Local Classroom Progress')).toBeInTheDocument();
    expect(screen.getByText(/No explorers connected yet/)).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Print Report' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Go to Parent Codes' }));
    expect(onSelectTab).toHaveBeenCalledWith('codes');

    fireEvent.click(screen.getByRole('button', { name: 'Open Releases Matrix' }));
    expect(onSelectTab).toHaveBeenCalledWith('releases');
  });

  it('exports CSV, prints report, handles blocked popups, and filters word mastery', () => {
    const onRefresh = vi.fn<() => void>();
    const onAward = vi.fn<(s: ClassroomStudentSummary) => void>();
    const onOpenStory = vi.fn<() => void>();

    render(
      <ClassOverviewTab
        school={school}
        classroom={makeClassroom()}
        analytics={analytics}
        effectiveHomeworkProgress={[]}
        learningEvents={[]}
        loadingAnalytics={false}
        loadingWordMastery={false}
        onRefreshAnalytics={onRefresh}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={onAward}
        onOpenStoryModal={onOpenStory}
      />,
    );

    expect(screen.getByText('Synced Live')).toBeInTheDocument();
    expect(screen.getByText('92%')).toBeInTheDocument();
    expect(screen.getByText('Loading student insights...')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-Elena')).toHaveAttribute('data-prefer', 'false');
    expect(screen.getByTestId('avatar-Nikos')).toHaveAttribute('data-prefer', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(downloadTermProgressCsvMock).toHaveBeenCalledWith(
      'year-1-owls-term-2-progress.csv',
      'csv-data',
    );
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Term Progress CSV exported!', tone: 'olive' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print Report' }));
    expect(openPrintableTermReportMock).toHaveBeenCalledTimes(1);

    openPrintableTermReportMock.mockReturnValueOnce(false);
    fireEvent.click(screen.getByRole('button', { name: 'Print Report' }));
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Popups blocked', tone: 'danger' }),
    );

    fireEvent.change(screen.getByLabelText('Filter Greek word mastery by student'), {
      target: { value: 's1' },
    });
    expect(buildWordMasterySummaryMock).toHaveBeenLastCalledWith([], 's1');
    expect(screen.getByTestId('word-mastery')).toHaveTextContent('Elena');

    fireEvent.click(screen.getAllByRole('button', { name: 'Insights' })[0]);
    expect(screen.getByTestId('insights-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Insights' }));
    expect(screen.queryByTestId('insights-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Insights' })[1]);
    expect(screen.getByTestId('insights-modal')).toHaveTextContent('Nikos');
    fireEvent.click(screen.getByRole('button', { name: 'Close Insights' }));

    fireEvent.click(screen.getAllByRole('button', { name: 'Award Laurel (+1 ★)' })[1]);
    expect(onAward).toHaveBeenCalledWith(student2);

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Post Update to Class Story' }));
    expect(onOpenStory).toHaveBeenCalledTimes(1);
  });

  it('uses default filename slug when className has only symbols', () => {
    render(
      <ClassOverviewTab
        school={school}
        classroom={makeClassroom({ className: '!!!' })}
        analytics={analytics}
        effectiveHomeworkProgress={[]}
        learningEvents={[]}
        loadingAnalytics
        loadingWordMastery={false}
        onRefreshAnalytics={vi.fn<() => void>()}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(downloadTermProgressCsvMock).not.toHaveBeenCalled();
  });

  it('uses default filename slug when className has only symbols', () => {
    render(
      <ClassOverviewTab
        school={school}
        classroom={makeClassroom({ className: '!!!' })}
        analytics={analytics}
        effectiveHomeworkProgress={[]}
        learningEvents={[]}
        loadingAnalytics={false}
        loadingWordMastery={false}
        onRefreshAnalytics={vi.fn<() => void>()}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(downloadTermProgressCsvMock).toHaveBeenCalledWith(
      'classroom-term-2-progress.csv',
      'csv-data',
    );
  });
});
