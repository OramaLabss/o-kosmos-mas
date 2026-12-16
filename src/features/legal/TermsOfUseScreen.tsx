import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpenCheck,
  GraduationCap,
  Scale,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';

export function TermsOfUseScreen() {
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

        {/* Main Terms Document */}
        <main className="myth-panel-static rounded-[28px] p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <MythBadge tone="cobalt">
              <Scale className="h-3.5 w-3.5" />
              <span>Terms of Use</span>
            </MythBadge>
            <MythBadge tone="gold">Families &amp; Schools</MythBadge>
          </div>

          <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[32px]">
            Mythiko Chorio Terms of Use
          </h1>
          <p className="mt-2 text-[14.5px] font-bold leading-relaxed text-aegean-navy-muted sm:text-[15.5px]">
            These Terms of Use govern access to Mythiko Chorio (Μυθικό Χωριό) for adult parents,
            legal guardians, and school educators. By creating an account or using the service, you
            agree to these terms.
          </p>

          <div className="mt-6 flex flex-col gap-5">
            {/* 1. Adult-Only Accounts */}
            <section className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  1. Adult-Only (18+) Account Creation
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Accounts may only be created and managed by adults aged{' '}
                <span className="font-black text-aegean-navy">18 years or older</span>. Children
                under 18 are not permitted to register accounts directly and may only access
                learning experiences through a profile set up by their parent, legal guardian, or
                authorised school context.
              </p>
            </section>

            {/* 2. Parent & Guardian Consent */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  2. Parent &amp; Guardian Consent
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                When creating a Parent / Family account, you confirm that you are the parent or
                legal guardian of each child profile you add, and that you consent to the minimal
                learning data described in our{' '}
                <Link
                  to="/privacy"
                  className="text-aegean-cobalt underline underline-offset-2 hover:text-aegean-cobalt-dark"
                >
                  Privacy &amp; Children&apos;s Data Policy
                </Link>
                . You are responsible for keeping your account credentials secure and supervising
                child access on shared devices.
              </p>
            </section>

            {/* 3. Separate School & Personal Accounts */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  3. Separate School &amp; Personal Accounts &amp; Teacher Responsibilities
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                To keep school classrooms and personal family records strictly separated, educator
                accounts must use an official school email address and family accounts must use a
                personal email address. If you are both a teacher and a parent, you agree to
                maintain two separate accounts.
              </p>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Teachers and school administrators confirm they are authorised by their school to
                create classes, manage term unlocks, and issue classroom invite codes solely for
                legitimate educational purposes, and to share invite codes only with verified
                parents or guardians of students in their class.
              </p>
            </section>

            {/* 4. Intellectual Property */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <BookOpenCheck className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  4. Intellectual Property
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                All original stories, Aesop&apos;s fable adaptations, illustrations, Greek voice
                recordings, 3D village scenes, mini-games, branding, and software code in Mythiko
                Chorio remain the intellectual property of Mythiko Chorio and its licensors. We
                grant you a limited, non-exclusive, non-transferable licence to use the service for
                personal family learning or authorised classroom teaching.
              </p>
            </section>

            {/* 5. Acceptable Use & Account Control */}
            <section className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="h-5 w-5 shrink-0 text-olympus-gold-dark" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  5. Acceptable Use &amp; Account Deletion
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                You agree not to misuse the platform, attempt to access another family&apos;s or
                school&apos;s data, reverse-engineer or scrape content, or share harmful or
                inappropriate material inside classroom notes. You may export your family data or
                permanently delete your account at any time from Parent Corner.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[13.5px] font-extrabold">
                <Link
                  to="/privacy"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  Privacy &amp; Children&apos;s Data Policy &rarr;
                </Link>
                <Link
                  to="/schools-privacy"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  School &amp; DPO Summary &rarr;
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
