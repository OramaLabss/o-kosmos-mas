// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IslandQuestDef } from '../../../core/islandQuests';
import type { ChildProfile, CurriculumLevel } from '../../../core/types';

const mockStopGreekAudio = vi.fn<() => void>();

vi.mock('lucide-react', () => ({
  Gamepad2: () => <svg data-testid="gamepad-icon" aria-hidden="true" />,
  Gift: () => <svg data-testid="gift-icon" aria-hidden="true" />,
  Sparkles: () => <svg data-testid="sparkles-icon" aria-hidden="true" />,
  Star: ({ className }: { className?: string }) => (
    <svg data-testid="star-icon" className={className} aria-hidden="true" />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span>
      {el} | {en}
    </span>
  ),
  MythButton: ({
    children,
    icon,
    onClick,
  }: {
    children: ReactNode;
    icon?: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  stopGreekAudio: () => mockStopGreekAudio(),
}));

import { QuestCompletionView } from '../QuestCompletionView';

const MOCK_CHILD: ChildProfile = {
  id: 'child-1',
  displayName: 'Sophia',
  age: 7,
  classroomId: null,
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 2,
  dailyMinutesToday: 0,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

const MOCK_LEVEL: CurriculumLevel = {
  id: 'level-1',
  levelIndex: 1,
  termNumber: 1,
  islandName: 'Harbor',
  islandNameEl: 'Λιμάνι',
  title: 'Greetings',
  titleEl: 'Χαιρετισμοί',
  skillTopic: 'Hello',
  rewardGiftLabel: 'Olive Branch',
  rewardGiftLabelEl: 'Κλαδί Ελιάς',
};

const MOCK_QUEST: IslandQuestDef = {
  levelId: 'level-1',
  themeKey: 'greetings',
  emoji: '👋',
  wordIds: [],
  recommendedMiniGame: 'listen_match',
  steps: [],
};

describe('QuestCompletionView', () => {
  beforeEach(() => {
    mockStopGreekAudio.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders earned stars, reward gift banner, and triggers navigation actions', () => {
    const onPracticeMiniGames = vi.fn<(url: string) => void>();
    const onOpenVillage = vi.fn<() => void>();
    const onStayOnMap = vi.fn<() => void>();

    render(
      <QuestCompletionView
        challengeLevel={MOCK_LEVEL}
        activeQuest={MOCK_QUEST}
        activeChild={MOCK_CHILD}
        earnedStars={2}
        onPracticeMiniGames={onPracticeMiniGames}
        onOpenVillage={onOpenVillage}
        onStayOnMap={onStayOnMap}
      />,
    );

    expect(screen.getAllByTestId('star-icon')).toHaveLength(3);
    expect(screen.getByText('+2 ★ Κέρδισες! • Earned!')).toBeInTheDocument();
    expect(screen.getByText('Μπράβο, Sophia!')).toBeInTheDocument();
    expect(screen.getByText('Δώρο Χωριού: Κλαδί Ελιάς!')).toBeInTheDocument();
    expect(screen.getByText('Village Gift Unlocked: Olive Branch')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Εξάσκηση στα Παιχνίδια/i }));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(1);
    expect(onPracticeMiniGames).toHaveBeenCalledWith(
      '/kid/games?theme=greetings&game=listen_match',
    );

    fireEvent.click(screen.getByRole('button', { name: /Άνοιξε το Χωριό/i }));
    expect(mockStopGreekAudio).toHaveBeenCalledTimes(2);
    expect(onOpenVillage).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Μείνε στον Χάρτη/i }));
    expect(onStayOnMap).toHaveBeenCalledTimes(1);
  });

  it('falls back to English gift label and omits gift banner when rewardGiftLabel is absent', () => {
    const { rerender } = render(
      <QuestCompletionView
        challengeLevel={{ ...MOCK_LEVEL, rewardGiftLabelEl: undefined }}
        activeQuest={MOCK_QUEST}
        activeChild={MOCK_CHILD}
        earnedStars={3}
        onPracticeMiniGames={vi.fn<(url: string) => void>()}
        onOpenVillage={vi.fn<() => void>()}
        onStayOnMap={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('Δώρο Χωριού: Olive Branch!')).toBeInTheDocument();

    rerender(
      <QuestCompletionView
        challengeLevel={{ ...MOCK_LEVEL, rewardGiftLabel: undefined, rewardGiftLabelEl: undefined }}
        activeQuest={MOCK_QUEST}
        activeChild={MOCK_CHILD}
        earnedStars={1}
        onPracticeMiniGames={vi.fn<(url: string) => void>()}
        onOpenVillage={vi.fn<() => void>()}
        onStayOnMap={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByText(/Village Gift Unlocked/i)).not.toBeInTheDocument();
  });
});
