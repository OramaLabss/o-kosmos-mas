// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HomeworkMatrixPanel } from '../../components/ui/HomeworkMatrixPanel';
import { WordMasteryPanel } from '../../components/ui/WordMasteryPanel';
import type { ChildLevelProgressRecord } from '../../core/homeworkMatrix';
import type { Classroom, ClassroomStudentSummary } from '../../core/types';
import { buildWordMasterySummary } from '../../core/wordMasteryInsights';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';
import { usePlatformStore } from '../../store/usePlatformStore';

function seedPilotClassroom(): Classroom {
  const students: ClassroomStudentSummary[] = [
    {
      id: 'student-elena',
      linkedChildId: 'child-elena',
      displayName: 'Elena',
      companion: 'athena_owl',
      wearable: 'laurel_wreath',
      laurelPoints: 12,
      statusLabel: 'Active',
    },
    {
      id: 'student-nikos',
      linkedChildId: 'child-nikos',
      displayName: 'Nikos',
      companion: 'aegean_dolphin',
      wearable: 'hermes_cap',
      laurelPoints: 8,
      statusLabel: 'Active',
    },
  ];

  const classroom: Classroom = {
    id: 'pilot-class-1',
    schoolId: 'pilot-school-1',
    schoolName: 'St. Sophia Greek School',
    className: 'Reception & GCSE Pilot',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-2026',
    activeTerm: 1,
    totalStudents: 2,
    connectedFamilies: 2,
    releases: {},
    students,
  };

  usePlatformStore.setState({
    accountRole: 'teacher',
    classroom,
    classrooms: [classroom],
  });

  return classroom;
}

describe('School Pilot Flow Integration (Store + HomeworkMatrixPanel + WordMasteryPanel)', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
  });

  afterEach(() => {
    cleanup();
  });

  it('schedules alphabet & GCSE lessons, renders homework matrix statuses & GCSE grade bands, renders word mastery, and supports removeLevelRelease', () => {
    seedPilotClassroom();

    const store = usePlatformStore.getState();
    const pastReleaseIso = '2025-01-01T09:00:00.000Z';
    const pastDueIso = '2025-01-10T18:00:00.000Z';
    const futureDueIso = '2099-06-01T18:00:00.000Z';

    // Schedule 2 Greek Alphabet letters + 1 GCSE module with release & due dates
    store.scheduleLevelRelease('alpha-01', pastReleaseIso, pastDueIso);
    store.scheduleLevelRelease('alpha-02', pastReleaseIso, futureDueIso);
    store.scheduleLevelRelease('gcse-theme-1', pastReleaseIso, futureDueIso);

    const updatedClassroom = usePlatformStore.getState().classroom!;
    expect(Object.keys(updatedClassroom.releases)).toEqual(
      expect.arrayContaining(['alpha-01', 'alpha-02', 'gcse-theme-1']),
    );

    // Elena completed alpha-01 on time (before pastDueIso) and scored 92% on gcse-theme-1;
    // Nikos has not completed alpha-01, so it is Overdue.
    const progressRecords: ChildLevelProgressRecord[] = [
      {
        childId: 'child-elena',
        levelId: 'alpha-01',
        completed: true,
        starsEarned: 3,
        bestScore: 100,
        completedAt: '2025-01-08T15:00:00.000Z',
      },
      {
        childId: 'child-elena',
        levelId: 'gcse-theme-1',
        completed: true,
        starsEarned: 3,
        bestScore: 92,
        completedAt: '2025-01-09T16:00:00.000Z',
      },
    ];

    render(
      <HomeworkMatrixPanel
        students={updatedClassroom.students}
        releases={updatedClassroom.releases}
        progressRecords={progressRecords}
      />,
    );

    // Both student rows render
    expect(screen.getByText('Elena')).toBeInTheDocument();
    expect(screen.getByText('Nikos')).toBeInTheDocument();

    // Status pills render: On Time for Elena and Overdue for Nikos
    expect(screen.getAllByText('✓ On Time').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('! Overdue').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByLabelText(/Elena — .*Completed on time/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByLabelText(/Nikos — .*Overdue/i).length).toBeGreaterThanOrEqual(1);

    // GCSE Grade Bands section renders all 4 Edexcel bands (G1–3 .. G8–9)
    expect(screen.getByText(/GCSE Grade Bands/i)).toBeInTheDocument();
    expect(screen.getByText(/G1–3 Basic/i)).toBeInTheDocument();
    expect(screen.getByText(/G4–5 Intermediate/i)).toBeInTheDocument();
    expect(screen.getByText(/G6–7 Advanced/i)).toBeInTheDocument();
    expect(screen.getByText(/G8–9 Extra/i)).toBeInTheDocument();

    cleanup();

    // Render WordMasteryPanel with sample Greek word events (word_milo, word_gata)
    const wordEvents: ChildLearningEventRecord[] = [
      {
        id: 'evt-1',
        childId: 'child-elena',
        classroomId: 'pilot-class-1',
        eventType: 'word_tapped',
        targetId: 'word_milo',
        createdAt: '2025-01-08T15:05:00.000Z',
      },
      {
        id: 'evt-2',
        childId: 'child-elena',
        classroomId: 'pilot-class-1',
        eventType: 'word_tapped',
        targetId: 'word_milo',
        createdAt: '2025-01-08T15:06:00.000Z',
      },
      {
        id: 'evt-3',
        childId: 'child-nikos',
        classroomId: 'pilot-class-1',
        eventType: 'word_tapped',
        targetId: 'word_gata',
        createdAt: '2025-01-08T15:07:00.000Z',
      },
    ];

    const summary = buildWordMasterySummary(wordEvents);
    render(<WordMasteryPanel summary={summary} subjectName="Reception & GCSE Pilot" />);

    expect(screen.getByText(/Greek Word Mastery/i)).toBeInTheDocument();
    expect(screen.getByText('3 listens')).toBeInTheDocument();
    // Clickable Greek word chips for word_milo (μήλο) and word_gata (γάτα)
    expect(screen.getByRole('button', { name: /Listen to .*apple.*practised 2 times/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Listen to .*cat.*practised 1 times/i })).toBeInTheDocument();

    // Verify removeLevelRelease('alpha-02') re-locks alpha-02 while alpha-01 stays unlocked
    usePlatformStore.getState().removeLevelRelease('alpha-02');
    const afterRemove = usePlatformStore.getState().classroom!.releases;
    expect(afterRemove['alpha-02']).toBeUndefined();
    expect(afterRemove['alpha-01']).toBeDefined();
    expect(afterRemove['alpha-01'].status).toBe('unlocked');
  });
});
