import {
  BookOpen,
  Home,
  LogOut,
  Moon,
  Plus,
  School,
  Sparkles,
  Users,
} from 'lucide-react';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import type { Classroom } from '../../core/types';
import type { ParentTab } from './parentPortalConstants';

interface NavItem {
  id: ParentTab;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
  badge?: number;
}

function getNavItems(storyPostCount: number): NavItem[] {
  return [
    { id: 'overview', label: 'Overview', mobileLabel: 'Overview', icon: Home },
    {
      id: 'story',
      label: 'Class Story',
      mobileLabel: 'Story',
      icon: BookOpen,
      badge: storyPostCount,
    },
    { id: 'children', label: 'Children', mobileLabel: 'Children', icon: Users },
    { id: 'school', label: 'School Sync', mobileLabel: 'School', icon: School },
    { id: 'bedtime', label: 'Bedtime & Limits', mobileLabel: 'Bedtime', icon: Moon },
  ];
}

export function ParentSidebar({
  activeTab,
  storyPostCount,
  onSelectTab,
  onSwitchToKidMode,
}: {
  activeTab: ParentTab;
  storyPostCount: number;
  onSelectTab: (next: ParentTab) => void;
  onSwitchToKidMode: () => void;
}) {
  const navItems = getNavItems(storyPostCount);

  return (
    <aside className="hidden md:flex md:w-[248px] md:h-full md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto bg-cycladic-white border-r-[2.5px] border-aegean-border p-5">
      <div className="flex flex-col gap-6">
        <div>
          <MythCrest primary="en" clickable />
          <p className="mt-1.5 pl-1 text-xs font-black tracking-[0.14em] text-aegean-cobalt uppercase">
            PARENT HUB • ΓΩΝΙΑ ΓΟΝΕΩΝ
          </p>
        </div>

        <nav aria-label="Parent Hub navigation" className="flex flex-col gap-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`myth-tactile flex min-h-[46px] w-full items-center justify-between rounded-[14px] px-3.5 py-2.5 text-[15px] font-extrabold ${
                  isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="inline-flex min-w-[24px] items-center justify-center rounded-full border-2 border-olympus-gold-border bg-olympus-gold px-2 py-0.5 text-xs font-black text-aegean-navy tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3">
        <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist p-3">
          <p className="text-xs font-extrabold text-aegean-navy">Parent Gate Active</p>
          <p className="mt-0.5 text-xs font-bold text-aegean-navy-muted">
            Returning to Kid Mode re-locks Parent Hub with your PIN.
          </p>
        </div>
        <MythButton
          variant="gold"
          size="portal"
          className="w-full"
          icon={<Sparkles className="h-4 w-4" />}
          onClick={onSwitchToKidMode}
        >
          Switch to Kid Mode
        </MythButton>
      </div>
    </aside>
  );
}

export function ParentHeader({
  parentName,
  classroom,
  signingOut,
  onSwitchToKidMode,
  onSignOut,
  onOpenAddModal,
}: {
  parentName: string;
  classroom: Classroom | null;
  signingOut: boolean;
  onSwitchToKidMode: () => void;
  onSignOut: () => void;
  onOpenAddModal: () => void;
}) {
  return (
    <header className="shrink-0 z-30 md:z-20 border-b-[2.5px] border-aegean-border bg-cycladic-white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-2.5 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4 md:py-4 lg:px-8">
        {/* Compact Top Bar (< md, when left sidebar is hidden) */}
        <div className="flex items-center justify-between gap-3 md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <MythCrest primary="en" clickable />
            <MythBadge tone="cobalt" className="hidden sm:inline-flex shrink-0 whitespace-nowrap">
              PARENT HUB
            </MythBadge>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <MythButton
              variant="gold"
              size="sm"
              className="min-h-[36px] whitespace-nowrap px-3 py-1.5 text-xs sm:text-[13px]"
              icon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={onSwitchToKidMode}
            >
              Kid Mode
            </MythButton>
            <MythButton
              variant="white"
              size="sm"
              disabled={signingOut}
              aria-label="Sign Out"
              className="min-h-[36px] whitespace-nowrap px-2.5 py-1.5 text-xs sm:px-3 sm:text-[13px]"
              icon={<LogOut className="h-3.5 w-3.5" strokeWidth={2.5} />}
              onClick={onSignOut}
            >
              <span className="hidden sm:inline">{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
              <span className="sr-only sm:hidden">Sign Out</span>
            </MythButton>
          </div>
        </div>

        {/* Greeting + Primary Action Row */}
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3 border-t border-aegean-border/50 pt-2.5 md:border-t-0 md:pt-0">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[19px] sm:text-[24px] lg:text-[28px] font-black tracking-tight text-aegean-navy leading-tight">
              Good Evening, {parentName}
            </h1>
            <p className="mt-0.5 hidden sm:block text-[13.5px] font-bold text-aegean-navy-muted">
              {classroom
                ? `Celebrate Odyssey milestones, school updates from ${classroom.teacherDisplayName}, and calm bedtime balance.`
                : 'Celebrate Odyssey milestones, bilingual Greek practice, and calm bedtime balance.'}
            </p>
          </div>

          <MythButton
            variant="cobalt"
            size="sm"
            className="shrink-0 min-h-[38px] whitespace-nowrap px-3.5 py-1.5 text-xs sm:min-h-[42px] sm:px-4 sm:text-[14px] md:hidden"
            icon={<Plus className="h-4 w-4" strokeWidth={2.8} />}
            onClick={onOpenAddModal}
          >
            Add Child
          </MythButton>
        </div>

        {/* Desktop/Tablet-with-sidebar Action Controls (md+) */}
        <div className="hidden md:flex shrink-0 items-center gap-2.5">
          <MythButton
            variant="cobalt"
            size="portal"
            className="whitespace-nowrap"
            icon={<Plus className="h-4 w-4" strokeWidth={2.8} />}
            onClick={onOpenAddModal}
          >
            Add Child
          </MythButton>
          <MythButton
            variant="white"
            size="portal"
            className="whitespace-nowrap"
            disabled={signingOut}
            icon={<LogOut className="h-4 w-4" strokeWidth={2.5} />}
            onClick={onSignOut}
          >
            {signingOut ? 'Signing Out...' : 'Sign Out'}
          </MythButton>
        </div>
      </div>
    </header>
  );
}

export function ParentMobileNav({
  activeTab,
  storyPostCount,
  onSelectTab,
}: {
  activeTab: ParentTab;
  storyPostCount: number;
  onSelectTab: (next: ParentTab) => void;
}) {
  const navItems = getNavItems(storyPostCount);

  return (
    <nav
      aria-label="Parent Hub mobile navigation"
      className="shrink-0 z-30 flex items-center justify-around gap-1 border-t-[2.5px] border-aegean-border bg-cycladic-white px-1.5 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] md:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`myth-tactile relative flex min-h-[42px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[11px] px-1 py-0.5 text-[10px] font-black ${
              isActive ? 'myth-btn-cobalt' : 'myth-btn-white'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span>{item.mobileLabel}</span>
            {item.badge && item.badge > 0 ? (
              <span className="absolute -top-1 right-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full border border-olympus-gold-border bg-olympus-gold px-1 text-[10px] font-black text-aegean-navy tabular-nums">
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}
