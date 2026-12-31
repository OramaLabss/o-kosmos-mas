// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SchoolSummary } from '../../../core/types';

const updateSchoolBrandingMock = vi.fn<
  (payload: {
    schoolName: string;
    logoFile: File | null;
    clearLogo: boolean;
  }) => Promise<{ ok: boolean; error?: string; school?: SchoolSummary }>
>();
const showToastMock = vi.fn<(payload: unknown) => void>();
const validateSchoolLogoFileMock = vi.fn<(file: File) => string | null>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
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
  MythModal: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) => (
    <div data-testid="logo-avatar" data-name={schoolName} data-url={logoUrl ?? ''} />
  ),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: (
    selector: (s: { updateSchoolBranding: typeof updateSchoolBrandingMock }) => unknown,
  ) => selector({ updateSchoolBranding: updateSchoolBrandingMock }),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: unknown) => showToastMock(payload),
}));

vi.mock('../teacherPortalUtils', () => ({
  validateSchoolLogoFile: (file: File) => validateSchoolLogoFileMock(file),
}));

import { SchoolBrandingModal } from '../SchoolBrandingModal';

const adminSchool: SchoolSummary = {
  id: 'sch-1',
  name: 'St. Sophia',
  logoUrl: 'https://example.com/logo.png',
  countryCode: 'GB',
  teacherJoinCode: 'SCH-1',
  role: 'school_admin',
  accessStatus: 'active',
};

describe('SchoolBrandingModal', () => {
  const createObjectURL = vi.fn<(file: Blob) => string>(() => 'blob:preview');
  const revokeObjectURL = vi.fn<(url: string) => void>();

  beforeEach(() => {
    vi.clearAllMocks();
    validateSchoolLogoFileMock.mockReturnValue(null);
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
  });

  afterEach(() => {
    cleanup();
  });

  it('stays hidden when closed or user is not school_admin', () => {
    const { rerender } = render(
      <SchoolBrandingModal open={false} school={adminSchool} onClose={vi.fn<() => void>()} />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <SchoolBrandingModal
        open
        school={{ ...adminSchool, role: 'teacher' }}
        onClose={vi.fn<() => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('validates logo upload, previews valid file, removes logo, and revokes blob URL', () => {
    const onClose = vi.fn<() => void>();
    const { unmount } = render(
      <SchoolBrandingModal open school={adminSchool} onClose={onClose} />,
    );

    const fileInput = screen.getByLabelText('Upload new school logo') as HTMLInputElement;
    fireEvent.click(screen.getByRole('button', { name: 'Upload New Logo' }));

    // empty selection ignored
    fireEvent.change(fileInput, { target: { files: [] } });
    expect(validateSchoolLogoFileMock).not.toHaveBeenCalled();

    // invalid file triggers toast
    const badFile = new File(['bad'], 'bad.svg', { type: 'image/svg+xml' });
    validateSchoolLogoFileMock.mockReturnValueOnce('Invalid type');
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Invalid school logo',
      subMessage: 'Invalid type',
      tone: 'danger',
    });

    // valid file shows preview
    const goodFile = new File(['png'], 'crest.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });
    expect(screen.getByTestId('logo-avatar')).toHaveAttribute('data-url', 'blob:preview');
    expect(screen.getByText('crest.png')).toBeInTheDocument();

    // removing logo clears preview and hides Remove Logo button
    fireEvent.click(screen.getByRole('button', { name: 'Remove Logo' }));
    expect(screen.getByTestId('logo-avatar')).toHaveAttribute('data-url', '');
    expect(screen.queryByRole('button', { name: 'Remove Logo' })).not.toBeInTheDocument();

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('handles blank name validation, save failure, save success, and close button', async () => {
    const onClose = vi.fn<() => void>();
    render(<SchoolBrandingModal open school={adminSchool} onClose={onClose} />);

    const nameInput = screen.getByLabelText('School Name');
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.submit(nameInput.closest('form')!);
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'School name required', tone: 'danger' }),
    );
    expect(screen.getByTestId('logo-avatar')).toHaveAttribute('data-name', '   ');

    fireEvent.change(nameInput, { target: { value: '' } });
    expect(screen.getByTestId('logo-avatar')).toHaveAttribute('data-name', 'St. Sophia');

    fireEvent.change(nameInput, { target: { value: 'Acropolis Academy' } });
    updateSchoolBrandingMock.mockResolvedValueOnce({ ok: false });
    fireEvent.submit(nameInput.closest('form')!);
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Could not update school branding',
          subMessage: 'Please try again.',
          tone: 'danger',
        }),
      );
    });

    updateSchoolBrandingMock.mockResolvedValueOnce({ ok: true });
    fireEvent.submit(nameInput.closest('form')!);
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(showToastMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: 'School branding updated!',
        subMessage: 'Acropolis Academy is now live across your classrooms & parent invites.',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close school branding modal' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('uses updated school name from response and blocks close while saving', async () => {
    let resolveSave!: (value: { ok: boolean; school?: SchoolSummary }) => void;
    updateSchoolBrandingMock.mockReturnValueOnce(
      new Promise((r) => {
        resolveSave = r;
      }),
    );
    const onClose = vi.fn<() => void>();
    render(<SchoolBrandingModal open school={adminSchool} onClose={onClose} />);

    fireEvent.submit(screen.getByLabelText('School Name').closest('form')!);
    fireEvent.click(screen.getByRole('button', { name: 'Close school branding modal' }));
    expect(onClose).not.toHaveBeenCalled();

    resolveSave({ ok: true, school: { ...adminSchool, name: 'Returned Name' } });
    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          subMessage: 'Returned Name is now live across your classrooms & parent invites.',
        }),
      );
    });
  });
});
