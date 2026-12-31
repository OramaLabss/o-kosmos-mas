// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, SchoolStaffMember, SchoolSummary } from '../../../core/types';
import type { ClassroomAnalyticsBundle } from '../../../services/platformSupabase';

const SCHOOL_ID = '11111111-1111-4111-8111-111111111111';
const CLASS_ID = '22222222-2222-4222-8222-222222222222';
const STUDENT_ID = '33333333-3333-4333-8333-333333333333';

const mockSchool: SchoolSummary = {
  id: SCHOOL_ID,
  name: 'St. Sophia Greek School',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-901',
  role: 'school_admin',
  accessStatus: 'active',
};

const mockClassroom: Classroom = {
  id: CLASS_ID,
  schoolName: 'St. Sophia Greek School',
  className: 'Year 1 Owls',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {},
  students: [
    {
      id: STUDENT_ID,
      displayName: 'Elena',
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
      laurelPoints: 4,
      statusLabel: 'Active today',
    },
  ],
};

const mockAnalytics: ClassroomAnalyticsBundle = {
  source: 'cloud',
  avgAccuracyPct: 91,
  totalLevelsCompleted: 5,
  totalGamesPlayed: 8,
  totalStoriesCompleted: 2,
  students: [
    {
      studentId: STUDENT_ID,
      displayName: 'Elena',
      levelsCompleted: 5,
      totalStars: 15,
      gamesPlayed: 8,
      bestScore: 100,
      avgAccuracyPct: 91,
      favoriteGame: 'Listen & Match',
      storiesCompleted: 2,
      lastActiveLabel: 'Today',
      souvenirLabels: ['Golden Owl'],
    },
  ],
};

const mockStaff: SchoolStaffMember[] = [
  {
    userId: 'staff-1',
    displayName: 'Ms. Eleni',
    role: 'school_admin',
    status: 'active',
    isSelf: true,
    classCount: 1,
    studentCount: 1,
  },
];

const upsertClassLevelReleaseMock = vi.fn<(...args: unknown[]) => Promise<void>>(
  async () => undefined,
);
const postCloudClassStoryMock = vi.fn<(...args: unknown[]) => Promise<void>>(
  async () => undefined,
);
const recordCloudLaurelAwardMock = vi.fn<(...args: unknown[]) => Promise<void>>(
  async () => undefined,
);
const fetchSchoolStaffMock = vi.fn<
  () => Promise<{ ok: boolean; staff: SchoolStaffMember[] }>
>(async () => ({ ok: true, staff: mockStaff }));
const downloadTermProgressCsvMock = vi.fn<(filename: string, csv: string) => void>();
const openPrintableTermReportMock = vi.fn<() => boolean>(() => true);
const playTactileSfxMock = vi.fn<(sound: string) => void>();

vi.mock('../../../services/platformSupabase', () => ({
  isUuid: (v: string) => /^[0-9a-f-]{36}$/i.test(v),
  fetchClassroomAnalytics: vi.fn<() => Promise<ClassroomAnalyticsBundle>>(async () => mockAnalytics),
  fetchClassroomHomeworkProgress: vi.fn<() => Promise<unknown[]>>(async () => []),
  upsertClassLevelRelease: (...args: unknown[]) => upsertClassLevelReleaseMock(...args),
  deleteClassLevelRelease: vi.fn<() => Promise<void>>(async () => undefined),
  postCloudClassStory: (...args: unknown[]) => postCloudClassStoryMock(...args),
  recordCloudLaurelAward: (...args: unknown[]) => recordCloudLaurelAwardMock(...args),
  createCloudParentInvite: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  createCloudSchool: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  createCloudTeacherClassroom: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  fetchSharedCatalog: vi.fn<() => Promise<unknown>>(async () => null),
  hydrateCloudAccountState: vi.fn<() => Promise<unknown>>(async () => null),
  joinCloudSchoolByCode: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  signOutAccount: vi.fn<() => Promise<void>>(async () => undefined),
  updateCloudSchoolBranding: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  uploadSchoolLogoFile: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  createCloudChildProfile: vi.fn<() => Promise<string>>(async () => 'child-1'),
  linkCloudChildByClassCode: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  persistCloudLevelCompletion: vi.fn<() => Promise<void>>(async () => undefined),
  persistCloudMiniGameScore: vi.fn<() => Promise<void>>(async () => undefined),
  unlinkCloudChildFromClass: vi.fn<() => Promise<void>>(async () => undefined),
  updateCloudFamilySettings: vi.fn<() => Promise<void>>(async () => undefined),
  deleteCloudFamilyData: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  exportCloudFamilyData: vi.fn<() => Promise<{ ok: boolean; payload: unknown }>>(async () => ({
    ok: true,
    payload: {},
  })),
}));

vi.mock('../../../services/accountServices', () => ({
  fetchSchoolStaff: () => fetchSchoolStaffMock(),
  updateSchoolMemberStatus: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  checkParentPin: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  createCloudWeeklyQuest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: false })),
  deleteCloudWeeklyQuest: vi.fn<() => Promise<boolean>>(async () => true),
  fetchActiveWeeklyQuests: vi.fn<() => Promise<unknown[]>>(async () => []),
  fetchParentPinStatus: vi.fn<() => Promise<{ ok: boolean; pinSet: boolean }>>(async () => ({
    ok: true,
    pinSet: false,
  })),
  saveParentPin: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

vi.mock('../../../services/schoolAccessService', () => ({
  resolveTeacherSchoolAccess: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  submitSchoolOnboardingRequest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  fetchChildLearningEvents: vi.fn<() => Promise<unknown[]>>(async () => []),
  clearLocalChildLearningEvents: vi.fn<() => void>(),
  trackLearningEvent: vi.fn<() => void>(),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sound: string) => playTactileSfxMock(sound),
  setAudioMuted: vi.fn<(muted: boolean) => void>(),
  playGreekAudio: vi.fn<() => Promise<void>>(async () => undefined),
}));

vi.mock('../../../core/termReportExport', () => ({
  buildTermProgressCsv: () => 'Student,Accuracy\nElena,91',
  downloadTermProgressCsv: (filename: string, csv: string) =>
    downloadTermProgressCsvMock(filename, csv),
  openPrintableTermReport: () => openPrintableTermReportMock(),
}));

import { usePlatformStore } from '../../../store/usePlatformStore';
import { TeacherPortalScreen } from '../TeacherPortalScreen';

describe('Teacher Portal user journey', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePlatformStore.setState({
      authUser: { id: 'teacher-1', email: 'eleni@stsophia.org', role: 'teacher' },
      accountDisplayName: 'Ms. Eleni',
      isPlatformAdmin: false,
      school: mockSchool,
      classroom: structuredClone(mockClassroom),
      classrooms: [structuredClone(mockClassroom)],
      classStoryPosts: [],
      laurelEvents: [],
      weeklyQuests: [],
      parentInvites: [],
      children: [],
      cloudSyncing: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('completes full workflow: unlock level, award laurel, post story, switch all tabs, and export term report', async () => {
    render(
      <MemoryRouter initialEntries={['/teacher']}>
        <TeacherPortalScreen />
      </MemoryRouter>,
    );

    const sidebar = screen.getByLabelText('Teacher Portal navigation');

    // 1. Releases tab: unlock a homework level immediately
    expect(screen.getByText(/Lesson Release & Due Dates/)).toBeInTheDocument();
    const openNowButtons = screen.getAllByRole('button', { name: /Open Now/i });
    fireEvent.click(openNowButtons[0]);
    await waitFor(() => {
      expect(upsertClassLevelReleaseMock).toHaveBeenCalled();
    });
    expect(playTactileSfxMock).toHaveBeenCalledWith('sparkle');

    // 2. Award Laurel Point to Elena from Releases Class Avatars panel
    fireEvent.click(screen.getByRole('button', { name: 'Award Laurel Points to Elena' }));
    const awardDialog = screen.getByRole('dialog');
    fireEvent.click(within(awardDialog).getByRole('button', { name: /Kindness/i }));
    fireEvent.change(within(awardDialog).getByLabelText(/Short Note for Parent Hub/i), {
      target: { value: 'Helped her partner read Greek!' },
    });
    fireEvent.click(within(awardDialog).getByRole('button', { name: /Award \+1 Laurel Point/i }));
    await waitFor(() => {
      expect(recordCloudLaurelAwardMock).toHaveBeenCalled();
      expect(usePlatformStore.getState().classroom?.students[0].laurelPoints).toBe(5);
    });

    // 3. Post a Class Story update via QuickStoryModal
    fireEvent.click(screen.getByRole('button', { name: /Post Update to Class Story/i }));
    const storyDialog = screen.getByRole('dialog');
    fireEvent.change(within(storyDialog).getByLabelText(/Message to 1 Connected Families/i), {
      target: { value: 'Bravo Year 1 Owls for mastering Alpha today!' },
    });
    fireEvent.click(within(storyDialog).getByRole('button', { name: /Share with Families/i }));
    await waitFor(() => {
      expect(postCloudClassStoryMock).toHaveBeenCalled();
    });

    // 4. Switch to Class Overview tab and export CSV + print term report
    fireEvent.click(within(sidebar).getByRole('button', { name: /My Class/i }));
    await waitFor(() => {
      expect(screen.getByText('91%')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(downloadTermProgressCsvMock).toHaveBeenCalledWith(
      'year-1-owls-term-1-progress.csv',
      'Student,Accuracy\nElena,91',
    );
    fireEvent.click(screen.getByRole('button', { name: /Print Report/i }));
    expect(openPrintableTermReportMock).toHaveBeenCalledTimes(1);

    // 5. Switch to Curriculum tab
    fireEvent.click(within(sidebar).getByRole('button', { name: /Curriculum/i }));
    expect(screen.getByText(/Odyssey Curriculum Map/)).toBeInTheDocument();

    // 6. Switch to Weekly Quests tab
    fireEvent.click(within(sidebar).getByRole('button', { name: /Weekly Quests/i }));
    expect(screen.getByText(/Active Weekly Quests/)).toBeInTheDocument();

    // 7. Switch to Class Story tab and verify posted update is visible
    fireEvent.click(within(sidebar).getByRole('button', { name: /Class Story/i }));
    expect(screen.getByText('Bravo Year 1 Owls for mastering Alpha today!')).toBeInTheDocument();

    // 8. Switch to Parent Codes tab
    fireEvent.click(within(sidebar).getByRole('button', { name: /Parent Codes/i }));
    expect(screen.getByText(/Reusable Class Invite Link & Code/)).toBeInTheDocument();

    // 9. Switch to School Staff tab and confirm staff loads
    fireEvent.click(within(sidebar).getByRole('button', { name: /School Staff/i }));
    await waitFor(() => {
      expect(fetchSchoolStaffMock).toHaveBeenCalled();
      expect(screen.getByText('Your Role: School Admin')).toBeInTheDocument();
    });
  });
});
