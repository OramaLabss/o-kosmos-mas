import { AESOP_FABLES } from '../aesopFablesData';
import { GCSE_VOCABULARY } from '../gcseCurriculum';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import { MS_DIALOGUE_ITEMS } from '../middleSchoolCurriculum';
import type { AesopFable } from '../types';
import { VILLAGE_DISCOVERY_ITEMS, VILLAGE_ZONES } from '../villageScavengerHunt';
import type { AuditFlag, StoryAuditItem, VillageAuditItem, VocabAuditItem } from './types';

export function buildStoryAudits(fables: readonly AesopFable[]): StoryAuditItem[] {
  // Stories & Hotspots audit
  const codeFableById = new Map(AESOP_FABLES.map((f) => [f.id, f]));
  const stories: StoryAuditItem[] = fables.map((fable) => {
    const flags: AuditFlag[] = [];
    const codeFable = codeFableById.get(fable.id);

    if (codeFable && fable !== codeFable) {
      if (fable.titleEl !== codeFable.titleEl || fable.title !== codeFable.title) {
        flags.push({
          code: 'db_code_drift',
          severity: 'warning',
          message: `Story title differs from local fallback ("${fable.title}" vs "${codeFable.title}").`,
        });
      }
      if (fable.imageSrc !== codeFable.imageSrc) {
        flags.push({
          code: 'db_code_drift',
          severity: 'warning',
          message: `Cover image differs from local fallback ("${fable.imageSrc}" vs "${codeFable.imageSrc}").`,
        });
      }
    }

    const hotspots = (fable.hotspots ?? []).map((hs) => {
      const entry = GREEK_AUDIO_CATALOG[hs.wordId];
      if (!entry) {
        flags.push({
          code: 'missing_hotspot_word',
          severity: 'error',
          message: `Hotspot "${hs.id}" links to unknown wordId "${hs.wordId}".`,
        });
      }
      return {
        id: hs.id,
        wordId: hs.wordId,
        wordEl: entry?.el ?? hs.wordId,
        wordEn: entry?.en ?? 'Unknown',
        xPct: hs.xPct,
        yPct: hs.yPct,
      };
    });

    const nodes = Object.values(fable.nodes ?? {})
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((n) => ({
        nodeKey: n.nodeKey,
        chapterNumber: n.chapterNumber,
        chapterTitleEl: n.chapterTitleEl,
        chapterTitleEn: n.chapterTitleEn,
        textEl: n.textEl,
        textEn: n.textEn,
        promptEl: n.promptEl,
        promptEn: n.promptEn,
        imageSrc: n.imageSrc,
        audioId: n.audioId,
        readPromptWordId: n.readPromptWordId,
        choices: (n.choices ?? []).map((c) => ({
          id: c.id,
          labelEl: c.labelEl,
          labelEn: c.label,
          nextNodeKey: c.nextNodeKey,
        })),
      }));

    return {
      id: fable.id,
      titleEl: fable.titleEl,
      titleEn: fable.title,
      imageSrc: fable.imageSrc,
      durationLabel: fable.durationLabel,
      moralEl: fable.moralEl,
      moralEn: fable.moral,
      featuredWordIds: fable.featuredWordIds ?? [],
      hotspots,
      nodes,
      flags,
    };
  });
  return stories;
}

export function buildVillageAudits(vocab: readonly VocabAuditItem[]): VillageAuditItem[] {
  const vocabById = new Map(vocab.map((v) => [v.id, v]));
  // Village Scavenger Hunt audit
  const zoneById = new Map(VILLAGE_ZONES.map((z) => [z.id, z]));
  const villageItems: VillageAuditItem[] = VILLAGE_DISCOVERY_ITEMS.map((item) => {
    const flags: AuditFlag[] = [];
    const audioEntry = GREEK_AUDIO_CATALOG[item.wordId];
    const vocabItem = vocabById.get(item.wordId);
    const zone = zoneById.get(item.zoneId);

    if (!audioEntry) {
      flags.push({
        code: 'missing_audio',
        severity: 'error',
        message: `Discovery word "${item.wordId}" missing from Greek audio catalog.`,
      });
    }

    return {
      wordId: item.wordId,
      wordEl: audioEntry?.el ?? item.wordId,
      wordEn: audioEntry?.en ?? 'Unknown',
      zoneId: item.zoneId,
      zoneLabelEn: zone?.labelEn ?? item.zoneId,
      zoneLabelEl: zone?.labelEl ?? item.zoneId,
      emoji: item.emoji,
      imageUrl: vocabItem?.imageUrl ?? null,
      hintEl: item.hintEl,
      hintEn: item.hintEn,
      flags,
    };
  });
  return villageItems;
}

export function buildDialogueAudits() {
  // Middle School dialogues check
  const dialogues = MS_DIALOGUE_ITEMS.map((d) => {
    const flags: AuditFlag[] = [];
    const correctCount = d.options.filter((o) => o.correct).length;
    if (correctCount !== 1) {
      flags.push({
        code: 'invalid_answer_count',
        severity: 'error',
        message: `Expected 1 correct dialogue option, found ${correctCount}.`,
      });
    }
    return { ...d, flags };
  });
  return dialogues;
}

export function buildGcseVocabAudits() {
  // GCSE vocabulary duplicate translation check within the same theme
  const themeGreekCounts = new Map<string, number>();
  const themeEnglishCounts = new Map<string, number>();
  for (const item of GCSE_VOCABULARY) {
    const gkKey = `${item.themeId}::${item.greek.trim().toLowerCase()}`;
    const enKey = `${item.themeId}::${item.english.trim().toLowerCase()}`;
    themeGreekCounts.set(gkKey, (themeGreekCounts.get(gkKey) ?? 0) + 1);
    themeEnglishCounts.set(enKey, (themeEnglishCounts.get(enKey) ?? 0) + 1);
  }

  const gcseVocabulary = GCSE_VOCABULARY.map((item) => {
    const flags: AuditFlag[] = [];
    const gkKey = `${item.themeId}::${item.greek.trim().toLowerCase()}`;
    const enKey = `${item.themeId}::${item.english.trim().toLowerCase()}`;
    if ((themeGreekCounts.get(gkKey) ?? 0) > 1) {
      flags.push({
        code: 'duplicate_theme_translation',
        severity: 'warning',
        message: `Duplicate Greek term "${item.greek}" in ${item.themeId}.`,
      });
    }
    if ((themeEnglishCounts.get(enKey) ?? 0) > 1) {
      flags.push({
        code: 'duplicate_theme_translation',
        severity: 'warning',
        message: `Duplicate English meaning "${item.english}" in ${item.themeId}.`,
      });
    }
    return { ...item, flags };
  });
  return gcseVocabulary;
}
