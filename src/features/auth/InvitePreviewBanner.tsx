import type { FormEvent } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { InvitePreview } from '../../core/types';

interface InviteLookupSectionProps {
  inviteLookupInput: string;
  onInviteLookupInputChange: (value: string) => void;
  inviteLoading: boolean;
  inviteError: string | null;
  onSubmit: (e: FormEvent) => void;
}

export function InviteLookupSection({
  inviteLookupInput,
  onInviteLookupInputChange,
  inviteLoading,
  inviteError,
  onSubmit,
}: InviteLookupSectionProps) {
  return (
    <section
      aria-label="School Invite Code Lookup"
      className="myth-panel-static rounded-[22px] bg-cycladic-white p-4"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <label
            htmlFor="school-invite-lookup"
            className="block text-[13px] font-extrabold text-aegean-navy"
          >
            Enter your teacher&apos;s Class Code or Invite Code (e.g. MYT-4821 or INV-7XK29)
          </label>
          <input
            id="school-invite-lookup"
            type="text"
            value={inviteLookupInput}
            onChange={(e) => onInviteLookupInputChange(e.target.value.toUpperCase())}
            placeholder="MYT-XXXX or INV-XXXXX"
            className="mt-1.5 w-full rounded-xl border-2 border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[15px] font-extrabold uppercase tracking-wider text-aegean-navy placeholder:font-bold placeholder:normal-case placeholder:tracking-normal placeholder:text-aegean-navy-muted/65 focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:pt-5">
          <MythButton type="submit" variant="gold" size="portal" disabled={inviteLoading}>
            {inviteLoading ? 'Checking...' : 'Preview Invite'}
          </MythButton>
        </div>
      </form>

      {inviteError ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border-2 border-olympus-gold-border bg-olympus-cream px-3.5 py-2.5 text-[13.5px] font-bold text-aegean-navy"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-olympus-gold-dark" />
          <span>{inviteError}</span>
        </div>
      ) : null}
    </section>
  );
}

interface InvitePreviewBannerProps {
  invitePreview: InvitePreview;
  fallbackCode: string;
}

export function InvitePreviewBanner({ invitePreview, fallbackCode }: InvitePreviewBannerProps) {
  if (!invitePreview.ok) return null;

  return (
    <section
      aria-label="Class Invitation"
      className="rounded-[22px] border-2 border-olympus-gold-border bg-olympus-cream p-4 text-aegean-navy"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {invitePreview.schoolName ? (
            <SchoolLogoAvatar
              schoolName={invitePreview.schoolName}
              logoUrl={invitePreview.schoolLogoUrl}
              size="lg"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
              <Sparkles className="h-5 w-5" />
            </div>
          )}
          <div>
            <p className="text-[16px] font-black text-aegean-navy sm:text-[17px]">
              {invitePreview.schoolName
                ? `Welcome to ${invitePreview.schoolName} on Mythiko Chorio!`
                : `You're invited to join ${invitePreview.className}`}
            </p>
            <p className="mt-0.5 text-[13.5px] font-bold text-aegean-navy-muted">
              {invitePreview.schoolName && invitePreview.className ? (
                <>
                  Class: <span className="text-aegean-navy">{invitePreview.className}</span> •{' '}
                </>
              ) : null}
              Teacher:{' '}
              <span className="text-aegean-navy">{invitePreview.teacherDisplayName}</span>
              {invitePreview.childHintName ? (
                <>
                  {' '}
                  • For explorer:{' '}
                  <span className="text-aegean-navy">{invitePreview.childHintName}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <MythBadge tone="gold">Code: {invitePreview.code ?? fallbackCode}</MythBadge>
      </div>
    </section>
  );
}
