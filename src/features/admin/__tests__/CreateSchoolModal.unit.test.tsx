// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockAdminCreateSchool = vi.fn<
  (payload: Record<string, unknown>) => Promise<{
    ok: boolean;
    error?: string;
    teacherJoinCode?: string;
  }>
>();
const mockShowToast = vi.fn<
  (toast: { message: string; subMessage?: string; tone?: string }) => void
>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythModal: ({
    open,
    onClose,
    children,
  }: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
  }) =>
    open ? (
      <div data-testid="myth-modal">
        <button type="button" onClick={onClose}>
          Backdrop Close
        </button>
        {children}
      </div>
    ) : null,
  MythButton: ({
    children,
    onClick,
    type = 'button',
    disabled,
  }: {
    children: ReactNode;
    onClick?: () => void;
    type?: 'button' | 'submit';
    disabled?: boolean;
  }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/platformAdmin', () => ({
  adminCreateSchool: (payload: Record<string, unknown>) => mockAdminCreateSchool(payload),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; subMessage?: string; tone?: string }) =>
    mockShowToast(toast),
}));

vi.mock('../adminUtils', () => ({
  COUNTRY_OPTIONS: [
    { code: 'GB', label: 'GB — United Kingdom' },
    { code: 'GR', label: 'GR — Greece' },
  ],
  parseCsvOrLines: (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  parseOptionalInt: (raw: string) => {
    const n = Number.parseInt(raw.trim(), 10);
    return Number.isNaN(n) || n < 1 ? null : n;
  },
}));

import { CreateSchoolModal } from '../CreateSchoolModal';

describe('CreateSchoolModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('does not render when closed', () => {
    render(
      <CreateSchoolModal
        open={false}
        onClose={vi.fn<() => void>()}
        onCreated={vi.fn<() => Promise<void>>()}
      />,
    );
    expect(screen.queryByTestId('myth-modal')).toBeNull();
  });

  it('ignores form submission when school name is blank or whitespace', () => {
    const { container } = render(
      <CreateSchoolModal
        open
        onClose={vi.fn<() => void>()}
        onCreated={vi.fn<() => Promise<void>>()}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText('e.g. St. Sophia Greek School'), {
      target: { value: '   ' },
    });
    const form = container.querySelector('form')!;
    fireEvent.submit(form);
    expect(mockAdminCreateSchool).not.toHaveBeenCalled();
  });

  it('submits full school payload, shows join code toast, resets fields, and refreshes', async () => {
    const onClose = vi.fn<() => void>();
    const onCreated = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminCreateSchool.mockResolvedValueOnce({
      ok: true,
      teacherJoinCode: 'OLY-999',
    });

    const { rerender } = render(
      <CreateSchoolModal open onClose={onClose} onCreated={onCreated} />,
    );

    fireEvent.change(screen.getByPlaceholderText('e.g. St. Sophia Greek School'), {
      target: { value: '  Olympus School  ' },
    });
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'GR' } });
    fireEvent.change(selects[1], { target: { value: 'trial' } });
    fireEvent.change(selects[2], { target: { value: 'enterprise' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. stsophia.org.uk'), {
      target: { value: 'olympus.gr, alt.gr' },
    });
    fireEvent.change(screen.getByPlaceholderText('eleni@gmail.com, nikos@outlook.com'), {
      target: { value: 'a@olympus.gr, b@olympus.gr' },
    });
    const spinbuttons = screen.getAllByRole('spinbutton');
    fireEvent.change(spinbuttons[0], { target: { value: '12' } });
    fireEvent.change(spinbuttons[1], { target: { value: '250' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. Annual invoice £350, renews Sept 2027'), {
      target: { value: 'Annual billing' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create School' }));

    await waitFor(() => {
      expect(mockAdminCreateSchool).toHaveBeenCalledWith({
        name: '  Olympus School  ',
        countryCode: 'GR',
        accessStatus: 'trial',
        planTier: 'enterprise',
        allowedDomains: ['olympus.gr', 'alt.gr'],
        allowedEmails: ['a@olympus.gr', 'b@olympus.gr'],
        maxTeachers: 12,
        maxStudents: 250,
        adminNotes: 'Annual billing',
      });
    });

    expect(mockShowToast).toHaveBeenCalledWith({
      message: 'Olympus School created!',
      subMessage: 'Teacher Join Code: OLY-999',
      tone: 'olive',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onCreated).toHaveBeenCalledTimes(1);

    rerender(<CreateSchoolModal open onClose={onClose} onCreated={onCreated} />);
    expect(
      (screen.getByPlaceholderText('e.g. St. Sophia Greek School') as HTMLInputElement).value,
    ).toBe('');
  });

  it('shows danger toast when creation fails and supports success without join code', async () => {
    const onClose = vi.fn<() => void>();
    const onCreated = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    mockAdminCreateSchool.mockResolvedValueOnce({ ok: false, error: 'Name already exists' });

    render(<CreateSchoolModal open onClose={onClose} onCreated={onCreated} />);
    fireEvent.change(screen.getByPlaceholderText('e.g. St. Sophia Greek School'), {
      target: { value: 'Delphi Academy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create School' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Could not create school',
        subMessage: 'Name already exists',
        tone: 'danger',
      });
    });
    expect(onClose).not.toHaveBeenCalled();

    mockAdminCreateSchool.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole('button', { name: 'Create School' }));

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Delphi Academy created!',
        subMessage: undefined,
        tone: 'olive',
      });
    });
  });

  it('blocks backdrop close while creating and allows close when idle', async () => {
    let resolveCreate!: (v: { ok: boolean }) => void;
    mockAdminCreateSchool.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );
    const onClose = vi.fn<() => void>();
    const onCreated = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    render(<CreateSchoolModal open onClose={onClose} onCreated={onCreated} />);
    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByPlaceholderText('e.g. St. Sophia Greek School'), {
      target: { value: 'Parthenon Prep' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create School' }));
    expect(screen.getByRole('button', { name: 'Creating...' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Backdrop Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    resolveCreate({ ok: true });
    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledTimes(1);
    });
  });
});
