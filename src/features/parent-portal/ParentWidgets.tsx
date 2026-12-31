import { Sparkles } from 'lucide-react';

export function CompassBadgeIcon() {
  return <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />;
}

export function BalanceBar({
  label,
  percent,
  barClass,
}: {
  label: string;
  percent: number;
  barClass: string;
}) {
  const safePercent = Number.isFinite(percent)
    ? Math.min(100, Math.max(0, Math.round(percent)))
    : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm font-extrabold text-aegean-navy">
        <span>{label}</span>
        <span className="tabular-nums">{safePercent}%</span>
      </div>
      <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-aegean-border bg-aegean-mist">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${safePercent}%` }} />
      </div>
    </div>
  );
}
