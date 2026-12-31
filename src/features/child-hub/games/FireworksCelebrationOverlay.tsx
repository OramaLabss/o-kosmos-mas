import type { CSSProperties } from 'react';

export interface FireworksCelebrationOverlayProps {
  active: boolean;
  /** Optional key that restarts the burst animation when a new round is solved. */
  burstKey?: string | number;
}

interface FireworkBurst {
  id: string;
  leftPct: number;
  topPct: number;
  delayMs: number;
  colors: readonly [string, string];
  radiusPx: number;
}

const FIREWORK_BURSTS: readonly FireworkBurst[] = [
  { id: 'left-top', leftPct: 20, topPct: 24, delayMs: 0, colors: ['#F59E0B', '#FDE68A'], radiusPx: 74 },
  { id: 'right-top', leftPct: 80, topPct: 22, delayMs: 160, colors: ['#1D4ED8', '#60A5FA'], radiusPx: 78 },
  { id: 'center-top', leftPct: 50, topPct: 18, delayMs: 300, colors: ['#16A34A', '#86EFAC'], radiusPx: 88 },
  { id: 'left-mid', leftPct: 30, topPct: 52, delayMs: 440, colors: ['#EA580C', '#FDBA74'], radiusPx: 68 },
  { id: 'right-mid', leftPct: 72, topPct: 50, delayMs: 580, colors: ['#F59E0B', '#38BDF8'], radiusPx: 72 },
];

const SPARK_COUNT = 12;

export function FireworksCelebrationOverlay({
  active,
  burstKey = 0,
}: FireworksCelebrationOverlayProps) {
  if (!active) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      data-testid="fireworks-celebration-overlay"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden rounded-[inherit]"
    >
      {FIREWORK_BURSTS.map((burst) => (
        <div
          key={burst.id}
          className="absolute"
          style={{
            left: `${burst.leftPct}%`,
            top: `${burst.topPct}%`,
          }}
        >
          <span
            className="myth-firework-ring absolute -left-5 -top-5 h-10 w-10 rounded-full border-4"
            style={{
              borderColor: burst.colors[0],
              animationDelay: `${burst.delayMs}ms`,
            }}
          />
          {Array.from({ length: SPARK_COUNT }, (_, idx) => {
            const angleRad = (idx / SPARK_COUNT) * Math.PI * 2;
            const distance = idx % 2 === 0 ? burst.radiusPx : Math.round(burst.radiusPx * 0.65);
            const tx = Math.round(Math.cos(angleRad) * distance);
            const ty = Math.round(Math.sin(angleRad) * distance);
            const sparkStyle: CSSProperties & { '--fw-tx': string; '--fw-ty': string } = {
              backgroundColor: burst.colors[idx % 2],
              animationDelay: `${burst.delayMs}ms`,
              '--fw-tx': `${tx}px`,
              '--fw-ty': `${ty}px`,
            };
            return (
              <span
                key={`${burst.id}-spark-${idx}`}
                className={`myth-firework-spark absolute -left-1.5 -top-1.5 rounded-full ${
                  idx % 2 === 0 ? 'h-3 w-3' : 'h-2 w-2'
                }`}
                style={sparkStyle}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
