// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioEntry, GreekAudioId } from '../../../core/greekAudioCatalog';
import type { PlayfulVillageReaction } from '../../../core/villageStarShop';

vi.mock('lucide-react', () => ({
  Volume2: () => <span data-testid="icon-volume" />,
}));

import { VillageFloatingFeedback } from '../VillageFloatingFeedback';

const sampleWordWithPhonetic: GreekAudioEntry = {
  id: 'cat_gata' as GreekAudioId,
  el: 'Η Γάτα',
  en: 'Cat',
  phonetic: 'ee GAH-tah',
  file: '/audio/cat.mp3',
  category: 'animals',
};

const sampleWordWithoutPhonetic: GreekAudioEntry = {
  id: 'sea_thalassa' as GreekAudioId,
  el: 'Η Θάλασσα',
  en: 'Sea',
  phonetic: '',
  file: '/audio/sea.mp3',
  category: 'nature',
};

const sampleReaction: PlayfulVillageReaction = {
  id: 'fountain_splash',
  emoji: '⛲',
  titleEl: 'Δροσερό Νερό!',
  titleEn: 'Cool Splash!',
};

describe('VillageFloatingFeedback', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders nothing when both tappedWordEntry and activePlayfulReaction are null', () => {
    const onReplayWord = vi.fn<(wordId: GreekAudioId) => void>();
    const { container } = render(
      <VillageFloatingFeedback
        tappedWordEntry={null}
        activePlayfulReaction={null}
        onReplayWord={onReplayWord}
      />,
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders bilingual word pill with phonetic guide and replays word audio on button click', () => {
    const onReplayWord = vi.fn<(wordId: GreekAudioId) => void>();
    render(
      <VillageFloatingFeedback
        tappedWordEntry={sampleWordWithPhonetic}
        activePlayfulReaction={null}
        onReplayWord={onReplayWord}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Η Γάτα • Cat');
    expect(screen.getByText('ee GAH-tah')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Άκουσε ξανά: Η Γάτα • Replay Cat/i }));
    expect(onReplayWord).toHaveBeenCalledTimes(1);
    expect(onReplayWord).toHaveBeenCalledWith('cat_gata');
  });

  it('omits empty phonetic guide and renders playful reaction alongside or independently', () => {
    const onReplayWord = vi.fn<(wordId: GreekAudioId) => void>();
    const { rerender } = render(
      <VillageFloatingFeedback
        tappedWordEntry={sampleWordWithoutPhonetic}
        activePlayfulReaction={sampleReaction}
        onReplayWord={onReplayWord}
      />,
    );

    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(2);
    expect(statuses[0]).toHaveTextContent('Η Θάλασσα • Sea');
    expect(screen.queryByText('ee GAH-tah')).not.toBeInTheDocument();
    expect(statuses[1]).toHaveTextContent('⛲');
    expect(statuses[1]).toHaveTextContent('Δροσερό Νερό! • Cool Splash!');

    // Reaction alone when word pill expires
    rerender(
      <VillageFloatingFeedback
        tappedWordEntry={null}
        activePlayfulReaction={sampleReaction}
        onReplayWord={onReplayWord}
      />,
    );
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Δροσερό Νερό! • Cool Splash!');
  });
});
