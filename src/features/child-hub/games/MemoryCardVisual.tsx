import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { WORD_EMOJI_MAP, type VocabThemeKey } from '../../../core/islandQuests';
import type { VocabularyWord } from '../../../core/types';

interface PaintSplatterConfig {
  fill: string;
  stroke: string;
  highlight: string;
  bgClass?: string;
}

export const COLOR_SPLATTER_CONFIG: Partial<Record<GreekAudioId, PaintSplatterConfig>> = {
  word_mple: { fill: '#2563EB', stroke: '#1D4ED8', highlight: '#93C5FD' },
  word_kokkino: { fill: '#DC2626', stroke: '#991B1B', highlight: '#FCA5A5' },
  word_kitrino: { fill: '#FACC15', stroke: '#CA8A04', highlight: '#FEF9C3' },
  word_prasino: { fill: '#16A34A', stroke: '#166534', highlight: '#86EFAC' },
  word_aspro: {
    fill: '#FFFFFF',
    stroke: '#64748B',
    highlight: '#F1F5F9',
    bgClass: 'bg-gradient-to-br from-[#CBD5E1] via-[#E2E8F0] to-[#CBD5E1]',
  },
  word_mavro: { fill: '#1E293B', stroke: '#0F172A', highlight: '#64748B' },
  word_portokali_xroma: { fill: '#F97316', stroke: '#C2410C', highlight: '#FDBA74' },
  word_roz: { fill: '#EC4899', stroke: '#BE185D', highlight: '#F9A8D4' },
  word_mov: { fill: '#9333EA', stroke: '#6B21A8', highlight: '#D8B4FE' },
  word_kafe: { fill: '#92400E', stroke: '#78350F', highlight: '#D97706' },
  word_gkri: { fill: '#64748B', stroke: '#334155', highlight: '#CBD5E1' },
  word_chryso: { fill: '#F59E0B', stroke: '#B45309', highlight: '#FDE68A' },
};

const SHAPE_IDS = new Set<GreekAudioId>([
  'word_kyklos',
  'word_trigono',
  'word_tetragono',
  'word_asteri',
  'word_kardia',
  'word_orthogonio',
  'word_oval',
  'word_romvos',
  'word_pentagono',
  'word_exagono',
  'word_imikyklio',
  'word_trapezio',
]);

export function PaintSplatterSvg({
  config,
  label,
  className = 'h-full w-full',
}: {
  config: PaintSplatterConfig;
  label: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 84"
      role="img"
      aria-label={`${label} paint splatter`}
      data-visual-kind="paint-splatter"
      className={className}
    >
      {/* Main organic paint splatter body */}
      <path
        d="M58 10 C67 8, 72 19, 81 17 C91 15, 98 24, 92 33 C88 39, 102 43, 100 53 C98 63, 86 62, 81 69 C76 76, 66 78, 59 71 C52 65, 44 77, 35 72 C26 67, 29 56, 22 52 C14 48, 15 35, 25 33 C33 31, 27 18, 37 15 C46 12, 50 12, 58 10 Z"
        fill={config.fill}
        stroke={config.stroke}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Satellite paint droplets */}
      <circle cx="17" cy="21" r="4.5" fill={config.fill} stroke={config.stroke} strokeWidth="2" />
      <circle cx="104" cy="24" r="5" fill={config.fill} stroke={config.stroke} strokeWidth="2" />
      <circle cx="106" cy="64" r="3.6" fill={config.fill} stroke={config.stroke} strokeWidth="1.8" />
      <circle cx="20" cy="68" r="3.8" fill={config.fill} stroke={config.stroke} strokeWidth="1.8" />
      <ellipse cx="90" cy="76" rx="4.2" ry="2.8" fill={config.fill} stroke={config.stroke} strokeWidth="1.6" />
      {/* Glossy wet-paint highlight */}
      <path
        d="M44 26 C50 21, 61 21, 66 26"
        fill="none"
        stroke={config.highlight}
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="38" cy="34" r="2.6" fill={config.highlight} opacity="0.8" />
    </svg>
  );
}

export function GeometricShapeSvg({
  wordId,
  label,
  className = 'h-full w-full',
}: {
  wordId: GreekAudioId;
  label: string;
  className?: string;
}) {
  const fill = '#0B4F9C';
  const stroke = '#072F63';
  const accent = '#FBBF24';

  return (
    <svg
      viewBox="0 0 100 80"
      role="img"
      aria-label={`${label} shape`}
      data-visual-kind="shape-svg"
      className={className}
    >
      {wordId === 'word_kyklos' && (
        <circle cx="50" cy="40" r="28" fill={fill} stroke={stroke} strokeWidth="4" />
      )}
      {wordId === 'word_trigono' && (
        <polygon points="50,10 84,68 16,68" fill={fill} stroke={stroke} strokeWidth="4" strokeLinejoin="round" />
      )}
      {wordId === 'word_tetragono' && (
        <rect x="22" y="12" width="56" height="56" rx="5" fill={fill} stroke={stroke} strokeWidth="4" />
      )}
      {wordId === 'word_asteri' && (
        <polygon
          points="50,8 61,30 85,33 67,50 72,73 50,61 28,73 33,50 15,33 39,30"
          fill={accent}
          stroke="#B45309"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
      )}
      {wordId === 'word_kardia' && (
        <path
          d="M50 69 C28 54, 16 41, 16 28 C16 17, 25 11, 35 11 C42 11, 47 15, 50 21 C53 15, 58 11, 65 11 C75 11, 84 17, 84 28 C84 41, 72 54, 50 69 Z"
          fill="#E11D48"
          stroke="#9F1239"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
      )}
      {wordId === 'word_orthogonio' && (
        <rect x="10" y="18" width="80" height="44" rx="5" fill={fill} stroke={stroke} strokeWidth="4" />
      )}
      {wordId === 'word_oval' && (
        <ellipse cx="50" cy="40" rx="38" ry="24" fill={fill} stroke={stroke} strokeWidth="4" />
      )}
      {wordId === 'word_romvos' && (
        <polygon points="50,8 82,40 50,72 18,40" fill={fill} stroke={stroke} strokeWidth="4" strokeLinejoin="round" />
      )}
      {wordId === 'word_pentagono' && (
        <polygon
          points="50,9 82,32 70,69 30,69 18,32"
          fill={fill}
          stroke={stroke}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {wordId === 'word_exagono' && (
        <polygon
          points="30,11 70,11 86,40 70,69 30,69 14,40"
          fill={fill}
          stroke={stroke}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {wordId === 'word_imikyklio' && (
        <path
          d="M16 56 A34 34 0 0 1 84 56 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
      {wordId === 'word_trapezio' && (
        <polygon
          points="28,16 72,16 88,64 12,64"
          fill={fill}
          stroke={stroke}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface MemoryCardVisualProps {
  word: VocabularyWord;
  themeKey?: VocabThemeKey;
  size?: 'card' | 'clue';
}

export function MemoryCardVisual({
  word,
  themeKey,
  size = 'card',
}: MemoryCardVisualProps) {
  const splatter = COLOR_SPLATTER_CONFIG[word.id];
  const isShape =
    SHAPE_IDS.has(word.id) &&
    (word.id !== 'word_asteri' || themeKey === 'shapes' || themeKey === 'colors_shapes');

  const containerClass =
    size === 'clue'
      ? 'h-16 w-16 shrink-0 rounded-2xl border-2 border-aegean-border p-1.5 sm:h-20 sm:w-20'
      : 'h-10 w-full max-w-[110px] shrink-0 rounded-lg border sm:h-14 sm:rounded-xl [@media(max-height:520px)]:h-8';

  if (splatter) {
    return (
      <div
        className={`flex items-center justify-center p-1 ${containerClass} ${
          splatter.bgClass ??
          'border-aegean-border/80 bg-gradient-to-br from-[#FFFFFF] via-[#F8FAFC] to-[#EDF5FF]'
        }`}
      >
        <PaintSplatterSvg config={splatter} label={word.wordEn} className="h-full w-full" />
      </div>
    );
  }

  if (isShape) {
    return (
      <div
        className={`flex items-center justify-center border-olympus-gold-border/70 bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#E6F4FE] p-1 ${containerClass}`}
      >
        <GeometricShapeSvg wordId={word.id} label={word.wordEn} className="h-full w-full" />
      </div>
    );
  }

  if (word.imageUrl) {
    return (
      <img
        src={word.imageUrl}
        alt={word.wordEn}
        className={
          size === 'clue'
            ? 'h-16 w-16 shrink-0 rounded-2xl border-2 border-aegean-border bg-olympus-cream object-cover sm:h-20 sm:w-20'
            : 'h-10 w-full max-w-[110px] shrink-0 rounded-lg border border-aegean-border bg-cycladic-white object-cover sm:h-14 sm:rounded-xl [@media(max-height:520px)]:h-8'
        }
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center border-olympus-gold-border/60 bg-gradient-to-br from-[#FFFBEB] via-[#FFFFFF] to-[#E6F4FE] ${containerClass}`}
    >
      <span
        className={
          size === 'clue'
            ? 'text-[30px] leading-none sm:text-[38px]'
            : 'text-[24px] leading-none sm:text-[32px] [@media(max-height:520px)]:text-[20px]'
        }
        aria-hidden="true"
      >
        {WORD_EMOJI_MAP[word.id] ?? '🏛️'}
      </span>
    </div>
  );
}
