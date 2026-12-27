// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, StoryChapterNode } from '../../../core/types';

const mockNavigate = vi.fn<(to: string) => void>();
const mockGetInitialNavHidden = vi.fn<() => boolean>();
const mockStopAllPlayback = vi.fn<() => void>();
const mockSelectFable = vi.fn<(fable: AesopFable) => void>();

const NODE: StoryChapterNode = {
  nodeKey: 'intro',
  nodeType: 'intro',
  chapterNumber: 1,
  totalChapters: 7,
  textEl: 'Κείμενο',
  textEn: 'Text',
  audioId: 'story_lion_intro',
};

const FABLE: AesopFable = {
  id: 'lion-and-mouse',
  title: 'Lion & Mouse',
  titleEl: 'Λιοντάρι & Ποντίκι',
  imageSrc: '/fable-cover.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Moral',
  moralEl: 'Δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: [],
  choices: [],
  startNodeKey: 'intro',
  nodes: { intro: NODE },
};

let mockIsMoralNode = false;
let mockActiveNode: StoryChapterNode = NODE;

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('../StoryHeader', () => ({
  StoryHeader: ({
    navHidden,
    onBackHome,
    onGoToWelcome,
    onOpenFableDrawer,
    onSetNavHidden,
  }: {
    navHidden: boolean;
    onBackHome: () => void;
    onGoToWelcome: () => void;
    onOpenFableDrawer: () => void;
    onSetNavHidden: (h: boolean) => void;
  }) => (
    <div data-testid="story-header" data-nav-hidden={String(navHidden)}>
      <button type="button" onClick={onBackHome}>
        Header Back
      </button>
      <button type="button" onClick={onGoToWelcome}>
        Header Welcome
      </button>
      <button type="button" onClick={onOpenFableDrawer}>
        Open Drawer
      </button>
      <button type="button" onClick={() => onSetNavHidden(!navHidden)}>
        Toggle Nav
      </button>
    </div>
  ),
}));

vi.mock('../StoryLibraryView', () => ({
  StoryLibraryDesktopShelf: ({ onSelectFable }: { onSelectFable: (f: AesopFable) => void }) => (
    <div data-testid="desktop-shelf">
      <button type="button" onClick={() => onSelectFable(FABLE)}>
        Shelf Pick
      </button>
    </div>
  ),
  StoryLibraryModal: ({
    open,
    onClose,
    onSelectFable,
  }: {
    open: boolean;
    onClose: () => void;
    onSelectFable: (f: AesopFable) => void;
  }) =>
    open ? (
      <div data-testid="library-modal">
        <button type="button" onClick={() => onSelectFable(FABLE)}>
          Modal Pick
        </button>
        <button type="button" onClick={onClose}>
          Modal Close
        </button>
      </div>
    ) : null,
}));

vi.mock('../StoryPlayerFooter', () => ({
  StoryPlayerFooter: ({
    chapterBadgeText,
    onDimScreen,
  }: {
    chapterBadgeText: string;
    onDimScreen: () => void;
  }) => (
    <div data-testid="player-footer" data-badge={chapterBadgeText}>
      <button type="button" onClick={onDimScreen}>
        Dim Screen
      </button>
    </div>
  ),
  StoryDimOverlay: ({ onBrighten }: { onBrighten: () => void }) => (
    <div data-testid="dim-overlay">
      <button type="button" onClick={onBrighten}>
        Brighten
      </button>
    </div>
  ),
}));

vi.mock('../StoryReaderView', () => ({
  StoryReaderView: ({ chapterBadgeText }: { chapterBadgeText: string }) => (
    <div data-testid="reader-view" data-badge={chapterBadgeText} />
  ),
}));

vi.mock('../StorySkyBackdrop', () => ({
  StorySkyBackdrop: () => <div data-testid="sky-backdrop" />,
}));

vi.mock('../StoryStageMedia', () => ({
  StoryStageMedia: ({ activeImageSrc }: { activeImageSrc: string }) => (
    <div data-testid="stage-media" data-img={activeImageSrc} />
  ),
}));

vi.mock('../storyTimeHelpers', () => ({
  getInitialNavHidden: () => mockGetInitialNavHidden(),
}));

vi.mock('../useStoryPlayback', () => ({
  useStoryPlayback: () => ({
    fables: [FABLE],
    activeChild: undefined,
    activeFable: FABLE,
    activeNode: mockActiveNode,
    activeHotspots: [],
    chapterWords: [] as GreekAudioId[],
    highlightCandidateWordIds: [] as GreekAudioId[],
    discoveredWordsByFable: {},
    discoveredSetForActiveFable: new Set<GreekAudioId>(),
    uniqueFableHotspotWords: [] as GreekAudioId[],
    discoveredHotspotCount: 0,
    completedStoriesInSession: new Set<string>(),
    nodeHistory: [],
    soundMuted: false,
    autoPlay: false,
    isPlaying: false,
    duration: 20,
    displayTime: 0,
    progressPercent: 0,
    sleepTimerOption: 'Off',
    sleepRemainingSeconds: null,
    totalChapters: 7,
    chapterNumber: 1,
    isMoralNode: mockIsMoralNode,
    storyTokens: [],
    wordResolution: { activeWordIndex: -1, spokenThroughIndex: -1, inPromptOrOutro: false },
    activeWordRef: { current: null },
    visibleCallout: null,
    stopAllPlayback: mockStopAllPlayback,
    selectFable: mockSelectFable,
    handleChooseBranch: vi.fn<() => void>(),
    handleNextChapter: vi.fn<() => void>(),
    handlePreviousChapter: vi.fn<() => void>(),
    handleReplayIntro: vi.fn<() => void>(),
    handleNextFable: vi.fn<() => void>(),
    handleHotspotClick: vi.fn<() => void>(),
    handleWordChipActivated: vi.fn<() => void>(),
    handleStoryWordClick: vi.fn<() => void>(),
    handleReadingPromptClick: vi.fn<() => void>(),
    handleReplayCalloutWord: vi.fn<() => void>(),
    handleWordStripCapture: vi.fn<() => void>(),
    handleTogglePlay: vi.fn<() => void>(),
    handleToggleAutoPlay: vi.fn<() => void>(),
    handleSeek: vi.fn<() => void>(),
    handleCycleSleepTimer: vi.fn<() => void>(),
    handleToggleMute: vi.fn<() => void>(),
    dismissWordCallout: vi.fn<() => void>(),
  }),
}));

import { StoryTimeScreen } from '../StoryTimeScreen';

describe('StoryTimeScreen', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    mockStopAllPlayback.mockReset();
    mockSelectFable.mockReset();
    mockGetInitialNavHidden.mockReset().mockReturnValue(false);
    mockIsMoralNode = false;
    mockActiveNode = NODE;
  });

  afterEach(() => {
    cleanup();
  });

  it('coordinates navigation, fable drawer open/pick/close, screen dim overlay, and navHidden footer toggling in family mode', () => {
    render(<StoryTimeScreen />);

    expect(screen.getByTestId('stage-media')).toHaveAttribute('data-img', '/fable-cover.webp');
    expect(screen.getByTestId('player-footer')).toHaveAttribute('data-badge', 'Κεφ. 1/7');

    // Back home stops playback and navigates to /kid/home
    fireEvent.click(screen.getByRole('button', { name: 'Header Back' }));
    expect(mockStopAllPlayback).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/kid/home');

    // Welcome stops playback and navigates to /welcome
    fireEvent.click(screen.getByRole('button', { name: 'Header Welcome' }));
    expect(mockNavigate).toHaveBeenCalledWith('/welcome');

    // Open fable modal -> close modal -> open again -> pick fable closes modal
    fireEvent.click(screen.getByRole('button', { name: 'Open Drawer' }));
    expect(screen.getByTestId('library-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Modal Close' }));
    expect(screen.queryByTestId('library-modal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Drawer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Modal Pick' }));
    expect(mockSelectFable).toHaveBeenCalledWith(FABLE);
    expect(screen.queryByTestId('library-modal')).not.toBeInTheDocument();

    // Screen dim overlay open and brighten
    fireEvent.click(screen.getByRole('button', { name: 'Dim Screen' }));
    expect(screen.getByTestId('dim-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Brighten' }));
    expect(screen.queryByTestId('dim-overlay')).not.toBeInTheDocument();

    // Toggling navHidden hides StoryPlayerFooter
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Nav' }));
    expect(screen.queryByTestId('player-footer')).not.toBeInTheDocument();
  });

  it('uses node imageSrc override, moral chapter badge, and /welcome back target in guestPreview', () => {
    mockIsMoralNode = true;
    mockActiveNode = { ...NODE, imageSrc: '/node-override.webp' };

    render(<StoryTimeScreen guestPreview />);

    expect(screen.getByTestId('stage-media')).toHaveAttribute('data-img', '/node-override.webp');
    expect(screen.getByTestId('reader-view')).toHaveAttribute('data-badge', 'Δίδαγμα 1/7');

    fireEvent.click(screen.getByRole('button', { name: 'Header Back' }));
    expect(mockNavigate).toHaveBeenCalledWith('/welcome');
  });
});
