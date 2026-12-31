// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom, ClassroomStudentSummary, SchoolSummary } from '../../../core/types';
import type { QrFlyerTarget, TeacherTab } from '../teacherPortalUtils';

const loadAnalyticsMock = vi.fn<(showFeedback?: boolean) => Promise<void>>(async () => undefined);

vi.mock('../../../components/ui/LegalFooter', () => ({
  LegalFooter: () => <footer data-testid="legal-footer" />,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: { children: unknown[] }) => unknown) =>
    selector({ children: [] }),
}));

vi.mock('../useClassroomAnalytics', () => ({
  useClassroomAnalytics: () => ({
    analytics: null,
    effectiveHomeworkProgress: [],
    learningEvents: [],
    loadingAnalytics: false,
    loadingWordMastery: false,
    loadAnalytics: loadAnalyticsMock,
  }),
}));

vi.mock('../ReleasesTab', () => ({
  ReleasesTab: () => <div data-testid="tab-releases" />,
}));

vi.mock('../ClassOverviewTab', () => ({
  ClassOverviewTab: ({ onRefreshAnalytics }: { onRefreshAnalytics: () => void }) => (
    <div data-testid="tab-class">
      <button type="button" onClick={onRefreshAnalytics}>
        RefreshAnalytics
      </button>
    </div>
  ),
}));

vi.mock('../QuestsTab', () => ({
  QuestsTab: () => <div data-testid="tab-quests" />,
}));

vi.mock('../StoryTab', () => ({
  StoryTab: () => <div data-testid="tab-story" />,
}));

vi.mock('../InviteCodesTab', () => ({
  InviteCodesTab: () => <div data-testid="tab-codes" />,
}));

vi.mock('../StaffTab', () => ({
  StaffTab: () => <div data-testid="tab-staff" />,
}));

vi.mock('../CurriculumTab', () => ({
  CurriculumTab: () => <div data-testid="tab-curriculum" />,
}));

import { TeacherWorkspaceTabs } from '../TeacherWorkspaceTabs';

const school: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'teacher',
  accessStatus: 'active',
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1',
  activeTerm: 1,
  totalStudents: 1,
  connectedFamilies: 1,
  releases: {},
  students: [],
};

describe('TeacherWorkspaceTabs', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it.each<TeacherTab>(['releases', 'class', 'quests', 'story', 'codes', 'staff', 'curriculum'])(
    'renders only the active tab (%s) along with the legal footer',
    (activeTab) => {
      render(
        <TeacherWorkspaceTabs
          activeTab={activeTab}
          school={school}
          classroom={classroom}
          shareableClassUrl="https://myth.app/invite/MYT-1"
          copiedCode={false}
          copiedInviteLink={false}
          copiedSchoolCode={false}
          onSelectTab={vi.fn<(t: TeacherTab) => void>()}
          onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
          onOpenStoryModal={vi.fn<() => void>()}
          onCopyClassCode={vi.fn<() => void>()}
          onCopyClassInviteLink={vi.fn<() => void>()}
          onCopySchoolJoinCode={vi.fn<() => void>()}
          onOpenQrFlyer={vi.fn<(t: QrFlyerTarget) => void>()}
        />,
      );

      expect(screen.getByTestId(`tab-${activeTab}`)).toBeInTheDocument();
      expect(screen.getByTestId('legal-footer')).toBeInTheDocument();
    },
  );

  it('forwards refresh callback from ClassOverviewTab to loadAnalytics(true)', () => {
    render(
      <TeacherWorkspaceTabs
        activeTab="class"
        school={school}
        classroom={classroom}
        shareableClassUrl="https://myth.app/invite/MYT-1"
        copiedCode={false}
        copiedInviteLink={false}
        copiedSchoolCode={false}
        onSelectTab={vi.fn<(t: TeacherTab) => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
        onOpenStoryModal={vi.fn<() => void>()}
        onCopyClassCode={vi.fn<() => void>()}
        onCopyClassInviteLink={vi.fn<() => void>()}
        onCopySchoolJoinCode={vi.fn<() => void>()}
        onOpenQrFlyer={vi.fn<(t: QrFlyerTarget) => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'RefreshAnalytics' }));
    expect(loadAnalyticsMock).toHaveBeenCalledWith(true);
  });
});
