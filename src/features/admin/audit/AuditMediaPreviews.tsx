import { AlertTriangle, Volume2, XCircle } from 'lucide-react';
import type { AuditFlag, VocabAuditItem } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';

export function FlagBadgeList({ flags }: { flags: readonly AuditFlag[] }) {
  if (flags.length === 0) return null;
  return (
    <div className="mt-2 flex flex-col gap-1">
      {flags.map((flag, idx) => (
        <div
          key={`${flag.code}-${idx}`}
          className={`flex items-start gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold ${
            flag.severity === 'error'
              ? 'border-danger/40 bg-[#FEF2F2] text-danger'
              : flag.severity === 'warning'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-aegean-border bg-aegean-mist text-aegean-navy-muted'
          }`}
        >
          {flag.severity === 'error' ? (
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{flag.message}</span>
        </div>
      ))}
    </div>
  );
}

export function AudioPlayButton({
  audioId,
  activeAudioId,
  onPlay,
  label = 'Play',
}: {
  audioId: GreekAudioId | null | undefined;
  activeAudioId: string | null;
  onPlay: (id: GreekAudioId) => void;
  label?: string;
}) {
  if (!audioId) return null;
  const isPlaying = activeAudioId === audioId;
  return (
    <button
      type="button"
      onClick={() => onPlay(audioId)}
      className={`myth-tactile inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-black transition-colors ${
        isPlaying
          ? 'border-aegean-cobalt bg-aegean-cobalt text-cycladic-white'
          : 'border-aegean-border bg-cycladic-white text-aegean-navy hover:bg-aegean-mist'
      }`}
      title={`Play Greek audio: ${audioId}`}
    >
      <Volume2 className="h-3 w-3" />
      <span>{label}</span>
    </button>
  );
}

export function VocabImagePreview({
  item,
  brokenImages,
  onImageError,
}: {
  item: VocabAuditItem;
  brokenImages: Record<string, boolean>;
  onImageError: (url: string) => void;
}) {
  const isBroken = item.imageUrl ? Boolean(brokenImages[item.imageUrl]) : false;

  if (!item.imageUrl) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-aegean-border bg-aegean-mist/70 p-3 text-center">
        <span className="text-5xl" aria-hidden="true">
          {item.emoji}
        </span>
        <span className="mt-2 rounded-full bg-cycladic-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-aegean-navy-muted">
          Emoji Fallback Only
        </span>
      </div>
    );
  }

  if (isBroken) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-danger/50 bg-[#FEF2F2] p-3 text-center">
        <XCircle className="h-7 w-7 text-danger" />
        <span className="mt-1.5 text-xs font-black text-danger">Broken Image URL</span>
        <span className="mt-0.5 break-all font-mono text-[10px] text-danger/80">
          {item.imageUrl}
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-36 w-full overflow-hidden rounded-xl border-2 border-aegean-border bg-aegean-mist">
      <img
        src={item.imageUrl}
        alt={`${item.wordEn} (${item.wordEl})`}
        loading="lazy"
        onError={() => onImageError(item.imageUrl!)}
        className="h-full w-full object-contain p-1.5"
      />
      <span
        className="absolute left-2 top-2 rounded-full bg-cycladic-white/90 px-2 py-0.5 text-xs shadow-sm"
        title="Emoji fallback"
      >
        {item.emoji}
      </span>
      {item.sharedImageWithIds.length > 0 ? (
        <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-aegean-navy shadow-sm">
          Shared ×{item.sharedImageWithIds.length + 1}
        </span>
      ) : null}
    </div>
  );
}

export function LetterStrokePreview({
  strokes,
  upper,
}: {
  strokes: Array<Array<{ x: number; y: number }>>;
  upper: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-24 w-24 shrink-0 rounded-xl border-2 border-aegean-border bg-aegean-mist"
      aria-label={`Guide strokes for ${upper}`}
    >
      <line x1="0" y1="50" x2="100" y2="50" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
      <line x1="50" y1="0" x2="50" y2="100" stroke="#CBD5E1" strokeDasharray="3 3" strokeWidth="1" />
      {strokes.map((stroke, idx) => {
        if (stroke.length === 0) return null;
        const points = stroke.map((p) => `${(p.x * 100).toFixed(1)},${(p.y * 100).toFixed(1)}`).join(' ');
        const start = stroke[0];
        return (
          <g key={idx}>
            <polyline
              points={points}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={start.x * 100} cy={start.y * 100} r="6.5" fill="#F59E0B" />
            <text
              x={start.x * 100}
              y={start.y * 100 + 3}
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill="#0F172A"
            >
              {idx + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
