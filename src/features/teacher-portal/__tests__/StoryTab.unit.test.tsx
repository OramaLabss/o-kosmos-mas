// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClassStoryPost, Classroom, LaurelEvent } from '../../../core/types';

const postClassStoryMock = vi.fn<(msg: string) => void>();
const showToastMock = vi.fn<(payload: unknown) => void>();
let mockPosts: ClassStoryPost[] = [];
let mockLaurelEvents: LaurelEvent[] = [];

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    type = 'button',
  }: {
    children: ReactNode;
    type?: 'button' | 'submit';
  }) => <button type={type}>{children}</button>,
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: {
      classStoryPosts: ClassStoryPost[];
      laurelEvents: LaurelEvent[];
      postClassStory: typeof postClassStoryMock;
    }) => unknown,
  ) =>
    selector({
      classStoryPosts: mockPosts,
      laurelEvents: mockLaurelEvents,
      postClassStory: postClassStoryMock,
    }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { StoryTab } from '../StoryTab';

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1 Owls',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 1,
  totalStudents: 5,
  connectedFamilies: 4,
  releases: {},
  students: [],
};

describe('StoryTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPosts = [];
    mockLaurelEvents = [];
  });

  afterEach(() => {
    cleanup();
  });

  it('shows empty state, ignores blank drafts, and posts new stories', () => {
    render(<StoryTab classroom={classroom} />);
    expect(screen.getByText('No Class Story posts yet')).toBeInTheDocument();
    expect(screen.getByText('0 Laurel Events')).toBeInTheDocument();

    const textarea = screen.getByLabelText('Class Announcement') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '   ' } });
    fireEvent.submit(textarea.closest('form')!);
    expect(postClassStoryMock).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: 'Wonderful singing today!' } });
    fireEvent.submit(textarea.closest('form')!);

    expect(postClassStoryMock).toHaveBeenCalledWith('Wonderful singing today!');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Class Story posted!',
      subMessage: 'Shared with 4 connected families.',
      tone: 'olive',
    });
    expect(textarea.value).toBe('');
  });

  it('renders existing story posts with and without childName badges', () => {
    mockPosts = [
      {
        id: 'p1',
        authorName: 'Ms. Eleni',
        schoolName: 'St. Sophia',
        message: 'Elena shone today!',
        childName: 'Elena',
        createdAtLabel: 'Today',
      },
      {
        id: 'p2',
        authorName: 'Ms. Eleni',
        schoolName: 'St. Sophia',
        message: 'Trip reminder!',
        createdAtLabel: 'Yesterday',
      },
    ];
    mockLaurelEvents = [
      {
        id: 'l1',
        studentId: 's1',
        skill: 'Kindness',
        points: 1,
        createdAt: '2026-01-01T00:00:00Z',
      },
    ];

    render(<StoryTab classroom={classroom} />);
    expect(screen.getByText('Recent Class Story (2)')).toBeInTheDocument();
    expect(screen.getByText('1 Laurel Events')).toBeInTheDocument();
    expect(screen.getByText('Elena')).toBeInTheDocument();
    expect(screen.getByText('Elena shone today!')).toBeInTheDocument();
    expect(screen.getByText('Trip reminder!')).toBeInTheDocument();
  });
});
