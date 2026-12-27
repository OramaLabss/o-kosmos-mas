// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ChildProfile,
  ClassStoryPost,
  Classroom,
  FamilySettings,
  LaurelPointEvent,
  WeeklyQuest,
} from '../../../core/types';
import type { ChildLearningEventRecord } from '../../../services/analyticsTracker';
import type { AddChildFormFieldsProps } from '../AddChildFormFields';
import type { ParentTab } from '../parentPortalConstants';

type AddResult = { ok: boolean; linkedToClass: boolean; error?: string };
type ToastArg = { message: string; subMessage?: string; tone?: string };

const navigateMock = vi.fn<(to: string, opts?: { replace?: boolean }) => void>();
let currentSearchParams = new URLSearchParams();
const setSearchParamsMock = vi.fn<(next: Record<string, string>) => void>((next) => {
  currentSearchParams = new URLSearchParams(next);
});
const fetchLearningEventsMock = vi.fn<(childIds: string[]) => Promise<ChildLearningEventRecord[]>>();
const buildSummaryMock = vi.fn<
  (records: ChildLearningEventRecord[], childId?: string) => { count: number; childId?: string }
>((records, childId) => ({ count: records.length, childId }));
const showToastMock = vi.fn<(t: ToastArg) => void>();
const selectChildMock = vi.fn<(id: string) => void>();
const addChildMock = vi.fn<(input: Record<string, unknown>) => Promise<AddResult>>();
const unlinkChildMock = vi.fn<(id: string) => void>();
const updateFamilySettingsMock = vi.fn<(p: Partial<FamilySettings>) => void>();
const setParentPinMock = vi.fn<(pin: string, cur?: string) => Promise<{ ok: boolean; error?: string }>>();
const lockParentGateMock = vi.fn<() => void>();
const signOutAndResetMock = vi.fn<() => Promise<void>>();

const storeState = {
  family: {
    parentName: 'Maria',
    dailyLimitEnabled: true,
    dailyLimitMinutes: 30,
    bedtimeModeEnabled: false,
    bedtimeStoryTime: '19:30',
  } as FamilySettings,
  children: [] as ChildProfile[],
  activeChildId: '',
  classroom: null as Classroom | null,
  weeklyQuests: [] as WeeklyQuest[],
  parentPinSet: false as boolean | null,
  pendingInviteCode: null as string | null,
  laurelEvents: [] as LaurelPointEvent[],
  classStoryPosts: [] as ClassStoryPost[],
  selectChild: selectChildMock,
  addChild: addChildMock,
  unlinkChildFromClass: unlinkChildMock,
  updateFamilySettings: updateFamilySettingsMock,
  setParentPin: setParentPinMock,
  lockParentGate: lockParentGateMock,
  signOutAndReset: signOutAndResetMock,
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useSearchParams: () => [currentSearchParams, setSearchParamsMock] as const,
}));

vi.mock('../../../core/wordMasteryInsights', () => ({
  buildWordMasterySummary: (records: ChildLearningEventRecord[], childId?: string) =>
    buildSummaryMock(records, childId),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  fetchChildLearningEvents: (ids: string[]) => fetchLearningEventsMock(ids),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof storeState) => T): T => selector(storeState),
    { getState: () => storeState },
  ),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (t: ToastArg) => showToastMock(t),
}));

vi.mock('../parentPortalConstants', () => ({
  VALID_TABS: ['overview', 'story', 'children', 'school', 'bedtime'],
}));

vi.mock('../ParentNavigation', () => ({
  ParentSidebar: (p: { activeTab: ParentTab; onSelectTab: (t: ParentTab) => void; onSwitchToKidMode: () => void }) => (
    <div data-testid="sidebar" data-tab={p.activeTab}>
      <button type="button" onClick={() => p.onSelectTab('school')}>nav-school</button>
      <button type="button" onClick={() => p.onSelectTab('overview')}>nav-overview</button>
      <button type="button" onClick={p.onSwitchToKidMode}>sidebar-kid-mode</button>
    </div>
  ),
  ParentHeader: (p: { signingOut: boolean; onSignOut: () => void; onOpenAddModal: () => void }) => (
    <div data-testid="header" data-signing-out={String(p.signingOut)}>
      <button type="button" onClick={p.onSignOut}>header-signout</button>
      <button type="button" onClick={p.onOpenAddModal}>header-open-add</button>
    </div>
  ),
  ParentMobileNav: (p: { activeTab: ParentTab }) => <div data-testid="mobile-nav" data-tab={p.activeTab} />,
}));

vi.mock('../ParentTabContent', () => ({
  ParentTabContent: (p: {
    activeTab: ParentTab;
    hasLinkedSchool: boolean;
    loadingWordMastery: boolean;
    activeChildWordMastery: { count: number };
    onPlayAsChild: (id: string) => void;
    onRequestUnlink: (id: string) => void;
    onOpenAddModal: () => void;
  }) => (
    <div
      data-testid="tab-content"
      data-tab={p.activeTab}
      data-linked={String(p.hasLinkedSchool)}
      data-loading-mastery={String(p.loadingWordMastery)}
      data-mastery-count={String(p.activeChildWordMastery.count)}
    >
      <button type="button" onClick={() => p.onPlayAsChild('child-1')}>play-as-child</button>
      <button type="button" onClick={() => p.onRequestUnlink('child-1')}>request-unlink</button>
      <button type="button" onClick={p.onOpenAddModal}>content-open-add</button>
    </div>
  ),
}));

vi.mock('../ParentModals', () => ({
  AddChildModal: (p: { open: boolean; onClose: () => void; addChildForm: Omit<AddChildFormFieldsProps, 'onCancel'> }) => (
    <div data-testid="add-modal" data-open={String(p.open)} data-code={p.addChildForm.childClassCode}>
      <button type="button" onClick={p.onClose}>close-add-modal</button>
      <button type="button" onClick={() => p.addChildForm.setChildName('  Sophia  ')}>set-name</button>
      <button type="button" onClick={() => p.addChildForm.setChildClassCode(' myt-4821 ')}>set-code</button>
      <button type="button" onClick={() => p.addChildForm.setChildClassCode('')}>clear-code</button>
      <form onSubmit={p.addChildForm.onSubmit} data-testid="add-child-form">
        <button type="submit">submit-add</button>
      </form>
    </div>
  ),
  ConfirmUnlinkModal: (p: {
    unlinkTargetChild: ChildProfile | null;
    onClose: () => void;
    onConfirmUnlink: (id: string) => void;
  }) => (
    <div data-testid="unlink-modal" data-target={p.unlinkTargetChild?.id ?? ''}>
      <button type="button" onClick={p.onClose}>close-unlink</button>
      <button type="button" onClick={() => p.unlinkTargetChild && p.onConfirmUnlink(p.unlinkTargetChild.id)}>
        confirm-unlink
      </button>
    </div>
  ),
}));

import { ParentHomeScreen } from '../ParentHomeScreen';

const child1: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 6,
  classroomId: 'class-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 4,
  dailyMinutesToday: 12,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {},
  students: [],
};

describe('ParentHomeScreen', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    currentSearchParams = new URLSearchParams();
    setSearchParamsMock.mockClear();
    fetchLearningEventsMock.mockReset().mockResolvedValue([]);
    buildSummaryMock.mockClear();
    showToastMock.mockReset();
    selectChildMock.mockReset();
    addChildMock.mockReset();
    unlinkChildMock.mockReset();
    updateFamilySettingsMock.mockReset();
    setParentPinMock.mockReset();
    lockParentGateMock.mockReset();
    signOutAndResetMock.mockReset().mockResolvedValue(undefined);
    storeState.children = [];
    storeState.activeChildId = '';
    storeState.classroom = null;
    storeState.pendingInviteCode = null;
    delete document.documentElement.dataset.surface;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('manages surface attribute, URL tab params, kid-mode switch, play-as-child, and sign-out', async () => {
    currentSearchParams = new URLSearchParams({ tab: 'bedtime' });
    const { unmount } = render(<ParentHomeScreen />);

    expect(document.documentElement.dataset.surface).toBe('parent');
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-tab', 'bedtime');
    expect(fetchLearningEventsMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('nav-school'));
    expect(setSearchParamsMock).toHaveBeenCalledWith({ tab: 'school' }, { replace: true });
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-tab', 'school');

    fireEvent.click(screen.getByText('nav-overview'));
    expect(setSearchParamsMock).toHaveBeenCalledWith({}, { replace: true });
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-tab', 'overview');

    fireEvent.click(screen.getByText('sidebar-kid-mode'));
    expect(lockParentGateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith('/profiles');

    fireEvent.click(screen.getByText('play-as-child'));
    expect(selectChildMock).toHaveBeenCalledWith('child-1');
    expect(lockParentGateMock).toHaveBeenCalledTimes(2);
    expect(navigateMock).toHaveBeenCalledWith('/kid/home');

    let finishSignOut: (() => void) | null = null;
    signOutAndResetMock.mockReturnValueOnce(new Promise<void>((r) => { finishSignOut = r; }));
    fireEvent.click(screen.getByText('header-signout'));
    expect(screen.getByTestId('header')).toHaveAttribute('data-signing-out', 'true');
    fireEvent.click(screen.getByText('header-signout'));
    expect(signOutAndResetMock).toHaveBeenCalledTimes(1);
    act(() => finishSignOut?.());
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/welcome', { replace: true }));

    signOutAndResetMock.mockRejectedValueOnce(new Error('Logout failed'));
    fireEvent.click(screen.getByText('header-signout'));
    await waitFor(() =>
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ message: 'Could not sign out', subMessage: 'Logout failed' }),
      ),
    );

    signOutAndResetMock.mockRejectedValueOnce('raw');
    fireEvent.click(screen.getByText('header-signout'));
    await waitFor(() =>
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ subMessage: 'Please try again.' }),
      ),
    );

    unmount();
    expect(document.documentElement.dataset.surface).toBeUndefined();
  });

  it('fetches child learning events, handles rejection/cancellation, and manages unlink confirmation', async () => {
    currentSearchParams = new URLSearchParams({ tab: 'invalid-tab' });
    storeState.children = [child1];
    storeState.activeChildId = 'non-existent-id';
    storeState.classroom = classroom;
    const sampleRecord: ChildLearningEventRecord = {
      id: 'ev-1',
      childId: 'child-1',
      classroomId: 'class-1',
      eventType: 'word_tapped',
      targetId: 'word_gata',
      createdAt: '2026-10-01T10:00:00Z',
    };
    fetchLearningEventsMock.mockResolvedValueOnce([sampleRecord]);

    const { unmount } = render(<ParentHomeScreen />);
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-tab', 'overview');
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-linked', 'true');
    expect(screen.getByTestId('tab-content')).toHaveAttribute('data-loading-mastery', 'true');

    await waitFor(() => {
      expect(fetchLearningEventsMock).toHaveBeenCalledWith(['child-1']);
      expect(screen.getByTestId('tab-content')).toHaveAttribute('data-loading-mastery', 'false');
      expect(screen.getByTestId('tab-content')).toHaveAttribute('data-mastery-count', '1');
    });

    fireEvent.click(screen.getByText('request-unlink'));
    expect(screen.getByTestId('unlink-modal')).toHaveAttribute('data-target', 'child-1');
    fireEvent.click(screen.getByText('close-unlink'));
    expect(screen.getByTestId('unlink-modal')).toHaveAttribute('data-target', '');

    fireEvent.click(screen.getByText('request-unlink'));
    fireEvent.click(screen.getByText('confirm-unlink'));
    expect(unlinkChildMock).toHaveBeenCalledWith('child-1');
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Switched to Family Self-Paced Mode', tone: 'cobalt' }),
    );
    unmount();

    fetchLearningEventsMock.mockRejectedValueOnce(new Error('offline'));
    const r2 = render(<ParentHomeScreen />);
    await waitFor(() => expect(screen.getByTestId('tab-content')).toHaveAttribute('data-loading-mastery', 'false'));
    r2.unmount();

    let lateResolve: ((v: ChildLearningEventRecord[]) => void) | null = null;
    fetchLearningEventsMock.mockReturnValueOnce(new Promise((res) => { lateResolve = res; }));
    render(<ParentHomeScreen />).unmount();
    lateResolve?.([sampleRecord]);

    let lateReject: ((err: Error) => void) | null = null;
    fetchLearningEventsMock.mockReturnValueOnce(new Promise((_res, rej) => { lateReject = rej; }));
    render(<ParentHomeScreen />).unmount();
    lateReject?.(new Error('late'));
  });

  it('handles add-child modal outcomes: errors, linked with/without classroom, unmatched code, self-paced, and rejections', async () => {
    storeState.pendingInviteCode = 'INV-INIT';
    render(<ParentHomeScreen />);

    expect(screen.getByTestId('add-modal')).toHaveAttribute('data-code', 'INV-INIT');
    fireEvent.click(screen.getByText('header-open-add'));
    expect(screen.getByTestId('add-modal')).toHaveAttribute('data-open', 'true');
    fireEvent.click(screen.getByText('close-add-modal'));
    expect(screen.getByTestId('add-modal')).toHaveAttribute('data-open', 'false');
    fireEvent.click(screen.getByText('content-open-add'));
    expect(screen.getByTestId('add-modal')).toHaveAttribute('data-open', 'true');

    const form = screen.getByTestId('add-child-form');
    const submitAndExpect = async (
      result: AddResult,
      expected: Partial<ToastArg>,
      setup?: () => void,
    ) => {
      setup?.();
      addChildMock.mockResolvedValueOnce(result);
      fireEvent.submit(form);
      await waitFor(() => expect(showToastMock).toHaveBeenLastCalledWith(expect.objectContaining(expected)));
    };

    // Duplicate in-flight guard + failure with custom error
    let finishFail: ((v: AddResult) => void) | null = null;
    addChildMock.mockReturnValueOnce(new Promise((res) => { finishFail = res; }));
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(addChildMock).toHaveBeenCalledTimes(1);
    act(() => finishFail?.({ ok: false, linkedToClass: false, error: 'Name required' }));
    await waitFor(() =>
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ message: 'Could not add child', subMessage: 'Name required' }),
      ),
    );

    await submitAndExpect(
      { ok: false, linkedToClass: false },
      { subMessage: 'Please enter your child’s first name.' },
    );

    await submitAndExpect(
      { ok: true, linkedToClass: true },
      { message: 'Child added & linked!', subMessage: 'Sophia joined St. Sophia School (Year 1).' },
      () => {
        fireEvent.click(screen.getByText('set-name'));
        fireEvent.click(screen.getByText('set-code'));
        storeState.classroom = classroom;
      },
    );

    await submitAndExpect(
      { ok: true, linkedToClass: true },
      { subMessage: 'Sophia joined your school classroom.' },
      () => {
        fireEvent.click(screen.getByText('set-name'));
        storeState.classroom = null;
      },
    );

    await submitAndExpect(
      { ok: true, linkedToClass: false, error: 'Code expired' },
      { message: 'Sophia added in Family Self-Paced Mode', subMessage: 'Code expired', tone: 'gold' },
      () => {
        fireEvent.click(screen.getByText('set-name'));
        fireEvent.click(screen.getByText('set-code'));
      },
    );

    await submitAndExpect(
      { ok: true, linkedToClass: false },
      { subMessage: expect.stringContaining('Code "MYT-4821" could not be matched') },
      () => {
        fireEvent.click(screen.getByText('set-name'));
        fireEvent.click(screen.getByText('set-code'));
      },
    );

    await submitAndExpect(
      { ok: true, linkedToClass: false },
      { message: 'Child added!', subMessage: 'Sophia was added in Family Self-Paced Mode.' },
      () => {
        storeState.pendingInviteCode = null;
        fireEvent.click(screen.getByText('set-name'));
        fireEvent.click(screen.getByText('clear-code'));
      },
    );

    addChildMock.mockRejectedValueOnce(new Error('DB write error'));
    fireEvent.submit(form);
    await waitFor(() =>
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ message: 'Could not add child', subMessage: 'DB write error' }),
      ),
    );

    addChildMock.mockRejectedValueOnce('bad');
    fireEvent.submit(form);
    await waitFor(() =>
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ subMessage: 'Please try again.' }),
      ),
    );
  });
});
