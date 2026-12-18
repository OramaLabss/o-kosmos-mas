import { LogOut, ShieldCheck, Volume2 } from 'lucide-react';
import { MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { SchoolBrandPill } from '../../components/ui/SchoolBrandBadge';
import { playGreekAudio } from '../../services/mythAudio';

interface LinkedSchoolInfo {
  schoolName: string;
  schoolLogoUrl?: string | null;
  className: string;
}

interface ProfileSwitchHeaderProps {
  hasChildren: boolean;
  isPlatformAdmin: boolean;
  linkedSchool: LinkedSchoolInfo | null;
  signingOut: boolean;
  onAdminClick: () => void;
  onSignOut: () => void;
}

export function ProfileSwitchHeader({
  hasChildren,
  isPlatformAdmin,
  linkedSchool,
  signingOut,
  onAdminClick,
  onSignOut,
}: ProfileSwitchHeaderProps) {
  return (
    <header className="relative shrink-0 z-30 mx-auto flex w-full max-w-[1344px] flex-col items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 text-center sm:px-8">
      <div className="flex w-full items-center justify-between gap-3">
        <span className="hidden w-[110px] shrink-0 sm:inline-block" aria-hidden="true" />
        <div className="flex min-w-0 flex-wrap items-center justify-center gap-2.5">
          <div className="inline-flex items-center rounded-full border-[3px] border-aegean-cobalt bg-cycladic-white px-5 py-1.5 shadow-[0_4px_0_#0B4F9C]">
            <MythCrest clickable primary="el" />
          </div>
          {linkedSchool ? (
            <SchoolBrandPill
              schoolName={linkedSchool.schoolName}
              logoUrl={linkedSchool.schoolLogoUrl}
              subtitle={linkedSchool.className}
              className="hidden md:inline-flex"
            />
          ) : null}
        </div>
        <div className="flex w-auto shrink-0 items-center justify-end gap-2">
          {isPlatformAdmin ? (
            <MythButton
              variant="gold"
              size="sm"
              icon={<ShieldCheck className="h-4 w-4" />}
              onClick={onAdminClick}
            >
              Admin
            </MythButton>
          ) : null}
          <MythButton
            variant="white"
            size="sm"
            disabled={signingOut}
            icon={<LogOut className="h-4 w-4" />}
            onClick={onSignOut}
          >
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </MythButton>
        </div>
      </div>
      {linkedSchool ? (
        <div className="mt-2.5 flex w-full justify-center md:hidden">
          <SchoolBrandPill
            schoolName={linkedSchool.schoolName}
            logoUrl={linkedSchool.schoolLogoUrl}
            subtitle={linkedSchool.className}
          />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5">
        <h1 className="text-[26px] font-black leading-[1.12] tracking-tight text-aegean-navy sm:text-[38px]">
          {!hasChildren ? 'Καλώς ήρθατε στο Μυθικό Χωριό!' : 'Ποιος εξερευνά σήμερα;'}
        </h1>
        <button
          type="button"
          onClick={() => playGreekAudio(!hasChildren ? 'ui_kalos_irthes' : 'ui_poios_paizei')}
          aria-label={
            !hasChildren
              ? 'Listen to Καλώς ήρθατε (Welcome) in Greek'
              : "Listen to Ποιος εξερευνά σήμερα; (Who's Exploring Today?) in Greek"
          }
          className="myth-tactile myth-btn-white flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        >
          <Volume2 className="h-5 w-5 stroke-[2.5] text-aegean-cobalt" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-1.5 text-[14.5px] font-bold text-aegean-navy-muted sm:text-[17px]">
        {!hasChildren
          ? 'Create your first explorer profile to begin the Greek Odyssey.'
          : "Who's Exploring Today? • Tap your explorer card to step into Mythiko Chorio."}
      </p>
    </header>
  );
}
