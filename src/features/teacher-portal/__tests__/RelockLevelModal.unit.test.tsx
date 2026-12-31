// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CurriculumLevel } from '../../../core/types';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythModal: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
}));

import { RelockLevelModal } from '../RelockLevelModal';

const level: CurriculumLevel = {
  id: 'lvl-1',
  levelIndex: 1,
  termNumber: 1,
  title: 'Harbor',
  titleEl: 'Λιμάνι',
  skillTopic: 'Shapes',
  skillTopicEl: 'Σχήματα',
  islandName: 'Naxos',
};

describe('RelockLevelModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not render modal content when level is null', () => {
    render(
      <RelockLevelModal
        level={null}
        completedCount={0}
        onClose={vi.fn<() => void>()}
        onConfirm={vi.fn<() => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders completed count warning and calls close/confirm actions', () => {
    const onClose = vi.fn<() => void>();
    const onConfirm = vi.fn<() => void>();

    render(
      <RelockLevelModal
        level={level}
        completedCount={5}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Remove Release for Λιμάνι?')).toBeInTheDocument();
    expect(screen.getByText('5 students')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close re-lock confirmation' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Keep Open' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Re-lock Level' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
