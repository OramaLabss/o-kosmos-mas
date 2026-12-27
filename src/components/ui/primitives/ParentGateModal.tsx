import { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { usePlatformStore } from '../../../store/usePlatformStore';
import { MythButton } from './MythControls';
import { MythModal } from './MythModal';

export function ParentGateModal({
  open,
  expectedPin: _expectedPin,
  title = 'Parent Corner Gate',
  onSuccess,
  onClose,
}: {
  open: boolean;
  expectedPin?: string;
  title?: string;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const parentPinSet = usePlatformStore((s) => s.parentPinSet);
  const verifyParentPin = usePlatformStore((s) => s.verifyParentPin);
  const setParentPin = usePlatformStore((s) => s.setParentPin);
  const refreshParentPinStatus = usePlatformStore((s) => s.refreshParentPinStatus);

  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setPin('');
      setFirstPin(null);
      setError(null);
      setBusy(false);
    }
  }

  const isSetupMode = parentPinSet === false;

  useEffect(() => {
    if (open && parentPinSet === null) {
      void refreshParentPinStatus();
    }
  }, [open, parentPinSet, refreshParentPinStatus]);

  const resetState = () => {
    setPin('');
    setFirstPin(null);
    setError(null);
    setBusy(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleDigit = async (digit: string) => {
    if (busy || pin.length >= 4) return;
    setError(null);
    const next = (pin + digit).slice(0, 4);
    setPin(next);
    if (next.length < 4) return;

    if (isSetupMode) {
      if (firstPin === null) {
        setFirstPin(next);
        setPin('');
        return;
      }
      if (next !== firstPin) {
        setError("PINs didn't match. Please try again.");
        setFirstPin(null);
        setPin('');
        return;
      }
      setBusy(true);
      try {
        const res = await setParentPin(next);
        if (res.ok) {
          resetState();
          onSuccess();
        } else {
          setError(res.error || 'Could not save Parent PIN. Please try again.');
          setFirstPin(null);
          setPin('');
        }
      } catch {
        setError('Could not save Parent PIN. Please try again.');
        setFirstPin(null);
        setPin('');
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const res = await verifyParentPin(next);
      if (res.ok) {
        resetState();
        onSuccess();
      } else {
        const baseError = res.error || 'Incorrect PIN. Please try again.';
        const showAttempts =
          typeof res.attemptsRemaining === 'number' &&
          res.attemptsRemaining > 0 &&
          !baseError.toLowerCase().includes('attempt');
        setError(
          showAttempts
            ? `${baseError} (${res.attemptsRemaining} ${res.attemptsRemaining === 1 ? 'attempt' : 'attempts'} remaining)`
            : baseError,
        );
        setPin('');
      }
    } catch {
      setError('Could not verify PIN. Please try again.');
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = () => {
    if (busy) return;
    setPin('');
    setError(null);
  };

  const handleBackspace = () => {
    if (busy) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const subtitle = isSetupMode
    ? firstPin === null
      ? 'Create Your 4-Digit Parent PIN • Δημιούργησε PIN'
      : 'Confirm Your 4-Digit PIN'
    : 'Enter your 4-digit Parent PIN to continue.';

  return (
    <MythModal open={open} onClose={handleClose} ariaLabelledBy="parent-gate-title" maxWidthClass="max-w-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-aegean-navy text-cycladic-white">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h2 id="parent-gate-title" className="text-xl font-black text-aegean-navy">
              {title}
            </h2>
            <p className="text-xs font-bold text-aegean-navy-muted">Γωνιά Γονέων</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close parent gate"
          className="myth-tactile myth-btn-white flex h-10 w-10 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-3 text-sm font-bold text-aegean-navy-muted">{subtitle}</p>

      <div className="mt-4 flex justify-center gap-3" aria-label={`Entered ${pin.length} of 4 digits`}>
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-xl font-black ${
              idx < pin.length
                ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
                : 'border-aegean-border bg-aegean-mist text-aegean-navy-muted'
            }`}
          >
            {idx < pin.length ? '•' : ''}
          </div>
        ))}
      </div>

      <div className="mt-3 min-h-[20px] text-center">
        {error ? (
          <p role="alert" className="text-sm font-extrabold text-danger">
            {error}
          </p>
        ) : busy ? (
          <p className="text-sm font-bold text-aegean-navy-muted">Checking PIN...</p>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <MythButton key={d} variant="white" size="portal" disabled={busy} onClick={() => void handleDigit(d)}>
            {d}
          </MythButton>
        ))}
        <MythButton variant="white" size="portal" disabled={busy} onClick={handleClear}>
          Clear
        </MythButton>
        <MythButton variant="white" size="portal" disabled={busy} onClick={() => void handleDigit('0')}>
          0
        </MythButton>
        <MythButton variant="white" size="portal" disabled={busy} aria-label="Backspace" onClick={handleBackspace}>
          ⌫
        </MythButton>
      </div>
    </MythModal>
  );
}

