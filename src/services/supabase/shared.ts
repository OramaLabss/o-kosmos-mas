import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../../core/greekAudioCatalog';

export type AudienceTier = 'ages_4_7' | 'ages_8_12' | 'teen_adult';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(val: string | null | undefined): val is string {
  return typeof val === 'string' && UUID_RE.test(val);
}

// Database rows may still hold the paths used before recordings were grouped by voice.
const AUDIO_URL_TO_ID = new Map<string, GreekAudioId>(
  Object.values(GREEK_AUDIO_CATALOG).flatMap((entry) => [
    [entry.src, entry.id],
    [entry.src.replace(/\/voices\/[^/]+\//, '/'), entry.id],
  ]),
);

export function resolveAudioIdFromUrl(
  url: string | null | undefined,
  fallback: GreekAudioId,
): GreekAudioId {
  if (!url) return fallback;
  return AUDIO_URL_TO_ID.get(url) ?? fallback;
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return 'Recently';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
}
