import { useState, type FormEvent } from 'react';
import { BookOpen, Clock, KeyRound, Lock, Moon } from 'lucide-react';
import { CloudAccountGdprPanel } from '../../components/ui/CloudAccountGdprPanel';
import { OfflineModeCard } from './OfflineModeCard';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythToggle,
} from '../../components/ui/MythPrimitives';
import type { FamilySettings } from '../../core/types';
import { useLearningPrefsStore } from '../../store/useLearningPrefsStore';
import { showToast } from '../../store/useToastStore';
import {
  BEDTIME_PRESETS,
  DAILY_LIMIT_PRESETS,
  formatTime12h,
} from './parentPortalConstants';

export interface BedtimeTabProps {
  family: FamilySettings;
  parentPinSet: boolean | null;
  onUpdateFamilySettings: (patch: Partial<FamilySettings>) => void;
  onSetParentPin: (
    newPin: string,
    currentPin?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function BedtimeTab({
  family,
  parentPinSet,
  onUpdateFamilySettings,
  onSetParentPin,
}: BedtimeTabProps) {
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const showPhoneticHints = useLearningPrefsStore((s) => s.showPhoneticHints);
  const setShowPhoneticHints = useLearningPrefsStore((s) => s.setShowPhoneticHints);

  const handleSaveParentPinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingPin) return;

    if (parentPinSet === true && !/^\d{4}$/.test(currentPinInput)) {
      showToast({
        message: 'Current PIN required',
        subMessage: 'Enter your current 4-digit Parent Gate PIN.',
        tone: 'danger',
      });
      return;
    }

    if (!/^\d{4}$/.test(newPinInput)) {
      showToast({
        message: '4-digit PIN required',
        subMessage: 'Your new Parent Gate PIN must be exactly 4 digits.',
        tone: 'danger',
      });
      return;
    }

    if (newPinInput !== confirmPinInput) {
      showToast({
        message: 'PINs do not match',
        subMessage: 'Please enter the same 4-digit PIN in both fields.',
        tone: 'danger',
      });
      return;
    }

    setSavingPin(true);
    try {
      const res = await onSetParentPin(newPinInput, parentPinSet ? currentPinInput : undefined);
      if (!res.ok) {
        showToast({
          message: 'Could not update Parent Gate PIN',
          subMessage: res.error ?? 'Please check your current PIN and try again.',
          tone: 'danger',
        });
        return;
      }
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmPinInput('');
      showToast({
        message: 'Parent Gate PIN saved!',
        subMessage: 'Your 4-digit Parent Hub lock is active and stored securely.',
        tone: 'olive',
      });
    } catch (err) {
      showToast({
        message: 'Could not update Parent Gate PIN',
        subMessage:
          err instanceof Error && err.message
            ? err.message
            : 'Please check your connection and try again.',
        tone: 'danger',
      });
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
              <Clock className="h-5 w-5 text-aegean-cobalt" />
              Daily Screen Limit
            </h2>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Set a healthy daily goal for Odyssey quests and Mythiko Village play.
            </p>
          </div>
          <MythToggle
            checked={family.dailyLimitEnabled}
            onChange={(next) => onUpdateFamilySettings({ dailyLimitEnabled: next })}
            label="Enable Daily Screen Limit"
            tone="cobalt"
          />
        </div>

        <div>
          <p className="mb-2.5 text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Select Daily Limit (Currently {family.dailyLimitMinutes} min)
          </p>
          <div className="flex flex-wrap gap-2.5">
            {DAILY_LIMIT_PRESETS.map((mins) => (
              <MythButton
                key={mins}
                variant={family.dailyLimitMinutes === mins ? 'cobalt' : 'white'}
                size="sm"
                onClick={() => onUpdateFamilySettings({ dailyLimitMinutes: mins })}
              >
                {mins} min
              </MythButton>
            ))}
          </div>
        </div>
      </MythCard>

      <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
              <Moon className="h-5 w-5 text-aegean-cobalt" />
              Bedtime Story Mode
            </h2>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Gently highlights calm Aesop’s Fables in Odyssey Midnight mode at bedtime.
            </p>
          </div>
          <MythToggle
            checked={family.bedtimeModeEnabled}
            onChange={(next) => onUpdateFamilySettings({ bedtimeModeEnabled: next })}
            label="Enable Bedtime Story Mode"
            tone="olive"
          />
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="bedtime-time-input"
              className="text-sm font-extrabold text-aegean-navy"
            >
              Bedtime Hour:
            </label>
            <input
              id="bedtime-time-input"
              type="time"
              value={family.bedtimeStoryTime}
              onChange={(e) =>
                onUpdateFamilySettings({ bedtimeStoryTime: e.target.value || '19:30' })
              }
              className="min-h-[44px] rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-black text-aegean-navy tabular-nums focus:border-aegean-cobalt focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {BEDTIME_PRESETS.map((t) => (
              <MythButton
                key={t}
                variant={family.bedtimeStoryTime === t ? 'gold' : 'white'}
                size="sm"
                onClick={() => onUpdateFamilySettings({ bedtimeStoryTime: t })}
              >
                {formatTime12h(t)}
              </MythButton>
            ))}
          </div>
        </div>
      </MythCard>

      <MythCard interactive={false} className="flex flex-col gap-5 p-5 sm:p-6 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-aegean-cobalt" />
              Parent Gate PIN • Κωδικός Γονέα
            </h2>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Protect Parent Hub controls and school settings with a 4-digit numeric PIN.
            </p>
          </div>
          <MythBadge tone={parentPinSet ? 'olive' : 'gold'}>
            <Lock className="h-3.5 w-3.5" />
            {parentPinSet ? 'PIN Active ✓' : 'Not Set Yet'}
          </MythBadge>
        </div>

        <form
          onSubmit={(e) => void handleSaveParentPinSubmit(e)}
          className={`grid grid-cols-1 gap-3.5 sm:items-end ${
            parentPinSet === true ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
          }`}
        >
          {parentPinSet === true ? (
            <div className="flex flex-col">
              <label
                htmlFor="parent-current-pin"
                className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
              >
                Current 4-Digit PIN
              </label>
              <input
                id="parent-current-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                required
                value={currentPinInput}
                onChange={(e) => setCurrentPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
              />
            </div>
          ) : null}

          <div className="flex flex-col">
            <label
              htmlFor="parent-new-pin"
              className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              New 4-Digit PIN
            </label>
            <input
              id="parent-new-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              value={newPinInput}
              onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div className="flex flex-col">
            <label
              htmlFor="parent-confirm-pin"
              className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Confirm New 4-Digit PIN
            </label>
            <input
              id="parent-confirm-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              required
              value={confirmPinInput}
              onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-base font-black tracking-[0.25em] text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div
            className={`${parentPinSet === true ? 'sm:col-span-3' : 'sm:col-span-2'} flex justify-end`}
          >
            <MythButton
              type="submit"
              variant="cobalt"
              size="portal"
              disabled={savingPin}
              icon={<Lock className="h-4 w-4" />}
            >
              {savingPin
                ? 'Saving PIN...'
                : parentPinSet
                  ? 'Update Parent PIN'
                  : 'Set Parent PIN'}
            </MythButton>
          </div>
        </form>
      </MythCard>

      <MythCard interactive={false} className="lg:col-span-2 flex items-start justify-between gap-4 p-5 sm:p-6">
        <div>
          <h2 className="flex items-center gap-2 text-[20px] font-black text-aegean-navy">
            <BookOpen className="h-5 w-5 text-aegean-cobalt" />
            Parent Phonetic Hints (English Transliteration)
          </h2>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Show English pronunciation guides (e.g. <em>GAH-ta</em>) in mini-games when helping
            your child at home. Off by default so children read the Greek letters directly.
          </p>
        </div>
        <MythToggle
          checked={showPhoneticHints}
          onChange={setShowPhoneticHints}
          label="Show Parent Phonetic Hints"
        />
      </MythCard>

      <div className="lg:col-span-2">
        <OfflineModeCard />
      </div>

      <div className="lg:col-span-2">
        <CloudAccountGdprPanel role="parent" />
      </div>
    </section>
  );
}
