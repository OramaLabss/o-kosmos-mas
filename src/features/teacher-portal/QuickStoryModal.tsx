import { useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { MythButton, MythModal } from '../../components/ui/MythPrimitives';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

interface QuickStoryModalProps {
  open: boolean;
  connectedFamilies: number;
  onClose: () => void;
}

function QuickStoryForm({
  connectedFamilies,
  onClose,
}: {
  connectedFamilies: number;
  onClose: () => void;
}) {
  const postClassStory = usePlatformStore((s) => s.postClassStory);
  const [storyDraft, setStoryDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!storyDraft.trim()) return;
    postClassStory(storyDraft);
    showToast({
      message: 'Class Story posted!',
      subMessage: `Shared with ${connectedFamilies} connected families.`,
      tone: 'olive',
    });
    onClose();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 id="post-story-modal-title" className="text-xl font-black text-aegean-navy">
          Post Update to Class Story
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close story composer"
          className="myth-tactile myth-btn-white flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        <div>
          <label
            htmlFor="modal-story-textarea"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Message to {connectedFamilies} Connected Families
          </label>
          <textarea
            id="modal-story-textarea"
            rows={4}
            required
            value={storyDraft}
            onChange={(e) => setStoryDraft(e.target.value)}
            placeholder="Share an update about today's Odyssey adventures or upcoming Term releases..."
            className="w-full rounded-2xl border-2 border-aegean-border bg-cycladic-white p-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          <MythButton variant="white" size="portal" onClick={onClose}>
            Cancel
          </MythButton>
          <MythButton
            type="submit"
            variant="cobalt"
            size="portal"
            icon={<Send className="h-4 w-4" />}
          >
            Share with Families
          </MythButton>
        </div>
      </form>
    </>
  );
}

export function QuickStoryModal({ open, connectedFamilies, onClose }: QuickStoryModalProps) {
  return (
    <MythModal
      open={open}
      onClose={onClose}
      ariaLabelledBy="post-story-modal-title"
      maxWidthClass="max-w-md"
    >
      {open ? <QuickStoryForm connectedFamilies={connectedFamilies} onClose={onClose} /> : null}
    </MythModal>
  );
}
