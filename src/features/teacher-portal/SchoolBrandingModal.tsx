import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Check, ImagePlus, Trash2, X } from 'lucide-react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { SchoolSummary } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { validateSchoolLogoFile } from './teacherPortalUtils';

interface SchoolBrandingModalProps {
  open: boolean;
  school: SchoolSummary;
  onClose: () => void;
}

function SchoolBrandingForm({
  school,
  onClose,
}: {
  school: SchoolSummary;
  onClose: () => void;
}) {
  const updateSchoolBranding = usePlatformStore((s) => s.updateSchoolBranding);
  const [editSchoolName, setEditSchoolName] = useState(school.name);
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null);
  const [editClearLogo, setEditClearLogo] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const editLogoInputRef = useRef<HTMLInputElement | null>(null);

  const editLogoPreview = useMemo(
    () => (editLogoFile ? URL.createObjectURL(editLogoFile) : null),
    [editLogoFile],
  );

  useEffect(() => {
    return () => {
      if (editLogoPreview) {
        URL.revokeObjectURL(editLogoPreview);
      }
    };
  }, [editLogoPreview]);

  const handleEditLogoFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const validationError = validateSchoolLogoFile(file);
    if (validationError) {
      showToast({
        message: 'Invalid school logo',
        subMessage: validationError,
        tone: 'danger',
      });
      e.target.value = '';
      return;
    }
    setEditLogoFile(file);
    setEditClearLogo(false);
  };

  const handleRemoveEditLogo = () => {
    setEditLogoFile(null);
    setEditClearLogo(true);
    if (editLogoInputRef.current) {
      editLogoInputRef.current.value = '';
    }
  };

  const handleSaveSchoolBranding = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = editSchoolName.trim();
    if (!trimmedName) {
      showToast({
        message: 'School name required',
        subMessage: 'Please enter your Greek school or academy name.',
        tone: 'danger',
      });
      return;
    }
    setSavingBranding(true);
    try {
      const res = await updateSchoolBranding({
        schoolName: trimmedName,
        logoFile: editLogoFile,
        clearLogo: editClearLogo,
      });
      if (!res.ok) {
        showToast({
          message: 'Could not update school branding',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      showToast({
        message: 'School branding updated!',
        subMessage: `${res.school?.name ?? trimmedName} is now live across your classrooms & parent invites.`,
        tone: 'olive',
      });
      onClose();
    } finally {
      setSavingBranding(false);
    }
  };

  const hasEditableSchoolLogo = Boolean(editLogoFile || (!editClearLogo && school.logoUrl));

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="school-branding-modal-title" className="text-xl font-black text-aegean-navy">
            Edit School Branding
          </h2>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Partner School crest &amp; name shown alongside Mythiko Chorio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!savingBranding) onClose();
          }}
          aria-label="Close school branding modal"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form
        onSubmit={(e) => void handleSaveSchoolBranding(e)}
        className="mt-4 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center gap-3.5 rounded-2xl border-2 border-aegean-border bg-aegean-mist/55 p-3.5">
          <SchoolLogoAvatar
            schoolName={editSchoolName || school.name}
            logoUrl={editLogoPreview ?? (editClearLogo ? null : school.logoUrl)}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <input
              ref={editLogoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleEditLogoFileChange}
              className="hidden"
              aria-label="Upload new school logo"
            />
            <div className="flex flex-wrap items-center gap-2">
              <MythButton
                variant="white"
                size="sm"
                icon={<ImagePlus className="h-4 w-4" />}
                onClick={() => editLogoInputRef.current?.click()}
              >
                Upload New Logo
              </MythButton>
              {hasEditableSchoolLogo ? (
                <MythButton
                  variant="white"
                  size="sm"
                  icon={<Trash2 className="h-4 w-4" />}
                  onClick={handleRemoveEditLogo}
                >
                  Remove Logo
                </MythButton>
              ) : null}
            </div>
            <p className="mt-1.5 text-[11.5px] font-bold text-aegean-navy-muted">
              {editLogoFile ? editLogoFile.name : 'PNG, JPG, or WebP • Max 2 MB'}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-school-name"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            School Name
          </label>
          <input
            id="edit-school-name"
            type="text"
            required
            value={editSchoolName}
            onChange={(e) => setEditSchoolName(e.target.value)}
            placeholder="e.g. St. Sophia Greek School"
            className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          <MythButton variant="white" size="portal" disabled={savingBranding} onClick={onClose}>
            Cancel
          </MythButton>
          <MythButton
            type="submit"
            variant="cobalt"
            size="portal"
            disabled={savingBranding}
            icon={<Check className="h-4 w-4" />}
          >
            {savingBranding ? 'Saving...' : 'Save Branding'}
          </MythButton>
        </div>
      </form>
    </>
  );
}

export function SchoolBrandingModal({ open, school, onClose }: SchoolBrandingModalProps) {
  const isOpen = open && school.role === 'school_admin';
  return (
    <MythModal
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="school-branding-modal-title"
      maxWidthClass="max-w-md"
    >
      {isOpen ? <SchoolBrandingForm school={school} onClose={onClose} /> : null}
    </MythModal>
  );
}
