// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FamilySettings } from '../../../core/types';

const showToastMock = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('lucide-react', () => ({
  BookOpen: () => <span data-testid="icon-book" />,
  Clock: () => <span data-testid="icon-clock" />,
  KeyRound: () => <span data-testid="icon-key" />,
  Lock: () => <span data-testid="icon-lock" />,
  Moon: () => <span data-testid="icon-moon" />,
}));

const setShowPhoneticHintsMock = vi.fn<(enabled: boolean) => void>();
vi.mock('../../../store/useLearningPrefsStore', () => ({
  useLearningPrefsStore: (
    selector: (s: {
      showPhoneticHints: boolean;
      setShowPhoneticHints: (enabled: boolean) => void;
    }) => unknown,
  ) => selector({ showPhoneticHints: false, setShowPhoneticHints: setShowPhoneticHintsMock }),
}));

vi.mock('../../../components/ui/CloudAccountGdprPanel', () => ({
  CloudAccountGdprPanel: ({ role }: { role: string }) => (
    <div data-testid="gdpr-panel">{role}</div>
  ),
}));

vi.mock('../OfflineModeCard', () => ({
  OfflineModeCard: () => <div data-testid="offline-mode-card" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({
    children,
    type = 'button',
    variant,
    disabled,
    onClick,
  }: {
    children: ReactNode;
    type?: 'button' | 'submit';
    variant?: string;
    disabled?: boolean;
    onClick?: () => void;
  }) => (
    <button type={type} data-variant={variant} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MythToggle: ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  ),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (t: { message: string; subMessage?: string; tone?: string }) => showToastMock(t),
}));

vi.mock('../parentPortalConstants', () => ({
  DAILY_LIMIT_PRESETS: [15, 30, 45],
  BEDTIME_PRESETS: ['19:00', '19:30'],
  formatTime12h: (t: string) => (t === '19:00' ? '7:00 PM' : '7:30 PM'),
}));

import { BedtimeTab } from '../BedtimeTab';

const baseFamily: FamilySettings = {
  parentName: 'Maria',
  dailyLimitEnabled: true,
  dailyLimitMinutes: 30,
  bedtimeModeEnabled: false,
  bedtimeStoryTime: '19:30',
};

describe('BedtimeTab', () => {
  beforeEach(() => {
    showToastMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('updates daily screen limit, bedtime toggle, bedtime input (including empty fallback), and presets', () => {
    const onUpdateFamilySettings = vi.fn<(patch: Partial<FamilySettings>) => void>();
    const onSetParentPin = vi.fn<
      (newPin: string, currentPin?: string) => Promise<{ ok: boolean; error?: string }>
    >();

    render(
      <BedtimeTab
        family={baseFamily}
        parentPinSet={false}
        onUpdateFamilySettings={onUpdateFamilySettings}
        onSetParentPin={onSetParentPin}
      />,
    );

    expect(screen.getByTestId('offline-mode-card')).toBeInTheDocument();
    expect(screen.getByTestId('gdpr-panel')).toHaveTextContent('parent');

    fireEvent.click(screen.getByRole('switch', { name: 'Enable Daily Screen Limit' }));
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ dailyLimitEnabled: false });

    const btn30 = screen.getByRole('button', { name: '30 min' });
    const btn15 = screen.getByRole('button', { name: '15 min' });
    expect(btn30).toHaveAttribute('data-variant', 'cobalt');
    expect(btn15).toHaveAttribute('data-variant', 'white');
    fireEvent.click(btn15);
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ dailyLimitMinutes: 15 });

    fireEvent.click(screen.getByRole('switch', { name: 'Enable Bedtime Story Mode' }));
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ bedtimeModeEnabled: true });

    const timeInput = screen.getByLabelText('Bedtime Hour:');
    fireEvent.change(timeInput, { target: { value: '20:15' } });
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ bedtimeStoryTime: '20:15' });

    fireEvent.change(timeInput, { target: { value: '' } });
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ bedtimeStoryTime: '19:30' });

    const preset700 = screen.getByRole('button', { name: '7:00 PM' });
    const preset730 = screen.getByRole('button', { name: '7:30 PM' });
    expect(preset730).toHaveAttribute('data-variant', 'gold');
    expect(preset700).toHaveAttribute('data-variant', 'white');
    fireEvent.click(preset700);
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ bedtimeStoryTime: '19:00' });
  });

  it('validates and saves initial Parent Gate PIN when parentPinSet is false and ignores duplicate submit while saving', async () => {
    let resolvePin: ((v: { ok: boolean; error?: string }) => void) | null = null;
    const onSetParentPin = vi.fn<
      (newPin: string, currentPin?: string) => Promise<{ ok: boolean; error?: string }>
    >();

    render(
      <BedtimeTab
        family={baseFamily}
        parentPinSet={false}
        onUpdateFamilySettings={vi.fn<(patch: Partial<FamilySettings>) => void>()}
        onSetParentPin={onSetParentPin}
      />,
    );

    expect(screen.getByText('Not Set Yet')).toBeInTheDocument();
    expect(screen.queryByLabelText('Current 4-Digit PIN')).not.toBeInTheDocument();

    const newPin = screen.getByLabelText('New 4-Digit PIN');
    const confirmPin = screen.getByLabelText('Confirm New 4-Digit PIN');
    const form = newPin.closest('form')!;

    fireEvent.change(newPin, { target: { value: '12a' } });
    expect(newPin).toHaveValue('12');
    fireEvent.submit(form);
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: '4-digit PIN required', tone: 'danger' }),
    );

    fireEvent.change(newPin, { target: { value: '12349' } });
    expect(newPin).toHaveValue('1234');
    fireEvent.change(confirmPin, { target: { value: '9999' } });
    fireEvent.submit(form);
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'PINs do not match', tone: 'danger' }),
    );

    fireEvent.change(confirmPin, { target: { value: '1234' } });
    onSetParentPin.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePin = resolve;
      }),
    );

    fireEvent.submit(form);
    expect(screen.getByRole('button', { name: 'Saving PIN...' })).toBeDisabled();
    fireEvent.submit(form);
    expect(onSetParentPin).toHaveBeenCalledTimes(1);
    expect(onSetParentPin).toHaveBeenCalledWith('1234', undefined);

    resolvePin?.({ ok: true });
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ message: 'Parent Gate PIN saved!', tone: 'olive' }),
      );
    });
    expect(newPin).toHaveValue('');
    expect(confirmPin).toHaveValue('');
  });

  it('validates current PIN when parentPinSet is true and handles error responses and promise rejections', async () => {
    const onSetParentPin = vi.fn<
      (newPin: string, currentPin?: string) => Promise<{ ok: boolean; error?: string }>
    >();

    render(
      <BedtimeTab
        family={baseFamily}
        parentPinSet={true}
        onUpdateFamilySettings={vi.fn<(patch: Partial<FamilySettings>) => void>()}
        onSetParentPin={onSetParentPin}
      />,
    );

    expect(screen.getByText('PIN Active ✓')).toBeInTheDocument();
    const currentPin = screen.getByLabelText('Current 4-Digit PIN');
    const newPin = screen.getByLabelText('New 4-Digit PIN');
    const confirmPin = screen.getByLabelText('Confirm New 4-Digit PIN');
    const form = newPin.closest('form')!;

    fireEvent.change(currentPin, { target: { value: '12x' } });
    fireEvent.change(newPin, { target: { value: '5678' } });
    fireEvent.change(confirmPin, { target: { value: '5678' } });
    fireEvent.submit(form);
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ message: 'Current PIN required', tone: 'danger' }),
    );

    fireEvent.change(currentPin, { target: { value: '1111' } });
    onSetParentPin.mockResolvedValueOnce({ ok: false, error: 'Incorrect current PIN' });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(onSetParentPin).toHaveBeenCalledWith('5678', '1111');
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Could not update Parent Gate PIN',
          subMessage: 'Incorrect current PIN',
          tone: 'danger',
        }),
      );
    });

    onSetParentPin.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          subMessage: 'Please check your current PIN and try again.',
        }),
      );
    });

    onSetParentPin.mockRejectedValueOnce(new Error('PIN service unreachable'));
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          message: 'Could not update Parent Gate PIN',
          subMessage: 'PIN service unreachable',
        }),
      );
    });

    onSetParentPin.mockRejectedValueOnce('unexpected');
    fireEvent.submit(form);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          subMessage: 'Please check your connection and try again.',
        }),
      );
    });
  });
});
