// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile } from '../../../core/types';
import { AddChildProfileCard, ChildProfileCard } from '../ChildProfileCard';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();

vi.mock('lucide-react', () => ({
  Plus: ({ className }: { className?: string }) => (
    <svg data-testid="plus-icon" className={className} aria-hidden="true" />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span data-testid="bilingual-label">
      <span>{el}</span>
      <span>{en}</span>
    </span>
  ),
  MythBadge: ({ tone, children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge" data-tone={tone}>
      {children}
    </span>
  ),
  getCompanionLabel: (companion: string) => `EN:${companion}`,
  getCompanionLabelEl: (companion: string) => `EL:${companion}`,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => mockPlayGreekAudio(id),
}));

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Sophia',
    age: 7,
    classroomId: null,
    wearable: 'sun_crown',
    companion: 'aegean_dolphin',
    starBalance: 10,
    laurelPoints: 2,
    dailyMinutesToday: 0,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

describe('ChildProfileCard', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders family-mode child card with olive badge and companion fallback portrait', () => {
    const onSelect = vi.fn<(id: string) => void>();
    render(
      <ChildProfileCard
        child={makeChild({ wearable: 'sun_crown', companion: 'aegean_dolphin' })}
        schoolLabel="Alpha Class"
        onSelect={onSelect}
      />,
    );

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', '/images/mythiko/dolphin.png');
    expect(img).toHaveAttribute('alt', 'Sophia (EL:aegean_dolphin • EN:aegean_dolphin)');
    expect(img).toHaveAttribute('draggable', 'false');

    const badge = screen.getByTestId('myth-badge');
    expect(badge).toHaveAttribute('data-tone', 'olive');
    expect(badge).toHaveTextContent('Οικογένεια • Family');

    fireEvent.click(screen.getByRole('button', { name: 'Select Sophia' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_kalos_irthes');
    expect(onSelect).toHaveBeenCalledWith('child-1');
  });

  it('renders school-linked child card with cobalt badge and school label', () => {
    const onSelect = vi.fn<(id: string) => void>();
    render(
      <ChildProfileCard
        child={makeChild({
          id: 'child-school',
          displayName: 'Dimitris',
          classroomId: 'cls-1',
          wearable: 'aegean_cap',
          companion: 'baby_pegasus',
        })}
        schoolLabel="Athena Year 2"
        onSelect={onSelect}
      />,
    );

    const badge = screen.getByTestId('myth-badge');
    expect(badge).toHaveAttribute('data-tone', 'cobalt');
    expect(badge).toHaveTextContent('Σχολείο • Athena Year 2');
    expect(screen.getByRole('img')).toHaveAttribute('src', '/images/mythiko/pegasus.png');
  });

  it('selects portrait by English and Greek names and wearable fallbacks', () => {
    const onSelect = vi.fn<(id: string) => void>();
    const cases: { overrides: Partial<ChildProfile>; expectedSrc: string }[] = [
      { overrides: { displayName: 'Elena' }, expectedSrc: '/images/mythiko/elena.png' },
      { overrides: { displayName: 'Ελένη Μ.' }, expectedSrc: '/images/mythiko/elena.png' },
      { overrides: { displayName: 'Nikos' }, expectedSrc: '/images/mythiko/nikos.png' },
      { overrides: { displayName: 'Νίκος Κ.' }, expectedSrc: '/images/mythiko/nikos.png' },
      {
        overrides: { displayName: 'Maria', wearable: 'laurel_wreath', companion: 'athena_owl' },
        expectedSrc: '/images/mythiko/elena.png',
      },
      {
        overrides: { displayName: 'Petros', wearable: 'hermes_cap', companion: 'athena_owl' },
        expectedSrc: '/images/mythiko/nikos.png',
      },
      {
        overrides: { displayName: 'Zoe', wearable: 'aegean_cap', companion: 'athena_owl' },
        expectedSrc: '/images/mythiko/owl.png',
      },
      {
        overrides: { displayName: 'Leo', wearable: 'sun_crown', companion: 'golden_griffin' },
        expectedSrc: '/images/mythiko/owl.png',
      },
    ];

    for (const { overrides, expectedSrc } of cases) {
      const { unmount } = render(
        <ChildProfileCard child={makeChild(overrides)} schoolLabel="Class" onSelect={onSelect} />,
      );
      expect(screen.getByRole('img')).toHaveAttribute('src', expectedSrc);
      unmount();
    }
  });
});

describe('AddChildProfileCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders bilingual add label and invokes onClick', () => {
    const onClick = vi.fn<() => void>();
    render(<AddChildProfileCard onClick={onClick} />);

    expect(screen.getByTestId('plus-icon')).toBeInTheDocument();
    expect(screen.getByText('+ Νέο Παιδί')).toBeInTheDocument();
    expect(screen.getByText('Add Another Child')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Νέο Παιδί (Add Another Child)' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
