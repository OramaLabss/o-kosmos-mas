// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../../core/types';
import { usePlatformStore } from '../../../store/usePlatformStore';
import { useToastStore } from '../../../store/useToastStore';
import { StoryTimeScreen } from '../StoryTimeScreen';

interface PlayGreekAudioOptions {
  volume?: number;
  onTimeUpdate?: (time: number, duration: number) => void;
  onEnded?: () => void;
}

const {
  mockPlayGreekAudio,
  mockPauseGreekAudio,
  mockResumeGreekAudio,
  mockStopGreekAudio,
  mockSeekGreekAudio,
  mockSetGreekAudioVolume,
  mockGetActiveAudioId,
  mockGetGreekAudioPlaybackPosition,
  mockPlayTactileSfx,
  mockTrackChildLearningEvent,
} = vi.hoisted(() => ({
  mockPlayGreekAudio: vi.fn<(id: string, opts?: PlayGreekAudioOptions) => void>(),
  mockPauseGreekAudio: vi.fn<() => void>(),
  mockResumeGreekAudio: vi.fn<() => boolean>(),
  mockStopGreekAudio: vi.fn<() => void>(),
  mockSeekGreekAudio: vi.fn<(fraction: number) => void>(),
  mockSetGreekAudioVolume: vi.fn<(volume: number) => void>(),
  mockGetActiveAudioId: vi.fn<() => string | null>(),
  mockGetGreekAudioPlaybackPosition:
    vi.fn<() => { id: string; currentTime: number; duration: number } | null>(),
  mockPlayTactileSfx: vi.fn<(sfx: string) => void>(),
  mockTrackChildLearningEvent: vi.fn<(payload: Record<string, unknown>) => void>(),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string, opts?: PlayGreekAudioOptions) => mockPlayGreekAudio(id, opts),
  pauseGreekAudio: () => mockPauseGreekAudio(),
  resumeGreekAudio: () => mockResumeGreekAudio(),
  stopGreekAudio: () => mockStopGreekAudio(),
  seekGreekAudio: (fraction: number) => mockSeekGreekAudio(fraction),
  setGreekAudioVolume: (volume: number) => mockSetGreekAudioVolume(volume),
  getActiveAudioId: () => mockGetActiveAudioId(),
  getGreekAudioPlaybackPosition: () => mockGetGreekAudioPlaybackPosition(),
  playTactileSfx: (sfx: string) => mockPlayTactileSfx(sfx),
  setAudioMuted: vi.fn<(muted: boolean) => void>(),
  isAudioMuted: () => false,
}));

vi.mock('../../../services/soundEffects', () => ({
  playPop: () => mockPlayTactileSfx('pop'),
  playSuccess: () => mockPlayTactileSfx('success'),
  playError: () => mockPlayTactileSfx('error'),
  playSparkle: () => mockPlayTactileSfx('sparkle'),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: (payload: Record<string, unknown>) =>
    mockTrackChildLearningEvent(payload),
  trackEvent: vi.fn<(...args: unknown[]) => void>(),
}));

function seedStoryChild(): ChildProfile {
  const child: ChildProfile = {
    id: 'child-story-1',
    displayName: 'Eleni',
    age: 6,
    classroomId: 'class-aegean-1',
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 4,
    laurelPoints: 1,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  };

  usePlatformStore.setState({
    accountRole: 'parent',
    authUser: null,
    children: [child],
    activeChildId: child.id,
    cloudFables: [],
    soundMuted: false,
  });

  return child;
}

describe('Story Time End-to-End User Journey', () => {
  const origInnerWidth = window.innerWidth;
  const origInnerHeight = window.innerHeight;
  let activeAudioId: string | null = null;
  let lastAudioCallbacks: PlayGreekAudioOptions | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    HTMLElement.prototype.scrollIntoView = vi.fn<() => void>();

    activeAudioId = null;
    lastAudioCallbacks = undefined;

    mockPlayGreekAudio.mockReset().mockImplementation((id, opts) => {
      activeAudioId = id;
      lastAudioCallbacks = opts;
    });
    mockPauseGreekAudio.mockReset();
    mockResumeGreekAudio.mockReset().mockReturnValue(true);
    mockStopGreekAudio.mockReset().mockImplementation(() => {
      activeAudioId = null;
    });
    mockSeekGreekAudio.mockReset();
    mockSetGreekAudioVolume.mockReset();
    mockGetActiveAudioId.mockReset().mockImplementation(() => activeAudioId);
    mockGetGreekAudioPlaybackPosition.mockReset().mockImplementation(() =>
      activeAudioId ? { id: activeAudioId, currentTime: 2.5, duration: 24 } : null,
    );
    mockPlayTactileSfx.mockReset();
    mockTrackChildLearningEvent.mockReset();

    usePlatformStore.getState().resetAccountState();
    useToastStore.setState({ toasts: [] });
    seedStoryChild();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: origInnerWidth });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: origInnerHeight });
  });

  it('completes selecting a fable from the library -> listening/reading -> branching choices -> Greek hotspot discovery -> Moral panel +3 stars -> sleep timer fade & expiry', () => {
    render(
      <MemoryRouter initialEntries={['/kid/stories']}>
        <Routes>
          <Route path="/kid/stories" element={<StoryTimeScreen />} />
          <Route path="/kid/home" element={<div data-testid="kid-home">Kid Home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    // 1. Open library modal drawer and select "Το Λιοντάρι και το Ποντίκι" (The Lion & the Mouse)
    expect(screen.getByText('6 Ιστορίες')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Μύθοι \(6\)/ }));

    const pickerDialog = screen.getByRole('dialog');
    fireEvent.click(
      within(pickerDialog).getByRole('button', { name: /Το Λιοντάρι και το Ποντίκι/ }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Ο Ύπνος Κάτω από την Ελιά/)).toBeInTheDocument();

    // 2. Listen & read along through Chapter 1
    fireEvent.click(screen.getByRole('button', { name: 'Play Greek narration' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('story_lion_intro', expect.any(Object));
    act(() => {
      lastAudioCallbacks?.onTimeUpdate?.(3.2, 24);
    });
    expect(screen.getByRole('button', { name: 'Pause Greek narration' })).toBeInTheDocument();

    // Advance to Chapter 2 (first branching choice chapter)
    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    expect(screen.getByText(/Ο Απαλός Στεναγμός τη Νύχτα/)).toBeInTheDocument();
    expect(screen.getByText(/Πώς να βοηθήσει το ποντίκι το λιοντάρι;/)).toBeInTheDocument();

    // 3. Pick branching story choice -> Chapter 3 (branch_a)
    fireEvent.click(screen.getByRole('button', { name: /Κόψε έναν έναν τους κόμπους/ }));
    expect(screen.getByText(/Τα Μικρά Υπομονετικά Δοντάκια/)).toBeInTheDocument();
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('story_lion_choice_a', expect.any(Object));

    // 4. Tap a Greek word hotspot on the illustration ("Ποντίκι")
    expect(
      screen.getByRole('button', { name: /Βρες & διάβασε στην εικόνα: «Ποντίκι»/ }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Ποντίκι (Mouse) — Tap to hear in Greek' }),
    );
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_pontiki', undefined);
    expect(mockTrackChildLearningEvent).toHaveBeenCalledWith({
      childId: 'child-story-1',
      classroomId: 'class-aegean-1',
      eventType: 'story_hotspot',
      targetId: 'word_pontiki',
      metadata: { storyId: 'lion-and-mouse', nodeKey: 'branch_a' },
    });

    const callout = screen.getByRole('status');
    expect(callout).toHaveTextContent('Ποντίκι');
    expect(callout).toHaveTextContent('• Mouse');
    expect(screen.getByText(/Μπράβο! Διάβασες: «Ποντίκι»/)).toBeInTheDocument();

    // Callout auto-dismisses after 4.5s
    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // 5. Continue through Chapter 4 (second choice) -> Chapter 5 -> Chapter 6 -> Chapter 7 (Moral)
    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    expect(screen.getByText(/Ο Τελευταίος Κόμπος/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Περπάτησε στο χωριό/ }));
    expect(screen.getByText(/Βόλτα στο Φεγγαρόλουστο Χωριό/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    expect(screen.getByText(/Ζεστή Καληνύχτα στο Λιβάδι/)).toBeInTheDocument();

    // Penultimate chapter displays "Ηθικό Δίδαγμα / Aesop's Moral" CTA
    fireEvent.click(screen.getByRole('button', { name: /Ηθικό Δίδαγμα/ }));

    // Verify Moral panel, discovered word count, child bedtime message, and +3 star reward
    expect(screen.getByText(/Ηθικό Δίδαγμα • Aesop's Moral/)).toBeInTheDocument();
    expect(
      screen.getByText(/No act of kindness, no matter how small, is ever wasted\./),
    ).toBeInTheDocument();
    expect(screen.getByText('Καληνύχτα, Eleni! • Sweet dreams, Eleni!')).toBeInTheDocument();
    expect(screen.getByText(/★ Διάβασες 1\/5 λέξεις!/)).toBeInTheDocument();
    expect(usePlatformStore.getState().children[0].starBalance).toBe(7);
    expect(screen.getByLabelText('Completed in this session')).toBeInTheDocument();

    // 6. Activate Sleep Timer (Off -> 10m), verify countdown fade-out & auto-pause on expiration
    fireEvent.click(screen.getByRole('button', { name: 'Sleep Timer: Off' }));
    const sleepTimerBtn = screen.getByRole('button', { name: 'Sleep Timer: 10m' });
    expect(sleepTimerBtn).toHaveTextContent('10:00');

    // Advance 595 seconds -> 0:05 left (volume faded to 0.5)
    mockSetGreekAudioVolume.mockClear();
    act(() => {
      vi.advanceTimersByTime(595_000);
    });
    expect(sleepTimerBtn).toHaveTextContent('0:05');
    expect(mockSetGreekAudioVolume).toHaveBeenLastCalledWith(0.5);

    // Advance remaining 5 seconds -> expires, pauses Greek audio, restores volume to 1, resets to Off
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(mockPauseGreekAudio).toHaveBeenCalled();
    expect(mockSetGreekAudioVolume).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('button', { name: 'Sleep Timer: Off' })).toHaveTextContent('Off');
    expect(screen.getByRole('button', { name: 'Play Greek narration' })).toBeInTheDocument();
  });

  it('restricts guest preview to 1 fable and routes Moral Sign-Up CTA to /welcome without cloud telemetry', () => {
    render(
      <MemoryRouter initialEntries={['/preview/stories']}>
        <Routes>
          <Route path="/preview/stories" element={<StoryTimeScreen guestPreview />} />
          <Route path="/welcome" element={<div data-testid="welcome-screen">Welcome</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Free Preview (1/4)')).toBeInTheDocument();
    expect(screen.getByText('Ξεκλείδωσε Όλους τους Μύθους')).toBeInTheDocument();

    // Hotspot tap in guest preview plays audio without emitting child telemetry
    const hotspotButtons = screen.getAllByRole('button', { name: /Tap to hear in Greek/ });
    fireEvent.click(hotspotButtons[0]);
    expect(mockTrackChildLearningEvent).not.toHaveBeenCalled();

    // Navigate through Tortoise & Hare chapters to Moral using accessible choice buttons
    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    fireEvent.click(screen.getByRole('button', { name: /Συνέχισε αργά & σταθερά/ }));

    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    fireEvent.click(screen.getByRole('button', { name: /Μοιράσου νερό στο λιμάνι/ }));

    fireEvent.click(screen.getByRole('button', { name: /Συνέχεια/ }));
    fireEvent.click(screen.getByRole('button', { name: /Ηθικό Δίδαγμα/ }));

    // Guest Moral panel displays Sign Up Free button and leaves family star balance untouched
    expect(usePlatformStore.getState().children[0].starBalance).toBe(4);
    const signUpButtons = screen.getAllByRole('button', { name: /Sign Up Free/ });
    fireEvent.click(signUpButtons[signUpButtons.length - 1]);
    expect(screen.getByTestId('welcome-screen')).toBeInTheDocument();
  });
});
