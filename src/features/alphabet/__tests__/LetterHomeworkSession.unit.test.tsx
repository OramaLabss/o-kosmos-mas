// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';
import type { HomeworkStage } from '../alphabetHelpers';
import type { LetterAudioControls } from '../useLetterAudio';

const mockTrackChildLearningEvent = vi.hoisted(() => vi.fn<(payload: Record<string, unknown>) => void>());
const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());

vi.mock('../../../services/analyticsTracker', () => ({
  trackChildLearningEvent: mockTrackChildLearningEvent,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

vi.mock('../AlphabetTopBar', () => ({
  AlphabetTopBar: ({
    stage,
    onBack,
    onToggleSound,
  }: {
    stage: HomeworkStage;
    onBack: () => void;
    onToggleSound: () => void;
  }) => (
    <div data-testid="top-bar" data-stage={String(stage)}>
      <button type="button" onClick={onBack}>
        TopBack
      </button>
      <button type="button" onClick={onToggleSound}>
        TopMute
      </button>
    </div>
  ),
}));

vi.mock('../LetterPhonicsStep', () => ({
  LetterPhonicsStep: ({ onNext }: { onNext: () => void }) => (
    <div data-testid="stage-phonics">
      <button type="button" onClick={onNext}>
        PhonicsNext
      </button>
    </div>
  ),
}));

vi.mock('../LetterTracingStep', () => ({
  LetterTracingStep: ({
    mode,
    completedReps,
    onRepPassed,
    onNext,
  }: {
    mode: string;
    completedReps: number;
    onRepPassed: () => void;
    onNext: () => void;
  }) => (
    <div data-testid={`stage-trace-${mode}`} data-reps={String(completedReps)}>
      <button type="button" onClick={onRepPassed}>
        PassRep-{mode}
      </button>
      <button type="button" onClick={onNext}>
        Next-{mode}
      </button>
    </div>
  ),
}));

vi.mock('../LetterWordHuntStep', () => ({
  LetterWordHuntStep: ({ onComplete }: { onComplete: () => void }) => (
    <div data-testid="stage-hunt">
      <button type="button" onClick={onComplete}>
        HuntDone
      </button>
    </div>
  ),
}));

vi.mock('../LetterSpotAndMatchStep', () => ({
  LetterSpotAndMatchStep: ({ onComplete }: { onComplete: () => void }) => (
    <div data-testid="stage-spot">
      <button type="button" onClick={onComplete}>
        SpotDone
      </button>
    </div>
  ),
}));

vi.mock('../LetterCompletionCard', () => ({
  LetterCompletionCard: ({
    childName,
    onPlayNext,
    onBackToHub,
  }: {
    childName: string;
    onPlayNext: (id: string) => void;
    onBackToHub: () => void;
  }) => (
    <div data-testid="stage-complete">
      <span>{childName}</span>
      <button type="button" onClick={() => onPlayNext('alpha-02')}>
        PlayNext
      </button>
      <button type="button" onClick={onBackToHub}>
        BackHub
      </button>
    </div>
  ),
}));

import { LetterHomeworkSession } from '../LetterHomeworkSession';

const alpha: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah"',
  audioPath: '/audio/el/letters/alpha-01.mp3',
  guideStrokes: [],
  targetWords: [],
  distractorWords: [],
  spotInWords: [],
};

function makeAudio(): LetterAudioControls {
  return {
    stopLetterAudio: vi.fn<() => void>(),
    stopAllAudio: vi.fn<() => void>(),
    playLetterAudio: vi.fn<(path: string) => void>(),
    playWordAudio: vi.fn<LetterAudioControls['playWordAudio']>(),
  };
}

describe('LetterHomeworkSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('plays letter audio on mount, stops audio on back, and progresses through all 5 stages to completion', () => {
    const audio = makeAudio();
    const onCompleteLevel = vi.fn<(childId: string, levelId: string, stars: number) => void>();
    const onNavigateHub = vi.fn<() => void>();
    const onNavigateLetter = vi.fn<(id: string) => void>();

    render(
      <LetterHomeworkSession
        letter={alpha}
        childId="child-1"
        classroomId="class-1"
        childName="Νίκος"
        starBalance={10}
        soundMuted={false}
        nextDueLetter={null}
        audio={audio}
        onCompleteLevel={onCompleteLevel}
        onToggleSound={vi.fn<() => void>()}
        onNavigateLetter={onNavigateLetter}
        onNavigateHub={onNavigateHub}
      />,
    );

    expect(audio.playLetterAudio).toHaveBeenCalledWith('/audio/el/letters/alpha-01.mp3');
    expect(screen.getByTestId('stage-phonics')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'TopBack' }));
    expect(audio.stopAllAudio).toHaveBeenCalledTimes(1);
    expect(onNavigateHub).toHaveBeenCalledTimes(1);

    // Stage 1 -> 2
    fireEvent.click(screen.getByRole('button', { name: 'PhonicsNext' }));
    expect(screen.getByTestId('stage-trace-guided').getAttribute('data-reps')).toBe('0');
    fireEvent.click(screen.getByRole('button', { name: 'PassRep-guided' }));
    expect(screen.getByTestId('stage-trace-guided').getAttribute('data-reps')).toBe('1');

    // Stage 2 -> 3
    fireEvent.click(screen.getByRole('button', { name: 'Next-guided' }));
    fireEvent.click(screen.getByRole('button', { name: 'PassRep-freehand' }));
    expect(screen.getByTestId('stage-trace-freehand').getAttribute('data-reps')).toBe('1');

    // Stage 3 -> 4 -> 5 -> complete
    fireEvent.click(screen.getByRole('button', { name: 'Next-freehand' }));
    expect(screen.getByTestId('stage-hunt')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'HuntDone' }));
    expect(screen.getByTestId('stage-spot')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'SpotDone' }));
    expect(screen.getByTestId('stage-complete')).toBeTruthy();
    expect(screen.getByText('Νίκος')).toBeTruthy();
    expect(onCompleteLevel).toHaveBeenCalledWith('child-1', 'alpha-01', 3);
    expect(mockTrackChildLearningEvent).toHaveBeenCalledWith({
      childId: 'child-1',
      classroomId: 'class-1',
      eventType: 'island_step',
      targetId: 'alpha-01',
      metadata: { stage: 'alphabet_complete' },
    });
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');

    fireEvent.click(screen.getByRole('button', { name: 'PlayNext' }));
    expect(onNavigateLetter).toHaveBeenCalledWith('alpha-02');
  });

  it('skips onCompleteLevel when childId is undefined while still tracking completion event', () => {
    const audio = makeAudio();
    const onCompleteLevel = vi.fn<(childId: string, levelId: string, stars: number) => void>();

    render(
      <LetterHomeworkSession
        letter={alpha}
        childId={undefined}
        classroomId={undefined}
        childName="Μικρέ Ήρωα"
        starBalance={0}
        soundMuted={true}
        nextDueLetter={null}
        audio={audio}
        onCompleteLevel={onCompleteLevel}
        onToggleSound={vi.fn<() => void>()}
        onNavigateLetter={vi.fn<(id: string) => void>()}
        onNavigateHub={vi.fn<() => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'PhonicsNext' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next-guided' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next-freehand' }));
    fireEvent.click(screen.getByRole('button', { name: 'HuntDone' }));
    fireEvent.click(screen.getByRole('button', { name: 'SpotDone' }));

    expect(onCompleteLevel).not.toHaveBeenCalled();
    expect(mockTrackChildLearningEvent).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('top-bar').getAttribute('data-stage')).toBe('complete');
  });
});
