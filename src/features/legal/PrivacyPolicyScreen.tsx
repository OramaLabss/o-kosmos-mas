import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  FileCheck2,
  Lock,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';

export function PrivacyPolicyScreen() {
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
    <div className="h-full w-full overflow-y-auto bg-gradient-to-b from-aegean-sky-soft via-aegean-mist to-cycladic-white">
      <div className="mx-auto flex w-full max-w-[920px] flex-col gap-5 px-4 pb-10 pt-4 sm:px-6 lg:pt-6">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/welcome"
            aria-label="Go to Mythiko Chorio Welcome"
            className="rounded-2xl focus-visible:outline-2 focus-visible:outline-olympus-gold"
          >
            <MythCrest primary="en" />
          </Link>
          <MythButton
            variant="white"
            size="sm"
            icon={<ArrowLeft className="h-4 w-4" />}
            onClick={handleBack}
          >
            Back
          </MythButton>
        </header>

        {/* Main Privacy Document */}
        <main className="myth-panel-static rounded-[28px] p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <MythBadge tone="olive">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Children&apos;s Privacy First</span>
            </MythBadge>
            <MythBadge tone="cobalt">UK &amp; EU Data Protection</MythBadge>
          </div>

          <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[32px]">
            Privacy &amp; Children&apos;s Data Policy
          </h1>
          <p className="mt-2 text-[14.5px] font-bold leading-relaxed text-aegean-navy-muted sm:text-[15.5px]">
            Mythiko Chorio (Μυθικό Χωριό) is a Greek language and bedtime story adventure designed
            for children aged 4–7, families, and schools. Protecting children&apos;s privacy is at
            the heart of everything we build.
          </p>

          <div className="mt-6 flex flex-col gap-5">
            {/* 1. Who This App Is For & Adult-Only Accounts */}
            <section className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  1. Who This App Is For &amp; Adult-Only Accounts
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Only adults aged <span className="font-black text-aegean-navy">18 or older</span>{' '}
                — parents, legal guardians, or authorised school educators — may create an account
                on Mythiko Chorio. Children never have their own email logins, passwords, or
                public social profiles. Every child explorer plays inside a safe profile created and
                supervised by their parent or guardian.
              </p>
            </section>

            {/* 2. Regulations & Standards We Follow */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  2. Regulations &amp; Standards We Follow
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                We design and operate our platform in alignment with leading child data protection
                frameworks:
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <li className="flex items-start gap-2 rounded-xl border border-aegean-border bg-aegean-mist/50 p-3 text-[13.5px] font-extrabold text-aegean-navy">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                  <span>UK GDPR &amp; Data Protection Act 2018</span>
                </li>
                <li className="flex items-start gap-2 rounded-xl border border-aegean-border bg-aegean-mist/50 p-3 text-[13.5px] font-extrabold text-aegean-navy">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                  <span>EU GDPR (including Article 8 — Child&apos;s Consent)</span>
                </li>
                <li className="flex items-start gap-2 rounded-xl border border-aegean-border bg-aegean-mist/50 p-3 text-[13.5px] font-extrabold text-aegean-navy">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                  <span>UK Age Appropriate Design Code (ICO Children&apos;s Code)</span>
                </li>
                <li className="flex items-start gap-2 rounded-xl border border-aegean-border bg-aegean-mist/50 p-3 text-[13.5px] font-extrabold text-aegean-navy">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                  <span>COPPA-aligned child privacy principles (for international families)</span>
                </li>
              </ul>
            </section>

            {/* 3. What Data We Collect (Data Minimisation) */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  3. What Data We Collect (Data Minimisation)
                </h2>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-aegean-border bg-aegean-mist/55 p-4">
                  <h3 className="text-[14.5px] font-black text-aegean-navy">
                    What we do collect
                  </h3>
                  <ul className="mt-2 space-y-2 text-[13.5px] font-bold leading-relaxed text-aegean-navy-muted">
                    <li>
                      <span className="font-black text-aegean-navy">Adult account details:</span>{' '}
                      Email address and display name. Adults who are both teachers and parents use
                      separate email addresses for school and family roles so student records stay
                      completely isolated.
                    </li>
                    <li>
                      <span className="font-black text-aegean-navy">
                        Pseudonymous child profiles:
                      </span>{' '}
                      A child nickname or first name, age band, chosen avatar/companion, and
                      learning stars, trophies, and story progress.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border-2 border-olive-green/25 bg-olive-tint p-4">
                  <h3 className="text-[14.5px] font-black text-olive-green">
                    What we NEVER collect or do
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-[13.5px] font-bold leading-relaxed text-aegean-navy">
                    <li className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                      <span>No child email addresses or child passwords</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                      <span>No child voice recordings stored</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                      <span>No behavioural advertising or third-party ad trackers</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                      <span>No selling or renting of family or student data</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                      <span>
                        No storing of parent birth year (checked locally during sign-up only)
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 4. Data Storage & Security */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <Lock className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  4. Data Storage &amp; Security
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                All account and learning data is stored securely within the{' '}
                <span className="font-black text-aegean-navy">
                  European Economic Area (EEA)
                </span>
                , protected with encryption in transit (TLS) and encryption at rest. Strict
                database Row-Level Security (RLS) policies isolate each family and each school so
                accounts can never access another family&apos;s or school&apos;s records.
              </p>
            </section>

            {/* 5. Your Rights */}
            <section className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-olympus-gold-dark" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  5. Your Rights &amp; Parental Controls
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Parents and guardians remain in full control at all times. Inside{' '}
                <span className="font-black text-aegean-navy">Parent Corner</span> (protected by an
                adult gate), you can:
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[14px] font-bold text-aegean-navy">
                <li>
                  &bull; <span className="font-black">Export all family data</span> as a
                  machine-readable JSON file at any time.
                </li>
                <li>
                  &bull; <span className="font-black">Permanently erase</span> your family account
                  and all associated child profiles whenever you wish.
                </li>
                <li>
                  &bull; <span className="font-black">Unlink from a school classroom</span> at any
                  time with immediate effect.
                </li>
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[13.5px] font-extrabold">
                <Link
                  to="/schools-privacy"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  Read the School &amp; Headteacher Data Protection Summary &rarr;
                </Link>
                <Link
                  to="/terms"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  Read Terms of Use &rarr;
                </Link>
              </div>
            </section>
          </div>
        </main>

        <LegalFooter />
      </div>
    </div>
  );
}
