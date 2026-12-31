// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom } from '../../../../core/types';

vi.mock('lucide-react', () => ({
  ArrowRightLeft: () => <span data-testid="switch-icon" aria-hidden="true" />,
  Volume2: () => <span data-testid="volume-on-icon" aria-hidden="true" />,
  VolumeX: () => <span data-testid="volume-off-icon" aria-hidden="true" />,
}));

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({
    name,
    wearable,
    companion,
  }: {
    name: string;
    wearable: string;
    companion: string;
  }) => (
    <span data-testid="myth-avatar" data-wearable={wearable} data-companion={companion}>
      {name}
    </span>
  ),
  MythCrest: ({ clickable, primary }: { clickable?: boolean; primary?: string }) => (
    <span data-testid="myth-crest" data-clickable={String(Boolean(clickable))} data-primary={primary} />
  ),
}));

vi.mock('../../../../components/ui/SchoolBrandBadge', () => ({
  SchoolBrandPill: ({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) => (
    <span data-testid="school-brand-pill" data-logo={logoUrl ?? ''}>
      {schoolName}
    </span>
  ),
}));

import { ChildTopBar } from '../ChildTopBar';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Sofia',
    age: 7,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'baby_pegasus',
    starBalance: 42,
    laurelPoints: 5,
    dailyMinutesToday: 12,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

const sampleClassroom: Classroom = {
  id: 'class-1',
  schoolName: 'Aegean Greek School',
  schoolLogoUrl: 'https://example.com/logo.png',
  className: 'Year 1',
  teacherDisplayName: 'Mrs. Maria',
  classCode: 'ABC123',
  activeTerm: 1,
  totalStudents: 15,
  connectedFamilies: 12,
  releases: {},
  students: [],
};

describe('ChildTopBar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders guest child info without school brand pills and handles switch/mute actions', () => {
    const onSwitchProfile = vi.fn<() => void>();
    const onToggleSoundMuted = vi.fn<() => void>();

    render(
      <ChildTopBar
        activeChild={makeChild()}
        classroom={sampleClassroom}
        currentLevel={3}
        soundMuted={false}
        onSwitchProfile={onSwitchProfile}
        onToggleSoundMuted={onToggleSoundMuted}
      />,
    );

    expect(screen.queryAllByTestId('school-brand-pill')).toHaveLength(0);
    expect(screen.getByTestId('myth-avatar').getAttribute('data-companion')).toBe('baby_pegasus');
    expect(screen.getByTestId('myth-crest').getAttribute('data-clickable')).toBe('true');
    expect(
      screen.getByLabelText('Επίπεδο 3, 42 αστέρια (Level 3, 42 stars)'),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Αλλαγή προφίλ από Sofia (Switch explorer)' }),
    );
    expect(onSwitchProfile).toHaveBeenCalledTimes(1);

    const muteBtn = screen.getByRole('button', { name: 'Σίγαση (Mute sound)' });
    expect(muteBtn.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('volume-on-icon')).toBeTruthy();
    fireEvent.click(muteBtn);
    expect(onToggleSoundMuted).toHaveBeenCalledTimes(1);
  });

  it('renders school brand pills for classroom-linked children when classroom is provided', () => {
    render(
      <ChildTopBar
        activeChild={makeChild({ classroomId: 'class-1' })}
        classroom={sampleClassroom}
        currentLevel={2}
        soundMuted
        onSwitchProfile={vi.fn<() => void>()}
        onToggleSoundMuted={vi.fn<() => void>()}
      />,
    );

    const pills = screen.getAllByTestId('school-brand-pill');
    expect(pills).toHaveLength(2);
    expect(pills[0].textContent).toBe('Aegean Greek School');
    expect(pills[0].getAttribute('data-logo')).toBe('https://example.com/logo.png');

    const unmuteBtn = screen.getByRole('button', { name: 'Άνοιγμα ήχου (Unmute sound)' });
    expect(unmuteBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('volume-off-icon')).toBeTruthy();
  });

  it('omits school brand pills when child has classroomId but classroom is null', () => {
    render(
      <ChildTopBar
        activeChild={makeChild({ classroomId: 'class-1' })}
        classroom={null}
        currentLevel={1}
        soundMuted={false}
        onSwitchProfile={vi.fn<() => void>()}
        onToggleSoundMuted={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryAllByTestId('school-brand-pill')).toHaveLength(0);
  });
});
