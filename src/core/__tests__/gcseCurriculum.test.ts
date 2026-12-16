import { describe, expect, it } from 'vitest';
import {
  GCSE_DIFFICULTY_META,
  GCSE_DIFFICULTY_ORDER,
  GCSE_EXAM_TASKS,
  GCSE_PRONOUNS,
  GCSE_THEMES,
  GCSE_VERBS,
  GCSE_VERB_TENSES,
  GCSE_VOCABULARY,
  estimateGcseBand,
  getGcseVocabForTheme,
  type GcsePronounKey,
  type GcseVerbTense,
} from '../gcseCurriculum';

describe('GCSE Greek (Pearson Edexcel 1GK0) Curriculum', () => {
  it('defines all 4 GCSE difficulty tiers mapped to Edexcel grade boundaries', () => {
    expect(GCSE_DIFFICULTY_ORDER).toEqual(['basic', 'intermediate', 'advanced', 'extra']);
    for (const tier of GCSE_DIFFICULTY_ORDER) {
      const meta = GCSE_DIFFICULTY_META[tier];
      expect(meta.labelEl.length).toBeGreaterThan(0);
      expect(meta.labelEn.length).toBeGreaterThan(0);
      expect(meta.examTier.length).toBeGreaterThan(0);
      expect(meta.gradeBand.length).toBeGreaterThan(0);
    }
  });

  it('defines all 5 Pearson Edexcel 1GK0 themes with matching level IDs', () => {
    expect(GCSE_THEMES).toHaveLength(5);
    expect(GCSE_THEMES.map((t) => t.id)).toEqual([
      'theme-1',
      'theme-2',
      'theme-3',
      'theme-4',
      'theme-5',
    ]);
    expect(GCSE_THEMES.map((t) => t.levelId)).toEqual([
      'gcse-theme-1',
      'gcse-theme-2',
      'gcse-theme-3',
      'gcse-theme-4',
      'gcse-theme-5',
    ]);
  });

  it('contains at least 80 unique vocabulary items covering all 5 themes × all 4 difficulty tiers', () => {
    expect(GCSE_VOCABULARY.length).toBeGreaterThanOrEqual(80);

    const uniqueIds = new Set(GCSE_VOCABULARY.map((item) => item.id));
    expect(uniqueIds.size).toBe(GCSE_VOCABULARY.length);

    for (const theme of GCSE_THEMES) {
      for (const tier of GCSE_DIFFICULTY_ORDER) {
        const items = getGcseVocabForTheme(theme.levelId, tier);
        expect(items.length).toBeGreaterThanOrEqual(4);
        for (const item of items) {
          expect(item.themeId).toBe(theme.id);
          expect(item.greek.trim().length).toBeGreaterThan(0);
          expect(item.english.trim().length).toBeGreaterThan(0);
          expect(item.exampleEl.trim().length).toBeGreaterThan(0);
          expect(item.exampleEn.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('defines all 6 Greek personal pronouns and 10 core verbs conjugated across present, past, and future', () => {
    expect(GCSE_PRONOUNS).toHaveLength(6);
    const pronounKeys: GcsePronounKey[] = GCSE_PRONOUNS.map((p) => p.key);
    expect(pronounKeys).toEqual(['ego', 'esy', 'aftos', 'emeis', 'eseis', 'aftoi']);

    expect(GCSE_VERB_TENSES.map((t) => t.levelId)).toEqual([
      'gcse-verbs-present',
      'gcse-verbs-past',
      'gcse-verbs-future',
    ]);

    expect(GCSE_VERBS).toHaveLength(10);
    const tenses: GcseVerbTense[] = ['present', 'past', 'future'];

    for (const verb of GCSE_VERBS) {
      expect(verb.greek.trim().length).toBeGreaterThan(0);
      expect(verb.english.trim().length).toBeGreaterThan(0);

      for (const tense of tenses) {
        const table = verb.conjugations[tense];
        for (const pKey of pronounKeys) {
          expect(table[pKey].trim().length).toBeGreaterThan(0);
        }
        if (tense === 'future') {
          for (const pKey of pronounKeys) {
            expect(table[pKey].startsWith('θα ')).toBe(true);
          }
        }
      }
    }
  });

  it('provides authentic reading comprehension and translation tasks for Foundation and Higher exam packs', () => {
    for (const examId of ['gcse-exam-foundation', 'gcse-exam-higher'] as const) {
      const pack = GCSE_EXAM_TASKS[examId];
      expect(pack).toBeDefined();
      expect(pack.readingPassages).toHaveLength(3);
      expect(pack.translationTasks).toHaveLength(3);

      for (const passage of pack.readingPassages) {
        expect(passage.passageEl.trim().length).toBeGreaterThan(30);
        expect(passage.statements.length).toBeGreaterThanOrEqual(1);
        for (const stmt of passage.statements) {
          expect(['true', 'false', 'not_mentioned']).toContain(stmt.answer);
          expect(stmt.explanationEn.trim().length).toBeGreaterThan(0);
          expect(stmt.explanationEl.trim().length).toBeGreaterThan(0);
        }
      }

      for (const task of pack.translationTasks) {
        expect(task.englishPrompt.trim().length).toBeGreaterThan(0);
        expect(task.correctTokens.join(' ').trim()).toBe(task.expectedGreek.trim());
        expect(task.distractorTokens.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('estimates GCSE grade bands cleanly across score percentages', () => {
    expect(estimateGcseBand(95, true).gradeLabel).toContain('8–9');
    expect(estimateGcseBand(78, true).gradeLabel).toContain('6–7');
    expect(estimateGcseBand(62, false).gradeLabel).toContain('4–5');
    expect(estimateGcseBand(40, false).gradeLabel).toContain('2–3');
  });
});
