// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FirstExplorerSetupCard } from '../FirstExplorerSetupCard';

interface AddChildResult {
  ok: boolean;
  linkedToClass: boolean;
  error?: string;
}

interface MockStoreState {
  pendingInviteCode: string | null;
  classroom: { schoolName: string; className: string } | null;
  addChild: (input: {
    displayName: string;
    age: number;
    wearable: string;
    companion: string;
    classCode: string;
  }) => Promise<AddChildResult>;
}

const mockAddChild = vi.fn<MockStoreState['addChild']>();
const mockShowToast = vi.fn<(toast: { message: string; subMessage?: string; tone?: string }) => void>();

let mockState: MockStoreState = {
  pendingInviteCode: null,
  classroom: null,
  addChild: mockAddChild,
};

vi.mock('lucide-react', () => ({
  Plus: () => <svg data-testid="plus-icon" aria-hidden="true" />,
  Sparkles: () => <svg data-testid="sparkles-icon" aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ tone, children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge" data-tone={tone}>
      {children}
    </span>
  ),
  MythButton: ({
    children,
    type,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type={type ?? 'button'} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children, className }: { children: ReactNode; className?: string }) => (
    <div data-testid="myth-card" className={className}>
      {children}
    </div>
  ),
}));

vi.mock('../../../store/usePlatformStore', () => {
  const hook = <T,>(selector: (s: MockStoreState) => T): T => selector(mockState);
  hook.getState = () => mockState;
  return { usePlatformStore: hook };
});

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

describe('FirstExplorerSetupCard', () => {
  beforeEach(() => {
    mockAddChild.mockReset();
    mockShowToast.mockReset();
    mockState = {
      pendingInviteCode: null,
      classroom: null,
      addChild: mockAddChild,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('creates a first explorer in family self-paced mode with selected age, companion, and wearable', async () => {
    mockAddChild.mockResolvedValueOnce({ ok: true, linkedToClass: false });
    render(<FirstExplorerSetupCard />);

    expect(screen.queryByTestId('myth-badge')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: '  Aria  ' } });
    fireEvent.change(screen.getByLabelText('Age (4–12)'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: /Baby Pegasus/i }));
    fireEvent.click(screen.getByRole('button', { name: /Helios Crown/i }));

    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockAddChild).toHaveBeenCalledWith({
        displayName: '  Aria  ',
        age: 8,
        wearable: 'sun_crown',
        companion: 'baby_pegasus',
        classCode: '',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Welcome, Aria!',
      subMessage: 'Explorer profile ready in Family Self-Paced Mode.',
      tone: 'olive',
    });
    expect(screen.getByLabelText('Explorer Name')).toHaveValue('');
  });

  it('shows pending invite badge, uppercases code input, and reports synced classroom when linked', async () => {
    mockState.pendingInviteCode = 'inv-1234';
    mockState.classroom = { schoolName: 'Aegean Academy', className: 'Athena A' };
    mockAddChild.mockResolvedValueOnce({ ok: true, linkedToClass: true });

    render(<FirstExplorerSetupCard />);

    expect(screen.getByTestId('myth-badge')).toHaveTextContent('Invite code ready: inv-1234');
    const codeInput = screen.getByLabelText(/School Class or Invite Code/i);
    expect(codeInput).toHaveValue('inv-1234');

    fireEvent.change(codeInput, { target: { value: 'myt-9999 ' } });
    expect(codeInput).toHaveValue('MYT-9999 ');

    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'Nikos' } });
    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockAddChild).toHaveBeenCalledWith({
        displayName: 'Nikos',
        age: 6,
        wearable: 'laurel_wreath',
        companion: 'athena_owl',
        classCode: 'MYT-9999',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Welcome, Nikos!',
      subMessage: 'Linked to Aegean Academy • Athena A.',
      tone: 'olive',
    });
  });

  it('falls back to generic school link toast when classroom metadata is null', async () => {
    mockState.classroom = null;
    mockAddChild.mockResolvedValueOnce({ ok: true, linkedToClass: true });

    render(<FirstExplorerSetupCard />);
    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'Elena' } });
    fireEvent.change(screen.getByLabelText(/School Class or Invite Code/i), {
      target: { value: 'myt-1111' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Welcome, Elena!',
        subMessage: 'Explorer profile created and linked to your school classroom!',
        tone: 'olive',
      });
    });
  });

  it('shows gold warning toast when class code could not be matched (with and without server error)', async () => {
    mockAddChild
      .mockResolvedValueOnce({ ok: true, linkedToClass: false, error: 'Code expired' })
      .mockResolvedValueOnce({ ok: true, linkedToClass: false });

    render(<FirstExplorerSetupCard />);
    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'Maya' } });
    fireEvent.change(screen.getByLabelText(/School Class or Invite Code/i), {
      target: { value: 'BAD-CODE' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Maya added in Family Self-Paced Mode',
        subMessage: 'Code expired',
        tone: 'gold',
      });
    });

    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'Theo' } });
    fireEvent.change(screen.getByLabelText(/School Class or Invite Code/i), {
      target: { value: 'nope-1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Theo added in Family Self-Paced Mode',
        subMessage:
          'Code "NOPE-1" could not be matched — you can link it anytime in Parent Corner.',
        tone: 'gold',
      });
    });
  });

  it('shows danger toast when addChild returns ok: false with or without error message', async () => {
    mockAddChild
      .mockResolvedValueOnce({ ok: false, linkedToClass: false, error: 'Name required' })
      .mockResolvedValueOnce({ ok: false, linkedToClass: false });

    render(<FirstExplorerSetupCard />);
    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'X' } });
    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not add explorer',
        subMessage: 'Name required',
        tone: 'danger',
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /Create First Explorer/i }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not add explorer',
        subMessage: 'Please check the explorer name and try again.',
        tone: 'danger',
      });
    });
  });

  it('guards against double-submit while creating and handles rejected addChild promise', async () => {
    let rejectPromise!: (reason?: unknown) => void;
    mockAddChild.mockImplementationOnce(
      () =>
        new Promise<AddChildResult>((_resolve, reject) => {
          rejectPromise = reject;
        }),
    );

    render(<FirstExplorerSetupCard />);
    fireEvent.change(screen.getByLabelText('Explorer Name'), { target: { value: 'Lucas' } });

    const form = screen.getByLabelText('Explorer Name').closest('form')!;
    fireEvent.submit(form);
    expect(screen.getByRole('button', { name: /Creating Explorer/i })).toBeDisabled();

    // Second submit while in-flight must be ignored
    fireEvent.submit(form);
    expect(mockAddChild).toHaveBeenCalledTimes(1);

    await act(async () => {
      rejectPromise(new Error('network failure'));
    });

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not add explorer',
        subMessage: 'Something went wrong while creating the profile. Please try again.',
        tone: 'danger',
      });
    });
    expect(screen.getByRole('button', { name: /Create First Explorer/i })).toBeEnabled();
  });
});
