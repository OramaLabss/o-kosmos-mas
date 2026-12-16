import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Cookie,
  GraduationCap,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { LegalFooter } from '../../components/ui/LegalFooter';
import { MythBadge, MythButton, MythCrest } from '../../components/ui/MythPrimitives';
import { useCookieConsentStore } from '../../store/useCookieConsentStore';
import { showToast } from '../../store/useToastStore';

interface StorageEntry {
  name: string;
  mechanism: string;
  purpose: string;
  retention: string;
}

const STRICTLY_NECESSARY_ENTRIES: readonly StorageEntry[] = [
  {
    name: 'Authentication Session',
    mechanism: 'Browser localStorage (Supabase Auth)',
    purpose: 'Keeps signed-in parents and teachers authenticated across page reloads.',
    retention: 'Until sign-out or session expiry',
  },
  {
    name: 'Invite Code Handoff',
    mechanism: 'sessionStorage (mythiko-pending-invite-v1)',
    purpose: 'Carries a parent classroom invite code safely across sign-in or sign-up.',
    retention: 'Cleared on link or tab close',
  },
  {
    name: 'Sound Preference',
    mechanism: 'Browser localStorage (mythiko-chorio-prefs-v2)',
    purpose: 'Remembers whether audio narration and sound effects are muted.',
    retention: 'Persistent until changed',
  },
  {
    name: 'Cookie Choice',
    mechanism: 'Browser localStorage (mythiko-cookie-consent-v1)',
    purpose: 'Saves your essential-only or analytics consent preference and policy version.',
    retention: 'Persistent until changed',
  },
  {
    name: 'Offline Story & Audio Cache',
    mechanism: 'PWA Service Worker Cache',
    purpose: 'Stores app screens, fable artwork, and Greek audio for smooth offline-ready play.',
    retention: 'Updated automatically on app release',
  },
];

function formatConsentTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

export function CookiePolicyScreen() {
  const navigate = useNavigate();
  const choice = useCookieConsentStore((s) => s.choice);
  const updatedAt = useCookieConsentStore((s) => s.updatedAt);
  const setConsentChoice = useCookieConsentStore((s) => s.setConsentChoice);

  const handleBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if (historyState?.idx && historyState.idx > 0) {
      navigate(-1);
    } else {
      navigate('/welcome');
    }
  };

  const handleChooseEssential = () => {
    setConsentChoice('essential');
    showToast({
      message: 'Preferences saved: Essential Only',
      subMessage: 'Optional first-party product analytics remain turned off.',
      tone: 'cobalt',
    });
  };

  const handleChooseAnalytics = () => {
    setConsentChoice('all');
    showToast({
      message: 'Preferences saved: Essential + Product Analytics',
      subMessage: 'Thank you for helping us improve adult pages on Mythiko Chorio.',
      tone: 'olive',
    });
  };

  const formattedUpdatedAt = formatConsentTimestamp(updatedAt);
  const analyticsAllowed = choice === 'all';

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

        {/* Main Cookie Policy Document */}
        <main className="myth-panel-static rounded-[28px] p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <MythBadge tone="olive">
              <Cookie className="h-3.5 w-3.5" />
              <span>UK PECR &amp; EU ePrivacy Compliant</span>
            </MythBadge>
            <MythBadge tone="cobalt">UK/EU GDPR &amp; ICO Children&apos;s Code</MythBadge>
          </div>

          <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[32px]">
            Cookie &amp; Storage Policy
          </h1>
          <p className="mt-2 text-[14.5px] font-bold leading-relaxed text-aegean-navy-muted sm:text-[15.5px]">
            Mythiko Chorio (Μυθικό Χωριό) follows the{' '}
            <span className="font-black text-aegean-navy">
              UK Privacy and Electronic Communications Regulations (PECR)
            </span>
            , the <span className="font-black text-aegean-navy">EU ePrivacy Directive</span>,{' '}
            <span className="font-black text-aegean-navy">UK/EU GDPR</span>, and the{' '}
            <span className="font-black text-aegean-navy">
              UK ICO Age Appropriate Design Code (Children&apos;s Code)
            </span>
            . We never show advertisements and never load third-party tracking cookies.
          </p>

          <div className="mt-6 flex flex-col gap-5">
            {/* Interactive Manage Your Cookie Preferences Card */}
            <section
              aria-labelledby="manage-cookies-heading"
              className="rounded-2xl border-2 border-olympus-gold-border bg-olympus-cream p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="h-5 w-5 shrink-0 text-olympus-gold-dark" />
                  <h2
                    id="manage-cookies-heading"
                    className="text-[18px] font-black text-aegean-navy"
                  >
                    Manage Your Cookie Preferences
                  </h2>
                </div>
                <MythBadge tone={analyticsAllowed ? 'olive' : 'cobalt'}>
                  {analyticsAllowed ? 'Essential + Product Analytics' : 'Essential Only'}
                </MythBadge>
              </div>

              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Choose whether Mythiko Chorio may record simple first-party page usage on adult and
                guest pages. Optional product analytics are off by default and never run on child
                gameplay screens.
              </p>

              {formattedUpdatedAt ? (
                <p className="mt-2 text-[12.5px] font-extrabold text-aegean-navy">
                  Preference last updated: {formattedUpdatedAt}
                </p>
              ) : (
                <p className="mt-2 text-[12.5px] font-extrabold text-aegean-navy">
                  No preference saved yet — only strictly necessary storage is currently active.
                </p>
              )}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MythButton
                  variant="white"
                  size="portal"
                  icon={<Lock className="h-4 w-4" />}
                  onClick={handleChooseEssential}
                  aria-pressed={choice === 'essential'}
                  className="w-full"
                >
                  Use Essential Only
                </MythButton>
                <MythButton
                  variant="cobalt"
                  size="portal"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={handleChooseAnalytics}
                  aria-pressed={choice === 'all'}
                  className="w-full"
                >
                  Allow Product Analytics
                </MythButton>
              </div>
            </section>

            {/* 1. Strictly Necessary Storage */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <Lock className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  1. Strictly Necessary Storage (Always Active)
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Under UK PECR and the EU ePrivacy Directive, strictly necessary storage required to
                deliver the service you request does not require opt-in consent. We use the
                following essential items only:
              </p>

              <div className="mt-3 overflow-x-auto rounded-xl border border-aegean-border">
                <table className="w-full min-w-[560px] border-collapse text-left text-[13.5px]">
                  <thead className="bg-aegean-mist text-aegean-navy">
                    <tr>
                      <th scope="col" className="px-3.5 py-2.5 font-black">
                        Storage Item
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 font-black">
                        Mechanism
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 font-black">
                        Purpose
                      </th>
                      <th scope="col" className="px-3.5 py-2.5 font-black">
                        Duration
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-aegean-border bg-cycladic-white font-bold text-aegean-navy-muted">
                    {STRICTLY_NECESSARY_ENTRIES.map((entry) => (
                      <tr key={entry.name} className="align-top">
                        <th scope="row" className="px-3.5 py-2.5 font-black text-aegean-navy">
                          {entry.name}
                        </th>
                        <td className="px-3.5 py-2.5 text-aegean-navy">{entry.mechanism}</td>
                        <td className="px-3.5 py-2.5">{entry.purpose}</td>
                        <td className="px-3.5 py-2.5 text-aegean-navy">{entry.retention}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 2. Optional First-Party Product Analytics */}
            <section className="rounded-2xl border-2 border-aegean-border bg-aegean-mist/70 p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  2. Optional First-Party Product Analytics (Off by Default)
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                We run <span className="font-black text-aegean-navy">zero third-party advertising,
                social media, or marketing scripts</span>. If an adult explicitly selects{' '}
                <span className="font-black text-aegean-navy">Accept Analytics</span> (or{' '}
                <span className="font-black text-aegean-navy">Allow Product Analytics</span> above),
                Mythiko Chorio records lightweight first-party page-view events on adult and guest
                pages (such as Welcome, Parent Corner, Teacher Portal, and legal pages) so we can
                understand which resources families and educators find helpful.
              </p>
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border-2 border-olive-green/25 bg-olive-tint p-3.5 text-[13.5px] font-extrabold text-aegean-navy">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-olive-green" />
                <span>
                  Strict Children&apos;s Code Protection: Optional product analytics{' '}
                  <span className="text-olive-green">never</span> run on child gameplay screens (
                  <code>/kid/*</code>), even when an adult has opted in.
                </span>
              </div>
            </section>

            {/* 3. Educational Learning Progress */}
            <section className="rounded-2xl border-2 border-aegean-border bg-cycladic-white p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 shrink-0 text-aegean-cobalt" />
                <h2 className="text-[18px] font-black text-aegean-navy">
                  3. Educational Learning Progress (Not Advertising Cookies)
                </h2>
              </div>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                For signed-in families and school-linked students, educational actions — including
                stories read, Greek vocabulary words practiced, Odyssey island quest steps, and
                mini-game accuracy — are saved directly to the child&apos;s pseudonymous learning
                profile under parental or school consent. This educational telemetry is never used
                for advertising or commercial profiling.
              </p>
              <p className="mt-2 text-[14px] font-bold leading-relaxed text-aegean-navy-muted">
                Parents can view this progress in{' '}
                <span className="font-black text-aegean-navy">Parent Corner</span>, and when a
                child is linked to a classroom, their teacher can see classroom learning progress.
                If a parent unlinks a child from a classroom, the teacher{' '}
                <span className="font-black text-aegean-navy">
                  loses access immediately
                </span>
                .
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[13.5px] font-extrabold">
                <Link
                  to="/privacy"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  Read Privacy &amp; Children&apos;s Data Policy &rarr;
                </Link>
                <Link
                  to="/schools-privacy"
                  className="text-aegean-cobalt underline underline-offset-4 hover:text-aegean-cobalt-dark"
                >
                  Read School &amp; DPO Summary &rarr;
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
