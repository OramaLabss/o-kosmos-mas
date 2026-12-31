// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MythModal } from '../MythModal';

describe('MythModal', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('returns null when closed and ignores Escape key', () => {
    const onClose = vi.fn<() => void>();
    const { container } = render(
      <MythModal open={false} onClose={onClose}>
        <p>Hidden</p>
      </MythModal>,
    );

    expect(container.firstChild).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders dialog semantics, custom classes, and children when open', () => {
    render(
      <MythModal
        open={true}
        onClose={vi.fn<() => void>()}
        ariaLabelledBy="modal-title"
        maxWidthClass="max-w-2xl"
        panelClassName="custom-panel"
      >
        <h2 id="modal-title">Hello Modal</h2>
      </MythModal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');
    expect(dialog.firstElementChild).toHaveClass('max-w-2xl', 'custom-panel');
    expect(screen.getByText('Hello Modal')).toBeInTheDocument();
  });

  it('closes on Escape key and ignores other keys', () => {
    const onClose = vi.fn<() => void>();
    render(
      <MythModal open={true} onClose={onClose}>
        <p>Body</p>
      </MythModal>,
    );

    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on backdrop click but not when clicking inside the panel', () => {
    const onClose = vi.fn<() => void>();
    render(
      <MythModal open={true} onClose={onClose}>
        <button type="button">Inside Action</button>
      </MythModal>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Inside Action' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('removes Escape listener on close and unmount', () => {
    const onClose = vi.fn<() => void>();
    const { rerender, unmount } = render(
      <MythModal open={true} onClose={onClose}>
        <p>Content</p>
      </MythModal>,
    );

    rerender(
      <MythModal open={false} onClose={onClose}>
        <p>Content</p>
      </MythModal>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    rerender(
      <MythModal open={true} onClose={onClose}>
        <p>Content</p>
      </MythModal>,
    );
    unmount();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
});
