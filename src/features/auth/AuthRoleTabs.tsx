import { CheckCircle2, GraduationCap, Users } from 'lucide-react';
import type { AccountRole } from '../../core/types';

interface AuthRoleTabsProps {
  role: AccountRole;
  onRoleChange: (nextRole: AccountRole) => void;
}

export function AuthRoleTabs({ role, onRoleChange }: AuthRoleTabsProps) {
  return (
    <>
      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        role="tablist"
        aria-label="Account Role"
      >
        <button
          type="button"
          role="tab"
          aria-selected={role === 'parent'}
          onClick={() => onRoleChange('parent')}
          className={`myth-tactile flex flex-col items-start rounded-2xl border-2 p-3.5 text-left ${
            role === 'parent'
              ? 'border-aegean-cobalt bg-aegean-sky-soft text-aegean-navy shadow-[0_4px_0_#072F63]'
              : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE] hover:border-aegean-cobalt/60'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[14.5px] font-black text-aegean-navy">
              <Users className="h-4 w-4 text-aegean-cobalt" />
              <span>Parent / Family</span>
            </span>
            {role === 'parent' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
            ) : null}
          </div>
          <span className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
            Personal Email
          </span>
          <span className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
            Create child explorer profiles, enjoy bedtime Aesop&apos;s Fables, and link to a school
            class.
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={role === 'teacher'}
          onClick={() => onRoleChange('teacher')}
          className={`myth-tactile flex flex-col items-start rounded-2xl border-2 p-3.5 text-left ${
            role === 'teacher'
              ? 'border-aegean-cobalt bg-aegean-sky-soft text-aegean-navy shadow-[0_4px_0_#072F63]'
              : 'border-aegean-border bg-cycladic-white text-aegean-navy shadow-[0_4px_0_#9BC1EE] hover:border-aegean-cobalt/60'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[14.5px] font-black text-aegean-navy">
              <GraduationCap className="h-4 w-4 text-aegean-cobalt" />
              <span>School / Teacher</span>
            </span>
            {role === 'teacher' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
            ) : null}
          </div>
          <span className="mt-0.5 text-[11.5px] font-extrabold text-aegean-cobalt">
            School Email
          </span>
          <span className="mt-1 text-[12px] font-bold leading-snug text-aegean-navy-muted">
            Register your school, manage multiple classes, schedule Term level releases, and invite
            parents.
          </span>
        </button>
      </div>

      {/* Separate-Account Privacy Callout */}
      <p className="mt-3 rounded-xl border border-aegean-border bg-aegean-mist px-3.5 py-2.5 text-[12px] font-bold leading-relaxed text-aegean-navy-muted">
        <span className="font-black text-aegean-navy">
          Are you both a teacher and a parent?
        </span>{' '}
        Please use your school email for your Teacher account and your personal email for your
        Parent account to keep school and family records safely separated.
      </p>
    </>
  );
}
