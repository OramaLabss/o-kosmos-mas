import type { GreekAudioId } from './greekAudioCatalog';

export type GreekDefiniteArticle = 'ο' | 'η' | 'το' | 'οι' | 'τα';

/**
 * Standard Greek definite articles for vocabulary nouns.
 * Non-noun entries (greetings, numbers, colours/adjectives) intentionally omit an article.
 */
export const WORD_ARTICLE_MAP: Partial<Record<GreekAudioId, GreekDefiniteArticle>> = {
  // Core animals & mythology
  word_delfini: 'το',
  word_koukouvagia: 'η',
  word_pigasos: 'ο',
  word_elia: 'η',
  word_ilios: 'ο',
  word_thalassa: 'η',
  word_karavi: 'το',
  word_spiti: 'το',
  word_feggari: 'το',
  word_asteri: 'το',
  word_stefani: 'το',
  word_amforeas: 'ο',
  word_kanapes: 'ο',
  word_chali: 'το',
  word_parathyro: 'το',
  word_kouzina: 'η',
  word_chelona: 'η',
  word_lagos: 'ο',
  word_liontari: 'το',
  word_pontiki: 'το',
  word_alepou: 'η',
  word_stafylia: 'τα',
  word_myrmigki: 'το',
  word_tzitzikas: 'ο',

  // Family & home
  word_mama: 'η',
  word_bampas: 'ο',
  word_giagia: 'η',
  word_pappous: 'ο',
  word_aderfos: 'ο',
  word_aderfi: 'η',
  word_trapezi: 'το',

  // Aegean animals
  word_skilos: 'ο',
  word_gata: 'η',
  word_psari: 'το',
  word_pouli: 'το',
  word_alogo: 'το',
  word_provato: 'το',
  word_katsika: 'η',
  word_petalouda: 'η',

  // Shapes
  word_kyklos: 'ο',
  word_trigono: 'το',
  word_tetragono: 'το',
  word_kardia: 'η',
  word_orthogonio: 'το',
  word_oval: 'το',
  word_romvos: 'ο',
  word_pentagono: 'το',
  word_exagono: 'το',
  word_imikyklio: 'το',
  word_trapezio: 'το',

  // Agora food & fruit
  word_milo: 'το',
  word_psomi: 'το',
  word_nero: 'το',
  word_gala: 'το',
  word_meli: 'το',
  word_portokali: 'το',
  word_tyri: 'το',
  word_karpouzi: 'το',

  // Nature & weather
  word_vrochi: 'η',
  word_anemos: 'ο',
  word_synnefo: 'το',
  word_louloudi: 'το',
  word_vouno: 'το',
  word_dentro: 'το',
  word_chioni: 'το',

  // Fables & village
  word_koraki: 'το',
  word_stamna: 'η',
  word_petra: 'η',
  word_voskos: 'ο',
  word_lykos: 'ο',
  word_kambana: 'η',
  word_chorio: 'το',
  word_krevati: 'το',
  word_ntoulapa: 'η',
  word_grafeio: 'το',
  word_ypologistis: 'ο',
  word_vivlio: 'το',
  word_kipos: 'ο',
  word_paralia: 'η',
  word_ammos: 'η',
  word_omprela: 'η',
  word_kastro: 'το',
};

export function getGreekWordArticle(wordId: GreekAudioId | string): GreekDefiniteArticle | null {
  return WORD_ARTICLE_MAP[wordId as GreekAudioId] ?? null;
}

export function formatGreekWordWithArticle(
  wordId: GreekAudioId | string,
  wordEl: string,
): string {
  const trimmed = wordEl.trim();
  const article = getGreekWordArticle(wordId);
  if (!article || !trimmed) return trimmed;
  // Lowercase the leading capital of common nouns when preceded by an article (e.g. "ο ήλιος")
  const firstChar = Array.from(trimmed)[0] ?? '';
  const rest = Array.from(trimmed).slice(1).join('');
  return `${article} ${firstChar.toLowerCase()}${rest}`;
}

/**
 * Subtle Greek classroom gender colour-coding:
 * masculine (ο / οι) = cobalt blue, feminine (η) = coral/terracotta, neuter (το / τα) = olive/gold.
 */
export function getArticleBadgeClasses(article: GreekDefiniteArticle): string {
  if (article === 'ο' || article === 'οι') {
    return 'border-aegean-cobalt/40 bg-aegean-sky-soft text-aegean-cobalt';
  }
  if (article === 'η') {
    return 'border-terracotta/40 bg-rose-50 text-terracotta';
  }
  return 'border-olive-green/40 bg-olive-tint text-olive-green';
}
