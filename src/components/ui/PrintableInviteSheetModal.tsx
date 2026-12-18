import { useEffect, useMemo, useState } from 'react';
import { Copy, Mail, MessageSquare, Printer, X } from 'lucide-react';
import QRCode from 'qrcode';
import { sanitizeSafeImageUrl } from '../../core/urlSafety';
import { showToast } from '../../store/useToastStore';
import { MythButton, MythModal } from './MythPrimitives';
import { SchoolLogoAvatar } from './SchoolBrandBadge';

export interface PrintableInviteSheetModalProps {
  open: boolean;
  onClose: () => void;
  schoolName: string;
  schoolLogoUrl?: string | null;
  className: string;
  teacherDisplayName: string;
  inviteCode: string;
  inviteUrl: string;
  childHintName?: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function PrintableInviteSheetModal({
  open,
  onClose,
  schoolName,
  schoolLogoUrl,
  className,
  teacherDisplayName,
  inviteCode,
  inviteUrl,
  childHintName,
}: PrintableInviteSheetModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  useEffect(() => {
    if (!open || !inviteUrl) return;
    let cancelled = false;

    void QRCode.toDataURL(inviteUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0F2942',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrError(null);
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl('');
          setQrError('Could not generate QR preview.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, inviteUrl]);

  const bilingualShareMessage = useMemo(() => {
    const explorerLine = childHintName ? ` for ${childHintName}` : '';
    return [
      `Γεια σας! Hello from ${schoolName} (${className}, ${teacherDisplayName})!`,
      `Join our Greek learning classroom on Mythiko Chorio (Μυθικό Χωριό)${explorerLine}:`,
      `Link: ${inviteUrl}`,
      `Invite Code: ${inviteCode}`,
      `1. Tap the link → 2. Create a free Parent account → 3. Add your child (linked automatically!).`,
    ].join('\n');
  }, [schoolName, className, teacherDisplayName, inviteUrl, inviteCode, childHintName]);

  const mailtoHref = useMemo(() => {
    const subject = `Mythiko Chorio × ${schoolName} — Join ${className} (${inviteCode})`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bilingualShareMessage)}`;
  }, [schoolName, className, inviteCode, bilingualShareMessage]);

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(bilingualShareMessage);
      setCopiedWhatsApp(true);
      showToast({
        message: 'Parent message copied!',
        subMessage: 'Ready to paste into WhatsApp, Viber, or SMS.',
        tone: 'olive',
      });
      window.setTimeout(() => setCopiedWhatsApp(false), 2200);
    } catch {
      showToast({
        message: 'Could not copy message',
        subMessage: 'Please copy the invite URL and code manually.',
        tone: 'danger',
      });
    }
  };

  const handlePrintFlyer = () => {
    if (typeof window === 'undefined') return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast({
        message: 'Popups blocked',
        subMessage: 'Please allow popups for this site to print or save as PDF.',
        tone: 'danger',
      });
      return;
    }

    const safeSchool = escapeHtml(schoolName);
    const safeClass = escapeHtml(className);
    const safeTeacher = escapeHtml(teacherDisplayName);
    const safeCode = escapeHtml(inviteCode);
    const safeUrl = escapeHtml(inviteUrl);
    const safeChildHint = childHintName ? escapeHtml(childHintName) : '';
    const validatedLogo = sanitizeSafeImageUrl(schoolLogoUrl);
    const safeLogo = validatedLogo ? escapeHtml(validatedLogo) : '';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Mythiko Chorio × ${safeSchool} — Parent Invite (${safeCode})</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4 portrait; margin: 16mm; }
    body {
      margin: 0;
      padding: 24px;
      font-family: ui-rounded, 'Nunito', system-ui, -apple-system, sans-serif;
      color: #0B2545;
      background: #FFFFFF;
    }
    .sheet {
      max-width: 660px;
      margin: 0 auto;
      border: 3px solid #0B4F9C;
      border-radius: 24px;
      padding: 28px;
      background: #FFFFFF;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 2px solid #BFD8F6;
    }
    .brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .school-logo {
      width: 56px;
      height: 56px;
      object-fit: contain;
      border-radius: 12px;
      border: 2px solid #BFD8F6;
      padding: 4px;
      background: #FFFFFF;
    }
    .brand-eyebrow {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #0B4F9C;
    }
    .brand-title {
      font-size: 22px;
      font-weight: 900;
      color: #0B2545;
      margin: 2px 0 0;
    }
    .meta-box {
      margin-top: 18px;
      background: #EDF5FF;
      border: 2px solid #BFD8F6;
      border-radius: 16px;
      padding: 14px 18px;
    }
    .meta-class {
      font-size: 18px;
      font-weight: 900;
      color: #0B2545;
    }
    .meta-sub {
      margin-top: 4px;
      font-size: 14px;
      font-weight: 700;
      color: #334E6E;
    }
    .explorer-pill {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #FBBF24;
      border: 2px solid #D97706;
      color: #0B2545;
      font-size: 13px;
      font-weight: 900;
    }
    .qr-section {
      margin: 22px 0;
      padding: 22px;
      border-radius: 20px;
      border: 2px solid #D97706;
      background: #FFFBEB;
      text-align: center;
    }
    .qr-img {
      width: 220px;
      height: 220px;
      border-radius: 12px;
      border: 2px solid #FFFFFF;
      background: #FFFFFF;
      display: block;
      margin: 0 auto 14px;
    }
    .code-label {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #334E6E;
    }
    .code-value {
      margin-top: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 32px;
      font-weight: 900;
      letter-spacing: 0.14em;
      color: #0B2545;
    }
    .url-box {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid #D97706;
      background: #FFFFFF;
      font-size: 13px;
      font-weight: 800;
      color: #0B4F9C;
      word-break: break-all;
    }
    .steps {
      margin-top: 18px;
      padding: 16px 20px;
      border-radius: 16px;
      border: 2px solid #BFD8F6;
      background: #FFFFFF;
    }
    .steps-title {
      font-size: 14px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #0B4F9C;
      margin: 0 0 10px;
    }
    .step-item {
      margin: 6px 0;
      font-size: 14px;
      font-weight: 800;
      color: #0B2545;
    }
    .footer {
      margin-top: 16px;
      text-align: center;
      font-size: 12px;
      font-weight: 700;
      color: #334E6E;
    }
    @media print {
      body { padding: 0; }
      .sheet { border-width: 2px; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand-row">
        ${safeLogo ? `<img src="${safeLogo}" alt="${safeSchool} logo" class="school-logo" />` : ''}
        <div>
          <div class="brand-eyebrow">School-Bag Parent Invite • Πρόσκληση Γονέων</div>
          <h1 class="brand-title">Mythiko Chorio × ${safeSchool}</h1>
        </div>
      </div>
    </div>

    <div class="meta-box">
      <div class="meta-class">${safeClass}</div>
      <div class="meta-sub">Teacher: ${safeTeacher} • Μυθικό Χωριό (Ages 4–7 Greek Learning)</div>
      ${safeChildHint ? `<div class="explorer-pill">For explorer: ${safeChildHint}</div>` : ''}
    </div>

    <div class="qr-section">
      ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR Code for ${safeCode}" class="qr-img" />` : ''}
      <div class="code-label">Classroom Invite Code</div>
      <div class="code-value">${safeCode}</div>
      <div class="url-box">${safeUrl}</div>
    </div>

    <div class="steps">
      <div class="steps-title">How to Join in 3 Simple Steps</div>
      <div class="step-item">1. Scan the QR code above or visit the link on your phone or tablet.</div>
      <div class="step-item">2. Create a free Parent account (or sign in to your existing account).</div>
      <div class="step-item">3. Add your child — they will be linked to ${safeClass} automatically!</div>
    </div>

    <div class="footer">
      Mythiko Chorio (Μυθικό Χωριό) × ${safeSchool} • Safe, ad-free classroom sync
    </div>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 180);
    });
  </script>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
  };

  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="printable-invite-sheet-title"
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="printable-invite-sheet-title" className="text-xl font-black text-aegean-navy">
            School-Bag Parent Invite Flyer
          </h2>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Πρόσκληση Γονέων • Print, save as PDF, or share via WhatsApp &amp; Email
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close printable invite sheet"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Co-branded Flyer Preview */}
      <div className="mt-4 rounded-[22px] border-2 border-aegean-cobalt bg-cycladic-white p-5">
        {/* Mythiko Chorio × School Header */}
        <div className="flex items-center gap-3 border-b-2 border-aegean-border pb-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-olympus-gold bg-cycladic-white p-1">
            <img
              src="/images/mythiko/temple_crest.png"
              alt="Mythiko Chorio crest"
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>
          <span className="text-base font-black text-aegean-cobalt">×</span>
          <SchoolLogoAvatar schoolName={schoolName} logoUrl={schoolLogoUrl} size="sm" />
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wider text-aegean-cobalt">
              Mythiko Chorio × Partner School
            </p>
            <p className="truncate text-base font-black text-aegean-navy">{schoolName}</p>
          </div>
        </div>

        {/* Class & Teacher Info */}
        <div className="mt-3.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 px-4 py-3">
          <p className="text-[15px] font-black text-aegean-navy">{className}</p>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Teacher: {teacherDisplayName}
          </p>
          {childHintName ? (
            <span className="mt-2 inline-flex items-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-3 py-0.5 text-xs font-black text-aegean-navy">
              For explorer: {childHintName}
            </span>
          ) : null}
        </div>

        {/* Centered QR + Code + URL */}
        <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4 text-center">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR code for invite ${inviteCode}`}
              className="h-44 w-44 rounded-xl border-2 border-cycladic-white bg-cycladic-white object-contain"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center rounded-xl border-2 border-aegean-border bg-cycladic-white p-3 text-xs font-bold text-aegean-navy-muted">
              {qrError ?? 'Generating QR code...'}
            </div>
          )}

          <p className="mt-3 text-[11px] font-black uppercase tracking-widest text-aegean-navy-muted">
            Invite Code
          </p>
          <p className="mt-0.5 font-mono text-2xl font-black tracking-[0.14em] text-aegean-navy">
            {inviteCode}
          </p>
          <p className="mt-2 w-full break-all rounded-xl border border-olympus-gold-border/60 bg-cycladic-white px-3 py-1.5 text-xs font-bold text-aegean-cobalt">
            {inviteUrl}
          </p>
        </div>

        {/* 3 Simple Steps */}
        <div className="mt-4 rounded-2xl border-2 border-aegean-border bg-aegean-mist/40 px-4 py-3">
          <p className="text-[11px] font-black uppercase tracking-wider text-aegean-cobalt">
            For Parents • 3 Simple Steps
          </p>
          <p className="mt-1.5 text-xs font-extrabold leading-relaxed text-aegean-navy">
            1. Scan QR or visit link → 2. Create a free Parent account → 3. Add your child — linked automatically!
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <MythButton
          variant="cobalt"
          size="portal"
          icon={<Printer className="h-4 w-4" />}
          onClick={handlePrintFlyer}
        >
          Print / Save PDF
        </MythButton>
        <MythButton
          variant="olive"
          size="portal"
          icon={copiedWhatsApp ? <Copy className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
          onClick={() => void handleCopyWhatsApp()}
        >
          {copiedWhatsApp ? 'Copied Message!' : 'Copy WhatsApp / SMS'}
        </MythButton>
        <a
          href={mailtoHref}
          className="myth-tactile myth-btn-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-[15px] font-extrabold leading-none no-underline"
        >
          <Mail className="h-4 w-4 shrink-0" />
          <span>Email Draft</span>
        </a>
      </div>
    </MythModal>
  );
}
