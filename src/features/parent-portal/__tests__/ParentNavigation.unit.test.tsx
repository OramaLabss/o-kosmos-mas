// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom } from '../../../core/types';
import type { ParentTab } from '../parentPortalConstants';

vi.mock('lucide-react', () => ({
  BookOpen: () => <span data-testid="icon-book" />,
  Home: () => <span data-testid="icon-home" />,
  LogOut: () => <span data-testid="icon-logout" />,
  Moon: () => <span data-testid="icon-moon" />,
  Plus: () => <span data-testid="icon-plus" />,
  School: () => <span data-testid="icon-school" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Users: () => <span data-testid="icon-users" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    disabled,
    onClick,
    'aria-label': ariaLabel,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
    'aria-label'?: string;
  }) => (
    <button type="button" disabled={disabled} aria-label={ariaLabel} onClick={onClick}>
      {children}
    </button>
  ),
  MythCrest: () => <div data-testid="myth-crest" />,
}));

import { ParentHeader, ParentMobileNav, ParentSidebar } from '../ParentNavigation';

const sampleClassroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {},
  students: [],
};

describe('ParentNavigation', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders ParentSidebar tabs, optional story badge, and Kid Mode action', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    const onSwitchToKidMode = vi.fn<() => void>();

    const { rerender } = render(
      <ParentSidebar
        activeTab="overview"
        storyPostCount={0}
        onSelectTab={onSelectTab}
        onSwitchToKidMode={onSwitchToKidMode}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Parent Hub navigation' });
    const overviewBtn = within(nav).getByRole('button', { name: 'Overview' });
    const storyBtn = within(nav).getByRole('button', { name: 'Class Story' });
    expect(overviewBtn).toHaveClass('myth-btn-cobalt');
    expect(storyBtn).toHaveClass('myth-btn-white');
    expect(within(storyBtn).queryByText('0')).not.toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: 'School Sync' }));
    expect(onSelectTab).toHaveBeenCalledWith('school');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to Kid Mode' }));
    expect(onSwitchToKidMode).toHaveBeenCalledTimes(1);

    rerender(
      <ParentSidebar
        activeTab="story"
        storyPostCount={4}
        onSelectTab={onSelectTab}
        onSwitchToKidMode={onSwitchToKidMode}
      />,
    );
    const updatedStoryBtn = within(nav).getByRole('button', { name: /Class Story/i });
    expect(updatedStoryBtn).toHaveClass('myth-btn-cobalt');
    expect(within(updatedStoryBtn).getByText('4')).toBeInTheDocument();
  });

  it('renders ParentHeader greeting, classroom/self-paced subtitles, signingOut state, and action buttons', () => {
    const onSwitchToKidMode = vi.fn<() => void>();
    const onSignOut = vi.fn<() => void>();
    const onOpenAddModal = vi.fn<() => void>();

    const { rerender } = render(
      <ParentHeader
        parentName="Maria"
        classroom={null}
        signingOut={false}
        onSwitchToKidMode={onSwitchToKidMode}
        onSignOut={onSignOut}
        onOpenAddModal={onOpenAddModal}
      />,
    );

    expect(screen.getByText('Good Evening, Maria')).toBeInTheDocument();
    expect(screen.getByText(/bilingual Greek practice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Kid Mode' }));
    expect(onSwitchToKidMode).toHaveBeenCalledTimes(1);

    const addButtons = screen.getAllByRole('button', { name: 'Add Child' });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);
    expect(onOpenAddModal).toHaveBeenCalledTimes(2);

    const signOutButtons = screen.getAllByRole('button', { name: /Sign Out/i });
    fireEvent.click(signOutButtons[0]);
    fireEvent.click(signOutButtons[1]);
    expect(onSignOut).toHaveBeenCalledTimes(2);

    rerender(
      <ParentHeader
        parentName="Maria"
        classroom={sampleClassroom}
        signingOut={true}
        onSwitchToKidMode={onSwitchToKidMode}
        onSignOut={onSignOut}
        onOpenAddModal={onOpenAddModal}
      />,
    );
    expect(screen.getByText(/school updates from Ms\. Eleni/i)).toBeInTheDocument();
    for (const btn of screen.getAllByRole('button', { name: /Sign Out|Signing Out/i })) {
      expect(btn).toBeDisabled();
    }
  });

  it('renders ParentMobileNav tabs, active highlight, and optional story badge', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    const { rerender } = render(
      <ParentMobileNav activeTab="bedtime" storyPostCount={0} onSelectTab={onSelectTab} />,
    );

    const nav = screen.getByRole('navigation', { name: 'Parent Hub mobile navigation' });
    const bedtimeBtn = within(nav).getByRole('button', { name: 'Bedtime' });
    expect(bedtimeBtn).toHaveClass('myth-btn-cobalt');

    fireEvent.click(within(nav).getByRole('button', { name: 'Children' }));
    expect(onSelectTab).toHaveBeenCalledWith('children');

    rerender(<ParentMobileNav activeTab="story" storyPostCount={7} onSelectTab={onSelectTab} />);
    expect(within(nav).getByText('7')).toBeInTheDocument();
  });
});
