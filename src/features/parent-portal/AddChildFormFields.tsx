import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { GreekWearable, MythicCompanion } from '../../core/types';
import { COMPANION_OPTIONS, WEARABLE_OPTIONS } from './parentPortalConstants';

export interface AddChildFormFieldsProps {
  childName: string;
  setChildName: (v: string) => void;
  childAge: number;
  setChildAge: (v: number) => void;
  childWearable: GreekWearable;
  setChildWearable: (v: GreekWearable) => void;
  childCompanion: MythicCompanion;
  setChildCompanion: (v: MythicCompanion) => void;
  childClassCode: string;
  setChildClassCode: (v: string) => void;
  pendingInviteCode: string | null;
  submitting: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel?: () => void;
}

export function AddChildFormFields({
  childName,
  setChildName,
  childAge,
  setChildAge,
  childWearable,
  setChildWearable,
  childCompanion,
  setChildCompanion,
  childClassCode,
  setChildClassCode,
  pendingInviteCode,
  submitting,
  onSubmit,
  onCancel,
}: AddChildFormFieldsProps) {
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
        <div className="flex flex-col sm:col-span-2">
          <label
            htmlFor="add-child-name"
            className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Child Name
          </label>
          <input
            id="add-child-name"
            type="text"
            required
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            placeholder="e.g. Sophia"
            className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          />
        </div>
        <div className="flex flex-col">
          <label
            htmlFor="add-child-age"
            className="mb-1 flex min-h-[20px] items-center text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Age (4–12)
          </label>
          <select
            id="add-child-age"
            value={childAge}
            onChange={(e) => setChildAge(Number(e.target.value))}
            className="h-11 w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 text-[15px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((age) => (
              <option key={age} value={age}>
                {age} years
              </option>
            ))}
          </select>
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
              className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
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
        <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
          Mythic Companion
        </span>
        <div className="grid grid-cols-2 gap-2">
          {COMPANION_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setChildCompanion(opt.id)}
              className={`myth-tactile flex min-h-[44px] items-center gap-2 rounded-[14px] px-3 py-2 text-xs sm:text-sm font-extrabold ${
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
        <div className="mb-1 flex items-center justify-between gap-2">
          <label
            htmlFor="add-child-code"
            className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
          >
            Class or Invite Code (Optional)
          </label>
          {pendingInviteCode ? (
            <button
              type="button"
              onClick={() => setChildClassCode(pendingInviteCode)}
              className="text-xs font-black text-aegean-cobalt underline"
            >
              Use {pendingInviteCode}
            </button>
          ) : null}
        </div>
        <input
          id="add-child-code"
          type="text"
          value={childClassCode}
          onChange={(e) => setChildClassCode(e.target.value.toUpperCase())}
          placeholder="e.g. MYT-4821 or INV-9K2P"
          className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-sm font-bold uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-end gap-2.5 pt-1">
        {onCancel ? (
          <MythButton variant="white" size="portal" onClick={onCancel}>
            Cancel
          </MythButton>
        ) : null}
        <MythButton
          type="submit"
          variant="olive"
          size="portal"
          disabled={submitting}
          icon={<Plus className="h-4 w-4" />}
        >
          {submitting ? 'Creating Profile...' : 'Create Child Profile'}
        </MythButton>
      </div>
    </form>
  );
}
