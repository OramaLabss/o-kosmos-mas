import { Unlink, X } from 'lucide-react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import type { ChildProfile, Classroom } from '../../core/types';
import { AddChildFormFields, type AddChildFormFieldsProps } from './AddChildFormFields';

export function AddChildModal({
  open,
  onClose,
  addChildForm,
}: {
  open: boolean;
  onClose: () => void;
  addChildForm: Omit<AddChildFormFieldsProps, 'onCancel'>;
}) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="add-child-modal-title"
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="add-child-modal-title" className="text-xl font-black text-aegean-navy">
            Add a Child Profile
          </h2>
          <p className="text-sm font-bold text-aegean-navy-muted">
            Pick a Greek wearable, mythic companion, and optional school Class or Invite Code.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close add child modal"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <AddChildFormFields {...addChildForm} onCancel={onClose} />
    </MythModal>
  );
}

export function ConfirmUnlinkModal({
  unlinkTargetChild,
  classroom,
  onClose,
  onConfirmUnlink,
}: {
  unlinkTargetChild: ChildProfile | null;
  classroom: Classroom | null;
  onClose: () => void;
  onConfirmUnlink: (childId: string) => void;
}) {
  return (
    <MythModal
      open={Boolean(unlinkTargetChild)}
      onClose={onClose}
      ariaLabelledBy="confirm-unlink-title"
      maxWidthClass="max-w-md"
    >
      {unlinkTargetChild ? (
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-danger border-2 border-danger/30">
                <Unlink className="h-5 w-5" />
              </span>
              <h2 id="confirm-unlink-title" className="text-xl font-black text-aegean-navy">
                Unlink {unlinkTargetChild.displayName}?
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close unlink confirmation"
              className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-3 text-sm font-bold leading-relaxed text-aegean-navy-muted">
            Switch {unlinkTargetChild.displayName} from{' '}
            {classroom?.schoolName ?? 'their school classroom'} to Family Self-Paced Mode? All
            earned stars and Laurel Points remain safely saved.
          </p>

          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <MythButton variant="white" size="portal" onClick={onClose}>
              Cancel
            </MythButton>
            <MythButton
              variant="danger"
              size="portal"
              icon={<Unlink className="h-4 w-4" />}
              onClick={() => onConfirmUnlink(unlinkTargetChild.id)}
            >
              Confirm Unlink
            </MythButton>
          </div>
        </div>
      ) : null}
    </MythModal>
  );
}
