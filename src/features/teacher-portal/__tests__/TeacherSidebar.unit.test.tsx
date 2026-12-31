// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, SchoolSummary } from '../../../core/types';

const navigateMock = vi.fn<(to: string) => void>();

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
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
  MythCrest: () => <div data-testid="myth-crest" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName }: { schoolName: string }) => <div>{schoolName}</div>,
}));

import { TeacherMobileNav, TeacherSidebar } from '../TeacherSidebar';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'school_admin',
  accessStatus: 'paused',
};

const classroom1: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {},
  students: [],
};

const classroom2: Classroom = { ...classroom1, id: 'cls-2', className: 'Year 2', totalStudents: 8 };

describe('TeacherSidebar & TeacherMobileNav', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders admin/paused sidebar controls, badges, and triggers callbacks', () => {
    const onSelectTab = vi.fn<(tab: string) => void>();
    const onSelectClassroom = vi.fn<(id: string) => void>();
    const onCopyCode = vi.fn<() => void>();
    const onOpenBranding = vi.fn<() => void>();
    const onOpenNewClass = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();

    render(
      <TeacherSidebar
        school={school}
        classroom={classroom1}
        classrooms={[classroom1, classroom2]}
        activeTab="quests"
        isPlatformAdmin
        weeklyQuestCount={3}
        storyPostCount={2}
        copiedSchoolCode
        signingOut={false}
        onSelectTab={onSelectTab}
        onSelectClassroom={onSelectClassroom}
        onCopySchoolJoinCode={onCopyCode}
        onOpenBrandingModal={onOpenBranding}
        onOpenNewClassModal={onOpenNewClass}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByText('School Admin • GB')).toBeInTheDocument();
    expect(screen.getByText(/School workspace paused/)).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Copied!' }));
    expect(onCopyCode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Platform Admin' }));
    expect(navigateMock).toHaveBeenCalledWith('/admin');

    fireEvent.click(screen.getByRole('button', { name: 'Edit Logo & School' }));
    expect(onOpenBranding).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Active Classroom'), { target: { value: 'cls-2' } });
    expect(onSelectClassroom).toHaveBeenCalledWith('cls-2');

    fireEvent.click(screen.getByRole('button', { name: '+ New Class' }));
    expect(onOpenNewClass).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Curriculum' }));
    expect(onSelectTab).toHaveBeenCalledWith('curriculum');

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('hides admin controls for regular active teacher and shows signing out state', () => {
    render(
      <TeacherSidebar
        school={{ ...school, role: 'teacher', accessStatus: 'active' }}
        classroom={classroom1}
        classrooms={[classroom1]}
        activeTab="releases"
        isPlatformAdmin={false}
        weeklyQuestCount={0}
        storyPostCount={0}
        copiedSchoolCode={false}
        signingOut
        onSelectTab={vi.fn<(tab: string) => void>()}
        onSelectClassroom={vi.fn<(id: string) => void>()}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenBrandingModal={vi.fn<() => void>()}
        onOpenNewClassModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('Teacher • GB')).toBeInTheDocument();
    expect(screen.queryByText(/School workspace paused/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Platform Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Logo & School' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SCH-1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Signing Out...' })).toBeDisabled();
  });

  it('renders mobile nav and selects tabs', () => {
    const onSelectTab = vi.fn<(tab: string) => void>();
    render(
      <TeacherMobileNav
        activeTab="story"
        totalStudents={12}
        weeklyQuestCount={1}
        storyPostCount={4}
        onSelectTab={onSelectTab}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Staff' }));
    expect(onSelectTab).toHaveBeenCalledWith('staff');
  });
});
