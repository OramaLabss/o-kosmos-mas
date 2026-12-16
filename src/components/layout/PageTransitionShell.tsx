import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { MythCrest } from '../ui/MythPrimitives';

const TRANSITION_STYLE_ID = 'myth-apple-page-transition-styles';

const TRANSITION_KEYFRAMES_CSS = `
@keyframes mythApplePageEnter {
  from {
    opacity: 0;
    transform: translate3d(0, 6px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}
@keyframes mythDelayedFallbackFadeIn {
  from {
    opacity: 0;
    transform: translate3d(0, 4px, 0) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
.myth-apple-page-enter {
  animation: mythApplePageEnter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
  will-change: opacity, transform;
}
.myth-delayed-fallback-enter {
  animation: mythDelayedFallbackFadeIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  .myth-apple-page-enter,
  .myth-delayed-fallback-enter {
    animation: none !important;
    transform: none !important;
    will-change: auto;
  }
}
`;

function ensureTransitionStylesInjected(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(TRANSITION_STYLE_ID)) return;
  const styleEl = document.createElement('style');
  styleEl.id = TRANSITION_STYLE_ID;
  styleEl.textContent = TRANSITION_KEYFRAMES_CSS;
  document.head.appendChild(styleEl);
}

interface PageTransitionShellProps {
  children: ReactNode;
}

/**
 * Apple-style GPU-composited route transition shell:
 * 220ms cubic-bezier(0.22, 1, 0.36, 1) fade + subtle 6px upward glide with zero layout shift
 * and full `prefers-reduced-motion` support.
 */
export function PageTransitionShell({ children }: PageTransitionShellProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    ensureTransitionStylesInjected();
  }, []);

  return (
    <div className="h-dvh w-full overflow-hidden">
      <div key={pathname} className="myth-apple-page-enter h-full w-full">
        {children}
      </div>
    </div>
  );
}

interface DelayedSuspenseFallbackProps {
  delayMs?: number;
}

/**
 * Prevents loading-spinner flashes during fast or prefetched route transitions.
 * Renders an empty, layout-stable Aegean surface for the first `delayMs` (default 180ms),
 * then smoothly fades in a calm Aegean crest/shimmer card if a slow network is still loading.
 */
export function DelayedSuspenseFallback({ delayMs = 180 }: DelayedSuspenseFallbackProps) {
  const [showIndicator, setShowIndicator] = useState(delayMs <= 0);

  useEffect(() => {
    ensureTransitionStylesInjected();
    if (delayMs <= 0) {
      setShowIndicator(true);
      return;
    }

    const timer = window.setTimeout(() => {
      setShowIndicator(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [delayMs]);

  if (!showIndicator) {
    return (
      <div
        className="h-dvh w-full bg-aegean-mist"
        aria-busy="true"
        aria-live="polite"
      />
    );
  }

  return (
    <div
      className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-gradient-to-b from-aegean-sky-soft to-aegean-mist px-6 text-center"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="myth-delayed-fallback-enter myth-panel-static flex flex-col items-center gap-4 rounded-[28px] px-8 py-7">
        <MythCrest />
        <div
          className="h-2 w-32 overflow-hidden rounded-full bg-aegean-sky-soft"
          aria-hidden="true"
        >
          <div className="h-full w-1/2 animate-pulse rounded-full bg-aegean-cobalt/75" />
        </div>
        <p className="text-lg font-black text-aegean-navy">Φόρτωση... • Loading...</p>
      </div>
    </div>
  );
}
