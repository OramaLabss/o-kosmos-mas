import { useState, type FormEvent } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

const WEARABLE_OPTIONS: { id: GreekWearable; label: string; labelEl: string; emoji: string }[] = [
  { id: 'laurel_wreath', label: 'Laurel Wreath', labelEl: 'Δάφνινο Στεφάνι', emoji: '🌿' },
  { id: 'hermes_cap', label: 'Hermes Cap', labelEl: 'Καπέλο Ερμή', emoji: '🪽' },
  { id: 'sun_crown', label: 'Helios Crown', labelEl: 'Στέμμα Ήλιου', emoji: '☀️' },
  { id: 'aegean_cap', label: 'Aegean Sailor', labelEl: 'Ναύτης Αιγαίου', emoji: '⛵' },
];

const COMPANION_OPTIONS: { id: MythicCompanion; label: string; labelEl: string; emoji: string }[] = [
  { id: 'athena_owl', label: 'Athena Owl', labelEl: 'Κουκουβάγια', emoji: '🦉' },
  { id: 'baby_pegasus', label: 'Baby Pegasus', labelEl: 'Πήγασος', emoji: '🦄' },
  { id: 'aegean_dolphin', label: 'Aegean Dolphin', labelEl: 'Δελφίνι', emoji: '🐬' },
  { id: 'golden_griffin', label: 'Golden Owl', labelEl: 'Κουκουβάγια', emoji: '🦅' },
];

const EXPLORER_AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12];

export function FirstExplorerSetupCard() {
  const pendingInviteCode = usePlatformStore((s) => s.pendingInviteCode);
  const addChild = usePlatformStore((s) => s.addChild);

  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState(6);
  const [childWearable, setChildWearable] = useState<GreekWearable>('laurel_wreath');
  const [childCompanion, setChildCompanion] = useState<MythicCompanion>('athena_owl');
  const [draftClassCode, setDraftClassCode] = useState<string | null>(null);
  const [creatingFirstChild, setCreatingFirstChild] = useState(false);

  const classCodeInput = draftClassCode ?? pendingInviteCode ?? '';

  const handleFirstChildSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (creatingFirstChild) return;
    setCreatingFirstChild(true);
    try {
      const submittedCode = classCodeInput.trim().toUpperCase();
      const res = await addChild({
        displayName: childName,
        age: childAge,
        wearable: childWearable,
        companion: childCompanion,
        classCode: submittedCode,
      });

      if (!res.ok) {
        showToast({
          message: 'Could not add explorer',
          subMessage: res.error ?? 'Please check the explorer name and try again.',
          tone: 'danger',
        });
        return;
      }

      const clean = childName.trim();
      setChildName('');
      setDraftClassCode(null);

      if (res.linkedToClass) {
        const syncedClass = usePlatformStore.getState().classroom;
        showToast({
          message: `Welcome, ${clean}!`,
          subMessage: syncedClass
            ? `Linked to ${syncedClass.schoolName} • ${syncedClass.className}.`
            : 'Explorer profile created and linked to your school classroom!',
          tone: 'olive',
        });
      } else if (submittedCode) {
        showToast({
          message: `${clean} added in Family Self-Paced Mode`,
          subMessage:
            res.error ??
            `Code "${submittedCode}" could not be matched — you can link it anytime in Parent Corner.`,
          tone: 'gold',
        });
      } else {
        showToast({
          message: `Welcome, ${clean}!`,
          subMessage: 'Explorer profile ready in Family Self-Paced Mode.',
          tone: 'olive',
        });
      }
    } catch {
      showToast({
        message: 'Could not add explorer',
        subMessage: 'Something went wrong while creating the profile. Please try again.',
        tone: 'danger',
      });
    } finally {
      setCreatingFirstChild(false);
    }
  };

  return (
    <MythCard interactive={false} className="w-full max-w-[680px] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-olympus-gold-dark" />
            <span className="text-xs font-black uppercase tracking-wider text-aegean-cobalt">
              Family Setup • Οικογένεια
            </span>
          </div>
          <h2 className="mt-1 text-[21px] font-black text-aegean-navy sm:text-[25px]">
            Πρόσθεσε τον πρώτο σου εξερευνητή • Add Your First Explorer
          </h2>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Pick a Greek wearable and mythic companion. You can also connect a teacher&apos;s Class or Invite Code right away.
          </p>
        </div>
        {pendingInviteCode ? (
          <MythBadge tone="olive">Invite code ready: {pendingInviteCode}</MythBadge>
        ) : null}
      </div>

      <form
        onSubmit={(e) => void handleFirstChildSubmit(e)}
        className="mt-5 flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="first-explorer-name"
              className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Explorer Name
            </label>
            <input
              id="first-explorer-name"
              type="text"
              required
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="e.g. Sophia"
              className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="first-explorer-age"
              className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Age (4–12)
            </label>
            <select
              id="first-explorer-age"
              value={childAge}
              onChange={(e) => setChildAge(Number(e.target.value))}
              className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[15px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            >
              {EXPLORER_AGES.map((age) => (
                <option key={age} value={age}>
                  {age} years
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Mythic Companion
          </span>
          <div className="grid grid-cols-2 gap-2">
            {COMPANION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChildCompanion(opt.id)}
                className={`myth-tactile flex min-h-[46px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                  childCompanion === opt.id ? 'myth-btn-gold' : 'myth-btn-white'
                }`}
              >
                <span aria-hidden="true">{opt.emoji}</span>
                <span className="flex flex-col text-left leading-tight">
                  <span>{opt.label}</span>
                  <span className="text-[11px] opacity-85">{opt.labelEl}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
            Greek Wearable
          </span>
          <div className="grid grid-cols-2 gap-2">
            {WEARABLE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChildWearable(opt.id)}
                className={`myth-tactile flex min-h-[46px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
                  childWearable === opt.id ? 'myth-btn-cobalt' : 'myth-btn-white'
                }`}
              >
                <span aria-hidden="true">{opt.emoji}</span>
                <span className="flex flex-col text-left leading-tight">
                  <span>{opt.label}</span>
                  <span className="text-[11px] opacity-85">{opt.labelEl}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="first-explorer-code"
            className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            School Class or Invite Code (Optional)
          </label>
          <input
            id="first-explorer-code"
            type="text"
            value={classCodeInput}
            onChange={(e) => setDraftClassCode(e.target.value.toUpperCase())}
            placeholder="Leave blank for Family Mode, or e.g. MYT-4821 / INV-9K2P"
            className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-black uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>

        <MythButton
          type="submit"
          variant="olive"
          size="kid"
          disabled={creatingFirstChild}
          icon={<Plus className="h-5 w-5" />}
          className="mt-1 w-full"
        >
          {creatingFirstChild ? 'Creating Explorer...' : 'Create First Explorer'}
        </MythButton>
      </form>
    </MythCard>
  );
}
