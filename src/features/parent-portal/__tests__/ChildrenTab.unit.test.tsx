// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { FormEvent, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom, GreekWearable, MythicCompanion } from '../../../core/types';
import type { ParentTab } from '../parentPortalConstants';

vi.mock('lucide-react', () => ({
  Star: () => <span data-testid="icon-star" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({ name }: { name: string }) => <div data-testid={`avatar-${name}`} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  getWearableLabel: (w: string) => `Wearable:${w}`,
  getCompanionLabel: (c: string) => `Companion:${c}`,
  getCompanionLabelEl: (c: string) => `CompanionEl:${c}`,
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: [{ id: 'lvl-1' }, { id: 'lvl-2' }, { id: 'lvl-3' }, { id: 'lvl-4' }],
}));

vi.mock('../parentPortalConstants', () => ({
  WEARABLE_EL: {
    laurel_wreath: 'Δάφνινο Στεφάνι',
    hermes_cap: 'Καπέλο Ερμή',
    sun_crown: 'Στέμμα Ήλιου',
    aegean_cap: 'Ναύτης Αιγαίου',
  },
  getChildCurrentLevel: (completed: string[]) => ({
    id: completed.length === 0 ? 'lvl-1' : 'lvl-2',
    levelIndex: completed.length + 1,
    title: 'Harbor Island',
    titleEl: 'Νησί Λιμανιού',
  }),
}));

vi.mock('../AddChildFormFields', () => ({
  AddChildFormFields: ({ childName }: { childName: string }) => (
    <div data-testid="add-child-form">{childName}</div>
  ),
}));

import { ChildrenTab } from '../ChildrenTab';

const addChildFormStub = {
  childName: 'DraftName',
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
};

const childrenFixture: ChildProfile[] = [
  {
    id: 'child-1',
    displayName: 'Elena',
    age: 6,
    classroomId: 'class-1',
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 14,
    laurelPoints: 9,
    dailyMinutesToday: 18,
    completedLevelIds: ['lvl-1'],
    levelStars: { 'lvl-1': 3 },
    unlockedGifts: ['Shell', 'Owl'],
  },
  {
    id: 'child-2',
    displayName: 'Nikos',
    age: 8,
    classroomId: null,
    wearable: 'hermes_cap',
    companion: 'baby_pegasus',
    starBalance: 4,
    laurelPoints: 2,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
  },
];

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

describe('ChildrenTab', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty state when childrenList is empty alongside inline add child form', () => {
    render(
      <ChildrenTab
        childrenList={[]}
        activeChildId={null}
        classroom={null}
        onPlayAsChild={vi.fn<(id: string) => void>()}
        onSelectTab={vi.fn<(t: ParentTab) => void>()}
        addChildForm={addChildFormStub}
      />,
    );

    expect(screen.getByText('Child Profiles (0)')).toBeInTheDocument();
    expect(screen.getByText('No child profiles yet')).toBeInTheDocument();
    expect(screen.getByTestId('add-child-form')).toHaveTextContent('DraftName');
  });

  it('renders linked and self-paced child cards, active indicator, classroom fallbacks, and actions', () => {
    const onPlayAsChild = vi.fn<(id: string) => void>();
    const onSelectTab = vi.fn<(t: ParentTab) => void>();

    const { rerender } = render(
      <ChildrenTab
        childrenList={childrenFixture}
        activeChildId="child-1"
        classroom={sampleClassroom}
        onPlayAsChild={onPlayAsChild}
        onSelectTab={onSelectTab}
        addChildForm={addChildFormStub}
      />,
    );

    expect(screen.getByText('Child Profiles (2)')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('St. Sophia School • MYT-4821')).toBeInTheDocument();
    expect(screen.getByText('Family Self-Paced Mode')).toBeInTheDocument();
    expect(screen.getByText('1 / 4')).toBeInTheDocument();
    expect(screen.getByText('2 earned')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play as Elena' }));
    expect(onPlayAsChild).toHaveBeenCalledWith('child-1');

    fireEvent.click(screen.getByRole('button', { name: 'Manage School Link' }));
    fireEvent.click(screen.getByRole('button', { name: 'Link Class Code' }));
    expect(onSelectTab).toHaveBeenCalledTimes(2);
    expect(onSelectTab).toHaveBeenCalledWith('school');

    rerender(
      <ChildrenTab
        childrenList={childrenFixture}
        activeChildId="child-2"
        classroom={null}
        onPlayAsChild={onPlayAsChild}
        onSelectTab={onSelectTab}
        addChildForm={addChildFormStub}
      />,
    );
    expect(screen.getByText('School Classroom Linked')).toBeInTheDocument();
  });
});
