// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClassStoryPost, Classroom, LaurelPointEvent } from '../../../core/types';
import type { ParentTab } from '../parentPortalConstants';

vi.mock('lucide-react', () => ({
  Award: () => <span data-testid="icon-award" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName }: { schoolName: string }) => (
    <div data-testid="school-logo">{schoolName}</div>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    variant,
    onClick,
  }: {
    children: ReactNode;
    variant?: string;
    onClick?: () => void;
  }) => (
    <button type="button" data-variant={variant} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));

import { ClassStoryTab } from '../ClassStoryTab';

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia Greek School',
  schoolLogoUrl: 'https://example.com/logo.png',
  className: 'Year 1 Owls',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {},
  students: [],
};

const samplePosts: ClassStoryPost[] = [
  {
    id: 'post-1',
    classroomId: 'class-1',
    authorName: 'Ms. Eleni',
    schoolName: 'St. Sophia Greek School',
    childName: 'Elena',
    message: 'Elena sang the Greek alphabet song!',
    createdAtLabel: '2h ago',
  },
  {
    id: 'post-2',
    classroomId: 'class-1',
    authorName: 'Mr. Nikos',
    schoolName: 'St. Sophia Greek School',
    message: 'Whole class practiced Aesop fables.',
    createdAtLabel: 'Yesterday',
  },
];

const sampleLaurels: LaurelPointEvent[] = [
  {
    id: 'evt-1',
    childId: 'child-1',
    childName: 'Elena',
    skillName: 'Curiosity',
    points: 3,
    note: 'Asked great Greek questions!',
    createdAtLabel: '1h ago',
  },
];

describe('ClassStoryTab', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty state with and without classroom and navigates to School Sync', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    const { rerender } = render(
      <ClassStoryTab
        hasLinkedSchool={false}
        classroom={null}
        classStoryPosts={[]}
        laurelEvents={[]}
        onSelectTab={onSelectTab}
      />,
    );

    expect(screen.queryByTestId('school-logo')).not.toBeInTheDocument();
    expect(screen.getByText('Class Story & Laurel Celebrations')).toBeInTheDocument();
    expect(screen.getByText('No Class Story updates yet')).toBeInTheDocument();
    expect(screen.getByText(/Enter your teacher’s Class Code/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Go to School Sync' }));
    expect(onSelectTab).toHaveBeenCalledWith('school');

    rerender(
      <ClassStoryTab
        hasLinkedSchool={true}
        classroom={classroom}
        classStoryPosts={[]}
        laurelEvents={[]}
        onSelectTab={onSelectTab}
      />,
    );
    expect(screen.getByTestId('school-logo')).toHaveTextContent('St. Sophia Greek School');
    expect(
      screen.getByText('Updates from St. Sophia Greek School • Class Story'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Updates posted by Ms\. Eleni at St\. Sophia Greek School/i),
    ).toBeInTheDocument();
  });

  it('renders posts and laurel awards and filters between All, Teacher Story, and Laurel Badges', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    render(
      <ClassStoryTab
        hasLinkedSchool={true}
        classroom={classroom}
        classStoryPosts={samplePosts}
        laurelEvents={sampleLaurels}
        onSelectTab={onSelectTab}
      />,
    );

    expect(screen.getByText('Class Story Feed (2)')).toBeInTheDocument();
    expect(screen.getByText('Laurel Point Awards (1)')).toBeInTheDocument();
    expect(screen.getByText('Whole Class')).toBeInTheDocument();
    expect(screen.getByText('Elena sang the Greek alphabet song!')).toBeInTheDocument();
    expect(screen.getByText('+3 Curiosity')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Teacher Story' }));
    expect(screen.getByText('Class Story Feed (2)')).toBeInTheDocument();
    expect(screen.queryByText('Laurel Point Awards (1)')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Laurel Badges' }));
    expect(screen.queryByText('Class Story Feed (2)')).not.toBeInTheDocument();
    expect(screen.getByText('Laurel Point Awards (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Updates' }));
    expect(screen.getByText('Class Story Feed (2)')).toBeInTheDocument();
    expect(screen.getByText('Laurel Point Awards (1)')).toBeInTheDocument();
  });
});
