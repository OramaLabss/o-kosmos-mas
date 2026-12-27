// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { RoomSyncStatus } from '../../../store/useRoomStore';
import type { HatType, RoomState, ThemeId } from '../../../types/room';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();
const playTactileSfxMock = vi.fn<(kind: 'tap' | 'pop' | 'lock') => void>();
const applyThemeMock = vi.fn<(theme: ThemeId) => void>();
const equipHatMock = vi.fn<(hat: HatType | null) => void>();
const toggleRoomSoundMock = vi.fn<() => void>();
const togglePlatformSoundMock = vi.fn<() => void>();
const resetCameraViewMock = vi.fn<() => void>();
const undoMock = vi.fn<() => void>();
const handleMicPointerDownMock = vi.fn<() => void>();
const handleMicPointerUpMock = vi.fn<() => void>();

const voiceControlState = {
  isListening: false,
  statusBubble: null as string | null,
  handleMicPointerDown: handleMicPointerDownMock,
  handleMicPointerUp: handleMicPointerUpMock,
};

const platformStoreState = {
  soundMuted: false,
  toggleSoundMuted: togglePlatformSoundMock,
};

const roomStoreState = {
  currentState: {
    theme: 'cozy' as ThemeId,
    character: { hat: null as HatType | null },
  },
  previousState: null as RoomState | null,
  isCustomizingRoom: false,
  authUserId: null as string | null,
  syncStatus: 'local' as RoomSyncStatus,
  soundMuted: false,
  applyTheme: applyThemeMock,
  equipHat: equipHatMock,
  toggleSoundMuted: toggleRoomSoundMock,
  resetCameraView: resetCameraViewMock,
  undo: undoMock,
};

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  Cloud: () => <span data-testid="icon-cloud" />,
  Compass: () => <span data-testid="icon-compass" />,
  Mic: () => <span data-testid="icon-mic" />,
  RefreshCw: () => <span data-testid="icon-refresh" />,
  Settings: () => <span data-testid="icon-settings" />,
  Undo2: () => <span data-testid="icon-undo" />,
  Volume2: () => <span data-testid="icon-vol-on" />,
  VolumeX: () => <span data-testid="icon-vol-off" />,
  X: () => <span data-testid="icon-x" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythModal: ({
    open,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    ariaLabelledBy?: string;
    maxWidthClass?: string;
    panelClassName?: string;
    children: ReactNode;
  }) => (open ? <div role="dialog">{children}</div> : null),
}));

vi.mock('../../../components/ui/ParentAuthModal', () => ({
  ParentAuthModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div data-testid="parent-auth-modal">
        <button type="button" onClick={onClose}>
          close-parent-auth
        </button>
      </div>
    ) : null,
}));

vi.mock('../../../components/ui/kidControlsShared', () => ({
  GREEK_WEARABLES: [
    {
      id: 'crown' as HatType,
      labelEl: 'Στεφάνι',
      audioId: 'wear_crown' as GreekAudioId,
      activeClass: 'myth-btn-gold',
      icon: <span>👑</span>,
    },
    {
      id: 'wizard' as HatType,
      labelEl: 'Καπέλο',
      audioId: 'wear_hat' as GreekAudioId,
      activeClass: 'myth-btn-cobalt',
      icon: <span>🎩</span>,
    },
  ],
  GREEK_THEMES: [
    {
      id: 'cozy' as ThemeId,
      labelEl: 'Αιγαίο',
      audioId: 'theme_aegean' as GreekAudioId,
      btnClass: 'myth-btn-white',
      icon: <span>🏝️</span>,
    },
    {
      id: 'space' as ThemeId,
      labelEl: 'Έναστρος',
      audioId: 'theme_stars' as GreekAudioId,
      btnClass: 'myth-btn-night',
      icon: <span>🌌</span>,
    },
  ],
  useVoiceRoomControl: () => voiceControlState,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
  playTactileSfx: (kind: 'tap' | 'pop' | 'lock') => playTactileSfxMock(kind),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: Object.assign(
    <T,>(selector: (s: typeof platformStoreState) => T): T => selector(platformStoreState),
    { getState: () => platformStoreState },
  ),
}));

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: <T,>(selector: (s: typeof roomStoreState) => T): T => selector(roomStoreState),
}));

import { VillageSettingsModal } from '../VillageSettingsModal';

describe('VillageSettingsModal', () => {
  const onClose = vi.fn<() => void>();

  beforeEach(() => {
    onClose.mockReset();
    playGreekAudioMock.mockReset();
    playTactileSfxMock.mockReset();
    applyThemeMock.mockReset();
    equipHatMock.mockReset();
    toggleRoomSoundMock.mockReset();
    togglePlatformSoundMock.mockReset();
    resetCameraViewMock.mockReset();
    undoMock.mockReset();
    handleMicPointerDownMock.mockReset();
    handleMicPointerUpMock.mockReset();

    voiceControlState.isListening = false;
    voiceControlState.statusBubble = null;
    platformStoreState.soundMuted = false;

    roomStoreState.currentState = { theme: 'cozy', character: { hat: null } };
    roomStoreState.previousState = null;
    roomStoreState.isCustomizingRoom = false;
    roomStoreState.authUserId = null;
    roomStoreState.syncStatus = 'local';
    roomStoreState.soundMuted = false;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('equips and unequips wearables, switches themes, and closes via header X button', () => {
    const { rerender } = render(<VillageSettingsModal open={true} onClose={onClose} />);

    const crownBtn = screen.getByRole('button', { name: /Στεφάνι/i });
    expect(crownBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(crownBtn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('wear_crown');
    expect(equipHatMock).toHaveBeenCalledWith('crown');

    // When already equipped, clicking unequips (null)
    roomStoreState.currentState = { theme: 'cozy', character: { hat: 'crown' } };
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);
    expect(crownBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(crownBtn);
    expect(equipHatMock).toHaveBeenLastCalledWith(null);

    // Switch theme
    const spaceBtn = screen.getByRole('button', { name: /Έναστρος/i });
    expect(spaceBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(spaceBtn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('theme_stars');
    expect(applyThemeMock).toHaveBeenCalledWith('space');

    // Header close button
    fireEvent.click(screen.getByRole('button', { name: 'Close village settings' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders voice mic hold states, customizing pulse, status bubble, and undo availability', () => {
    const { rerender } = render(<VillageSettingsModal open={true} onClose={onClose} />);

    const micBtn = screen.getByRole('button', { name: /Κράτα πατημένο • Voice/i });
    const undoBtn = screen.getByRole('button', { name: /Αναίρεση • Undo/i });
    expect(micBtn).not.toBeDisabled();
    expect(undoBtn).toBeDisabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    fireEvent.pointerDown(micBtn);
    fireEvent.pointerUp(micBtn);
    expect(handleMicPointerDownMock).toHaveBeenCalledTimes(1);
    expect(handleMicPointerUpMock).toHaveBeenCalledTimes(1);

    // Listening + statusBubble + undo enabled
    voiceControlState.isListening = true;
    voiceControlState.statusBubble = 'Πες ένα θέμα!';
    roomStoreState.previousState = { theme: 'cozy' } as RoomState;
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);

    expect(screen.getByRole('button', { name: /Ακούω\.\.\./i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Πες ένα θέμα!');
    expect(undoBtn).not.toBeDisabled();
    fireEvent.click(undoBtn);
    expect(undoMock).toHaveBeenCalledTimes(1);

    // Customizing overrides statusBubble and disables mic
    roomStoreState.isCustomizingRoom = true;
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);
    expect(screen.getByRole('button', { name: /Ακούω\.\.\./i })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('✨ Προσαρμογή χωριού...');
  });

  it('handles camera reset, synchronized sound mute toggling, and cloud sync modal lifecycle across auth states', () => {
    const { rerender } = render(<VillageSettingsModal open={true} onClose={onClose} />);

    // Reset camera plays pop, resets camera, and closes modal
    fireEvent.click(screen.getByRole('button', { name: /Κάμερα/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(resetCameraViewMock).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    // Sound mute syncs platformStore when out of sync
    fireEvent.click(screen.getByRole('button', { name: 'Mute Sounds' }));
    expect(toggleRoomSoundMock).toHaveBeenCalledTimes(1);
    expect(togglePlatformSoundMock).toHaveBeenCalledTimes(1);

    // When roomStore is muted (true) and platformStore is already unmuted (false), unmuting does NOT toggle platformStore again
    toggleRoomSoundMock.mockClear();
    togglePlatformSoundMock.mockClear();
    roomStoreState.soundMuted = true;
    platformStoreState.soundMuted = false;
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Unmute Sounds' }));
    expect(toggleRoomSoundMock).toHaveBeenCalledTimes(1);
    expect(togglePlatformSoundMock).not.toHaveBeenCalled();

    // Cloud button: authenticated + synced shows check icon
    roomStoreState.authUserId = 'user-1';
    roomStoreState.syncStatus = 'synced';
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);
    expect(screen.getByTestId('icon-check')).toBeInTheDocument();

    // Cloud button: authenticated + syncing shows spinner without check icon
    roomStoreState.syncStatus = 'syncing';
    rerender(<VillageSettingsModal open={true} onClose={onClose} />);
    expect(screen.getByTestId('icon-refresh')).toBeInTheDocument();
    expect(screen.queryByTestId('icon-check')).not.toBeInTheDocument();

    // Clicking Cloud closes settings and opens ParentAuthModal; closing ParentAuthModal dismisses it
    onClose.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Cloud/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('parent-auth-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByText('close-parent-auth'));
    expect(screen.queryByTestId('parent-auth-modal')).not.toBeInTheDocument();
  });
});
