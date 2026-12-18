import { BookOpen, Play } from 'lucide-react';
import { MythBadge, MythButton } from '../../components/ui/MythPrimitives';

interface WelcomeHeroColumnProps {
  onPreviewStory: () => void;
}

export function WelcomeHeroColumn({ onPreviewStory }: WelcomeHeroColumnProps) {
  return (
    <div className="flex flex-col gap-5 lg:col-span-6">
      <section className="myth-panel-static rounded-[28px] p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <MythBadge tone="cobalt">Ages 4–7 • Greek &amp; English</MythBadge>
          <MythBadge tone="gold">Μυθικό Χωριό</MythBadge>
        </div>

        <h1 className="mt-3 text-[26px] font-black leading-tight tracking-tight text-aegean-navy sm:text-[34px]">
          Greek Adventures &amp; Bedtime Aesop&apos;s Fables
        </h1>
        <p className="mt-2.5 text-[15px] font-bold leading-relaxed text-aegean-navy-muted sm:text-[16px]">
          Interactive spoken Greek stories, playful Aegean islands, and school-connected
          classrooms — built for families and teachers with children&apos;s privacy at heart.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
            <div className="text-[13.5px] font-black text-aegean-navy">4 Bedtime Fables</div>
            <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
              Word-by-word Greek audio &amp; hotspots
            </div>
          </div>
          <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
            <div className="text-[13.5px] font-black text-aegean-navy">
              Odyssey &amp; 3D Village
            </div>
            <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
              8 islands, mini-games &amp; trophies
            </div>
          </div>
          <div className="rounded-2xl border border-aegean-border bg-aegean-mist p-3">
            <div className="text-[13.5px] font-black text-aegean-navy">School-to-Home</div>
            <div className="mt-0.5 text-[12px] font-bold text-aegean-navy-muted">
              Term unlocks &amp; Laurel Points
            </div>
          </div>
        </div>
      </section>

      {/* Prominent Guest Story Teaser Card (No Account Needed) */}
      <section
        aria-label="Free Bedtime Fable Preview"
        className="myth-panel-static overflow-hidden rounded-[28px] border-olympus-gold-border bg-olympus-cream"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12">
          <div className="relative h-48 sm:col-span-5 sm:h-auto">
            <img
              src="/images/mythiko/fable_tortoise_hare.webp"
              alt="The Tortoise and the Hare illustration"
              decoding="async"
              {...({ fetchpriority: 'high' } as Record<string, string>)}
              width={1280}
              height={720}
              className="h-full w-full object-cover"
              draggable={false}
            />
            <div className="absolute left-3 top-3">
              <MythBadge tone="gold">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Free Preview</span>
              </MythBadge>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 p-5 sm:col-span-7">
            <div>
              <p className="text-[12px] font-black uppercase tracking-wider text-olympus-gold-dark">
                No Account Needed • Χωρίς Εγγραφή
              </p>
              <h2 className="mt-1 text-[18px] font-black leading-snug text-aegean-navy sm:text-[20px]">
                Δοκίμασε έναν Δωρεάν Μύθο • Preview 1 Free Bedtime Fable
              </h2>
              <p className="mt-1.5 text-[13.5px] font-bold leading-relaxed text-aegean-navy-muted">
                Listen to{' '}
                <span className="text-aegean-navy">
                  The Tortoise &amp; the Hare (Η Χελώνα και ο Λαγός)
                </span>{' '}
                in Greek with interactive word hotspots — no account required.
              </p>
            </div>

            <div>
              <MythButton
                variant="gold"
                size="portal"
                icon={<Play className="h-4 w-4 fill-current" />}
                onClick={onPreviewStory}
                className="w-full sm:w-auto"
              >
                Listen Free Now • Άκουσε Δωρεάν
              </MythButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
