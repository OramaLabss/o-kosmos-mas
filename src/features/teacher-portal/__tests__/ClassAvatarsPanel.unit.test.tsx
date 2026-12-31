// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary } from '../../../core/types';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({
    name,
    preferCompanionArt,
  }: {
    name: string;
    preferCompanionArt?: boolean;
  }) => <div data-testid={`avatar-${name}`} data-prefer-companion={String(preferCompanionArt)} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({
    children,
    onClick,
    ariaLabel,
  }: {
    children: ReactNode;
    onClick?: () => void;
    ariaLabel?: string;
  }) =>
    onClick ? (
      <button type="button" aria-label={ariaLabel} onClick={onClick}>
        {children}
      </button>
    ) : (
      <div>{children}</div>
    ),
  getCompanionLabelEl: (companion: string) => `EL:${companion}`,
}));

import { ClassAvatarsPanel } from '../ClassAvatarsPanel';

const studentElena: ClassroomStudentSummary = {
  id: 's1',
  displayName: 'Elena',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  laurelPoints: 7,
  statusLabel: 'Active today',
};

const studentNikos: ClassroomStudentSummary = {
  id: 's2',
  displayName: 'Nikos',
  wearable: 'olive_pin',
  companion: 'pegasus_foal',
  laurelPoints: 3,
  statusLabel: 'Practising',
};

function makeClassroom(students: ClassroomStudentSummary[]): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'St. Sophia',
    className: 'Year 1 Owls',
    teacherDisplayName: 'Ms. Eleni',
    classCode: 'MYT-1111',
    activeTerm: 1,
    totalStudents: students.length,
    connectedFamilies: students.length,
    releases: {},
    students,
  };
}

describe('ClassAvatarsPanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows empty state and opens Parent Codes tab when clicked', () => {
    const onSelectTab = vi.fn<(tab: string) => void>();
    const onAwardLaurel = vi.fn<(s: ClassroomStudentSummary) => void>();
    const onOpenStoryModal = vi.fn<() => void>();

    render(
      <ClassAvatarsPanel
        classroom={makeClassroom([])}
        onSelectTab={onSelectTab}
        onAwardLaurel={onAwardLaurel}
        onOpenStoryModal={onOpenStoryModal}
      />,
    );

    expect(screen.getByText('No explorers connected yet')).toBeInTheDocument();
    expect(screen.getByText(/Year 1 Owls/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Parent Codes' }));
    expect(onSelectTab).toHaveBeenCalledWith('codes');

    fireEvent.click(screen.getByRole('button', { name: 'Post Update to Class Story' }));
    expect(onOpenStoryModal).toHaveBeenCalledTimes(1);
  });

  it('renders students and dispatches award laurel callback', () => {
    const onAwardLaurel = vi.fn<(s: ClassroomStudentSummary) => void>();

    render(
      <ClassAvatarsPanel
        classroom={makeClassroom([studentElena, studentNikos])}
        onSelectTab={vi.fn<(tab: string) => void>()}
        onAwardLaurel={onAwardLaurel}
        onOpenStoryModal={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('2 Students')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-Elena')).toHaveAttribute('data-prefer-companion', 'false');
    expect(screen.getByTestId('avatar-Nikos')).toHaveAttribute('data-prefer-companion', 'true');
    expect(screen.getByText('EL:athena_owl')).toBeInTheDocument();
    expect(screen.getByText('EL:pegasus_foal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Award Laurel Points to Nikos' }));
    expect(onAwardLaurel).toHaveBeenCalledWith(studentNikos);
  });
});
