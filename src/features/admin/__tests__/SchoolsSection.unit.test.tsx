// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  AdminDashboardData,
  AdminSchoolRecord,
  SchoolOnboardingRequest,
} from '../../../core/types';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../ApproveRequestModal', () => ({
  ApproveRequestModal: (props: {
    request: SchoolOnboardingRequest | null;
    onClose: () => void;
  }) =>
    props.request ? (
      <div data-testid="approve-modal">
        <span>{props.request.schoolName}</span>
        <button type="button" onClick={props.onClose}>
          Close Approve
        </button>
      </div>
    ) : null,
}));

vi.mock('../CreateSchoolModal', () => ({
  CreateSchoolModal: (props: { open: boolean; onClose: () => void }) =>
    props.open ? (
      <div data-testid="create-modal">
        <button type="button" onClick={props.onClose}>
          Close Create
        </button>
      </div>
    ) : null,
}));

vi.mock('../EditSchoolModal', () => ({
  EditSchoolModal: (props: { school: AdminSchoolRecord | null; onClose: () => void }) =>
    props.school ? (
      <div data-testid="edit-modal">
        <span>{props.school.name}</span>
        <button type="button" onClick={props.onClose}>
          Close Edit
        </button>
      </div>
    ) : null,
}));

vi.mock('../OnboardingRequestsTab', () => ({
  OnboardingRequestsTab: (props: {
    requests: readonly SchoolOnboardingRequest[];
    onApproveRequest: (req: SchoolOnboardingRequest) => void;
  }) => (
    <div data-testid="requests-tab">
      {props.requests.map((r) => (
        <button key={r.id} type="button" onClick={() => props.onApproveRequest(r)}>
          Approve {r.schoolName}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('../SchoolsAdminTab', () => ({
  SchoolsAdminTab: (props: {
    schools: readonly AdminSchoolRecord[];
    onEditSchool: (s: AdminSchoolRecord) => void;
  }) => (
    <div data-testid="schools-list">
      {props.schools.map((s) => (
        <button key={s.id} type="button" onClick={() => props.onEditSchool(s)}>
          Edit {s.name}
        </button>
      ))}
    </div>
  ),
}));

import { SchoolsSection } from '../SchoolsSection';

const sampleDashboard: AdminDashboardData = {
  parents: [],
  summary: {
    totalSchools: 2,
    activeSchools: 1,
    trialSchools: 1,
    pausedSchools: 0,
    totalTeachers: 3,
    totalClassrooms: 2,
    totalStudents: 40,
    totalFamilies: 30,
    pendingRequests: 1,
  },
  schools: [
    {
      id: 's1',
      name: 'St. Sophia',
      countryCode: 'GB',
      accessStatus: 'active',
      planTier: 'pilot',
      teacherJoinCode: 'SOPH-1',
      allowedDomains: ['stsophia.org.uk'],
      allowedEmails: [{ id: 'e1', email: 'allow@gmail.com', role: 'teacher' }],
      teachers: [
        {
          userId: 't1',
          displayName: 'Eleni',
          email: 'eleni@stsophia.org.uk',
          role: 'teacher',
          classCount: 1,
          studentCount: 20,
        },
      ],
      teacherCount: 1,
      studentCount: 20,
      classroomCount: 1,
      maxTeachers: null,
      maxStudents: null,
      adminNotes: null,
      logoUrl: null,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 's2',
      name: 'Olympus Trial',
      countryCode: 'GR',
      accessStatus: 'trial',
      planTier: 'starter',
      teacherJoinCode: 'OLYM-2',
      allowedDomains: [],
      allowedEmails: [],
      teachers: [],
      teacherCount: 2,
      studentCount: 20,
      classroomCount: 1,
      maxTeachers: null,
      maxStudents: null,
      adminNotes: null,
      logoUrl: null,
      createdAt: '2026-01-02T00:00:00.000Z',
    },
  ],
  requests: [
    {
      id: 'r1',
      schoolName: 'Athena Prep',
      countryCode: 'CY',
      requesterName: 'Nikos',
      requesterEmail: 'nikos@athena.cy',
      requestedDomain: null,
      estimatedTeachers: null,
      estimatedStudents: null,
      notes: null,
      status: 'pending',
      createdAt: '2026-01-03T00:00:00.000Z',
    },
  ],
};

describe('SchoolsSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('handles null dashboard gracefully without KPI strip', () => {
    render(
      <SchoolsSection
        dashboard={null}
        loading={false}
        showCreateModal={false}
        onCloseCreateModal={vi.fn<() => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.getByText('Schools (0)')).toBeTruthy();
    expect(screen.getByText('Onboarding Requests (0 pending)')).toBeTruthy();
    expect(screen.queryByTestId('create-modal')).toBeNull();
  });

  it('filters schools by status and search query across name, domain, code, teacher, and email', () => {
    render(
      <SchoolsSection
        dashboard={sampleDashboard}
        loading={false}
        showCreateModal
        onCloseCreateModal={vi.fn<() => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );

    expect(screen.getByText('1 active • 1 trial • 0 paused')).toBeTruthy();
    expect(screen.getByTestId('create-modal')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter schools by status'), {
      target: { value: 'trial' },
    });
    expect(screen.getByRole('button', { name: 'Edit Olympus Trial' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Edit St. Sophia' })).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter schools by status'), {
      target: { value: 'all' },
    });
    const search = screen.getByPlaceholderText('Search school, domain, code, email...');
    fireEvent.change(search, { target: { value: 'allow@gmail.com' } });
    expect(screen.getByRole('button', { name: 'Edit St. Sophia' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Edit Olympus Trial' })).toBeNull();

    fireEvent.change(search, { target: { value: 'olym-2' } });
    expect(screen.getByRole('button', { name: 'Edit Olympus Trial' })).toBeTruthy();

    fireEvent.change(search, { target: { value: 'stsophia.org.uk' } });
    expect(screen.getByRole('button', { name: 'Edit St. Sophia' })).toBeTruthy();

    fireEvent.change(search, { target: { value: 'eleni' } });
    expect(screen.getByRole('button', { name: 'Edit St. Sophia' })).toBeTruthy();
  });

  it('switches sub-tabs and opens/closes Edit and Approve modals', () => {
    render(
      <SchoolsSection
        dashboard={sampleDashboard}
        loading={false}
        showCreateModal={false}
        onCloseCreateModal={vi.fn<() => void>()}
        onRefresh={vi.fn<() => Promise<void>>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Edit St. Sophia' }));
    expect(screen.getByTestId('edit-modal')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close Edit' }));
    expect(screen.queryByTestId('edit-modal')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Onboarding Requests (1 pending)' }));
    expect(screen.getByTestId('requests-tab')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve Athena Prep' }));
    expect(screen.getByTestId('approve-modal')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close Approve' }));
    expect(screen.queryByTestId('approve-modal')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Schools (2)' }));
    expect(screen.getByTestId('schools-list')).toBeTruthy();
  });
});
