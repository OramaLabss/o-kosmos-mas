// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, LevelRelease } from '../../../core/types';

const scheduleBatchLevelReleaseMock = vi.fn<
  (ids: string[], releaseIso: string, dueIso: string | null) => void
>();
const playTactileSfxMock = vi.fn<(name: string) => void>();
const showToastMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    type = 'button',
  }: {
    children: ReactNode;
    type?: 'button' | 'submit';
  }) => <button type={type}>{children}</button>,
}));

vi.mock('../../../core/levelRelease', () => ({
  ALPHABET_LEVELS: [
    { id: 'alpha', levelIndex: 101, termNumber: 1, title: 'Letter • Alpha', titleEl: 'Άλφα', skillTopic: 'A', skillTopicEl: 'Γράμμα • Αα', islandName: 'I', category: 'alphabet' },
    { id: 'beta', levelIndex: 102, termNumber: 1, title: 'Letter • Beta', titleEl: 'Βήτα', skillTopic: 'B', skillTopicEl: 'Γράμμα • Ββ', islandName: 'I', category: 'alphabet' },
    { id: 'gamma', levelIndex: 103, termNumber: 1, title: 'Letter Gamma', titleEl: 'Γάμμα', skillTopic: 'G', skillTopicEl: 'Γράμμα • Γγ', islandName: 'I', category: 'alphabet' },
  ],
  isReleaseCurrentlyActive: (rel?: LevelRelease) => rel?.status === 'unlocked',
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (name: string) => playTactileSfxMock(name),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: { scheduleBatchLevelRelease: typeof scheduleBatchLevelReleaseMock }) => unknown,
  ) => selector({ scheduleBatchLevelRelease: scheduleBatchLevelReleaseMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  dateInputToDueIso: (d: string) => (d ? `2099-01-10T23:59:59.000Z` : null),
  dateInputToReleaseIso: (d: string) =>
    d === '2099-01-01' ? '2099-01-01T00:00:00.000Z' : '2020-01-01T00:00:00.000Z',
  formatScheduledBadgeDate: (iso: string) => `FMT:${iso.slice(0, 10)}`,
  getIsoDateOffset: (days = 0) => (days === 0 ? '2020-01-01' : '2020-01-08'),
  getLevelShortBadge: (lvl: { id: string }) => lvl.id.toUpperCase(),
}));

import { AlphabetPairScheduler } from '../AlphabetPairScheduler';

function makeClassroom(releases: Classroom['releases'] = {}): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'St. Sophia',
    className: 'Year 1',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-1',
    activeTerm: 1,
    totalStudents: 5,
    connectedFamilies: 5,
    students: [],
    releases,
  };
}

describe('AlphabetPairScheduler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('auto-suggests next two unreleased letters and schedules immediate release with due date', () => {
    render(
      <AlphabetPairScheduler
        classroom={makeClassroom({
          alpha: { levelId: 'alpha', status: 'unlocked', releaseAt: '2020-01-01T00:00:00Z' },
        })}
      />,
    );

    const selA = screen.getByLabelText('Γράμμα 1 • Letter 1') as HTMLSelectElement;
    const selB = screen.getByLabelText('Γράμμα 2 • Letter 2') as HTMLSelectElement;
    expect(selA.value).toBe('beta');
    expect(selB.value).toBe('gamma');

    fireEvent.submit(selA.closest('form')!);
    expect(scheduleBatchLevelReleaseMock).toHaveBeenCalledWith(
      ['beta', 'gamma'],
      '2020-01-01T00:00:00.000Z',
      '2099-01-10T23:59:59.000Z',
    );
    expect(playTactileSfxMock).toHaveBeenCalledWith('sparkle');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'BETA & GAMMA opened for class!',
      subMessage: 'Open now • Due FMT:2099-01-10',
      tone: 'olive',
    });
  });

  it('handles all-released fallback, custom pair selection, future release, and no due date', () => {
    render(
      <AlphabetPairScheduler
        classroom={makeClassroom({
          alpha: { levelId: 'alpha', status: 'unlocked', releaseAt: '2020-01-01T00:00:00Z' },
          beta: { levelId: 'beta', status: 'scheduled', releaseAt: '2099-01-01T00:00:00Z' },
          gamma: { levelId: 'gamma', status: 'unlocked', releaseAt: '2020-01-01T00:00:00Z' },
        })}
      />,
    );

    const selA = screen.getByLabelText('Γράμμα 1 • Letter 1') as HTMLSelectElement;
    const selB = screen.getByLabelText('Γράμμα 2 • Letter 2') as HTMLSelectElement;
    expect(selA.value).toBe('alpha');
    expect(selB.value).toBe('beta');
    expect(screen.getAllByText(/\(Open\)/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\(Scheduled\)/).length).toBeGreaterThan(0);

    fireEvent.change(selA, { target: { value: 'gamma' } });
    fireEvent.change(selB, { target: { value: 'gamma' } });
    fireEvent.change(screen.getByLabelText('Ημερομηνία Ανοίγματος • Release Date'), {
      target: { value: '2099-01-01' },
    });
    fireEvent.change(screen.getByLabelText('Προθεσμία • Due Date'), {
      target: { value: '' },
    });
    fireEvent.submit(selA.closest('form')!);

    expect(scheduleBatchLevelReleaseMock).toHaveBeenCalledWith(
      ['gamma'],
      '2099-01-01T00:00:00.000Z',
      null,
    );
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'GAMMA scheduled!',
      subMessage: 'Opens FMT:2099-01-01.',
      tone: 'olive',
    });

    // future release with due date
    fireEvent.change(screen.getByLabelText('Προθεσμία • Due Date'), {
      target: { value: '2099-01-10' },
    });
    fireEvent.submit(selA.closest('form')!);
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: 'GAMMA scheduled!',
      subMessage: 'Opens FMT:2099-01-01 • Due FMT:2099-01-10',
      tone: 'olive',
    });

    // open now without due date
    fireEvent.change(screen.getByLabelText('Ημερομηνία Ανοίγματος • Release Date'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText('Προθεσμία • Due Date'), {
      target: { value: '' },
    });
    fireEvent.submit(selA.closest('form')!);
    expect(showToastMock).toHaveBeenLastCalledWith({
      message: 'GAMMA opened for class!',
      subMessage: 'Open now and stays available for revision.',
      tone: 'olive',
    });
  });

  it('ignores submit when both selections are cleared to empty', () => {
    render(<AlphabetPairScheduler classroom={makeClassroom()} />);
    const selA = screen.getByLabelText('Γράμμα 1 • Letter 1');
    const selB = screen.getByLabelText('Γράμμα 2 • Letter 2');
    fireEvent.change(selA, { target: { value: '' } });
    fireEvent.change(selB, { target: { value: '' } });
    fireEvent.submit(selA.closest('form')!);
    expect(scheduleBatchLevelReleaseMock).not.toHaveBeenCalled();
  });
});
