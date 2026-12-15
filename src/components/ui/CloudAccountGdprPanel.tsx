import { useState, type FormEvent } from 'react';
import { Cloud, CloudOff, Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  deleteCloudFamilyData,
  exportCloudFamilyData,
  signInWithEmail,
  signOutAccount,
  signUpAdultAccount,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { MythBadge, MythButton, MythCard, MythModal } from './MythPrimitives';

export function CloudAccountGdprPanel({ role }: { role: 'parent' | 'teacher' }) {
  const authUser = usePlatformStore((s) => s.authUser);
  const teacherOwnsCloudClassroom = usePlatformStore((s) => s.teacherOwnsCloudClassroom);
  const cloudCatalogReady = usePlatformStore((s) => s.cloudCatalogReady);
  const cloudFables = usePlatformStore((s) => s.cloudFables);
  const cloudWordCount = usePlatformStore((s) => s.cloudWordCount);
  const family = usePlatformStore((s) => s.family);
  const children = usePlatformStore((s) => s.children);
  const setAuthSession = usePlatformStore((s) => s.setAuthSession);
  const createTeacherClassroom = usePlatformStore((s) => s.createTeacherClassroom);
  const resetDemoData = usePlatformStore((s) => s.resetDemoData);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState(
    role === 'teacher' ? 'Ms. Patel' : family.parentName,
  );
  const [schoolName, setSchoolName] = useState('Oakwood Primary');
  const [className, setClassName] = useState('Year 2');
  const [creatingClass, setCreatingClass] = useState(false);
  const [gdprAccepted, setGdprAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithEmail(email, password);
        if (!res.ok) {
          showToast({ message: 'Sign-in failed', subMessage: res.error, tone: 'danger' });
        } else if (res.user) {
          await setAuthSession(res.user);
          showToast({
            message: 'Connected to EU Cloud (Paris)',
            subMessage: res.user.email,
            tone: 'olive',
          });
          setPassword('');
        }
      } else {
        const res = await signUpAdultAccount({
          email,
          password,
          displayName,
          role,
          gdprConsentAccepted: gdprAccepted,
        });
        if (!res.ok) {
          showToast({ message: 'Account creation failed', subMessage: res.error, tone: 'danger' });
        } else if (res.needsConfirmation) {
          showToast({
            message: 'Check your email to confirm',
            subMessage: 'EU GDPR consent will activate once verified.',
            tone: 'cobalt',
          });
        } else if (res.user) {
          await setAuthSession(res.user);
          showToast({
            message: 'EU Account Created & Synced!',
            subMessage: 'GDPR Art. 8 consent recorded.',
            tone: 'olive',
          });
          setPassword('');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportJson = async () => {
    let payload: unknown;
    if (authUser && isSupabaseConfigured) {
      const res = await exportCloudFamilyData();
      if (!res.ok) {
        showToast({ message: 'Export failed', subMessage: res.error, tone: 'danger' });
        return;
      }
      payload = res.payload;
    } else {
      payload = {
        exported_at: new Date().toISOString(),
        mode: 'local-demo',
        family: {
          parentName: family.parentName,
          dailyLimitMinutes: family.dailyLimitMinutes,
          bedtimeStoryTime: family.bedtimeStoryTime,
        },
        children,
      };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mythiko-chorio-family-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    showToast({
      message: 'Family Data Exported (JSON)',
      subMessage: 'GDPR Right of Access download started.',
      tone: 'olive',
    });
  };

  const handleDeleteData = async () => {
    if (authUser && isSupabaseConfigured) {
      const res = await deleteCloudFamilyData();
      if (!res.ok) {
        showToast({ message: 'Deletion failed', subMessage: res.error, tone: 'danger' });
        return;
      }
    }
    resetDemoData();
    setConfirmDeleteOpen(false);
    showToast({
      message: 'Family Data Deleted',
      subMessage: 'All child profiles & progress have been erased.',
      tone: 'cobalt',
    });
  };

  return (
    <MythCard className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            {cloudCatalogReady ? (
              <Cloud className="h-5 w-5 text-olive-green" />
            ) : (
              <CloudOff className="h-5 w-5 text-aegean-navy-muted" />
            )}
            <h3 className="text-[19px] font-black text-aegean-navy">
              EU Cloud Sync &amp; GDPR-K Privacy
            </h3>
          </div>
          <p className="mt-1 text-[13.5px] font-bold text-aegean-navy-muted">
            Hosted in Paris (eu-west-3) • Pseudonymous child profiles only (no child accounts, no
            stored voice recordings).
          </p>
        </div>

        <MythBadge tone={cloudCatalogReady ? 'olive' : 'cobalt'}>
          {cloudCatalogReady
            ? `EU Live • ${cloudFables.length} Stories • ${cloudWordCount} Words`
            : 'Offline PWA Mode'}
        </MythBadge>
      </div>

      {authUser ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-olive-green/30 bg-olive-tint px-4 py-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-olive-green" />
            <div>
              <div className="text-[14.5px] font-black text-aegean-navy">
                Signed in as {authUser.email}
              </div>
              <div className="text-[12.5px] font-bold text-olive-green">
                Cloud sync active • GDPR consent logged
              </div>
            </div>
          </div>
          <MythButton
            variant="white"
            size="sm"
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => {
              void signOutAccount().then(() => {
                void setAuthSession(null);
                showToast({ message: 'Signed out', subMessage: 'Switched to local demo mode', tone: 'cobalt' });
              });
            }}
          >
            Sign Out
          </MythButton>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[14px] font-black text-aegean-navy">
              {mode === 'signin'
                ? `Sign in to your ${role === 'teacher' ? 'Teacher' : 'Parent'} Cloud Account`
                : `Create EU ${role === 'teacher' ? 'Teacher' : 'Parent'} Account`}
            </span>
            <button
              type="button"
              onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
              className="text-[13px] font-extrabold text-aegean-cobalt underline"
            >
              {mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {mode === 'signup' ? (
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={role === 'teacher' ? 'Teacher Name' : 'Parent Name'}
                className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3.5 py-2.5 text-[14.5px] font-bold text-aegean-navy sm:col-span-2"
                required
              />
            ) : null}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="adult@example.com"
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3.5 py-2.5 text-[14.5px] font-bold text-aegean-navy"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              minLength={6}
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3.5 py-2.5 text-[14.5px] font-bold text-aegean-navy"
              required
            />
          </div>

          {mode === 'signup' ? (
            <label className="flex cursor-pointer items-start gap-2.5 text-[13px] font-bold text-aegean-navy">
              <input
                type="checkbox"
                checked={gdprAccepted}
                onChange={(e) => setGdprAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-aegean-cobalt"
              />
              <span>
                I confirm I am a parent/guardian or educator consenting under EU GDPR (Art. 8) to
                store pseudonymous child progress in EU (eu-west-3).
              </span>
            </label>
          ) : null}

          <div className="flex justify-end">
            <MythButton type="submit" variant="cobalt" size="portal" disabled={submitting}>
              {submitting ? 'Connecting...' : mode === 'signin' ? 'Sign In to EU Cloud' : 'Create EU Account'}
            </MythButton>
          </div>
        </form>
      )}

      {/* Teacher Cloud Classroom Bootstrap */}
      {role === 'teacher' && authUser && !teacherOwnsCloudClassroom ? (
        <div className="mt-4 space-y-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4">
          <div className="text-[14.5px] font-black text-aegean-navy">
            Create Your Live EU Classroom
          </div>
          <p className="text-[13px] font-bold text-aegean-navy-muted">
            Generates a real Class Code in Paris (eu-west-3) and seeds Term 1–3 level release gates.
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="School Name"
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-bold text-aegean-navy"
            />
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Class Name (e.g. Year 2)"
              className="rounded-xl border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-bold text-aegean-navy"
            />
            <MythButton
              variant="olive"
              size="portal"
              disabled={creatingClass}
              onClick={async () => {
                setCreatingClass(true);
                const res = await createTeacherClassroom({
                  schoolName,
                  className,
                  teacherDisplayName: displayName || 'Ms. Patel',
                });
                setCreatingClass(false);
                if (res.ok) {
                  showToast({
                    message: `Classroom Created • Code: ${res.classCode}`,
                    subMessage: 'Share this code with parents to sync levels live!',
                    tone: 'olive',
                  });
                } else {
                  showToast({
                    message: 'Could not create classroom',
                    subMessage: res.error,
                    tone: 'danger',
                  });
                }
              }}
            >
              {creatingClass ? 'Creating...' : 'Create EU Class'}
            </MythButton>
          </div>
        </div>
      ) : null}

      {/* EU GDPR Data Rights Controls */}
      {role === 'parent' ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t-2 border-aegean-mist pt-4">
          <MythButton
            variant="white"
            size="sm"
            icon={<Download className="h-4 w-4" />}
            onClick={() => void handleExportJson()}
          >
            Export Family Data (GDPR)
          </MythButton>
          <MythButton
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => setConfirmDeleteOpen(true)}
          >
            Erase All Family Data
          </MythButton>
        </div>
      ) : null}

      <MythModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        ariaLabelledBy="gdpr-delete-title"
        maxWidthClass="max-w-md"
      >
        <h3 id="gdpr-delete-title" className="text-xl font-black text-aegean-navy">
          Erase All Family Data?
        </h3>
        <p className="mt-2 text-sm font-bold text-aegean-navy-muted">
          Under GDPR Right to Erasure, this permanently deletes your family settings, child
          profiles, progress, game scores, souvenirs, and Open-World rooms.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <MythButton variant="white" size="portal" onClick={() => setConfirmDeleteOpen(false)}>
            Cancel
          </MythButton>
          <MythButton variant="danger" size="portal" onClick={() => void handleDeleteData()}>
            Yes, Erase Everything
          </MythButton>
        </div>
      </MythModal>
    </MythCard>
  );
}
