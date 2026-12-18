import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Compass,
  GraduationCap,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import type { Classroom, SchoolSummary } from '../../core/types';
import type { TeacherTab } from './teacherPortalUtils';

interface NavItem {
  id: TeacherTab;
  label: string;
  mobileLabel: string;
  icon: typeof Calendar;
  badge?: number;
}

function buildNavItems(
  totalStudents: number,
  weeklyQuestCount: number,
  storyPostCount: number,
): NavItem[] {
  return [
    { id: 'releases', label: 'Level Release', mobileLabel: 'Releases', icon: Calendar },
    {
      id: 'class',
      label: `My Class (${totalStudents})`,
      mobileLabel: 'Class',
      icon: Users,
    },
    {
      id: 'quests',
      label: 'Weekly Quests',
      mobileLabel: 'Quests',
      icon: Compass,
      badge: weeklyQuestCount,
    },
    {
      id: 'story',
      label: 'Class Story',
      mobileLabel: 'Story',
      icon: BookOpen,
      badge: storyPostCount,
    },
    { id: 'codes', label: 'Parent Codes', mobileLabel: 'Codes', icon: QrCode },
    { id: 'staff', label: 'School Staff', mobileLabel: 'Staff', icon: ShieldCheck },
    { id: 'curriculum', label: 'Curriculum', mobileLabel: 'Units', icon: GraduationCap },
  ];
}

interface TeacherSidebarProps {
  school: SchoolSummary;
  classroom: Classroom;
  classrooms: Classroom[];
  activeTab: TeacherTab;
  isPlatformAdmin: boolean;
  weeklyQuestCount: number;
  storyPostCount: number;
  copiedSchoolCode: boolean;
  signingOut: boolean;
  onSelectTab: (tab: TeacherTab) => void;
  onSelectClassroom: (classroomId: string) => void;
  onCopySchoolJoinCode: () => void;
  onOpenBrandingModal: () => void;
  onOpenNewClassModal: () => void;
  onSignOut: () => void;
}

export function TeacherSidebar({
  school,
  classroom,
  classrooms,
  activeTab,
  isPlatformAdmin,
  weeklyQuestCount,
  storyPostCount,
  copiedSchoolCode,
  signingOut,
  onSelectTab,
  onSelectClassroom,
  onCopySchoolJoinCode,
  onOpenBrandingModal,
  onOpenNewClassModal,
  onSignOut,
}: TeacherSidebarProps) {
  const navigate = useNavigate();
  const navItems = buildNavItems(classroom.totalStudents, weeklyQuestCount, storyPostCount);

  return (
    <aside className="hidden md:flex md:w-[264px] md:h-full md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto bg-aegean-navy text-cycladic-white p-5">
      <div className="flex flex-col gap-5">
        <div>
          <MythCrest dark primary="en" clickable />
          <p className="mt-1.5 pl-1 text-xs font-black tracking-[0.14em] text-olympus-gold uppercase">
            TEACHER PORTAL
          </p>
        </div>

        <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#2A4E7E] bg-[#13325B] p-3.5">
          <div className="flex items-center gap-3">
            <SchoolLogoAvatar schoolName={school.name} logoUrl={school.logoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-black uppercase tracking-wider text-olympus-gold">
                {school.role === 'school_admin' ? 'School Admin' : 'Teacher'} • {school.countryCode}
              </p>
              <p className="truncate text-sm font-black text-cycladic-white">{school.name}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2A4E7E] bg-[#0B2545]/75 px-2.5 py-1.5">
            <span className="text-[11px] font-bold text-moonlight-muted">Join Code</span>
            <button
              type="button"
              onClick={onCopySchoolJoinCode}
              title="Copy teacher join code for colleagues"
              className="myth-tactile shrink-0 rounded-lg border border-[#3B60A8] bg-[#1E3F6E] px-2 py-0.5 text-[11px] font-black text-olympus-gold tabular-nums hover:bg-[#274F88]"
            >
              {copiedSchoolCode ? 'Copied!' : school.teacherJoinCode}
            </button>
          </div>

          {school.accessStatus === 'paused' ? (
            <div className="rounded-xl border border-danger/50 bg-danger/20 px-2.5 py-2 text-[11px] font-extrabold text-[#FECACA]">
              School workspace paused — contact Mythiko Chorio admin to resume new links.
            </div>
          ) : null}

          {isPlatformAdmin ? (
            <MythButton
              variant="gold"
              size="sm"
              className="w-full"
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              onClick={() => navigate('/admin')}
            >
              Platform Admin
            </MythButton>
          ) : null}

          {school.role === 'school_admin' ? (
            <MythButton
              variant="white"
              size="sm"
              className="w-full"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={onOpenBrandingModal}
            >
              Edit Logo &amp; School
            </MythButton>
          ) : null}

          <div>
            <label
              htmlFor="sidebar-class-switcher"
              className="mb-1 block text-[10.5px] font-black uppercase tracking-wider text-moonlight-muted"
            >
              Active Classroom
            </label>
            <select
              id="sidebar-class-switcher"
              value={classroom.id}
              onChange={(e) => onSelectClassroom(e.target.value)}
              className="min-h-[38px] w-full rounded-xl border-2 border-[#3B60A8] bg-[#0B2545] px-2.5 py-1.5 text-xs font-extrabold text-cycladic-white focus:border-olympus-gold focus:outline-none"
            >
              {classrooms.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} ({c.totalStudents} students)
                </option>
              ))}
            </select>
          </div>

          <MythButton
            variant="gold"
            size="sm"
            className="w-full"
            icon={<Plus className="h-3.5 w-3.5" />}
            onClick={onOpenNewClassModal}
          >
            + New Class
          </MythButton>
        </div>

        <nav aria-label="Teacher Portal navigation" className="flex flex-col gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`myth-tactile flex min-h-[44px] w-full items-center justify-between rounded-[14px] px-3.5 py-2 text-[14.5px] font-extrabold ${
                  isActive ? 'myth-btn-gold' : 'myth-btn-navy'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-black tabular-nums ${
                      isActive
                        ? 'bg-aegean-navy text-cycladic-white'
                        : 'bg-olympus-gold text-aegean-navy'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <div className="rounded-2xl border-2 border-[#2A4E7E] bg-[#13325B] p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-black text-olympus-gold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Controlled Pacing
          </p>
          <p className="mt-1 text-xs font-bold leading-relaxed text-moonlight-muted">
            Unlocking or scheduling an Odyssey island immediately syncs to every linked student’s
            map and Parent Hub.
          </p>
        </div>

        <MythButton
          variant="white"
          size="portal"
          className="w-full"
          disabled={signingOut}
          icon={<LogOut className="h-4 w-4" />}
          onClick={onSignOut}
        >
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </MythButton>
      </div>
    </aside>
  );
}

interface TeacherMobileNavProps {
  activeTab: TeacherTab;
  totalStudents: number;
  weeklyQuestCount: number;
  storyPostCount: number;
  onSelectTab: (tab: TeacherTab) => void;
}

export function TeacherMobileNav({
  activeTab,
  totalStudents,
  weeklyQuestCount,
  storyPostCount,
  onSelectTab,
}: TeacherMobileNavProps) {
  const navItems = buildNavItems(totalStudents, weeklyQuestCount, storyPostCount);

  return (
    <nav
      aria-label="Teacher Portal mobile navigation"
      className="shrink-0 z-30 flex items-center gap-1 overflow-x-auto border-t-2 border-[#2A4E7E] bg-aegean-navy px-1.5 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] md:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`myth-tactile relative flex min-h-[42px] min-w-[50px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[11px] px-1 py-0.5 text-[10px] font-black ${
              isActive ? 'myth-btn-gold' : 'myth-btn-navy'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            <span className="truncate">{item.mobileLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}
