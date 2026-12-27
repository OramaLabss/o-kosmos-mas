// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface PinResult {
  ok: boolean;
  error?: string;
  attemptsRemaining?: number;
}

const verifyParentPinMock = vi.fn<(pin: string) => Promise<PinResult>>();
const setParentPinMock = vi.fn<(pin: string) => Promise<PinResult>>();
const refreshParentPinStatusMock = vi.fn<() => Promise<void>>();
const capturedButtonHandlers = new Map<string, () => void>();

let mockPlatformState = {
  parentPinSet: true as boolean | null,
  verifyParentPin: verifyParentPinMock,
  setParentPin: setParentPinMock,
  refreshParentPinStatus: refreshParentPinStatusMock,
};

vi.mock('lucide-react', () => ({
  Lock: () => <svg data-testid="lock-icon" />,
  X: () => <svg data-testid="x-icon" />,
}));

vi.mock('../../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (state: typeof mockPlatformState) => T): T =>
    selector(mockPlatformState),
}));

vi.mock('../MythControls', () => ({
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
  }) => {
    const key = ariaLabel ?? String(children);
    if (onClick) capturedButtonHandlers.set(key, onClick);
    return (
      <button type="button" disabled={disabled} aria-label={ariaLabel} onClick={onClick}>
        {children}
      </button>
    );
  },
}));

vi.mock('../MythModal', () => ({
  MythModal: ({
    open,
    onClose,
    ariaLabelledBy,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    ariaLabelledBy?: string;
    children: ReactNode;
  }) =>
    open ? (
      <div role="dialog" aria-labelledby={ariaLabelledBy}>
        <button type="button" aria-label="modal-backdrop-close" onClick={onClose} />
        {children}
      </div>
    ) : null,
}));

import { ParentGateModal } from '../ParentGateModal';

function enterDigits(digits: string) {
  for (const d of digits) {
    fireEvent.click(screen.getByRole('button', { name: d }));
  }
}

describe('ParentGateModal', () => {
  beforeEach(() => {
    capturedButtonHandlers.clear();
    verifyParentPinMock.mockReset();
    setParentPinMock.mockReset();
    refreshParentPinStatusMock.mockReset();
    refreshParentPinStatusMock.mockResolvedValue(undefined);
    mockPlatformState = {
      parentPinSet: true,
      verifyParentPin: verifyParentPinMock,
      setParentPin: setParentPinMock,
      refreshParentPinStatus: refreshParentPinStatusMock,
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('refreshes PIN status only when open and parentPinSet is null', () => {
    mockPlatformState.parentPinSet = null;
    const { rerender } = render(
      <ParentGateModal open={false} onSuccess={vi.fn<() => void>()} onClose={vi.fn<() => void>()} />,
    );
    expect(refreshParentPinStatusMock).not.toHaveBeenCalled();

    rerender(<ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={vi.fn<() => void>()} />);
    expect(refreshParentPinStatusMock).toHaveBeenCalledTimes(1);

    mockPlatformState.parentPinSet = true;
    rerender(<ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={vi.fn<() => void>()} />);
    expect(refreshParentPinStatusMock).toHaveBeenCalledTimes(1);
  });

  it('supports digit entry, backspace, clear, and verifies PIN successfully', async () => {
    verifyParentPinMock.mockResolvedValue({ ok: true });
    const onSuccess = vi.fn<() => void>();
    const onClose = vi.fn<() => void>();

    render(<ParentGateModal open={true} title="Adult Check" onSuccess={onSuccess} onClose={onClose} />);
    expect(screen.getByText('Adult Check')).toBeInTheDocument();
    expect(screen.getByText('Enter your 4-digit Parent PIN to continue.')).toBeInTheDocument();

    enterDigits('12');
    expect(screen.getByLabelText('Entered 2 of 4 digits')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Backspace' }));
    expect(screen.getByLabelText('Entered 1 of 4 digits')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Entered 0 of 4 digits')).toBeInTheDocument();

    enterDigits('1234');
    await waitFor(() => {
      expect(verifyParentPinMock).toHaveBeenCalledWith('1234');
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('displays verify error variations including attempts remaining, default message, and rejection', async () => {
    render(<ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={vi.fn<() => void>()} />);

    verifyParentPinMock.mockResolvedValueOnce({ ok: false, error: 'Wrong PIN', attemptsRemaining: 2 });
    enterDigits('0000');
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong PIN (2 attempts remaining)');

    verifyParentPinMock.mockResolvedValueOnce({ ok: false, error: 'Wrong PIN', attemptsRemaining: 1 });
    enterDigits('1111');
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong PIN (1 attempt remaining)');

    verifyParentPinMock.mockResolvedValueOnce({
      ok: false,
      error: 'Too many attempts. Locked.',
      attemptsRemaining: 2,
    });
    enterDigits('2222');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts. Locked.');

    verifyParentPinMock.mockResolvedValueOnce({ ok: false });
    enterDigits('3333');
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect PIN. Please try again.');

    verifyParentPinMock.mockRejectedValueOnce(new Error('network error'));
    enterDigits('4444');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not verify PIN. Please try again.');
  });

  it('shows checking state and blocks extra input while verifying', async () => {
    let resolveVerify!: (res: PinResult) => void;
    verifyParentPinMock.mockReturnValueOnce(new Promise<PinResult>((r) => { resolveVerify = r; }));

    render(<ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={vi.fn<() => void>()} />);
    enterDigits('5678');

    expect(screen.getByText('Checking PIN...')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1' })).toBeDisabled();
    // Directly invoke captured handlers to verify defensive busy guards even if bypassed programmatically
    capturedButtonHandlers.get('Clear')?.();
    capturedButtonHandlers.get('Backspace')?.();
    capturedButtonHandlers.get('9')?.();
    expect(screen.getByLabelText('Entered 4 of 4 digits')).toBeInTheDocument();
    expect(verifyParentPinMock).toHaveBeenCalledTimes(1);

    resolveVerify({ ok: true });
    await waitFor(() => {
      expect(screen.queryByText('Checking PIN...')).not.toBeInTheDocument();
    });
  });

  it('runs two-step setup mode for matching, mismatching, failing, and rejecting setParentPin', async () => {
    mockPlatformState.parentPinSet = false;
    const onSuccess = vi.fn<() => void>();

    render(<ParentGateModal open={true} onSuccess={onSuccess} onClose={vi.fn<() => void>()} />);
    expect(screen.getByText(/Create Your 4-Digit Parent PIN/)).toBeInTheDocument();

    // First entry -> confirm step
    enterDigits('1234');
    expect(screen.getByText('Confirm Your 4-Digit PIN')).toBeInTheDocument();

    // Mismatch resets to first step
    enterDigits('9999');
    expect(screen.getByRole('alert')).toHaveTextContent("PINs didn't match. Please try again.");
    expect(screen.getByText(/Create Your 4-Digit Parent PIN/)).toBeInTheDocument();

    // Backend returns error with custom message
    setParentPinMock.mockResolvedValueOnce({ ok: false, error: 'PIN rejected' });
    enterDigits('1234');
    enterDigits('1234');
    expect(await screen.findByRole('alert')).toHaveTextContent('PIN rejected');

    // Backend returns error without message -> default
    setParentPinMock.mockResolvedValueOnce({ ok: false });
    enterDigits('1234');
    enterDigits('1234');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save Parent PIN. Please try again.');

    // Backend throws -> handled defensively
    setParentPinMock.mockRejectedValueOnce(new Error('storage offline'));
    enterDigits('1234');
    enterDigits('1234');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save Parent PIN. Please try again.');

    // Success
    setParentPinMock.mockResolvedValueOnce({ ok: true });
    enterDigits('2468');
    enterDigits('2468');
    await waitFor(() => {
      expect(setParentPinMock).toHaveBeenLastCalledWith('2468');
      expect(onSuccess).toHaveBeenCalledTimes(1);
    });
  });

  it('resets state when closed via button or open prop toggling to false', () => {
    const onClose = vi.fn<() => void>();
    const { rerender } = render(
      <ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={onClose} />,
    );

    enterDigits('12');
    expect(screen.getByLabelText('Entered 2 of 4 digits')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close parent gate' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Entered 0 of 4 digits')).toBeInTheDocument();

    enterDigits('123');
    rerender(<ParentGateModal open={false} onSuccess={vi.fn<() => void>()} onClose={onClose} />);
    rerender(<ParentGateModal open={true} onSuccess={vi.fn<() => void>()} onClose={onClose} />);
    expect(screen.getByLabelText('Entered 0 of 4 digits')).toBeInTheDocument();
  });
});
