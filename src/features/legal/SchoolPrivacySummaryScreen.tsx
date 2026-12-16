import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Globe2,
  Lock,
  Printer,
  ShieldCheck,
  Unlink,
  UserCheck,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';

export function SchoolPrivacySummaryScreen() {
  const navigate = useNavigate();

  const handleBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (historyState?.idx && historyState.idx > 0) {
      navigate(-1);
    } else {
      navigate('/welcome');
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-aegean-sky-soft via-aegean-mist to-cycladic-white print:h-auto print:overflow-visible print:bg-white">
      <style>{`
        @media print {
          html, body, #root, .h-dvh {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
        }
      `}</style>

      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-5 px-4 pb-10 pt-4 sm:px-6 lg:pt-6 print:max-w-none print:gap-3 print:p-0">
        {/* Top Action Bar (hidden when printing) */}
        <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/welcome"
            aria-label="Go to Mythiko Chorio Welcome"
            className="rounded-2xl focus-visible:outline-2 focus-visible:outline-olympus-gold"
          >
            <MythCrest primary="en" />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <MythButton
              variant="gold"
              size="sm"
              icon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print / Save PDF
            </MythButton>
            <MythButton
              variant="white"
              size="sm"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={handleBack}
            >
              Back
            </MythButton>
          </div>
        </header>

        {/* Printable 1-Page Headteacher & DPO Summary Sheet */}
        <main className="myth-panel-static rounded-[28px] p-5 sm:p-8 print:rounded-none print:border-0 print:p-0">
          {/* Print-only Brand Header */}
          <div className="hidden items-center justify-between border-b-2 border-aegean-border pb-3 print:flex">
            <MythCrest primary="en" />
            <span className="text-[12px] font-extrabold text-aegean-navy-muted">
              1-Page Data Protection Summary for Schools &amp; DPOs
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:mt-3">
            <MythBadge tone="olive">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>For Headteachers &amp; DPOs</span>
            </MythBadge>
            <MythBadge tone="cobalt">UK GDPR • EU GDPR • ICO Children&apos;s Code</MythBadge>
          </div>

          <h1 className="mt-3 text-[24px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[30px] print:mt-2 print:text-[22px]">
            School &amp; Headteacher Data Protection Summary
          </h1>
          <p className="mt-1.5 text-[14px] font-bold leading-relaxed text-aegean-navy-muted print:text-[12.5px]">
            A concise governance overview of how Mythiko Chorio (Μυθικό Χωριό) protects pupil
            privacy, separates school and family accounts, and supports school compliance.
          </p>

          {/* 6-Card Structured Summary Grid */}
          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 print:mt-3 print:grid-cols-2 print:gap-2.5">
            {/* 1. Data Controller vs Processor */}
            <section className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[15px] font-black text-aegean-navy print:text-[13.5px]">
                  Data Controller vs. Processor Role
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy-muted print:text-[11.5px]">
                The <span className="font-black text-aegean-navy">School</span> is the Data
                Controller for teacher accounts, classroom rosters, and term learning schedules.{' '}
                <span className="font-black text-aegean-navy">Mythiko Chorio</span> acts as Data
                Processor on the school&apos;s instructions. Parents hold independent control over
                their home family accounts.
              </p>
            </section>

            {/* 2. Strict Multi-School Isolation */}
            <section className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/60 p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[15px] font-black text-aegean-navy print:text-[13.5px]">
                  Strict Multi-School Isolation
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy-muted print:text-[11.5px]">
                Every school tenant, class roster, and class invite code is strictly partitioned
                using database Row-Level Security (RLS). Teachers can only view classes belonging
                to their own authorised school — never other schools or unlinked home activity.
              </p>
            </section>

            {/* 3. Separate Teacher & Parent Accounts */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[15px] font-black text-aegean-navy print:text-[13.5px]">
                  Separate Teacher &amp; Parent Accounts
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy-muted print:text-[11.5px]">
                Educators register with their <span className="font-black text-aegean-navy">school email</span>{' '}
                and parents register with their <span className="font-black text-aegean-navy">personal email</span>.
                Roles are mutually exclusive so staff who are also parents never mix school student
                records with personal family profiles.
              </p>
            </section>

            {/* 4. Zero Child PII / Ads / Voice Storage */}
            <section className="rounded-2xl border-2 border-olive-green/30 bg-olive-tint p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-olive-green" />
                <h2 className="text-[15px] font-black text-olive-green print:text-[13.5px]">
                  Zero Child Emails, Ads, or Voice Storage
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy print:text-[11.5px]">
                Children never hold email logins or passwords. Profiles are pseudonymous (first
                name/nickname &amp; avatar). There is{' '}
                <span className="font-black">zero behavioural advertising</span>,{' '}
                <span className="font-black">zero third-party ad tracking</span>, and{' '}
                <span className="font-black">zero storage of child voice recordings</span>.
              </p>
            </section>

            {/* 5. EEA Data Residency */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <Globe2 className="h-4 w-4 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[15px] font-black text-aegean-navy print:text-[13.5px]">
                  EEA Data Residency &amp; Encryption
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy-muted print:text-[11.5px]">
                All family and school data is hosted securely within the{' '}
                <span className="font-black text-aegean-navy">European Economic Area (EEA)</span>{' '}
                with encryption in transit (TLS) and encryption at rest. Adult 18+ age verification
                during sign-up runs locally in the browser and birth years are never stored.
              </p>
            </section>

            {/* 6. Parent-Controlled Linking & Unlinking */}
            <section className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4 print:rounded-xl print:p-3">
              <div className="flex items-center gap-2">
                <Unlink className="h-4 w-4 shrink-0 text-olympus-gold-dark" />
                <h2 className="text-[15px] font-black text-aegean-navy print:text-[13.5px]">
                  Parent-Controlled Linking &amp; Erasure
                </h2>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-relaxed text-aegean-navy-muted print:text-[11.5px]">
                Parents link a child to a class using a teacher&apos;s Class or Invite Code and
                may <span className="font-black text-aegean-navy">unlink from the school</span>,{' '}
                <span className="font-black text-aegean-navy">export all family data (JSON)</span>,
                or <span className="font-black text-aegean-navy">permanently erase</span> their
                account anytime in Parent Corner.
              </p>
            </section>
          </div>

          {/* Footer Reference Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-aegean-border bg-aegean-mist/50 px-4 py-3 text-[13px] font-extrabold text-aegean-navy print:mt-3 print:px-3 print:py-2 print:text-[11.5px]">
            <span>
              Full legal details:{' '}
              <Link
                to="/privacy"
                className="text-aegean-cobalt underline underline-offset-2 hover:text-aegean-cobalt-dark"
              >
                Privacy &amp; Children&apos;s Data Policy (/privacy)
              </Link>
            </span>
            <span className="text-aegean-navy-muted print:hidden">
              <Link
                to="/terms"
                className="text-aegean-cobalt underline underline-offset-2 hover:text-aegean-cobalt-dark"
              >
                Terms of Use (/terms)
              </Link>
            </span>
          </div>
        </main>

        <LegalFooter />
      </div>
    </div>
  );
}
