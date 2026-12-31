import { useState, type FormEvent } from 'react';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { useRoomStore } from '../../store/useRoomStore';

export interface ParentAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ParentAuthModal({ isOpen, onClose }: ParentAuthModalProps) {
  const authUserId = useRoomStore((s) => s.authUserId);
  const authEmail = useRoomStore((s) => s.authEmail);
  const syncStatus = useRoomStore((s) => s.syncStatus);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !email.trim() || !password) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setFeedback(error.message);
        } else {
          onClose();
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setFeedback(error.message);
        } else if (data.session) {
          onClose();
        } else {
          setFeedback('Check your email to confirm your family account!');
        }
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to connect. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await supabase.auth.signOut();
      onClose();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not sign out. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Parent Cloud Sync Settings"
      className="myth-modal-backdrop pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-aegean-navy/55 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="myth-modal-panel w-full max-w-md rounded-3xl border-[2.5px] border-aegean-border bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-3xl" aria-hidden="true">
              ☁️
            </span>
            <h2 className="text-xl font-extrabold text-slate-800">Parent Cloud Sync</h2>
          </div>
          <button
            type="button"
            aria-label="Close Parent Settings"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-300 bg-slate-100 text-xl font-bold text-slate-700 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="space-y-3 text-sm text-slate-700">
            <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3.5 font-semibold text-emerald-900">
              💾 Local Auto-Save is active on this device.
            </div>
            <p className="leading-relaxed">
              To sync rooms across devices with Supabase Auth, add{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              in <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{' '}
              and run <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">supabase/migrations/001_rooms.sql</code>.
            </p>
          </div>
        ) : authUserId ? (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 text-sm text-slate-800">
              <div className="font-bold text-sky-950">{authEmail ?? 'Family Account'}</div>
              <div className="mt-1 text-xs font-semibold text-sky-700">
                {syncStatus === 'synced' && '✓ Room saved to Supabase Cloud'}
                {syncStatus === 'syncing' && '↻ Syncing room changes...'}
                {syncStatus === 'error' && '⚠ Saved locally (check rooms table migration)'}
                {syncStatus === 'local' && '💾 Saved locally'}
              </div>
            </div>

            {feedback && (
              <div role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                {feedback}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSignOut()}
              className="min-h-14 w-full rounded-2xl border-4 border-slate-700 bg-slate-100 font-bold text-slate-800 hover:bg-slate-200"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-3.5">
            <div className="flex gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Create Account
              </button>
            </div>

            <input
              type="email"
              required
              placeholder="Parent email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-sky-500 focus:outline-hidden"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (6+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-300 px-4 py-3 text-base text-slate-900 focus:border-sky-500 focus:outline-hidden"
            />

            {feedback && (
              <div role="alert" className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                {feedback}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-14 w-full rounded-2xl border-4 border-sky-900 bg-sky-500 text-base font-extrabold text-white shadow-[0_4px_0_#0c4a6e] hover:bg-sky-400 active:translate-y-0.5"
            >
              {submitting ? 'Connecting...' : mode === 'signin' ? 'Sign In & Sync Room' : 'Create Family Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
