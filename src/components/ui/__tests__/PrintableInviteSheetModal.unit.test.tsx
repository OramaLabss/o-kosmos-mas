// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const toDataURLMock = vi.fn<(text: string, opts: object) => Promise<string>>();
const sanitizeSafeImageUrlMock = vi.fn<(url?: string | null) => string | null>();
const showToastMock = vi.fn<(opts: { message: string; subMessage?: string; tone: string }) => void>();

vi.mock('lucide-react', () => ({
  Copy: () => <svg data-testid="icon-copy" />,
  Mail: () => <svg data-testid="icon-mail" />,
  MessageSquare: () => <svg data-testid="icon-msg" />,
  Printer: () => <svg data-testid="icon-printer" />,
  X: () => <svg data-testid="icon-x" />,
}));

vi.mock('qrcode', () => ({
  default: {
    toDataURL: (text: string, opts: object) => toDataURLMock(text, opts),
  },
}));

vi.mock('../../../core/urlSafety', () => ({
  sanitizeSafeImageUrl: (url?: string | null) => sanitizeSafeImageUrlMock(url),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (opts: { message: string; subMessage?: string; tone: string }) => showToastMock(opts),
}));

vi.mock('../MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    icon,
  }: {
    children: ReactNode;
    onClick?: () => void;
    icon?: ReactNode;
  }) => (
    <button type="button" onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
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
      <div role="dialog" aria-labelledby={ariaLabelledBy} data-testid="myth-modal">
        <button type="button" aria-label="backdrop-close" onClick={onClose} />
        {children}
      </div>
    ) : null,
}));

vi.mock('../SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) => (
    <div data-testid="school-logo-avatar" data-logo={logoUrl ?? ''}>
      {schoolName}
    </div>
  ),
}));

import { PrintableInviteSheetModal } from '../PrintableInviteSheetModal';

const BASE_PROPS = {
  open: true,
  onClose: vi.fn<() => void>(),
  schoolName: 'Athena <School> & "Friends"',
  schoolLogoUrl: 'https://cdn.example.com/logo.png',
  className: "Grade 1 'A'",
  teacherDisplayName: 'Ms. Maria',
  inviteCode: 'MYTH-1234',
  inviteUrl: 'https://mythiko.test/join/MYTH-1234',
};

describe('PrintableInviteSheetModal', () => {
  beforeEach(() => {
    BASE_PROPS.onClose = vi.fn<() => void>();
    toDataURLMock.mockReset();
    sanitizeSafeImageUrlMock.mockReset();
    showToastMock.mockReset();
    sanitizeSafeImageUrlMock.mockImplementation((url) =>
      url && url.startsWith('https://') ? url : null,
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('does not render modal or generate QR when closed or missing inviteUrl', () => {
    const { rerender } = render(<PrintableInviteSheetModal {...BASE_PROPS} open={false} />);
    expect(screen.queryByTestId('myth-modal')).not.toBeInTheDocument();
    expect(toDataURLMock).not.toHaveBeenCalled();

    rerender(<PrintableInviteSheetModal {...BASE_PROPS} open={true} inviteUrl="" />);
    expect(screen.getByTestId('myth-modal')).toBeInTheDocument();
    expect(screen.getByText('Generating QR code...')).toBeInTheDocument();
    expect(toDataURLMock).not.toHaveBeenCalled();
  });

  it('generates and displays QR code, childHintName badge, and mailto link', async () => {
    toDataURLMock.mockResolvedValue('data:image/png;base64,QRDATA');

    render(<PrintableInviteSheetModal {...BASE_PROPS} childHintName="Elena" />);

    expect(await screen.findByAltText('QR code for invite MYTH-1234')).toHaveAttribute(
      'src',
      'data:image/png;base64,QRDATA',
    );
    expect(screen.getByText('For explorer: Elena')).toBeInTheDocument();
    expect(screen.getByText('MYTH-1234')).toBeInTheDocument();

    const mailLink = screen.getByRole('link', { name: 'Email Draft' });
    const href = mailLink.getAttribute('href') ?? '';
    expect(href).toContain('mailto:?subject=');
    expect(decodeURIComponent(href)).toContain('for Elena');
    expect(decodeURIComponent(href)).toContain('MYTH-1234');
  });

  it('shows QR error message when QRCode.toDataURL rejects', async () => {
    toDataURLMock.mockRejectedValue(new Error('QR failed'));

    render(<PrintableInviteSheetModal {...BASE_PROPS} />);

    expect(await screen.findByText('Could not generate QR preview.')).toBeInTheDocument();
  });

  it('ignores late QR resolution/rejection after unmount', async () => {
    let resolveQr!: (val: string) => void;
    toDataURLMock.mockReturnValueOnce(new Promise<string>((r) => { resolveQr = r; }));

    const { unmount } = render(<PrintableInviteSheetModal {...BASE_PROPS} />);
    unmount();
    await act(async () => {
      resolveQr('data:image/png;base64,LATE');
      await Promise.resolve();
    });

    let rejectQr!: (err: Error) => void;
    toDataURLMock.mockReturnValueOnce(new Promise<string>((_, rej) => { rejectQr = rej; }));
    const second = render(<PrintableInviteSheetModal {...BASE_PROPS} />);
    second.unmount();
    await act(async () => {
      rejectQr(new Error('late error'));
      await Promise.resolve();
    });

    expect(toDataURLMock).toHaveBeenCalledTimes(2);
  });

  it('copies bilingual WhatsApp message, toggles button label, resets after timeout, and handles clipboard errors', async () => {
    vi.useFakeTimers();
    toDataURLMock.mockResolvedValue('data:image/png;base64,QR');
    const writeTextMock = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(<PrintableInviteSheetModal {...BASE_PROPS} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copy WhatsApp \/ SMS/i }));
      await Promise.resolve();
    });

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock.mock.calls[0][0]).toContain('MYTH-1234');
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Parent message copied!',
      subMessage: 'Ready to paste into WhatsApp, Viber, or SMS.',
      tone: 'olive',
    });
    expect(screen.getByRole('button', { name: /Copied Message!/i })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(screen.getByRole('button', { name: /Copy WhatsApp \/ SMS/i })).toBeInTheDocument();

    writeTextMock.mockRejectedValueOnce(new Error('denied'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copy WhatsApp \/ SMS/i }));
      await Promise.resolve();
    });

    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Could not copy message',
      subMessage: 'Please copy the invite URL and code manually.',
      tone: 'danger',
    });
  });

  it('opens a print window with HTML-escaped values and sanitized logo, and handles popup blocker', async () => {
    toDataURLMock.mockResolvedValue('data:image/png;base64,QRPRINT');
    const docOpen = vi.fn<() => void>();
    const docWrite = vi.fn<(html: string) => void>();
    const docClose = vi.fn<() => void>();
    const winFocus = vi.fn<() => void>();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({
      document: { open: docOpen, write: docWrite, close: docClose },
      focus: winFocus,
    } as unknown as Window);

    const { rerender } = render(<PrintableInviteSheetModal {...BASE_PROPS} childHintName="Nikos <kid>" />);
    await screen.findByAltText('QR code for invite MYTH-1234');

    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(openSpy).toHaveBeenCalledWith('', '_blank');
    expect(docOpen).toHaveBeenCalledTimes(1);
    expect(docWrite).toHaveBeenCalledTimes(1);
    expect(docClose).toHaveBeenCalledTimes(1);
    expect(winFocus).toHaveBeenCalledTimes(1);

    const html = docWrite.mock.calls[0][0];
    expect(html).toContain('Athena &lt;School&gt; &amp; &quot;Friends&quot;');
    expect(html).toContain('Grade 1 &#39;A&#39;');
    expect(html).toContain('For explorer: Nikos &lt;kid&gt;');
    expect(html).toContain('src="https://cdn.example.com/logo.png"');
    expect(html).toContain('src="data:image/png;base64,QRPRINT"');

    // Unsafe logo URL and no childHintName omit logo and explorer pill
    rerender(
      <PrintableInviteSheetModal
        {...BASE_PROPS}
        schoolLogoUrl="javascript:alert(1)"
        childHintName={null}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    const htmlUnsafe = docWrite.mock.calls[1][0];
    expect(htmlUnsafe).not.toContain('javascript:alert(1)');
    expect(htmlUnsafe).not.toContain('class="school-logo"');
    expect(htmlUnsafe).not.toContain('For explorer:');

    // Popup blocked
    openSpy.mockReturnValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(showToastMock).toHaveBeenCalledWith({
      message: 'Popups blocked',
      subMessage: 'Please allow popups for this site to print or save as PDF.',
      tone: 'danger',
    });
  });

  it('omits QR image in printed flyer when QR generation failed and closes via X button', async () => {
    toDataURLMock.mockRejectedValue(new Error('nope'));
    const docWrite = vi.fn<(html: string) => void>();
    vi.spyOn(window, 'open').mockReturnValue({
      document: { open: vi.fn<() => void>(), write: docWrite, close: vi.fn<() => void>() },
      focus: vi.fn<() => void>(),
    } as unknown as Window);

    render(<PrintableInviteSheetModal {...BASE_PROPS} />);
    await waitFor(() => {
      expect(screen.getByText('Could not generate QR preview.')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(docWrite.mock.calls[0][0]).not.toContain('class="qr-img"');

    fireEvent.click(screen.getByRole('button', { name: 'Close printable invite sheet' }));
    expect(BASE_PROPS.onClose).toHaveBeenCalledTimes(1);
  });
});
