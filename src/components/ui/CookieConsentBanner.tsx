import { Cookie } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useCookieConsentStore } from '../../store/useCookieConsentStore';
import { MythButton } from './MythPrimitives';

export function CookieConsentBanner() {
  const { pathname } = useLocation();
  const choice = useCookieConsentStore((s) => s.choice);
  const acceptEssentialOnly = useCookieConsentStore((s) => s.acceptEssentialOnly);
  const acceptAll = useCookieConsentStore((s) => s.acceptAll);

  if (
    choice !== 'unset' ||
    pathname.startsWith('/kid') ||
    pathname === '/auth/callback' ||
    pathname === '/auth/reset'
  ) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Cookie and storage preferences"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl print:hidden"
    >
      <div className="myth-panel-static rounded-[24px] border-2 border-aegean-border bg-cycladic-white/95 p-4 shadow-[0_14px_34px_rgba(7,47,99,0.2)] backdrop-blur-xs sm:p-5">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 text-[14.5px] font-black text-aegean-navy">
              <Cookie className="h-4 w-4 shrink-0 text-aegean-cobalt" aria-hidden="true" />
              <span>Your Privacy &amp; Storage Choices</span>
            </div>
            <p className="text-[13px] font-bold leading-relaxed text-aegean-navy-muted">
              We use essential storage to keep you signed in and play Greek audio smoothly. With
              your permission, we also record simple first-party page analytics on adult pages to
              improve Mythiko Chorio — never on child game screens, and never for ads.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-extrabold text-aegean-cobalt">
              <Link
                to="/cookies"
                className="rounded underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
              >
                Cookie Policy
              </Link>
              <Link
                to="/privacy"
                className="rounded underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
              >
                Privacy Policy
              </Link>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:w-auto">
            <MythButton
              variant="white"
              size="portal"
              onClick={acceptEssentialOnly}
              className="w-full whitespace-nowrap"
            >
              Essential Only
            </MythButton>
            <MythButton
              variant="cobalt"
              size="portal"
              onClick={acceptAll}
              className="w-full whitespace-nowrap"
            >
              Accept Analytics
            </MythButton>
          </div>
        </div>
      </div>
    </aside>
  );
}
