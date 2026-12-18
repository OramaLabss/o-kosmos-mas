import { Link } from 'react-router-dom';

const CURRENT_YEAR = new Date().getFullYear();

export function LegalFooter({ className = '' }: { className?: string }) {
  const year = CURRENT_YEAR;

  return (
    <footer
      aria-label="Legal and Privacy Links"
      className={`mt-4 border-t border-aegean-border/80 pt-4 text-center print:hidden ${className}`}
    >
      <nav
        aria-label="Legal navigation"
        className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] font-extrabold text-aegean-cobalt"
      >
        <Link
          to="/privacy"
          className="rounded px-1 py-0.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
        >
          Privacy &amp; Children&apos;s Data
        </Link>
        <span aria-hidden="true" className="text-aegean-border">
          •
        </span>
        <Link
          to="/terms"
          className="rounded px-1 py-0.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
        >
          Terms of Use
        </Link>
        <span aria-hidden="true" className="text-aegean-border">
          •
        </span>
        <Link
          to="/schools-privacy"
          className="rounded px-1 py-0.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
        >
          For Schools &amp; DPOs
        </Link>
        <span aria-hidden="true" className="text-aegean-border">
          •
        </span>
        <Link
          to="/cookies"
          className="rounded px-1 py-0.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-olympus-gold"
        >
          Cookie Policy
        </Link>
      </nav>
      <p className="mt-2 text-[12px] font-bold text-aegean-navy-muted">
        &copy; {year} Mythiko Chorio &bull; Built for Families &amp; Schools
      </p>
    </footer>
  );
}
