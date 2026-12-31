// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, SchoolSummary } from '../../../core/types';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    onClick,
    disabled,
    'aria-label': ariaLabel,
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    'aria-label'?: string;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={ariaLabel}>
      {children}
    </button>
  ),
  MythCrest: () => <div data-testid="myth-crest" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolBrandPill: ({ schoolName }: { schoolName: string }) => <span>{schoolName}</span>,
}));

import { TeacherTopHeader } from '../TeacherTopHeader';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-7',
  role: 'teacher',
  accessStatus: 'active',
};

const classroom1: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 2,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {},
  students: [],
};

const classroom2: Classroom = { ...classroom1, id: 'cls-2', className: 'Year 2' };

describe('TeacherTopHeader', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders classroom header details, syncing label, and triggers all actions', () => {
    const onSelectClassroom = vi.fn<(id: string) => void>();
    const onCopyClassCode = vi.fn<() => void>();
    const onCopySchoolJoinCode = vi.fn<() => void>();
    const onOpenNewClassModal = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();

    render(
      <TeacherTopHeader
        school={school}
        classroom={classroom1}
        classrooms={[classroom1, classroom2]}
        cloudSyncing
        copiedCode={false}
        copiedSchoolCode={false}
        signingOut={false}
        onSelectClassroom={onSelectClassroom}
        onCopyClassCode={onCopyClassCode}
        onCopySchoolJoinCode={onCopySchoolJoinCode}
        onOpenNewClassModal={onOpenNewClassModal}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByText(/Syncing\.\.\./)).toBeInTheDocument();
    expect(screen.getByText('Class Code: MYT-1')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Switch classroom'), { target: { value: 'cls-2' } });
    expect(onSelectClassroom).toHaveBeenCalledWith('cls-2');

    fireEvent.click(screen.getByRole('button', { name: 'MYT-1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(onCopyClassCode).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'SCH-7' }));
    expect(onCopySchoolJoinCode).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'New Class' }));
    expect(onOpenNewClassModal).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('renders copied labels and disables sign out when signing out', () => {
    render(
      <TeacherTopHeader
        school={school}
        classroom={classroom1}
        classrooms={[classroom1]}
        cloudSyncing={false}
        copiedCode
        copiedSchoolCode
        signingOut
        onSelectClassroom={vi.fn<(id: string) => void>()}
        onCopyClassCode={vi.fn<() => void>()}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenNewClassModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByText(/Syncing\.\.\./)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Copied!' })).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Sign Out' })).toBeDisabled();
  });
});
