// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom } from '../../../core/types';
import { ProfileSwitchScreen } from '../ProfileSwitchScreen';

interface MockPlatformState {
  children: ChildProfile[];
  isPlatformAdmin: boolean;
  classroom: Classroom | null;
  selectChild: (id: string) => void;
  unlockParentGate: () => void;
  signOutAndReset: () => Promise<void>;
}

const mockNavigate = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
const mockSelectChild = vi.fn<(id: string) => void>();
const mockUnlockParentGate = vi.fn<() => void>();
const mockSignOutAndReset = vi.fn<() => Promise<void>>();
const mockGetChildHomePath = vi.fn<(child: ChildProfile | null, classroom: Classroom | null) => string>();

let mockState: MockPlatformState;

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: ({ className }: { className?: string }) => (
    <div data-testid="legal-footer" className={className} />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  ParentGateModal: ({
    open,
    title,
    onSuccess,
    onClose,
  }: {
    open: boolean;
    title: string;
    onSuccess: () => void;
    onClose: () => void;
  }) =>
    open ? (
      <div data-testid="parent-gate-modal">
        <span>{title}</span>
        <button type="button" onClick={onSuccess}>
          Gate Success
        </button>
        <button type="button" onClick={onClose}>
          Gate Close
        </button>
      </div>
    ) : null,
}));

vi.mock('../../../core/types', () => ({
  getChildHomePath: (child: ChildProfile | null, classroom: Classroom | null) =>
    mockGetChildHomePath(child, classroom),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: MockPlatformState) => T): T => selector(mockState),
}));

vi.mock('../ChildProfileCard', () => ({
  ChildProfileCard: ({
    child,
    schoolLabel,
    onSelect,
  }: {
    child: ChildProfile;
    schoolLabel: string;
    onSelect: (id: string) => void;
  }) => (
    <div>
      <button
        type="button"
        data-testid={`child-card-${child.id}`}
        data-school-label={schoolLabel}
        onClick={() => onSelect(child.id)}
      >
        {child.displayName}
      </button>
      <button
        type="button"
        data-testid={`missing-select-${child.id}`}
        onClick={() => onSelect('missing-id')}
      >
        Missing
      </button>
    </div>
  ),
  AddChildProfileCard: ({ onClick }: { onClick: () => void }) => (
    <button type="button" data-testid="add-child-card" onClick={onClick}>
      Add Child
    </button>
  ),
}));

vi.mock('../FirstExplorerSetupCard', () => ({
  FirstExplorerSetupCard: () => <div data-testid="first-explorer-setup" />,
}));

vi.mock('../ProfileSwitchBackdrop', () => ({
  ProfileSwitchBackdrop: () => <div data-testid="backdrop" />,
}));

vi.mock('../ProfileSwitchFooter', () => ({
  ProfileSwitchFooter: ({ onParentCornerClick }: { onParentCornerClick: () => void }) => (
    <button type="button" data-testid="parent-corner-btn" onClick={onParentCornerClick}>
      Parent Corner
    </button>
  ),
}));

vi.mock('../ProfileSwitchHeader', () => ({
  ProfileSwitchHeader: ({
    hasChildren,
    isPlatformAdmin,
    linkedSchool,
    signingOut,
    onAdminClick,
    onSignOut,
  }: {
    hasChildren: boolean;
    isPlatformAdmin: boolean;
    linkedSchool: Classroom | null;
    signingOut: boolean;
    onAdminClick: () => void;
    onSignOut: () => void;
  }) => (
    <div
      data-testid="header"
      data-has-children={String(hasChildren)}
      data-admin={String(isPlatformAdmin)}
      data-linked-school={linkedSchool?.schoolName ?? 'none'}
      data-signing-out={String(signingOut)}
    >
      <button type="button" data-testid="admin-btn" onClick={onAdminClick}>
        Admin
      </button>
      <button type="button" data-testid="signout-btn" onClick={onSignOut}>
        Sign Out
      </button>
    </div>
  ),
}));

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'c1',
    displayName: 'Elena',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 0,
    laurelPoints: 0,
    dailyMinutesToday: 0,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

function makeClassroom(overrides: Partial<Classroom> = {}): Classroom {
  return {
    id: 'cls-1',
    schoolName: 'Aegean School',
    className: 'Athena 1',
    teacherDisplayName: 'Ms Maria',
    classCode: 'MYT-1',
    activeTerm: 1,
    releases: {},
    ...overrides,
  };
}

describe('ProfileSwitchScreen', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockSelectChild.mockReset();
    mockUnlockParentGate.mockReset();
    mockSignOutAndReset.mockReset();
    mockGetChildHomePath.mockReset();
    mockGetChildHomePath.mockReturnValue('/kid/home');
    mockSignOutAndReset.mockResolvedValue(undefined);

    mockState = {
      children: [],
      isPlatformAdmin: false,
      classroom: null,
      selectChild: mockSelectChild,
      unlockParentGate: mockUnlockParentGate,
      signOutAndReset: mockSignOutAndReset,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('renders first explorer setup card when no children exist and handles admin/parent gate', () => {
    mockState.isPlatformAdmin = true;
    render(<ProfileSwitchScreen />);

    expect(screen.getByTestId('backdrop')).toBeInTheDocument();
    expect(screen.getByTestId('first-explorer-setup')).toBeInTheDocument();
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
    expect(screen.getByTestId('header')).toHaveAttribute('data-has-children', 'false');
    expect(screen.getByTestId('header')).toHaveAttribute('data-admin', 'true');
    expect(screen.getByTestId('header')).toHaveAttribute('data-linked-school', 'none');

    fireEvent.click(screen.getByTestId('admin-btn'));
    expect(mockNavigate).toHaveBeenCalledWith('/admin');

    fireEvent.click(screen.getByTestId('parent-corner-btn'));
    expect(screen.getByText('Parent Corner Gate')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Gate Success' }));
    expect(mockUnlockParentGate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/parent');
    expect(screen.queryByTestId('parent-gate-modal')).not.toBeInTheDocument();
  });

  it('renders child cards with school label, navigates on child selection, and routes add-child gate', () => {
    const schoolChild = makeChild({ id: 'c-school', displayName: 'Nikos', classroomId: 'cls-1' });
    const cls = makeClassroom();
    mockState.children = [schoolChild];
    mockState.classroom = cls;
    mockGetChildHomePath.mockReturnValue('/kid/middle-school');

    render(<ProfileSwitchScreen />);

    expect(screen.getByTestId('header')).toHaveAttribute('data-has-children', 'true');
    expect(screen.getByTestId('header')).toHaveAttribute('data-linked-school', 'Aegean School');
    const card = screen.getByTestId('child-card-c-school');
    expect(card).toHaveAttribute('data-school-label', 'Athena 1');

    fireEvent.click(card);
    expect(mockSelectChild).toHaveBeenCalledWith('c-school');
    expect(mockGetChildHomePath).toHaveBeenCalledWith(schoolChild, cls);
    expect(mockNavigate).toHaveBeenCalledWith('/kid/middle-school');

    fireEvent.click(screen.getByTestId('missing-select-c-school'));
    expect(mockGetChildHomePath).toHaveBeenCalledWith(null, cls);

    fireEvent.click(screen.getByTestId('add-child-card'));
    expect(screen.getByText('Add Child • Parent Gate')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Gate Close' }));
    expect(screen.queryByTestId('parent-gate-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('add-child-card'));
    fireEvent.click(screen.getByRole('button', { name: 'Gate Success' }));
    expect(mockNavigate).toHaveBeenCalledWith('/parent?tab=children');
  });

  it('uses fallback school labels when classroom or className is missing and guards sign-out', async () => {
    let resolveSignOut!: () => void;
    mockSignOutAndReset.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveSignOut = resolve;
        }),
    );
    mockState.children = [makeChild({ id: 'c1' })];
    mockState.classroom = makeClassroom({ className: undefined as unknown as string, schoolName: 'Solo School' });

    render(<ProfileSwitchScreen />);
    expect(screen.getByTestId('child-card-c1')).toHaveAttribute('data-school-label', 'Solo School');
    expect(screen.getByTestId('header')).toHaveAttribute('data-linked-school', 'none');

    fireEvent.click(screen.getByTestId('signout-btn'));
    expect(screen.getByTestId('header')).toHaveAttribute('data-signing-out', 'true');
    fireEvent.click(screen.getByTestId('signout-btn'));
    expect(mockSignOutAndReset).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSignOut();
    });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/welcome', { replace: true });
    });
    expect(screen.getByTestId('header')).toHaveAttribute('data-signing-out', 'false');
  });
});
