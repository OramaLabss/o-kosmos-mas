import { BookOpen } from 'lucide-react';

interface HeroWelcomeBannerProps {
  childName: string;
  onOpenAlphabet: () => void;
}

export function HeroWelcomeBanner({ childName, onOpenAlphabet }: HeroWelcomeBannerProps) {
  return (
    <section
      aria-label="Hero welcome banner"
      className="rounded-[20px] border-[2.5px] border-aegean-navy bg-cycladic-white px-3.5 py-2.5 shadow-[0_4px_0_#0B2545] sm:rounded-[28px] sm:border-[3px] sm:px-5 sm:py-3.5 sm:shadow-[0_5px_0_#0B2545]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[18px] font-black leading-[1.15] tracking-tight text-aegean-navy sm:text-[25px]">
            Γεια σου, {childName}!
          </h1>
          <p className="mt-0.5 truncate text-[12px] font-bold text-aegean-navy-muted sm:text-[14.5px]">
            Τι θα παίξουμε σήμερα; • What shall we play today?
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAlphabet}
          aria-label="Αλφάβητο (Greek Alphabet Practice)"
          className="myth-tactile myth-btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-2.5 py-1.5 text-[12px] font-black text-aegean-navy sm:px-4 sm:py-2.5 sm:text-[13.5px]"
        >
          <BookOpen className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
          <span className="leading-tight">
            Αλφάβητο <span className="hidden font-extrabold sm:inline">• Alphabet</span>
          </span>
        </button>
      </div>
    </section>
  );
}
