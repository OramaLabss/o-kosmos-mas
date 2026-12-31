// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  Classroom,
  FamilySettings,
  GreekWearable,
  MythicCompanion,
} from '../../../core/types';
import type { WordMasterySummary } from '../../../core/wordMasteryInsights';
import type { ParentTab } from '../parentPortalConstants';

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolCoBrandBanner: ({
    schoolName,
    subtitle,
    rightSlot,
  }: {
    schoolName: string;
    subtitle: string;
    rightSlot?: ReactNode;
  }) => (
    <div data-testid="school-cobrand-banner">
      <span>{schoolName}</span>
      <span>{subtitle}</span>
      {rightSlot}
    </div>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('../OverviewTab', () => ({
  OverviewTab: () => <div data-testid="tab-overview" />,
}));

vi.mock('../ClassStoryTab', () => ({
  ClassStoryTab: () => <div data-testid="tab-story" />,
}));

vi.mock('../ChildrenTab', () => ({
  ChildrenTab: () => <div data-testid="tab-children" />,
}));

vi.mock('../SchoolSyncTab', () => ({
  SchoolSyncTab: () => <div data-testid="tab-school" />,
}));

vi.mock('../BedtimeTab', () => ({
  BedtimeTab: () => <div data-testid="tab-bedtime" />,
}));

import { ParentTabContent, type ParentTabContentProps } from '../ParentTabContent';

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  schoolLogoUrl: 'https://example.com/logo.png',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 2,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {},
  students: [],
};

const emptyMastery: WordMasterySummary = {
  totalWordTaps: 0,
  uniqueWordsPractised: 0,
  masteredCount: 0,
  practisingCount: 0,
  topWords: [],
  focusWords: [],
  allWords: [],
};

function makeProps(overrides: Partial<ParentTabContentProps> = {}): ParentTabContentProps {
  return {
    activeTab: 'overview',
    hasLinkedSchool: false,
    classroom: null,
    weeklyQuests: [],
    childrenList: [],
    activeChildId: null,
    activeChild: null,
    activeChildWordMastery: emptyMastery,
    loadingWordMastery: false,
    family: {
      parentName: 'Maria',
      dailyLimitEnabled: true,
      dailyLimitMinutes: 30,
      bedtimeModeEnabled: false,
      bedtimeStoryTime: '19:30',
    },
    parentPinSet: false,
    pendingInviteCode: null,
    laurelEvents: [],
    classStoryPosts: [],
    addChildForm: {
      childName: '',
      setChildName: vi.fn<(v: string) => void>(),
      childAge: 6,
      setChildAge: vi.fn<(v: number) => void>(),
      childWearable: 'laurel_wreath' as GreekWearable,
      setChildWearable: vi.fn<(v: GreekWearable) => void>(),
      childCompanion: 'athena_owl' as MythicCompanion,
      setChildCompanion: vi.fn<(v: MythicCompanion) => void>(),
      childClassCode: '',
      setChildClassCode: vi.fn<(v: string) => void>(),
      pendingInviteCode: null,
      submitting: false,
      onSubmit: vi.fn<(e: FormEvent) => void>(),
    },
    onSelectChild: vi.fn<(id: string) => void>(),
    onSelectTab: vi.fn<(t: ParentTab) => void>(),
    onOpenAddModal: vi.fn<() => void>(),
    onPlayAsChild: vi.fn<(id: string) => void>(),
    onRequestUnlink: vi.fn<(id: string) => void>(),
    onUpdateFamilySettings: vi.fn<(p: Partial<FamilySettings>) => void>(),
    onSetParentPin: vi.fn<
      (newPin: string, currentPin?: string) => Promise<{ ok: boolean; error?: string }>
    >(),
    ...overrides,
  };
}

describe('ParentTabContent', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('conditionally renders SchoolCoBrandBanner when school is linked and renders LegalFooter', () => {
    const { rerender } = render(<ParentTabContent {...makeProps()} />);
    expect(screen.queryByTestId('school-cobrand-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('legal-footer')).toBeInTheDocument();

    rerender(
      <ParentTabContent
        {...makeProps({
          hasLinkedSchool: true,
          classroom,
        })}
      />,
    );
    expect(screen.getByTestId('school-cobrand-banner')).toHaveTextContent('St. Sophia School');
    expect(screen.getByTestId('school-cobrand-banner')).toHaveTextContent('Term 2 • MYT-4821');
  });

  it('renders only the active tab view across overview, story, children, school, and bedtime', () => {
    const tabs: ParentTab[] = ['overview', 'story', 'children', 'school', 'bedtime'];
    const { rerender } = render(<ParentTabContent {...makeProps({ activeTab: 'overview' })} />);

    for (const tab of tabs) {
      rerender(<ParentTabContent {...makeProps({ activeTab: tab })} />);
      expect(screen.getByTestId(`tab-${tab}`)).toBeInTheDocument();
      for (const other of tabs.filter((t) => t !== tab)) {
        expect(screen.queryByTestId(`tab-${other}`)).not.toBeInTheDocument();
      }
    }
  });
});
