// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom, GreekWearable, MythicCompanion } from '../../../core/types';

vi.mock('lucide-react', () => ({
  Unlink: () => <span data-testid="icon-unlink" />,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythModal: ({
    open,
    children,
    ariaLabelledBy,
  }: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
    ariaLabelledBy: string;
  }) =>
    open ? (
      <div role="dialog" aria-labelledby={ariaLabelledBy}>
        {children}
      </div>
    ) : null,
}));

vi.mock('../AddChildFormFields', () => ({
  AddChildFormFields: ({ onCancel }: { onCancel?: () => void }) => (
    <div data-testid="add-child-form-fields">
      <button type="button" onClick={onCancel}>
        form-cancel
      </button>
    </div>
  ),
}));

import { AddChildModal, ConfirmUnlinkModal } from '../ParentModals';

const baseChild: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 7,
  classroomId: 'class-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 5,
  dailyMinutesToday: 12,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const sampleClassroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  className: 'Year 2',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1234',
  activeTerm: 1,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {},
  students: [],
};

describe('ParentModals', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders AddChildModal when open and invokes onClose from close icon and form cancel', () => {
    const onClose = vi.fn<() => void>();
    const addChildForm = {
      childName: '',
      setChildName: vi.fn<(v: string) => void>(),
      childAge: 6,
      setChildAge: vi.fn<(v: number) => void>(),
      childWearable: 'laurel_wreath' as GreekWearable,
      setChildWearable: vi.fn<(v: GreekWearable) => void>(),
      childCompanion: 'athena_owl' as MythicCompanion,
      setChildCompanion: vi.fn<(v: MythicCompanion) => void>(),
      childClassCode: '',
      setChildClassCode: vi.fn<(v: string) => void>(),
      pendingInviteCode: null,
      submitting: false,
      onSubmit: vi.fn<(e: FormEvent) => void>(),
    };

    const { rerender } = render(
      <AddChildModal open={false} onClose={onClose} addChildForm={addChildForm} />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(<AddChildModal open={true} onClose={onClose} addChildForm={addChildForm} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Add a Child Profile')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close add child modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('form-cancel'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders ConfirmUnlinkModal with classroom name or fallback and handles cancel/confirm actions', () => {
    const onClose = vi.fn<() => void>();
    const onConfirmUnlink = vi.fn<(childId: string) => void>();

    const { rerender } = render(
      <ConfirmUnlinkModal
        unlinkTargetChild={null}
        classroom={sampleClassroom}
        onClose={onClose}
        onConfirmUnlink={onConfirmUnlink}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <ConfirmUnlinkModal
        unlinkTargetChild={baseChild}
        classroom={sampleClassroom}
        onClose={onClose}
        onConfirmUnlink={onConfirmUnlink}
      />,
    );
    expect(screen.getByText('Unlink Elena?')).toBeInTheDocument();
    expect(screen.getByText(/Switch Elena from St\. Sophia School/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close unlink confirmation' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Unlink' }));
    expect(onConfirmUnlink).toHaveBeenCalledWith('child-1');

    rerender(
      <ConfirmUnlinkModal
        unlinkTargetChild={baseChild}
        classroom={null}
        onClose={onClose}
        onConfirmUnlink={onConfirmUnlink}
      />,
    );
    expect(screen.getByText(/Switch Elena from their school classroom/i)).toBeInTheDocument();
  });
});
