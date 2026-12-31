// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary, SchoolSummary } from '../../../core/types';
import type { QrFlyerTarget } from '../teacherPortalUtils';

const navigateMock = vi.fn<(to: string) => void>();
const setSearchParamsMock = vi.fn<(params: Record<string, string>, opts?: { replace?: boolean }) => void>();
const selectClassroomMock = vi.fn<(id: string) => Promise<void>>(async () => undefined);
const showToastMock = vi.fn<(payload: unknown) => void>();
const copyTextToClipboardMock = vi.fn<(text: string) => Promise<boolean>>(async () => true);

let mockParamTab: string | null = null;
let mockStoreState = {
  isPlatformAdmin: true,
  classrooms: [] as Classroom[],
  cloudSyncing: false,
  classStoryPosts: [] as unknown[],
  weeklyQuests: [] as unknown[],
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useSearchParams: () => [
    { get: (k: string) => (k === 'tab' ? mockParamTab : null) },
    setSearchParamsMock,
  ],
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolCoBrandBanner: ({ rightSlot }: { rightSlot?: ReactNode }) => <div>{rightSlot}</div>,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: typeof mockStoreState & { selectClassroom: typeof selectClassroomMock }) => unknown,
  ) => selector({ ...mockStoreState, selectClassroom: selectClassroomMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../TeacherSidebar', () => ({
  TeacherSidebar: ({
    activeTab,
    onSelectTab,
    onSelectClassroom,
    onOpenNewClassModal,
  }: {
    activeTab: string;
    onSelectTab: (tab: string) => void;
    onSelectClassroom: (id: string) => void;
    onOpenNewClassModal: () => void;
  }) => (
    <div data-testid="sidebar" data-tab={activeTab}>
      <button type="button" onClick={() => onSelectTab('story')}>
        GoStory
      </button>
      <button type="button" onClick={() => onSelectTab('releases')}>
        GoReleases
      </button>
      <button type="button" onClick={() => onSelectClassroom('cls-2')}>
        SwitchCls
      </button>
      <button type="button" onClick={onOpenNewClassModal}>
        OpenNewClass
      </button>
    </div>
  ),
  TeacherMobileNav: () => <div data-testid="mobile-nav" />,
}));

vi.mock('../TeacherTopHeader', () => ({
  TeacherTopHeader: ({
    onCopyClassCode,
    onOpenNewClassModal,
  }: {
    onCopyClassCode: () => void;
    onOpenNewClassModal: () => void;
  }) => (
    <div>
      <button type="button" onClick={onCopyClassCode}>
        CopyClassCode
      </button>
      <button type="button" onClick={onOpenNewClassModal}>
        HeaderNewClass
      </button>
    </div>
  ),
}));

vi.mock('../TeacherWorkspaceTabs', () => ({
  TeacherWorkspaceTabs: ({
    activeTab,
    onAwardLaurel,
    onOpenStoryModal,
    onOpenQrFlyer,
    onCopyClassCode,
    onCopyClassInviteLink,
  }: {
    activeTab: string;
    onAwardLaurel: (s: ClassroomStudentSummary) => void;
    onOpenStoryModal: () => void;
    onOpenQrFlyer: (t: QrFlyerTarget) => void;
    onCopyClassCode: () => void;
    onCopyClassInviteLink: () => void;
  }) => (
    <div data-testid="workspace-tabs" data-tab={activeTab}>
      <button
        type="button"
        onClick={() =>
          onAwardLaurel({
            id: 's1',
            displayName: 'Elena',
            wearable: 'laurel_wreath',
            companion: 'athena_owl',
            laurelPoints: 1,
            statusLabel: 'Active',
          })
        }
      >
        AwardS1
      </button>
      <button type="button" onClick={onOpenStoryModal}>
        OpenStory
      </button>
      <button
        type="button"
        onClick={() => onOpenQrFlyer({ inviteCode: 'INV-1', inviteUrl: 'https://x/INV-1' })}
      >
        OpenQr
      </button>
      <button type="button" onClick={onCopyClassCode}>
        CopyCodeFromTab
      </button>
      <button type="button" onClick={onCopyClassInviteLink}>
        CopyLinkFromTab
      </button>
    </div>
  ),
}));

vi.mock('../TeacherWorkspaceModals', () => ({
  TeacherWorkspaceModals: ({
    showNewClassModal,
    awardStudent,
    showStoryModal,
    qrFlyerTarget,
    onCloseNewClassModal,
    onCloseAwardModal,
    onCloseStoryModal,
    onCloseQrFlyer,
  }: {
    showNewClassModal: boolean;
    awardStudent: ClassroomStudentSummary | null;
    showStoryModal: boolean;
    qrFlyerTarget: QrFlyerTarget | null;
    onCloseNewClassModal: () => void;
    onCloseAwardModal: () => void;
    onCloseStoryModal: () => void;
    onCloseQrFlyer: () => void;
  }) => (
    <div
      data-testid="modals"
      data-new={String(showNewClassModal)}
      data-award={awardStudent?.id ?? ''}
      data-story={String(showStoryModal)}
      data-qr={qrFlyerTarget?.inviteCode ?? ''}
    >
      <button type="button" onClick={onCloseNewClassModal}>
        CloseNew
      </button>
      <button type="button" onClick={onCloseAwardModal}>
        CloseAward
      </button>
      <button type="button" onClick={onCloseStoryModal}>
        CloseStory
      </button>
      <button type="button" onClick={onCloseQrFlyer}>
        CloseQr
      </button>
    </div>
  ),
}));

vi.mock('../teacherPortalUtils', () => ({
  VALID_TABS: ['releases', 'class', 'quests', 'story', 'codes', 'staff', 'curriculum'],
  buildInviteUrl: (code: string) => `https://myth.app/invite/${code}`,
  copyTextToClipboard: (text: string) => copyTextToClipboardMock(text),
}));

import { TeacherWorkspace } from '../TeacherWorkspace';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'school_admin',
  accessStatus: 'paused',
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-42',
  activeTerm: 1,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {},
  students: [
    {
      id: 's1',
      displayName: 'Elena',
      wearable: 'laurel_wreath',
      companion: 'athena_owl',
      laurelPoints: 1,
      statusLabel: 'Active',
    },
  ],
};

describe('TeacherWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParamTab = null;
    mockStoreState = {
      isPlatformAdmin: true,
      classrooms: [classroom],
      cloudSyncing: false,
      classStoryPosts: [],
      weeklyQuests: [],
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('defaults to releases when tab param is invalid, switches tabs, and navigates admin', () => {
    mockParamTab = 'bogus';
    render(
      <TeacherWorkspace
        school={school}
        classroom={classroom}
        copiedSchoolCode={false}
        signingOut={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenBrandingModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('workspace-tabs')).toHaveAttribute('data-tab', 'releases');
    expect(screen.getByText(/School workspace paused/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Platform Admin' }));
    expect(navigateMock).toHaveBeenCalledWith('/admin');

    fireEvent.click(screen.getByRole('button', { name: 'GoStory' }));
    expect(setSearchParamsMock).toHaveBeenCalledWith({ tab: 'story' }, { replace: true });

    fireEvent.click(screen.getByRole('button', { name: 'GoReleases' }));
    expect(setSearchParamsMock).toHaveBeenLastCalledWith({}, { replace: true });
  });

  it('opens/closes modals, filters stale award student on classroom switch, and handles copy timers', async () => {
    vi.useFakeTimers();
    mockParamTab = 'class';
    const { rerender } = render(
      <TeacherWorkspace
        school={{ ...school, role: 'teacher', accessStatus: 'active' }}
        classroom={classroom}
        copiedSchoolCode={false}
        signingOut={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenBrandingModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('workspace-tabs')).toHaveAttribute('data-tab', 'class');
    expect(screen.queryByText(/School workspace paused/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit School Logo' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'OpenNewClass' }));
    fireEvent.click(screen.getByRole('button', { name: 'AwardS1' }));
    fireEvent.click(screen.getByRole('button', { name: 'OpenStory' }));
    fireEvent.click(screen.getByRole('button', { name: 'OpenQr' }));

    const modals = screen.getByTestId('modals');
    expect(modals).toHaveAttribute('data-new', 'true');
    expect(modals).toHaveAttribute('data-award', 's1');
    expect(modals).toHaveAttribute('data-story', 'true');
    expect(modals).toHaveAttribute('data-qr', 'INV-1');

    // If classroom no longer contains s1, activeAwardStudent clears
    rerender(
      <TeacherWorkspace
        school={{ ...school, role: 'teacher', accessStatus: 'active' }}
        classroom={{ ...classroom, students: [] }}
        copiedSchoolCode={false}
        signingOut={false}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenBrandingModal={vi.fn<() => void>()}
        onSignOut={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByTestId('modals')).toHaveAttribute('data-award', '');

    fireEvent.click(screen.getByRole('button', { name: 'CloseNew' }));
    fireEvent.click(screen.getByRole('button', { name: 'CloseAward' }));
    fireEvent.click(screen.getByRole('button', { name: 'CloseStory' }));
    fireEvent.click(screen.getByRole('button', { name: 'CloseQr' }));
    fireEvent.click(screen.getByRole('button', { name: 'SwitchCls' }));
    expect(selectClassroomMock).toHaveBeenCalledWith('cls-2');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'CopyClassCode' }));
      fireEvent.click(screen.getByRole('button', { name: 'CopyCodeFromTab' }));
      fireEvent.click(screen.getByRole('button', { name: 'CopyLinkFromTab' }));
      fireEvent.click(screen.getByRole('button', { name: 'HeaderNewClass' }));
      fireEvent.click(screen.getByRole('button', { name: 'Share Invite Link' }));
      await Promise.resolve();
    });
    expect(screen.getByTestId('modals')).toHaveAttribute('data-new', 'true');
    expect(copyTextToClipboardMock).toHaveBeenCalledWith('MYT-42');
    expect(copyTextToClipboardMock).toHaveBeenCalledWith('https://myth.app/invite/MYT-42');
    expect(screen.getByRole('button', { name: 'Invite Link Copied!' })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(screen.getByRole('button', { name: 'Share Invite Link' })).toBeInTheDocument();
  });
});
