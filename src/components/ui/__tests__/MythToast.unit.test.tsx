// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MythToastTone } from '../../../store/useToastStore';

interface MockToastItem {
  id: string;
  message: string;
  subMessage?: string;
  tone: MythToastTone;
}

interface MockToastState {
  toasts: MockToastItem[];
  dismissToast: (id: string) => void;
}

const showToastMock = vi.fn<(opts: Omit<MockToastItem, 'id'>) => void>();
const dismissToastMock = vi.fn<(id: string) => void>();
let mockState: MockToastState;

vi.mock('lucide-react', () => ({
  AlertCircle: (props: Record<string, unknown>) => <svg data-testid="icon-alert" {...props} />,
  CheckCircle2: (props: Record<string, unknown>) => <svg data-testid="icon-check" {...props} />,
  Info: (props: Record<string, unknown>) => <svg data-testid="icon-info" {...props} />,
  Sparkles: (props: Record<string, unknown>) => <svg data-testid="icon-sparkles" {...props} />,
  X: (props: Record<string, unknown>) => <svg data-testid="icon-x" {...props} />,
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (opts: Omit<MockToastItem, 'id'>) => showToastMock(opts),
  useToastStore: <T,>(selector: (state: MockToastState) => T): T => selector(mockState),
}));

import { MythToastContainer, showToast } from '../MythToast';

describe('MythToastContainer', () => {
  beforeEach(() => {
    showToastMock.mockReset();
    dismissToastMock.mockReset();
    mockState = {
      toasts: [],
      dismissToast: dismissToastMock,
    };
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('re-exports showToast from useToastStore', () => {
    showToast({ message: 'Hello', tone: 'olive' });
    expect(showToastMock).toHaveBeenCalledWith({ message: 'Hello', tone: 'olive' });
  });

  it('renders nothing when there are no active toasts', () => {
    const { container } = render(<MythToastContainer />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders all toast tones with optional subMessage and live region semantics', () => {
    mockState.toasts = [
      { id: 't1', message: 'Saved!', subMessage: 'All synced', tone: 'olive' },
      { id: 't2', message: 'FYI update', tone: 'cobalt' },
      { id: 't3', message: 'Star earned!', subMessage: 'Keep going', tone: 'gold' },
      { id: 't4', message: 'Oops error', subMessage: 'Try again', tone: 'danger' },
    ];

    render(<MythToastContainer />);

    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(4);

    const liveRegion = statuses[0].parentElement;
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion).toHaveAttribute('aria-atomic', 'false');

    expect(screen.getByText('Saved!')).toBeInTheDocument();
    expect(screen.getByText('All synced')).toBeInTheDocument();
    expect(screen.getByText('FYI update')).toBeInTheDocument();
    expect(screen.getByText('Star earned!')).toBeInTheDocument();
    expect(screen.getByText('Keep going')).toBeInTheDocument();
    expect(screen.getByText('Oops error')).toBeInTheDocument();
    expect(screen.getByText('Try again')).toBeInTheDocument();

    expect(screen.getByTestId('icon-check')).toBeInTheDocument();
    expect(screen.getByTestId('icon-info')).toBeInTheDocument();
    expect(screen.getByTestId('icon-sparkles')).toBeInTheDocument();
    expect(screen.getByTestId('icon-alert')).toBeInTheDocument();

    expect(statuses[0]).toHaveClass('bg-olive-green');
    expect(statuses[1]).toHaveClass('bg-aegean-cobalt');
    expect(statuses[2]).toHaveClass('bg-olympus-gold');
    expect(statuses[3]).toHaveClass('bg-danger');
  });

  it('dismisses the matching toast when its dismiss button is clicked', () => {
    mockState.toasts = [
      { id: 'toast-a', message: 'First toast', tone: 'cobalt' },
      { id: 'toast-b', message: 'Second toast', tone: 'gold' },
    ];

    render(<MythToastContainer />);

    const dismissButtons = screen.getAllByRole('button', { name: 'Dismiss notification' });
    expect(dismissButtons).toHaveLength(2);

    fireEvent.click(dismissButtons[1]);
    expect(dismissToastMock).toHaveBeenCalledTimes(1);
    expect(dismissToastMock).toHaveBeenCalledWith('toast-b');
  });
});
