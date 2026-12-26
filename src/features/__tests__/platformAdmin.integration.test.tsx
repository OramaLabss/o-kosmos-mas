// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDashboardData } from '../../core/types';
import { PlatformAdminScreen } from '../admin/PlatformAdminScreen';
import { usePlatformStore } from '../../store/usePlatformStore';

const mockDashboard: AdminDashboardData = {
  summary: {
    totalSchools: 1,
    activeSchools: 1,
    trialSchools: 0,
    pausedSchools: 0,
    totalTeachers: 2,
    totalClassrooms: 1,
    totalStudents: 1,
    totalFamilies: 1,
    pendingRequests: 0,
    totalParentAccounts: 3,
    totalChildProfiles: 2,
    schoolLinkedStudents: 1,
    selfPacedStudents: 1,
    parentsWithSchoolLink: 1,
    activeChildrenLast7Days: 2,
  },
  schools: [
    {
      id: 'school-1',
      name: 'St. Sophia Greek School',
      countryCode: 'GB',
      logoUrl: null,
      teacherJoinCode: 'SCH-ABC12',
      accessStatus: 'active',
      planTier: 'pilot',
      allowedDomains: ['stsophia.org.uk'],
      maxTeachers: 10,
      maxStudents: 100,
      adminNotes: 'Pilot cohort',
      createdAt: '2026-12-01T10:00:00Z',
      teacherCount: 2,
      classroomCount: 1,
      studentCount: 1,
      familyCount: 1,
      allowedEmails: [],
      teachers: [],
    },
  ],
  requests: [],
  parents: [
    {
      userId: 'parent-1',
      familyId: 'fam-1',
      parentName: 'Maria Papadopoulos',
      email: 'maria@example.com',
      createdAt: '2026-12-02T10:00:00Z',
      lastSignInAt: '2026-12-17T09:00:00Z',
      dailyLimitMinutes: 45,
      dailyLimitEnabled: true,
      bedtimeModeEnabled: true,
      bedtimeStoryTime: '19:30',
      hasParentPin: true,
      childCount: 1,
      linkedChildCount: 1,
      children: [
        {
          id: 'child-1',
          displayName: 'Elena',
          age: 6,
          wearable: 'laurel_wreath',
          companion: 'athena_owl',
          starBalance: 42,
          laurelPoints: 18,
          streakDays: 4,
          dailyMinutesToday: 15,
          completedLevelsCount: 5,
          classroomId: 'class-1',
          className: 'Reception Greek',
          schoolId: 'school-1',
          schoolName: 'St. Sophia Greek School',
          lastActive: '2026-12-17T08:00:00Z',
          createdAt: '2026-12-02T10:05:00Z',
        },
      ],
    },
    {
      userId: 'parent-2',
      familyId: 'fam-2',
      parentName: 'Nikos Georgiou',
      email: 'nikos@home.co.uk',
      createdAt: '2026-12-05T11:00:00Z',
      lastSignInAt: '2026-12-16T18:00:00Z',
      dailyLimitMinutes: 30,
      dailyLimitEnabled: true,
      bedtimeModeEnabled: false,
      bedtimeStoryTime: '20:00',
      hasParentPin: false,
      childCount: 1,
      linkedChildCount: 0,
      children: [
        {
          id: 'child-2',
          displayName: 'Kostas',
          age: 13,
          wearable: 'hermes_cap',
          companion: 'aegean_dolphin',
          starBalance: 19,
          laurelPoints: 7,
          streakDays: 0,
          dailyMinutesToday: 0,
          completedLevelsCount: 2,
          classroomId: null,
          className: null,
          schoolId: null,
          schoolName: null,
          lastActive: '2026-12-15T12:00:00Z',
          createdAt: '2026-12-05T11:10:00Z',
        },
      ],
    },
    {
      userId: 'parent-3',
      familyId: 'fam-3',
      parentName: 'Sofia New',
      email: 'sofia@newparent.gr',
      createdAt: '2026-12-17T12:00:00Z',
      lastSignInAt: null,
      dailyLimitMinutes: 45,
      dailyLimitEnabled: false,
      bedtimeModeEnabled: true,
      bedtimeStoryTime: '19:30',
      hasParentPin: false,
      childCount: 0,
      linkedChildCount: 0,
      children: [],
    },
  ],
};

const mockActivityRetention = {
  summary: {
    windowDays: 30,
    totalPlayers: 5,
    activeToday: 2,
    active7d: 3,
    active30d: 4,
    returningPlayers: 2,
    triedOncePlayers: 2,
    neverPlayedPlayers: 1,
    nonReturning7d: 2,
    totalGamesPlayed: 14,
    totalEvents: 48,
  },
  frequencyBuckets: [
    { key: 'never' as const, label: '0 days (Never played)', count: 1 },
    { key: 'once' as const, label: '1 day (Tried once)', count: 2 },
    { key: 'occasional' as const, label: '2–4 days (Occasional)', count: 1 },
    { key: 'regular' as const, label: '5+ days (Regular)', count: 1 },
  ],
  gameBreakdown: [
    { gameType: 'agora_memory', plays: 8, uniquePlayers: 3, avgScore: 88, avgAccuracyPct: 84 },
    { gameType: 'letter_builder', plays: 6, uniquePlayers: 2, avgScore: 91, avgAccuracyPct: 90 },
  ],
  nonReturningUsers: [
    {
      childId: 'child-drop-1',
      childName: 'Dimitris',
      parentName: 'Andreas',
      parentEmail: 'andreas@example.com',
      schoolName: null,
      signedUpAt: '2026-12-01T10:00:00Z',
      lastActiveAt: '2026-12-02T10:00:00Z',
      daysSinceLastActive: 24,
      activeDays: 1,
      gamesPlayed: 1,
      lastActivityType: 'mini_game',
      lastActivityTarget: 'listen_match',
      dropOffReason: 'tried_once' as const,
    },
    {
      childId: 'child-drop-2',
      childName: 'Eleni',
      parentName: 'Sofia',
      parentEmail: 'sofia@example.com',
      schoolName: 'St. Sophia Greek School',
      signedUpAt: '2026-12-05T10:00:00Z',
      lastActiveAt: null,
      daysSinceLastActive: 21,
      activeDays: 0,
      gamesPlayed: 0,
      lastActivityType: null,
      lastActivityTarget: null,
      dropOffReason: 'never_played' as const,
    },
  ],
};

vi.mock('../../services/adminActivityRetention', () => ({
  fetchAdminActivityRetention: vi.fn<
    () => Promise<{ ok: boolean; data: typeof mockActivityRetention }>
  >(async () => ({ ok: true, data: mockActivityRetention })),
}));

vi.mock('../../services/platformAdmin', () => ({
  fetchAdminDashboard: vi.fn<() => Promise<{ ok: boolean; data: typeof mockDashboard }>>(
    async () => ({ ok: true, data: mockDashboard }),
  ),
  fetchAdminErrors: vi.fn<() => Promise<{ ok: boolean; openCount: number; errors: never[] }>>(
    async () => ({ ok: true, openCount: 0, errors: [] }),
  ),
  adminUpdateErrorStatus: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  adminCreateSchool: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  adminUpdateSchool: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  adminAddSchoolEmail: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  adminRemoveSchoolEmail: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  adminReviewSchoolRequest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

describe('PlatformAdminScreen — School Account Admin & Parent Account Admin tabs', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
    usePlatformStore.setState({
      isPlatformAdmin: true,
      accountRole: 'parent',
      authUser: { id: 'admin-1', email: 'owner@mythikochorio.com' },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('separates School Account Admin and Parent Account Admin tabs and displays parent accounts with created student profiles', async () => {
    render(
      <MemoryRouter>
        <PlatformAdminScreen />
      </MemoryRouter>
    );

    // Defaults to School Account Admin tab
    await waitFor(() => {
      expect(screen.getByText('St. Sophia Greek School')).toBeInTheDocument();
    });
    expect(screen.getByRole('tab', { name: /School Account Admin/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /\+ Onboard New School/i })).toBeInTheDocument();

    // Switch to Parent Account Admin tab
    fireEvent.click(screen.getByRole('tab', { name: /Parent Account Admin/i }));
    expect(screen.getByRole('tab', { name: /Parent Account Admin/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('button', { name: /\+ Onboard New School/i })).not.toBeInTheDocument();

    // Shows all 3 parent accounts and the student accounts they created
    expect(screen.getByText('Maria Papadopoulos')).toBeInTheDocument();
    expect(screen.getByText('Elena')).toBeInTheDocument();
    expect(screen.getByText(/St\. Sophia Greek School — Reception Greek/i)).toBeInTheDocument();
    expect(screen.getByText('42 stars')).toBeInTheDocument();
    expect(screen.getByText('18 laurels')).toBeInTheDocument();

    expect(screen.getByText('Nikos Georgiou')).toBeInTheDocument();
    expect(screen.getByText('Kostas')).toBeInTheDocument();
    expect(screen.getByText(/Age 13 • GCSE/i)).toBeInTheDocument();

    expect(screen.getByText('Sofia New')).toBeInTheDocument();
    expect(screen.getByText(/has not created any student profiles yet/i)).toBeInTheDocument();

    // Filter to Family Self-Paced Only
    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'self_paced' },
    });
    expect(screen.getByText('Nikos Georgiou')).toBeInTheDocument();
    expect(screen.queryByText('Maria Papadopoulos')).not.toBeInTheDocument();
    expect(screen.queryByText('Sofia New')).not.toBeInTheDocument();

    // Reset filter and search by student name
    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'all' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Search parent, email, student, school/i), {
      target: { value: 'Elena' },
    });
    expect(screen.getByText('Maria Papadopoulos')).toBeInTheDocument();
    expect(screen.queryByText('Nikos Georgiou')).not.toBeInTheDocument();
  });

  it('opens the Game Content Audit tab and lets admins review images, translations, and scoring rules', async () => {
    render(
      <MemoryRouter>
        <PlatformAdminScreen />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('St. Sophia Greek School')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Game Content Audit/i }));
    expect(screen.getByRole('tab', { name: /Game Content Audit/i })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Defaults to Vocab & Images sub-tab
    expect(screen.getByText(/Vocabulary Words/i)).toBeInTheDocument();
    expect(screen.getByText(/Shared Images/i)).toBeInTheDocument();

    // Switch to Scoring & Rules sub-tab and verify normalizer dry-run
    fireEvent.click(screen.getByRole('tab', { name: /Scoring & Rules/i }));
    expect(screen.getByText(/Interactive Greek Letter Builder Normalizer Dry-Run/i)).toBeInTheDocument();
    expect(screen.getByText(/Mini-Games — Greek Letter Builder/i)).toBeInTheDocument();

    // Switch to Stories & Hotspots sub-tab
    fireEvent.click(screen.getByRole('tab', { name: /Stories & Hotspots/i }));
    expect(screen.getByText(/Cover Image & Clickable Word Hotspots/i)).toBeInTheDocument();
  });

  it('opens the Activity & Retention tab and filters non-returning drop-off explorers', async () => {
    render(
      <MemoryRouter>
        <PlatformAdminScreen />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('St. Sophia Greek School')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: /Activity & Retention/i }));
    expect(screen.getByText('Play Frequency Distribution')).toBeInTheDocument();
    expect(screen.getByText(/Agora Memory Pairs/i)).toBeInTheDocument();
    expect(screen.getByText('Dimitris')).toBeInTheDocument();
    expect(screen.getByText('Eleni')).toBeInTheDocument();

    // Filter to Tried Once only
    fireEvent.click(screen.getByRole('button', { name: 'Tried Once' }));
    expect(screen.getByText('Dimitris')).toBeInTheDocument();
    expect(screen.queryByText('Eleni')).not.toBeInTheDocument();

    // Filter to Never Played only
    fireEvent.click(screen.getByRole('button', { name: 'Never Played' }));
    expect(screen.getByText('Eleni')).toBeInTheDocument();
    expect(screen.queryByText('Dimitris')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Never Played' })).toHaveAttribute('aria-pressed', 'true');
  });
});
