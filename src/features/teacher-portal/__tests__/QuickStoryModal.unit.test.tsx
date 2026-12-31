// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const postClassStoryMock = vi.fn<(msg: string) => void>();
const showToastMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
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
  usePlatformStore: (selector: (s: { postClassStory: typeof postClassStoryMock }) => unknown) =>
    selector({ postClassStory: postClassStoryMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

import { QuickStoryModal } from '../QuickStoryModal';

describe('QuickStoryModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('stays closed when open is false', () => {
    render(<QuickStoryModal open={false} connectedFamilies={6} onClose={vi.fn<() => void>()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ignores whitespace-only submissions and submits valid updates', () => {
    const onClose = vi.fn<() => void>();
    render(<QuickStoryModal open connectedFamilies={6} onClose={onClose} />);

    const textarea = screen.getByLabelText('Message to 6 Connected Families');
    fireEvent.change(textarea, { target: { value: '   ' } });
    fireEvent.submit(textarea.closest('form')!);
    expect(postClassStoryMock).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: 'Great Greek lesson today!' } });
    fireEvent.submit(textarea.closest('form')!);
    expect(postClassStoryMock).toHaveBeenCalledWith('Great Greek lesson today!');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Class Story posted!',
      subMessage: 'Shared with 6 connected families.',
      tone: 'olive',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports close and cancel buttons', () => {
    const onClose = vi.fn<() => void>();
    render(<QuickStoryModal open connectedFamilies={2} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close story composer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
