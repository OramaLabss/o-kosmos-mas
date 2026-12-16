import { useState } from 'react';
import { Cloud, CloudOff, Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  deleteCloudFamilyData,
  exportCloudFamilyData,
} from '../../services/platformSupabase';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { MythBadge, MythButton, MythCard, MythModal } from './MythPrimitives';

export function CloudAccountGdprPanel({ role }: { role: 'parent' | 'teacher' }) {
  const navigate = useNavigate();
  const authUser = usePlatformStore((s) => s.authUser);
  const cloudCatalogReady = usePlatformStore((s) => s.cloudCatalogReady);
  const cloudFables = usePlatformStore((s) => s.cloudFables);
  const cloudWordCount = usePlatformStore((s) => s.cloudWordCount);
  const family = usePlatformStore((s) => s.family);
  const children = usePlatformStore((s) => s.children);
  const signOutAndReset = usePlatformStore((s) => s.signOutAndReset);
  const resetAccountState = usePlatformStore((s) => s.resetAccountState);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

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
    resetAccountState();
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
              Privacy, Sync &amp; Family Data
            </h3>
          </div>
          <p className="mt-1 text-[13.5px] font-bold text-aegean-navy-muted">
            Your family&apos;s learning progress is safely synced. Child profiles use nicknames only —
            no ads, no tracking, and no stored voice recordings.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-extrabold">
            <Link
              to="/privacy"
              className="text-aegean-cobalt underline decoration-aegean-cobalt/40 underline-offset-4 hover:text-aegean-navy"
            >
              Privacy Policy
            </Link>
            <Link
              to="/schools-privacy"
              className="text-aegean-cobalt underline decoration-aegean-cobalt/40 underline-offset-4 hover:text-aegean-navy"
            >
              Schools &amp; Nursery Privacy
            </Link>
          </div>
        </div>

        <MythBadge tone={cloudCatalogReady ? 'olive' : 'cobalt'}>
          {cloudCatalogReady
            ? `Synced • ${cloudFables.length} Stories • ${cloudWordCount} Words`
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
                {role === 'teacher' ? 'School Educator Account' : 'Parent Family Account'} • Progress Sync Active
              </div>
            </div>
          </div>
          <MythButton
            variant="white"
            size="sm"
            icon={<LogOut className="h-4 w-4" />}
            onClick={() => {
              void signOutAndReset().then(() => {
                showToast({
                  message: 'Signed out',
                  subMessage: 'You can sign in with another email anytime.',
                  tone: 'cobalt',
                });
                navigate('/welcome', { replace: true });
              });
            }}
          >
            Sign Out
          </MythButton>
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
