// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { VocabularyWord } from '../../../core/types';

const mockBuildContentAuditSnapshot = vi.fn<() => ContentAuditSnapshot>();
const mockPlayGreekAudio = vi.fn<(id: GreekAudioId, opts?: { onEnded?: () => void }) => void>();

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return {
    BookOpen: Icon,
    Compass: Icon,
    GraduationCap: Icon,
    Image: Icon,
    Layers: Icon,
    Scale: Icon,
    Search: Icon,
    Sparkles: Icon,
  };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../core/contentAuditCatalog', () => ({
  buildContentAuditSnapshot: () => mockBuildContentAuditSnapshot(),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId, opts?: { onEnded?: () => void }) =>
    mockPlayGreekAudio(id, opts),
}));

vi.mock('../audit/ContentAuditTabPanels', () => ({
  ContentAuditTabPanels: (props: {
    subTab: string;
    searchQuery: string;
    vocabFilter: string;
    brokenImages: Record<string, boolean>;
    activeAudioId: string | null;
    onVocabFilterChange: (f: string) => void;
    onImageError: (url: string) => void;
    onPlayAudio: (id: GreekAudioId) => void;
  }) => (
    <div
      data-testid="audit-tab-panels"
      data-subtab={props.subTab}
      data-search={props.searchQuery}
      data-filter={props.vocabFilter}
      data-audio={props.activeAudioId ?? ''}
      data-broken={Object.keys(props.brokenImages).length}
    >
      <button type="button" onClick={() => props.onVocabFilterChange('missing_image')}>
        Set Missing Filter
      </button>
      <button type="button" onClick={() => props.onImageError('https://cdn.example.com/404.png')}>
        Trigger Image Error
      </button>
      <button type="button" onClick={() => props.onPlayAudio('alpha' as GreekAudioId)}>
        Play Alpha
      </button>
      <button type="button" onClick={() => props.onPlayAudio('beta' as GreekAudioId)}>
        Play Beta
      </button>
    </div>
  ),
}));

import { ContentAuditPanel } from '../ContentAuditPanel';

function makeSnapshot(
  summaryOverrides: Partial<ContentAuditSnapshot['summary']> = {},
): ContentAuditSnapshot {
  return {
    summary: {
      totalVocab: 40,
      vocabWithImages: 30,
      vocabMissingImages: 10,
      vocabSharedImages: 2,
      vocabDbDrift: 1,
      totalErrorFlags: 1,
      totalWarningFlags: 3,
      totalAlphabetLetters: 24,
      totalIslandSteps: 12,
      totalVillageItems: 8,
      totalStories: 4,
      totalMiddleSchoolItems: 15,
      totalGcseItems: 20,
      ...summaryOverrides,
    },
    vocab: [],
    islandQuestSteps: [],
    villageItems: [],
    alphabet: [],
    stories: [],
    middleSchool: { articles: [], sentences: [], dialogues: [] },
    gcse: {
      vocabulary: [],
      verbs: [],
      themes: [],
      difficultyMeta: {} as ContentAuditSnapshot['gcse']['difficultyMeta'],
      verbTenses: [],
      pronouns: [],
      examPacks: {} as ContentAuditSnapshot['gcse']['examPacks'],
    },
    scoringRules: [{ id: 'r1' } as ContentAuditSnapshot['scoringRules'][number]],
  };
}

describe('ContentAuditPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBuildContentAuditSnapshot.mockReturnValue(makeSnapshot());
  });

  afterEach(() => {
    cleanup();
  });

  it('renders KPI strip counts including live DB rows and code fallback states', () => {
    const { rerender } = render(
      <ContentAuditPanel cloudVocabularyWords={[]} cloudFables={[]} />,
    );
    expect(screen.getByText('Code fallback active')).toBeTruthy();
    expect(screen.getByText('30 images • 10 emoji-only')).toBeTruthy();
    expect(screen.getByText('1 errors • 3 warnings')).toBeTruthy();

    rerender(
      <ContentAuditPanel
        cloudVocabularyWords={[{ id: 'w1' } as VocabularyWord]}
        cloudFables={[]}
      />,
    );
    expect(screen.getByText('1 live DB rows loaded')).toBeTruthy();
  });

  it('handles zero-flag and warning-only KPI branches', () => {
    mockBuildContentAuditSnapshot.mockReturnValueOnce(
      makeSnapshot({
        vocabSharedImages: 0,
        vocabDbDrift: 0,
        totalErrorFlags: 0,
        totalWarningFlags: 2,
      }),
    );
    const { unmount } = render(<ContentAuditPanel cloudVocabularyWords={[]} cloudFables={[]} />);
    expect(screen.getByText('0 errors • 2 warnings')).toBeTruthy();
    unmount();

    mockBuildContentAuditSnapshot.mockReturnValueOnce(
      makeSnapshot({
        vocabSharedImages: 0,
        vocabDbDrift: 0,
        totalErrorFlags: 0,
        totalWarningFlags: 0,
      }),
    );
    render(<ContentAuditPanel cloudVocabularyWords={[]} cloudFables={[]} />);
    expect(screen.getByText('0 errors • 0 warnings')).toBeTruthy();
  });

  it('switches sub-tabs, hides search on stories/scoring, and jumps to shared_image filter', () => {
    render(<ContentAuditPanel cloudVocabularyWords={[]} cloudFables={[]} />);

    const searchInput = screen.getByPlaceholderText('Filter Greek, English, ID, image...');
    fireEvent.change(searchInput, { target: { value: '  Gato  ' } });
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-search')).toBe('gato');

    fireEvent.click(screen.getByRole('tab', { name: /Stories & Hotspots/ }));
    expect(screen.queryByPlaceholderText('Filter Greek, English, ID, image...')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Scoring & Rules/ }));
    expect(screen.queryByPlaceholderText('Filter Greek, English, ID, image...')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Filter shared words →' }));
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-subtab')).toBe('vocab');
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-filter')).toBe('shared_image');

    fireEvent.click(screen.getByRole('button', { name: 'Set Missing Filter' }));
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-filter')).toBe('missing_image');
  });

  it('deduplicates broken image URLs and manages active audio playback lifecycle', () => {
    const callbacks: Array<(() => void) | undefined> = [];
    mockPlayGreekAudio.mockImplementation((_id, opts) => {
      callbacks.push(opts?.onEnded);
    });

    render(<ContentAuditPanel cloudVocabularyWords={[]} cloudFables={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Trigger Image Error' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger Image Error' }));
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-broken')).toBe('1');
    expect(screen.getByText(/1 404 imgs/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Play Alpha' }));
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-audio')).toBe('alpha');

    fireEvent.click(screen.getByRole('button', { name: 'Play Beta' }));
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-audio')).toBe('beta');

    // Old audio ending must not clear newer active audio
    act(() => {
      callbacks[0]?.();
    });
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-audio')).toBe('beta');

    // Current audio ending clears active audio
    act(() => {
      callbacks[1]?.();
    });
    expect(screen.getByTestId('audit-tab-panels').getAttribute('data-audio')).toBe('');
  });
});
