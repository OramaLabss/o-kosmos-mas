// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Classroom } from '../../../core/types';
import type { OfflineModeState } from '../../../services/offlinePackService';

const FAMILY_UUID = '11111111-1111-4111-8111-111111111111';
const CHILD_UUID = '22222222-2222-4222-8222-222222222222';
const CLASS_UUID = '33333333-3333-4333-8333-333333333333';

const mockClassroom: Classroom = {
  id: CLASS_UUID,
  schoolName: 'St. Sophia Greek School',
  className: 'Year 1 Owls',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {},
  students: [],
};

const createCloudChildProfileMock = vi.fn<() => Promise<string>>();
const linkCloudChildByClassCodeMock = vi.fn<
  (childId: string, code: string) => Promise<{ ok: boolean; error?: string }>
>();
const updateCloudFamilySettingsMock = vi.fn<() => Promise<void>>();
const hydrateCloudAccountStateMock = vi.fn<() => Promise<unknown>>();
const saveParentPinMock = vi.fn<
  (newPin: string, currentPin?: string) => Promise<{ ok: boolean; error?: string }>
>();
const fetchChildLearningEventsMock = vi.fn<() => Promise<unknown[]>>();
const syncQueuedOfflineProgressMock = vi.fn<() => Promise<{ flushed: number; remaining: number }>>();

let offlineState: OfflineModeState = {
  enabled: false,
  packVersion: null,
  downloadedAt: null,
  assetCount: 0,
  totalBytes: 0,
};

const downloadOfflinePackMock = vi.fn<() => Promise<OfflineModeState>>();
const disableOfflineModeMock = vi.fn<() => Promise<OfflineModeState>>();
const syncOfflinePackIfNeededMock = vi.fn<() => Promise<{ action: string }>>();

vi.mock('../../../services/platformSupabase', () => ({
  isUuid: (v: string) => /^[0-9a-f-]{36}$/i.test(v),
  createCloudChildProfile: () => createCloudChildProfileMock(),
  linkCloudChildByClassCode: (childId: string, code: string) =>
    linkCloudChildByClassCodeMock(childId, code),
  unlinkCloudChildFromClass: vi.fn<() => Promise<void>>(async () => undefined),
  persistCloudLevelCompletion: vi.fn<() => Promise<void>>(async () => undefined),
  persistCloudMiniGameScore: vi.fn<() => Promise<void>>(async () => undefined),
  updateCloudFamilySettings: () => updateCloudFamilySettingsMock(),
  hydrateCloudAccountState: () => hydrateCloudAccountStateMock(),
  deleteCloudFamilyData: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  exportCloudFamilyData: vi.fn<() => Promise<{ ok: boolean; payload: unknown }>>(async () => ({
    ok: true,
    payload: {},
  })),
  signOutAccount: vi.fn<() => Promise<void>>(async () => undefined),
  postCloudClassStory: vi.fn<() => Promise<void>>(async () => undefined),
  recordCloudLaurelAward: vi.fn<() => Promise<void>>(async () => undefined),
  upsertClassLevelRelease: vi.fn<() => Promise<void>>(async () => undefined),
  deleteClassLevelRelease: vi.fn<() => Promise<void>>(async () => undefined),
}));

vi.mock('../../../services/accountServices', () => ({
  saveParentPin: (newPin: string, currentPin?: string) => saveParentPinMock(newPin, currentPin),
  checkParentPin: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  fetchParentPinStatus: vi.fn<() => Promise<{ ok: boolean; pinSet: boolean }>>(async () => ({
    ok: true,
    pinSet: false,
  })),
  fetchActiveWeeklyQuests: vi.fn<() => Promise<unknown[]>>(async () => []),
  createCloudWeeklyQuest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
  deleteCloudWeeklyQuest: vi.fn<() => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

vi.mock('../../../services/offlinePackService', () => ({
  isOfflineStorageSupported: () => true,
  getOfflineModeState: () => offlineState,
  formatOfflineBytes: (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`,
  downloadOfflinePack: () => downloadOfflinePackMock(),
  disableOfflineMode: () => disableOfflineModeMock(),
  syncOfflinePackIfNeeded: () => syncOfflinePackIfNeededMock(),
}));

vi.mock('../../../services/offlineProgressQueue', () => ({
  getPendingOfflineProgressCount: () => 0,
  enqueueOfflineProgress: vi.fn<() => void>(),
  clearOfflineProgressQueue: vi.fn<() => void>(),
}));

vi.mock('../../../services/supabase/familyAndProgressService', () => ({
  syncQueuedOfflineProgress: () => syncQueuedOfflineProgressMock(),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  fetchChildLearningEvents: () => fetchChildLearningEventsMock(),
  trackChildLearningEvent: vi.fn<() => void>(),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: vi.fn<() => void>(),
  setAudioMuted: vi.fn<() => void>(),
}));

import { MythToastContainer } from '../../../components/ui/MythToast';
import { usePlatformStore } from '../../../store/usePlatformStore';
import { useToastStore } from '../../../store/useToastStore';
import { ParentHomeScreen } from '../ParentHomeScreen';

function renderParentPortal() {
  return render(
    <MemoryRouter initialEntries={['/parent']}>
      <MythToastContainer />
      <ParentHomeScreen />
    </MemoryRouter>,
  );
}

describe('Parent Portal full workflow (component journey)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useToastStore.setState({ toasts: [] });
    offlineState = {
      enabled: false,
      packVersion: null,
      downloadedAt: null,
      assetCount: 0,
      totalBytes: 0,
    };

    createCloudChildProfileMock.mockReset().mockResolvedValue(CHILD_UUID);
    linkCloudChildByClassCodeMock.mockReset().mockResolvedValue({ ok: true });
    updateCloudFamilySettingsMock.mockReset().mockResolvedValue(undefined);
    hydrateCloudAccountStateMock.mockReset().mockResolvedValue(null);
    saveParentPinMock.mockReset().mockResolvedValue({ ok: true });
    fetchChildLearningEventsMock.mockReset().mockResolvedValue([]);
    syncQueuedOfflineProgressMock.mockReset().mockResolvedValue({ flushed: 0, remaining: 0 });
    downloadOfflinePackMock.mockReset().mockImplementation(async () => {
      offlineState = {
        enabled: true,
        packVersion: 'v10',
        downloadedAt: '2026-12-27T12:00:00.000Z',
        assetCount: 42,
        totalBytes: 21_000_000,
      };
      return offlineState;
    });
    disableOfflineModeMock.mockReset().mockImplementation(async () => {
      offlineState = {
        enabled: false,
        packVersion: null,
        downloadedAt: null,
        assetCount: 0,
        totalBytes: 0,
      };
      return offlineState;
    });
    syncOfflinePackIfNeededMock.mockReset().mockResolvedValue({ action: 'up_to_date' });

    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });

    usePlatformStore.setState({
      authUser: {
        id: 'parent-user-1',
        email: 'maria@example.com',
        role: 'parent',
        displayName: 'Maria',
      },
      cloudFamilyId: FAMILY_UUID,
      family: {
        parentName: 'Maria',
        dailyLimitEnabled: true,
        dailyLimitMinutes: 30,
        bedtimeModeEnabled: false,
        bedtimeStoryTime: '19:30',
      },
      children: [],
      activeChildId: '',
      classroom: null,
      weeklyQuests: [],
      parentPinSet: false,
      parentGateUnlocked: true,
      pendingInviteCode: null,
      laurelEvents: [],
      classStoryPosts: [],
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('walks through Overview -> Children (add child) -> School Sync (link code) -> Bedtime & Settings (daily limit, PIN, offline mode)', async () => {
    renderParentPortal();

    // 1. Overview tab renders greeting and family summary
    expect(screen.getByRole('heading', { name: /Good Evening, Maria/i })).toBeInTheDocument();
    const sidebar = screen.getByRole('navigation', { name: 'Parent Hub navigation' });

    // 2. Navigate to Children tab & add a new child profile
    fireEvent.click(within(sidebar).getByRole('button', { name: /Children/i }));
    expect(screen.getByText('No child profiles yet')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Child Name/i), { target: { value: 'Nikos' } });
    fireEvent.change(screen.getByLabelText(/Age \(4–12\)/i), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Child Profile/i }));

    await waitFor(() => {
      expect(createCloudChildProfileMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Nikos')).toBeInTheDocument();
      expect(screen.getByText('Child added!')).toBeInTheDocument();
    });

    // 3. Navigate to School Sync tab & link child using teacher class code
    hydrateCloudAccountStateMock.mockImplementationOnce(async () => {
      usePlatformStore.setState({
        classroom: mockClassroom,
        children: usePlatformStore
          .getState()
          .children.map((c) => ({ ...c, classroomId: CLASS_UUID })),
      });
      return null;
    });

    fireEvent.click(within(sidebar).getByRole('button', { name: /School Sync/i }));
    expect(screen.getByText(/School Class Sync & Release Mode/i)).toBeInTheDocument();

    // Empty code validation feedback
    fireEvent.click(screen.getByRole('button', { name: /Link Class/i }));
    expect(screen.getByText('Class or invite code required')).toBeInTheDocument();

    // Valid code links child to classroom
    fireEvent.change(screen.getByLabelText(/Class Code or Invite Code/i), {
      target: { value: 'myt-4821' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Link Class/i }));

    await waitFor(() => {
      expect(linkCloudChildByClassCodeMock).toHaveBeenCalledWith(CHILD_UUID, 'MYT-4821');
      expect(screen.getByText(/Linked: St\. Sophia Greek School/i)).toBeInTheDocument();
    });

    // 4. Navigate to Bedtime & Limits tab
    fireEvent.click(within(sidebar).getByRole('button', { name: /Bedtime & Limits/i }));
    expect(screen.getByText('Daily Screen Limit')).toBeInTheDocument();

    // Update daily limit preset to 45 min
    fireEvent.click(screen.getByRole('button', { name: '45 min' }));
    expect(usePlatformStore.getState().family.dailyLimitMinutes).toBe(45);
    expect(updateCloudFamilySettingsMock).toHaveBeenCalledTimes(1);

    // Mismatched 4-digit Parent Gate PIN rejected client-side
    fireEvent.change(screen.getByLabelText('New 4-Digit PIN'), { target: { value: '1234' } });
    fireEvent.change(screen.getByLabelText('Confirm New 4-Digit PIN'), {
      target: { value: '9999' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Set Parent PIN/i }));
    expect(screen.getByText('PINs do not match')).toBeInTheDocument();
    expect(saveParentPinMock).not.toHaveBeenCalled();

    // Matching 4-digit Parent Gate PIN saves securely
    fireEvent.change(screen.getByLabelText('Confirm New 4-Digit PIN'), {
      target: { value: '1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Set Parent PIN/i }));
    await waitFor(() => {
      expect(saveParentPinMock).toHaveBeenCalledWith('1234', undefined);
      expect(usePlatformStore.getState().parentPinSet).toBe(true);
      expect(screen.getByText('Parent Gate PIN saved!')).toBeInTheDocument();
    });

    // 5. Toggle Offline Play Mode ON then OFF
    expect(screen.getByText('Off (Default)')).toBeInTheDocument();
    const offlineSwitch = screen.getByRole('switch', { name: 'Enable Offline Play Mode' });
    fireEvent.click(offlineSwitch);

    await waitFor(() => {
      expect(downloadOfflinePackMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Ready Offline • 21 MB/i)).toBeInTheDocument();
    });

    fireEvent.click(offlineSwitch);
    await waitFor(() => {
      expect(disableOfflineModeMock).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Off (Default)')).toBeInTheDocument();
    });
  });
});
