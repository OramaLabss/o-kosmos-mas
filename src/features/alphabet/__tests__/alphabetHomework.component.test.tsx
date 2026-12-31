// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayGreekAudio = vi.hoisted(() => vi.fn<(id: string) => void>());
const mockStopGreekAudio = vi.hoisted(() => vi.fn<() => void>());
const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());
const mockTrackChildLearningEvent = vi.hoisted(() =>
  vi.fn<(payload: Record<string, unknown>) => void>(),
);

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: mockPlayGreekAudio,
  stopGreekAudio: mockStopGreekAudio,
  playTactileSfx: mockPlayTactileSfx,
  setAudioMuted: vi.fn<(muted: boolean) => void>(),
}));

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: mockTrackChildLearningEvent,
}));

vi.mock('../../../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import { getGreekLetterById, getTracingSpecForRep } from '../../../core/greekAlphabetCurriculum';
import type { ChildProfile } from '../../../core/types';
import { usePlatformStore } from '../../../store/usePlatformStore';
import { AlphabetHomeworkScreen } from '../AlphabetHomeworkScreen';

class FakePointerEvent extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
    super(type, { bubbles: true, cancelable: true, ...init });
    this.pointerId = init.pointerId ?? 1;
  }
}

function drawAlphaStrokes(canvas: Element, repIndex = 0, size = 300) {
  const alpha = getGreekLetterById('alpha-01');
  if (!alpha) throw new Error('Missing alpha-01 fixture');

  for (const stroke of getTracingSpecForRep(alpha, repIndex).strokes) {
    const start = stroke[0];
    act(() => {
      canvas.dispatchEvent(
        new FakePointerEvent('pointerdown', {
          clientX: start.x * size,
          clientY: start.y * size,
          pointerId: 1,
        }),
      );
      for (let i = 1; i < stroke.length; i++) {
        const prev = stroke[i - 1];
        const curr = stroke[i];
        // Interpolate intermediate points so stroke coverage & curvature match reliably
        for (const t of [0.25, 0.5, 0.75, 1]) {
          canvas.dispatchEvent(
            new FakePointerEvent('pointermove', {
              clientX: (prev.x + (curr.x - prev.x) * t) * size,
              clientY: (prev.y + (curr.y - prev.y) * t) * size,
              pointerId: 1,
            }),
          );
        }
      }
      const end = stroke[stroke.length - 1];
      canvas.dispatchEvent(
        new FakePointerEvent('pointerup', {
          clientX: end.x * size,
          clientY: end.y * size,
          pointerId: 1,
        }),
      );
    });
  }
}

function makeFakeCanvasContext() {
  return {
    setTransform: vi.fn<(...args: number[]) => void>(),
    clearRect: vi.fn<(...args: number[]) => void>(),
    beginPath: vi.fn<() => void>(),
    arc: vi.fn<(...args: number[]) => void>(),
    fill: vi.fn<() => void>(),
    moveTo: vi.fn<(...args: number[]) => void>(),
    lineTo: vi.fn<(...args: number[]) => void>(),
    quadraticCurveTo: vi.fn<(...args: number[]) => void>(),
    stroke: vi.fn<() => void>(),
    lineCap: 'round',
    lineJoin: 'round',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 10,
  };
}

describe('Alphabet Homework end-to-end user journey', () => {
  let audioPlaySpy: ReturnType<typeof vi.fn<() => Promise<void>>>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    audioPlaySpy = vi.fn<() => Promise<void>>(() => Promise.resolve());

    vi.stubGlobal('PointerEvent', FakePointerEvent);
    vi.stubGlobal(
      'Audio',
      class FakeAudio {
        src: string;
        preload = '';
        currentTime = 0;
        play: () => Promise<void>;
        pause: () => void;
        constructor(src = '') {
          this.src = src;
          this.play = audioPlaySpy;
          this.pause = vi.fn<() => void>();
        }
      },
    );
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      makeFakeCanvasContext() as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 300,
      bottom: 300,
      width: 300,
      height: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);

    const child: ChildProfile = {
      id: 'child-alpha',
      parentId: 'parent-1',
      displayName: 'Μαρία',
      avatarId: 'owl',
      ageBand: 'young',
      classroomId: null,
      starBalance: 5,
      completedLevelIds: [],
      levelStars: {},
      unlockedGifts: [],
      unlockedTrophies: [],
      unlockedVillageProps: [],
      masteredWordIds: [],
      practiceWordIds: [],
      miniGameHighScores: {},
      completedStoryIds: [],
      dailyStreak: 1,
      lastActiveDate: null,
      totalXp: 0,
      preferredLanguage: 'bilingual',
      updatedAt: '2026-01-01T00:00:00Z',
    } as ChildProfile;

    usePlatformStore.setState({
      children: [child],
      activeChildId: 'child-alpha',
      classroom: null,
      soundMuted: false,
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('completes Alpha from overview grid through phonics, guided & freehand tracing, word hunt, spot-and-match, and completion card', () => {
    render(
      <MemoryRouter initialEntries={['/kid/alphabet']}>
        <Routes>
          <Route path="/kid/alphabet" element={<AlphabetHomeworkScreen />} />
          <Route path="/kid/alphabet/:letterId" element={<AlphabetHomeworkScreen />} />
        </Routes>
      </MemoryRouter>,
    );

    // Overview grid: Α α unlocked, Β β locked
    expect(screen.getByText(/Family Self-Paced Mode/)).toBeTruthy();
    expect((screen.getByLabelText('Β β Beta locked') as HTMLButtonElement).disabled).toBe(true);

    // Enter Α α homework
    fireEvent.click(screen.getByLabelText('Α α Alpha unlocked'));
    expect(screen.getByLabelText('Stage 1 of 5')).toBeTruthy();
    expect(audioPlaySpy).toHaveBeenCalled();

    // Stage 1: Phonics
    fireEvent.click(screen.getByLabelText('Hear Greek letter Άλφα'));
    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_alepou');
    fireEvent.click(screen.getByRole('button', { name: /Start Tracing/ }));

    // Stage 2: Guided tracing (rep 0 capital Α, reps 1-2 lowercase α)
    expect(screen.getByLabelText('Stage 2 of 5')).toBeTruthy();
    for (let rep = 0; rep < 3; rep++) {
      const guidedCanvas = screen.getByLabelText(
        `Draw Greek letter ${rep === 0 ? 'Α' : 'α'} (guided)`,
      );
      drawAlphaStrokes(guidedCanvas, rep);
      fireEvent.click(screen.getByRole('button', { name: /Check/ }));
      act(() => {
        vi.advanceTimersByTime(950);
      });
    }
    fireEvent.click(screen.getByRole('button', { name: /Draw Freehand!/ }));

    // Stage 3: Freehand tracing (rep 0 capital Α, reps 1-2 lowercase α)
    expect(screen.getByLabelText('Stage 3 of 5')).toBeTruthy();
    for (let rep = 0; rep < 3; rep++) {
      const freehandCanvas = screen.getByLabelText(
        `Draw Greek letter ${rep === 0 ? 'Α' : 'α'} (freehand)`,
      );
      drawAlphaStrokes(freehandCanvas, rep);
      fireEvent.click(screen.getByRole('button', { name: /Check/ }));
      act(() => {
        vi.advanceTimersByTime(950);
      });
    }
    fireEvent.click(screen.getByRole('button', { name: /Find the Words!/ }));

    // Stage 4: Word Hunt — distractor recovery + all 3 targets
    expect(screen.getByLabelText('Stage 4 of 5')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Cat/ }));
    expect(screen.getByText(/Cat doesn't start with Α!/)).toBeTruthy();

    for (const label of [/Fox/, /Horse/, /Star/]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(screen.getByRole('dialog')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: /I said it!/ }));
    }
    act(() => {
      vi.advanceTimersByTime(600);
    });

    // Stage 5: Spot & Match across 3 words (ΓΑΤΑ, ΘΑΛΑΣΣΑ, ΜΑΜΑ)
    expect(screen.getByLabelText('Stage 5 of 5')).toBeTruthy();
    for (const word of ['Cat', 'Sea', 'Mum']) {
      expect(screen.getByText(word)).toBeTruthy();
      const targetButtons = screen.getAllByRole('button', { name: 'α' });
      for (const btn of targetButtons) {
        fireEvent.click(btn);
      }
      act(() => {
        vi.advanceTimersByTime(700);
      });
    }

    // Lowercase twin match
    expect(screen.getByText('Βρες το μικρό γράμμα!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'α' }));

    // Completion card + store stars + analytics event
    expect(screen.getByText(/Μπράβο, Μαρία! Έμαθες το γράμμα Α α!/)).toBeTruthy();
    const updatedChild = usePlatformStore.getState().children.find((c) => c.id === 'child-alpha');
    expect(updatedChild?.completedLevelIds).toContain('alpha-01');
    expect(updatedChild?.starBalance).toBe(8);
    expect(mockTrackChildLearningEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        childId: 'child-alpha',
        eventType: 'island_step',
        targetId: 'alpha-01',
        metadata: { stage: 'alphabet_complete' },
      }),
    );

    // Play Next navigates to Π π (next in Greek phonetic teaching order)
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο: Π π/ }));
    expect(screen.getByLabelText('Stage 1 of 5')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Πι/ })).toBeTruthy();
  });
});
