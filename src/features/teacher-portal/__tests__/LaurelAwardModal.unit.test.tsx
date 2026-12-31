// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClassroomStudentSummary, LaurelSkill } from '../../../core/types';

const awardLaurelPointsMock = vi.fn<
  (studentId: string, skill: LaurelSkill, points: number, note: string) => void
>();
const showToastMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({
    name,
    preferCompanionArt,
  }: {
    name: string;
    preferCompanionArt?: boolean;
  }) => <div data-testid={`avatar-${name}`} data-prefer={String(preferCompanionArt)} />,
  MythButton: ({
    children,
    onClick,
    type = 'button',
  }: {
    children: ReactNode;
    onClick?: () => void;
    type?: 'button' | 'submit';
  }) => (
    <button type={type} onClick={onClick}>
      {children}
    </button>
  ),
  MythModal: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: { awardLaurelPoints: typeof awardLaurelPointsMock }) => unknown) =>
    selector({ awardLaurelPoints: awardLaurelPointsMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  LAUREL_SKILLS: [
    { id: 'Perseverance', description: 'Kept trying' },
    { id: 'Kindness', description: 'Helped others' },
  ],
}));

import { LaurelAwardModal } from '../LaurelAwardModal';

const elena: ClassroomStudentSummary = {
  id: 's1',
  displayName: 'Elena',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  laurelPoints: 5,
  statusLabel: 'Active',
};

const nikos: ClassroomStudentSummary = {
  id: 's2',
  displayName: 'Nikos',
  wearable: 'olive_pin',
  companion: 'pegasus_foal',
  laurelPoints: 2,
  statusLabel: 'Active',
};

describe('LaurelAwardModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('stays hidden when student is null', () => {
    render(<LaurelAwardModal student={null} onClose={vi.fn<() => void>()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('selects skill, adds optional note, awards laurel point, and closes', () => {
    const onClose = vi.fn<() => void>();
    render(<LaurelAwardModal student={elena} onClose={onClose} />);

    expect(screen.getByTestId('avatar-Elena')).toHaveAttribute('data-prefer', 'false');
    expect(screen.getByText('Current total: 5 Laurel Points')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Kindness/ }));
    fireEvent.change(screen.getByLabelText('Short Note for Parent Hub (Optional)'), {
      target: { value: 'Shared crayons warmly' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Award +1 Laurel Point' }));

    expect(awardLaurelPointsMock).toHaveBeenCalledWith(
      's1',
      'Kindness',
      1,
      'Shared crayons warmly',
    );
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Laurel Point awarded!',
      subMessage: '+1 Kindness to Elena • Shared to Class Story.',
      tone: 'gold',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses companion art for non-Elena students and handles close buttons', () => {
    const onClose = vi.fn<() => void>();
    render(<LaurelAwardModal student={nikos} onClose={onClose} />);

    expect(screen.getByTestId('avatar-Nikos')).toHaveAttribute('data-prefer', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Close award modal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
