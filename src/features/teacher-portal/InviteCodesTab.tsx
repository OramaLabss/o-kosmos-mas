import { useMemo, useState, type FormEvent } from 'react';
import { Check, Copy, Link2, Mail, Printer, UserPlus } from 'lucide-react';
import { CloudAccountGdprPanel } from '../../components/ui/CloudAccountGdprPanel';
import {
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  getCompanionLabel,
  getWearableLabel,
} from '../../components/ui/MythPrimitives';
import type { Classroom } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import {
  buildInviteUrl,
  copyTextToClipboard,
  formatExpiryLabel,
  type QrFlyerTarget,
} from './teacherPortalUtils';

interface InviteCodesTabProps {
  classroom: Classroom;
  shareableClassUrl: string;
  copiedCode: boolean;
  copiedInviteLink: boolean;
  onCopyClassCode: () => void;
  onCopyClassInviteLink: () => void;
  onOpenQrFlyer: (target: QrFlyerTarget) => void;
}

export function InviteCodesTab({
  classroom,
  shareableClassUrl,
  copiedCode,
  copiedInviteLink,
  onCopyClassCode,
  onCopyClassInviteLink,
  onOpenQrFlyer,
}: InviteCodesTabProps) {
  const parentInvites = usePlatformStore((s) => s.parentInvites);
  const createParentInvite = usePlatformStore((s) => s.createParentInvite);

  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [inviteChildHintInput, setInviteChildHintInput] = useState('');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedPersonalInviteId, setCopiedPersonalInviteId] = useState<string | null>(null);

  const classInvites = useMemo(
    () => parentInvites.filter((inv) => inv.classroomId === classroom.id),
    [parentInvites, classroom.id],
  );

  const handleCreateTrackedInvite = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingInvite(true);
    try {
      const res = await createParentInvite({
        invitedEmail: inviteEmailInput.trim() || undefined,
        childHintName: inviteChildHintInput.trim() || undefined,
      });
      if (!res.ok || !res.invite) {
        showToast({
          message: 'Could not create invite',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setInviteEmailInput('');
      setInviteChildHintInput('');
      showToast({
        message: `Invite ${res.invite.inviteCode} created!`,
        subMessage: res.invite.childHintName
          ? `Ready for ${res.invite.childHintName}'s family.`
          : 'Copy the tracked invite link below to share with parents.',
        tone: 'olive',
      });
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyPersonalInvite = async (inviteId: string, inviteCode: string) => {
    const url = buildInviteUrl(inviteCode);
    await copyTextToClipboard(url);
    setCopiedPersonalInviteId(inviteId);
    showToast({
      message: `Copied invite link (${inviteCode})!`,
      subMessage: url,
      tone: 'olive',
    });
    window.setTimeout(() => {
      setCopiedPersonalInviteId((prev) => (prev === inviteId ? null : prev));
    }, 2200);
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy">
              Reusable Class Invite Link &amp; Code
            </h2>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Share this link or code with all families in {classroom.className}. Parents can join
              during sign-up or inside Parent Corner → School Sync.
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-5 text-center">
            <span className="text-xs font-black uppercase tracking-widest text-aegean-navy-muted">
              {classroom.schoolName} • {classroom.className}
            </span>
            <div className="text-3xl sm:text-4xl font-black tracking-[0.14em] text-aegean-navy tabular-nums">
              {classroom.classCode}
            </div>
            <div className="w-full break-all rounded-xl border border-olympus-gold-border/60 bg-cycladic-white px-3 py-2 text-xs font-bold text-aegean-cobalt">
              {shareableClassUrl}
            </div>
            <div className="flex w-full flex-wrap justify-center gap-2.5">
              <MythButton
                variant="cobalt"
                size="portal"
                icon={
                  copiedInviteLink ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )
                }
                onClick={onCopyClassInviteLink}
              >
                {copiedInviteLink ? 'Link Copied!' : 'Copy Invite Link'}
              </MythButton>
              <MythButton
                variant="white"
                size="portal"
                icon={
                  copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />
                }
                onClick={onCopyClassCode}
              >
                {copiedCode ? `Copied ${classroom.classCode}` : `Copy ${classroom.classCode}`}
              </MythButton>
              <MythButton
                variant="gold"
                size="portal"
                icon={<Printer className="h-4 w-4" />}
                onClick={() =>
                  onOpenQrFlyer({
                    inviteCode: classroom.classCode,
                    inviteUrl: shareableClassUrl,
                    childHintName: null,
                  })
                }
              >
                Print QR Flyer
              </MythButton>
            </div>
          </div>
        </MythCard>

        <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[20px] font-black text-aegean-navy">
                Create Tracked Parent Invite
              </h2>
              <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">
                Generate a unique <strong className="text-aegean-navy">INV-XXXXX</strong> invite
                link so you can see when each family joins.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleCreateTrackedInvite(e)}
            className="flex flex-col gap-3.5"
          >
            <div>
              <label
                htmlFor="invite-child-hint"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Child Name Hint (Optional)
              </label>
              <input
                id="invite-child-hint"
                type="text"
                value={inviteChildHintInput}
                onChange={(e) => setInviteChildHintInput(e.target.value)}
                placeholder="e.g. Sophia M."
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="invite-parent-email"
                className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Parent Email (Optional)
              </label>
              <input
                id="invite-parent-email"
                type="email"
                value={inviteEmailInput}
                onChange={(e) => setInviteEmailInput(e.target.value)}
                placeholder="e.g. parent@example.com"
                className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>

            <MythButton
              type="submit"
              variant="olive"
              size="portal"
              disabled={creatingInvite}
              icon={<Mail className="h-4 w-4" />}
              className="w-full"
            >
              {creatingInvite ? 'Creating Invite Link...' : 'Create Tracked Parent Invite'}
            </MythButton>
          </form>
        </MythCard>
      </div>

      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy">
              Active Tracked Invites ({classInvites.length})
            </h2>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Copy any personal <span className="font-black text-aegean-navy">/invite/INV-XXXXX</span>{' '}
              link and track redemption live.
            </p>
          </div>
          <MythBadge tone="olive" className="tabular-nums">
            {classInvites.filter((i) => Boolean(i.redeemedAt)).length} Joined •{' '}
            {classInvites.filter((i) => !i.redeemedAt).length} Pending
          </MythBadge>
        </div>

        {classInvites.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-6 text-center">
            <p className="text-sm font-black text-aegean-navy">
              No personal tracked invites created yet
            </p>
            <p className="mt-1 text-xs font-bold text-aegean-navy-muted">
              Use &ldquo;Create Tracked Parent Invite&rdquo; above to generate individual invite
              links for families.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {classInvites.map((inv) => {
              const isRedeemed = Boolean(inv.redeemedAt);
              const isCopied = copiedPersonalInviteId === inv.id;
              return (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/45 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-black tracking-wider text-aegean-navy tabular-nums">
                        {inv.inviteCode}
                      </span>
                      {isRedeemed ? (
                        <MythBadge tone="olive">Joined ✓</MythBadge>
                      ) : (
                        <MythBadge tone="gold">Pending</MythBadge>
                      )}
                      {inv.childHintName ? (
                        <span className="text-sm font-extrabold text-aegean-cobalt">
                          • {inv.childHintName}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 truncate text-xs font-bold text-aegean-navy-muted">
                      {inv.invitedEmail ? `${inv.invitedEmail} • ` : ''}
                      /invite/{inv.inviteCode}
                      {inv.expiresAt ? ` • Expires ${formatExpiryLabel(inv.expiresAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap shrink-0 items-center gap-2">
                    <MythButton
                      variant="white"
                      size="sm"
                      icon={
                        isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />
                      }
                      onClick={() => void handleCopyPersonalInvite(inv.id, inv.inviteCode)}
                    >
                      {isCopied ? 'Copied!' : 'Copy /invite Link'}
                    </MythButton>
                    <MythButton
                      variant="gold"
                      size="sm"
                      icon={<Printer className="h-3.5 w-3.5" />}
                      onClick={() =>
                        onOpenQrFlyer({
                          inviteCode: inv.inviteCode,
                          inviteUrl: buildInviteUrl(inv.inviteCode),
                          childHintName: inv.childHintName ?? null,
                        })
                      }
                    >
                      Print QR Flyer
                    </MythButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </MythCard>

      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[20px] font-black text-aegean-navy">
            Connected Families in {classroom.className}
          </h2>
          <MythBadge tone="olive" className="tabular-nums">
            {classroom.connectedFamilies} Families • {classroom.totalStudents} Students
          </MythBadge>
        </div>

        {classroom.students.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-5 text-center text-sm font-bold text-aegean-navy-muted">
            No families linked to {classroom.className} yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {classroom.students.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/50 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <MythAvatar
                    name={student.displayName}
                    wearable={student.wearable}
                    companion={student.companion}
                    size="sm"
                  />
                  <div>
                    <p className="text-[15px] font-black text-aegean-navy">{student.displayName}</p>
                    <p className="text-xs font-bold text-aegean-navy-muted">
                      {getWearableLabel(student.wearable)} • {getCompanionLabel(student.companion)}
                    </p>
                  </div>
                </div>
                <MythBadge tone="olive">Linked ({classroom.classCode})</MythBadge>
              </div>
            ))}
          </div>
        )}
      </MythCard>

      <CloudAccountGdprPanel role="teacher" />
    </section>
  );
}
