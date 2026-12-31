// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const submitVoiceCommandMock = vi.fn<(transcript: string) => Promise<boolean>>();
let roomState = {
  isCustomizingRoom: false,
  lastSpokenAction: null as string | null,
  submitVoiceCommand: submitVoiceCommandMock,
};

vi.mock('lucide-react', () => ({
  Anchor: () => <svg />,
  Award: () => <svg />,
  Feather: () => <svg />,
  Landmark: () => <svg />,
  Moon: () => <svg />,
  Sun: () => <svg />,
  Trees: () => <svg />,
}));

vi.mock('../../../store/useRoomStore', () => ({
  useRoomStore: (selector: (s: typeof roomState) => unknown) => selector(roomState),
}));

import {
  GREEK_THEMES,
  GREEK_WEARABLES,
  ROOM_WORD_IDS,
  useVoiceRoomControl,
} from '../kidControlsShared';

interface MockRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: ReturnType<typeof vi.fn<() => void>>;
  stop: ReturnType<typeof vi.fn<() => void>>;
  abort: ReturnType<typeof vi.fn<() => void>>;
}

function installSpeechRecognition(mode: 'standard' | 'webkit' | 'none') {
  const instances: MockRecognition[] = [];
  const win = window as unknown as Record<string, unknown>;
  delete win.SpeechRecognition;
  delete win.webkitSpeechRecognition;

  if (mode === 'none') {
    return instances;
  }

  class FakeSpeechRecognition implements MockRecognition {
    lang = '';
    interimResults = false;
    maxAlternatives = 0;
    continuous = false;
    onresult: MockRecognition['onresult'] = null;
    onerror: MockRecognition['onerror'] = null;
    onend: MockRecognition['onend'] = null;
    start = vi.fn<() => void>();
    stop = vi.fn<() => void>();
    abort = vi.fn<() => void>();
    constructor() {
      instances.push(this);
    }
  }

  if (mode === 'standard') {
    win.SpeechRecognition = FakeSpeechRecognition;
  } else {
    win.webkitSpeechRecognition = FakeSpeechRecognition;
  }
  return instances;
}

describe('kidControlsShared constants', () => {
  it('exports Greek themes, wearables, and room word IDs', () => {
    expect(GREEK_THEMES.map((t) => t.id)).toEqual(['cozy', 'space', 'dino', 'disco']);
    expect(GREEK_WEARABLES.map((w) => w.id)).toEqual([
      'wizard_hat',
      'space_helmet',
      'pirate_hat',
      'dino_hood',
    ]);
    expect(ROOM_WORD_IDS).toContain('word_kanapes');
    expect(ROOM_WORD_IDS).toHaveLength(6);
  });
});

describe('useVoiceRoomControl', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    submitVoiceCommandMock.mockReset();
    submitVoiceCommandMock.mockResolvedValue(true);
    roomState = {
      isCustomizingRoom: false,
      lastSpokenAction: null,
      submitVoiceCommand: submitVoiceCommandMock,
    };
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    installSpeechRecognition('none');
    vi.restoreAllMocks();
  });

  it('shows mic unavailable status when SpeechRecognition is unsupported', () => {
    installSpeechRecognition('none');
    const { result } = renderHook(() => useVoiceRoomControl());

    act(() => {
      result.current.handleMicPointerDown();
    });
    expect(result.current.isListening).toBe(false);
    expect(result.current.statusBubble).toMatch(/Mic unavailable/);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.statusBubble).toBeNull();
  });

  it('does not start listening when isCustomizingRoom is true', () => {
    const instances = installSpeechRecognition('standard');
    roomState = { ...roomState, isCustomizingRoom: true };
    const { result } = renderHook(() => useVoiceRoomControl());

    act(() => {
      result.current.handleMicPointerDown();
    });
    expect(instances).toHaveLength(0);
    expect(result.current.isListening).toBe(false);
  });

  it('starts listening with webkitSpeechRecognition, handles matched transcript, and stops on second press', async () => {
    const instances = installSpeechRecognition('webkit');
    const { result } = renderHook(() => useVoiceRoomControl());

    act(() => {
      result.current.handleMicPointerDown();
    });
    expect(result.current.isListening).toBe(true);
    expect(result.current.statusBubble).toMatch(/Listening/);
    const rec = instances[0]!;
    expect(rec.lang).toBe('en-US');
    expect(rec.start).toHaveBeenCalledTimes(1);

    await act(async () => {
      rec.onresult?.({ results: [{ 0: { transcript: 'make it blue' }, isFinal: true }] });
      await Promise.resolve();
    });
    expect(submitVoiceCommandMock).toHaveBeenCalledWith('make it blue');
    expect(result.current.statusBubble).toMatch(/Μαγικό Χωριό/);

    // Second pointer down stops listening
    act(() => {
      result.current.handleMicPointerDown();
    });
    expect(rec.stop).toHaveBeenCalledTimes(1);

    act(() => {
      rec.onend?.();
    });
    expect(result.current.isListening).toBe(false);
  });

  it('shows try-again bubble when voice command does not match and handles empty results', async () => {
    submitVoiceCommandMock.mockResolvedValue(false);
    const instances = installSpeechRecognition('standard');
    const { result } = renderHook(() => useVoiceRoomControl());

    act(() => {
      result.current.handleMicPointerDown();
    });
    const rec = instances[0]!;

    await act(async () => {
      rec.onresult?.({ results: [] });
      await Promise.resolve();
    });
    expect(submitVoiceCommandMock).toHaveBeenCalledWith('');
    expect(result.current.statusBubble).toMatch(/Try again/);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.statusBubble).toBeNull();
  });

  it('stops listening on pointer up after hold > 350ms, ignores short tap, and tolerates stop/start errors', () => {
    const instances = installSpeechRecognition('standard');
    let now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const { result } = renderHook(() => useVoiceRoomControl());

    act(() => {
      result.current.handleMicPointerDown();
    });
    const rec = instances[0]!;

    now = 1200; // short hold
    act(() => {
      result.current.handleMicPointerUp();
    });
    expect(rec.stop).not.toHaveBeenCalled();

    rec.stop.mockImplementationOnce(() => {
      throw new Error('already stopped');
    });
    now = 1500; // long hold > 350ms
    act(() => {
      result.current.handleMicPointerUp();
    });
    expect(rec.stop).toHaveBeenCalledTimes(1);

    act(() => {
      rec.onerror?.(new Event('error'));
    });
    expect(result.current.isListening).toBe(false);

    // start() throwing is swallowed gracefully
    const win = window as unknown as { SpeechRecognition: new () => MockRecognition };
    const Original = win.SpeechRecognition;
    win.SpeechRecognition = class extends Original {
      constructor() {
        super();
        this.start.mockImplementation(() => {
          throw new Error('denied');
        });
      }
    };
    act(() => {
      result.current.handleMicPointerDown();
    });
    expect(result.current.isListening).toBe(false);
  });

  it('displays lastSpokenAction and auto-dismisses it after 2800ms', () => {
    roomState = { ...roomState, lastSpokenAction: 'Ηλιοβασίλεμα!' };
    const { result } = renderHook(() => useVoiceRoomControl());

    expect(result.current.statusBubble).toBe('Ηλιοβασίλεμα!');

    act(() => {
      vi.advanceTimersByTime(2799);
    });
    expect(result.current.statusBubble).toBe('Ηλιοβασίλεμα!');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.statusBubble).toBeNull();
  });
});
