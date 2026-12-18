import { AlertTriangle, Lock, X } from 'lucide-react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { CurriculumLevel } from '../../core/types';

interface RelockLevelModalProps {
  level: CurriculumLevel | null;
  completedCount: number;
  onClose: () => void;
  onConfirm: () => void;
}

export function RelockLevelModal({
  level,
  completedCount,
  onClose,
  onConfirm,
}: RelockLevelModalProps) {
  return (
    <MythModal
      open={Boolean(level)}
      onClose={onClose}
      ariaLabelledBy="relock-level-modal-title"
      maxWidthClass="max-w-md"
    >
      {level ? (
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-olympus-gold-border bg-olympus-cream text-olympus-gold-dark">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 id="relock-level-modal-title" className="text-lg font-black text-aegean-navy">
                  Remove Release for {level.titleEl}?
                </h2>
                <p className="text-xs font-bold text-aegean-cobalt">
                  {level.title} • {level.skillTopicEl}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close re-lock confirmation"
              className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-3 text-sm font-bold leading-relaxed text-aegean-navy-muted">
            <strong className="text-aegean-navy tabular-nums">{completedCount} students</strong>{' '}
            have already completed this island. Re-locking hides it from the active map without
            erasing any earned stars.
          </p>

          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <MythButton variant="white" size="portal" onClick={onClose}>
              Keep Open
            </MythButton>
            <MythButton
              variant="danger"
              size="portal"
              icon={<Lock className="h-4 w-4" />}
              onClick={onConfirm}
            >
              Re-lock Level
            </MythButton>
          </div>
        </div>
      ) : null}
    </MythModal>
  );
}
