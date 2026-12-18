import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  KeyRound,
  Link2,
  LogOut,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import {
  MythBadge,
  MythButton,
  MythCard,
  MythCrest,
} from '../../components/ui/MythPrimitives';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';
import { COUNTRY_OPTIONS } from './teacherPortalUtils';

interface TeacherOnboardingViewProps {
  signingOut: boolean;
  onSignOut: () => void;
}

export function TeacherOnboardingView({ signingOut, onSignOut }: TeacherOnboardingViewProps) {
  const navigate = useNavigate();
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);
  const pendingSchoolRequest = usePlatformStore((s) => s.pendingSchoolRequest);
  const authUser = usePlatformStore((s) => s.authUser);
  const cloudSyncing = usePlatformStore((s) => s.cloudSyncing);
  const joinSchoolByCode = usePlatformStore((s) => s.joinSchoolByCode);
  const requestSchoolOnboarding = usePlatformStore((s) => s.requestSchoolOnboarding);
  const resolveSchoolAccess = usePlatformStore((s) => s.resolveSchoolAccess);

  const [schoolNameInput, setSchoolNameInput] = useState('');
  const [countryCodeInput, setCountryCodeInput] = useState('GB');
  const [requestedDomainInput, setRequestedDomainInput] = useState('');
  const [estimatedTeachersInput, setEstimatedTeachersInput] = useState('3');
  const [estimatedStudentsInput, setEstimatedStudentsInput] = useState('45');
  const [requestNotesInput, setRequestNotesInput] = useState('');
  const [creatingSchool, setCreatingSchool] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [joinSchoolCodeInput, setJoinSchoolCodeInput] = useState('');
  const [joiningSchool, setJoiningSchool] = useState(false);

  const handleRequestOnboardingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = schoolNameInput.trim();
    if (!trimmed) {
      showToast({
        message: 'School name required',
        subMessage: 'Please enter your Greek school or academy name.',
        tone: 'danger',
      });
      return;
    }
    const parsedTeachers = Number.parseInt(estimatedTeachersInput, 10);
    const parsedStudents = Number.parseInt(estimatedStudentsInput, 10);
    setCreatingSchool(true);
    try {
      const res = await requestSchoolOnboarding({
        schoolName: trimmed,
        countryCode: countryCodeInput,
        requestedDomain: requestedDomainInput.trim() || null,
        estimatedTeachers: Number.isNaN(parsedTeachers) ? null : parsedTeachers,
        estimatedStudents: Number.isNaN(parsedStudents) ? null : parsedStudents,
        notes: requestNotesInput.trim() || null,
      });
      if (!res.ok) {
        showToast({
          message: 'Could not submit request',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      setSchoolNameInput('');
      setRequestedDomainInput('');
      setRequestNotesInput('');
      showToast({
        message: 'Onboarding request submitted!',
        subMessage: 'The Mythiko Chorio team will review and activate your school shortly.',
        tone: 'olive',
      });
    } finally {
      setCreatingSchool(false);
    }
  };

  const handleCheckAccessStatus = async () => {
    setCheckingAccess(true);
    try {
      const res = await resolveSchoolAccess();
      if (!res.ok) {
        showToast({
          message: 'Could not check access status',
          subMessage: res.error ?? 'Please try again.',
          tone: 'danger',
        });
        return;
      }
      if (res.matched && res.school) {
        showToast({
          message: `Welcome to ${res.school.name}!`,
          subMessage: 'Your school access is active.',
          tone: 'olive',
        });
      } else {
        showToast({
          message: 'Still pending activation',
          subMessage: 'Your email/domain is not linked to an active school yet.',
          tone: 'cobalt',
        });
      }
    } finally {
      setCheckingAccess(false);
    }
  };

  const handleJoinSchoolSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = joinSchoolCodeInput.trim().toUpperCase();
    if (!code) {
      showToast({
        message: 'Teacher join code required',
        subMessage: 'Enter a school code such as SCH-XXXXX.',
        tone: 'danger',
      });
      return;
    }
    setJoiningSchool(true);
    try {
      const res = await joinSchoolByCode(code);
      if (!res.ok || !res.school) {
        showToast({
          message: 'Could not join school',
          subMessage: res.error ?? `No school found for code "${code}".`,
          tone: 'danger',
        });
        return;
      }
      setJoinSchoolCodeInput('');
      showToast({
        message: `Joined ${res.school.name}!`,
        subMessage: 'Now create or select a classroom to invite families.',
        tone: 'olive',
      });
    } finally {
      setJoiningSchool(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-aegean-mist text-aegean-navy">
      <header className="border-b-[2.5px] border-aegean-border bg-cycladic-white">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <MythCrest primary="en" clickable />
            <MythBadge tone="gold">TEACHER PORTAL</MythBadge>
            {cloudSyncing ? <MythBadge tone="cobalt">Syncing...</MythBadge> : null}
          </div>
          <div className="flex items-center gap-3">
            {isPlatformAdmin ? (
              <MythButton
                variant="gold"
                size="sm"
                icon={<ShieldCheck className="h-4 w-4" />}
                onClick={() => navigate('/admin')}
              >
                Platform Admin
              </MythButton>
            ) : null}
            {authUser?.email ? (
              <span className="hidden text-xs font-extrabold text-aegean-navy-muted sm:inline">
                {authUser.email}
              </span>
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
      </header>

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-aegean-cobalt">
            Approved School Access
          </p>
          <h1 className="mt-1.5 text-[26px] font-black tracking-tight text-aegean-navy sm:text-[34px]">
            Connect to Your School • Σύνδεση Σχολείου
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-bold text-aegean-navy-muted sm:text-[15.5px]">
            Teachers with an approved school email domain are linked automatically. If your school
            uses personal emails or isn&apos;t activated yet, enter a Teacher Join Code or request
            school onboarding below.
          </p>
          <div className="mt-3 flex justify-center">
            <MythButton
              variant="white"
              size="sm"
              disabled={checkingAccess}
              icon={
                <RefreshCw className={`h-3.5 w-3.5 ${checkingAccess ? 'animate-spin' : ''}`} />
              }
              onClick={() => void handleCheckAccessStatus()}
            >
              {checkingAccess ? 'Checking Status...' : 'Refresh Approval Status'}
            </MythButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <MythCard interactive={false} className="flex flex-col justify-between gap-5 p-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-aegean-cobalt bg-aegean-sky-soft text-aegean-cobalt">
                  <KeyRound className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Join an Approved School
                  </h2>
                  <p className="text-xs font-bold text-aegean-navy-muted">
                    Have a Teacher Join Code from your school coordinator?
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => void handleJoinSchoolSubmit(e)}
                className="mt-5 flex flex-col gap-4"
              >
                <div>
                  <label
                    htmlFor="join-school-code"
                    className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                  >
                    Teacher Join Code
                  </label>
                  <input
                    id="join-school-code"
                    type="text"
                    required
                    value={joinSchoolCodeInput}
                    onChange={(e) => setJoinSchoolCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. SCH-7K9P2"
                    className="min-h-[46px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[15px] font-black uppercase tracking-wider text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                  />
                </div>

                <div className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-3.5 text-xs font-bold text-aegean-navy-muted">
                  If you signed up with an email whose domain isn&apos;t configured for your school,
                  ask the person who set up your school for its{' '}
                  <span className="font-black text-aegean-navy">SCH-XXXXX</span> Teacher Join Code.
                </div>

                <MythButton
                  type="submit"
                  variant="olive"
                  size="portal"
                  disabled={joiningSchool}
                  icon={<Link2 className="h-4 w-4" />}
                  className="mt-1 w-full"
                >
                  {joiningSchool ? 'Joining School...' : 'Join School'}
                </MythButton>
              </form>
            </div>
          </MythCard>

          <MythCard interactive={false} className="flex flex-col justify-between gap-5 p-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-olympus-gold-border bg-olympus-gold text-aegean-navy">
                  <Building2 className="h-5 w-5" strokeWidth={2.5} />
                </span>
                <div>
                  <h2 className="text-[20px] font-black text-aegean-navy">
                    Request School Onboarding
                  </h2>
                  <p className="text-xs font-bold text-aegean-navy-muted">
                    Schools are reviewed &amp; activated by the Mythiko Chorio team
                  </p>
                </div>
              </div>

              {pendingSchoolRequest?.status === 'pending' ? (
                <div className="mt-5 flex flex-col gap-3 rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-aegean-navy">
                      {pendingSchoolRequest.schoolName}
                    </span>
                    <MythBadge tone="gold">Pending Review</MythBadge>
                  </div>
                  <p className="text-xs font-bold leading-relaxed text-aegean-navy-muted">
                    Your onboarding request has been received! Once our team approves your school,
                    clicking{' '}
                    <strong className="text-aegean-navy">Refresh Approval Status</strong> will link
                    your account automatically.
                  </p>
                  {pendingSchoolRequest.requestedDomain ? (
                    <p className="text-xs font-extrabold text-aegean-cobalt">
                      Requested domain: @{pendingSchoolRequest.requestedDomain}
                    </p>
                  ) : null}
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleRequestOnboardingSubmit(e)}
                  className="mt-4 flex flex-col gap-3"
                >
                  <div>
                    <label
                      htmlFor="register-school-name"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      School Name
                    </label>
                    <input
                      id="register-school-name"
                      type="text"
                      required
                      value={schoolNameInput}
                      onChange={(e) => setSchoolNameInput(e.target.value)}
                      placeholder="e.g. St. Sophia Greek School"
                      className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3.5 py-2 text-[14.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="register-school-country"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Country
                      </label>
                      <select
                        id="register-school-country"
                        value={countryCodeInput}
                        onChange={(e) => setCountryCodeInput(e.target.value)}
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      >
                        {COUNTRY_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="register-school-domain"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        School Email Domain (Optional)
                      </label>
                      <input
                        id="register-school-domain"
                        type="text"
                        value={requestedDomainInput}
                        onChange={(e) => setRequestedDomainInput(e.target.value)}
                        placeholder="e.g. stsophia.org.uk"
                        className="min-h-[44px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="register-est-teachers"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Est. Teachers
                      </label>
                      <input
                        id="register-est-teachers"
                        type="number"
                        min={1}
                        max={500}
                        value={estimatedTeachersInput}
                        onChange={(e) => setEstimatedTeachersInput(e.target.value)}
                        className="min-h-[42px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="register-est-students"
                        className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                      >
                        Est. Students
                      </label>
                      <input
                        id="register-est-students"
                        type="number"
                        min={1}
                        max={5000}
                        value={estimatedStudentsInput}
                        onChange={(e) => setEstimatedStudentsInput(e.target.value)}
                        className="min-h-[42px] w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-1.5 text-[14px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-school-notes"
                      className="mb-1 block text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
                    >
                      Teacher Emails / Notes (Optional)
                    </label>
                    <textarea
                      id="register-school-notes"
                      rows={2}
                      value={requestNotesInput}
                      onChange={(e) => setRequestNotesInput(e.target.value)}
                      placeholder="No custom domain? List your teachers' emails here for setup."
                      className="w-full rounded-[14px] border-2 border-aegean-border bg-cycladic-white px-3 py-2 text-[13.5px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
                    />
                  </div>

                  <MythButton
                    type="submit"
                    variant="cobalt"
                    size="portal"
                    disabled={creatingSchool}
                    icon={<Send className="h-4 w-4" />}
                    className="mt-1 w-full"
                  >
                    {creatingSchool ? 'Submitting Request...' : 'Request School Onboarding'}
                  </MythButton>
                </form>
              )}
            </div>
          </MythCard>
        </div>
        <LegalFooter className="mt-8" />
      </main>
    </div>
  );
}
