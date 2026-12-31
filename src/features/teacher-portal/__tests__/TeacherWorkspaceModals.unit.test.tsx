// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary, SchoolSummary } from '../../../core/types';

vi.mock('../../../components/ui/PrintableInviteSheetModal', () => ({
  PrintableInviteSheetModal: ({
    open,
    inviteCode,
    inviteUrl,
    childHintName,
  }: {
    open: boolean;
    inviteCode: string;
    inviteUrl: string;
    childHintName?: string | null;
  }) => (
    <div
      data-testid="qr-modal"
      data-open={String(open)}
      data-code={inviteCode}
      data-url={inviteUrl}
      data-hint={childHintName ?? ''}
    />
  ),
}));

vi.mock('../CreateClassModal', () => ({
  CreateClassModal: ({ open }: { open: boolean }) => (
    <div data-testid="create-modal" data-open={String(open)} />
  ),
}));

vi.mock('../LaurelAwardModal', () => ({
  LaurelAwardModal: ({ student }: { student: ClassroomStudentSummary | null }) => (
    <div data-testid="laurel-modal" data-student={student?.id ?? ''} />
  ),
}));

vi.mock('../QuickStoryModal', () => ({
  QuickStoryModal: ({ open, connectedFamilies }: { open: boolean; connectedFamilies: number }) => (
    <div data-testid="story-modal" data-open={String(open)} data-families={connectedFamilies} />
  ),
}));

import { TeacherWorkspaceModals } from '../TeacherWorkspaceModals';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'teacher',
  accessStatus: 'active',
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-99',
  activeTerm: 1,
  totalStudents: 5,
  connectedFamilies: 4,
  releases: {},
  students: [],
};

describe('TeacherWorkspaceModals', () => {
  afterEach(() => {
    cleanup();
  });

  it('passes fallback class invite values when qrFlyerTarget is null', () => {
    render(
      <TeacherWorkspaceModals
        school={school}
        classroom={classroom}
        shareableClassUrl="https://myth.app/invite/MYT-99"
        showNewClassModal={false}
        awardStudent={null}
        showStoryModal={false}
        qrFlyerTarget={null}
        onCloseNewClassModal={vi.fn<() => void>()}
        onCloseAwardModal={vi.fn<() => void>()}
        onCloseStoryModal={vi.fn<() => void>()}
        onCloseQrFlyer={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('create-modal')).toHaveAttribute('data-open', 'false');
    expect(screen.getByTestId('laurel-modal')).toHaveAttribute('data-student', '');
    expect(screen.getByTestId('story-modal')).toHaveAttribute('data-open', 'false');
    expect(screen.getByTestId('qr-modal')).toHaveAttribute('data-open', 'false');
    expect(screen.getByTestId('qr-modal')).toHaveAttribute('data-code', 'MYT-99');
  });

  it('passes open states and targeted QR flyer metadata when active', () => {
    render(
      <TeacherWorkspaceModals
        school={school}
        classroom={classroom}
        shareableClassUrl="https://myth.app/invite/MYT-99"
        showNewClassModal
        awardStudent={{
          id: 's1',
          displayName: 'Elena',
          wearable: 'laurel_wreath',
          companion: 'athena_owl',
          laurelPoints: 2,
          statusLabel: 'Active',
        }}
        showStoryModal
        qrFlyerTarget={{
          inviteCode: 'INV-7',
          inviteUrl: 'https://myth.app/invite/INV-7',
          childHintName: 'Elena',
        }}
        onCloseNewClassModal={vi.fn<() => void>()}
        onCloseAwardModal={vi.fn<() => void>()}
        onCloseStoryModal={vi.fn<() => void>()}
        onCloseQrFlyer={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('create-modal')).toHaveAttribute('data-open', 'true');
    expect(screen.getByTestId('laurel-modal')).toHaveAttribute('data-student', 's1');
    expect(screen.getByTestId('story-modal')).toHaveAttribute('data-families', '4');
    expect(screen.getByTestId('qr-modal')).toHaveAttribute('data-code', 'INV-7');
    expect(screen.getByTestId('qr-modal')).toHaveAttribute('data-hint', 'Elena');
  });
});
