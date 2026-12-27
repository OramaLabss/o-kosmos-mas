// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../../core/greekAudioCatalog';

vi.mock('../AlphabetAuditSection', () => ({
  AlphabetAuditSection: () => <div data-testid="alphabet-section" />,
}));
vi.mock('../GcseAuditSection', () => ({
  GcseAuditSection: () => <div data-testid="gcse-section" />,
}));
vi.mock('../MiddleSchoolAuditSection', () => ({
  MiddleSchoolAuditSection: () => <div data-testid="ms-section" />,
}));
vi.mock('../QuestsAuditSection', () => ({
  QuestsAuditSection: () => <div data-testid="quests-section" />,
}));
vi.mock('../ScoringRulesSection', () => ({
  ScoringRulesSection: () => <div data-testid="scoring-section" />,
}));
vi.mock('../StoriesAuditSection', () => ({
  StoriesAuditSection: () => <div data-testid="stories-section" />,
}));
vi.mock('../VocabAuditSection', () => ({
  VocabAuditSection: () => <div data-testid="vocab-section" />,
}));

import {
  ContentAuditTabPanels,
  type AuditSubTab,
  type ContentAuditTabPanelsProps,
} from '../ContentAuditTabPanels';

function makeProps(subTab: AuditSubTab): ContentAuditTabPanelsProps {
  return {
    subTab,
    snapshot: {} as ContentAuditSnapshot,
    searchQuery: '',
    vocabFilter: 'all',
    onVocabFilterChange: vi.fn<(f: string) => void>(),
    brokenImages: {},
    onImageError: vi.fn<(url: string) => void>(),
    activeAudioId: null,
    onPlayAudio: vi.fn<(id: GreekAudioId) => void>(),
  };
}

describe('ContentAuditTabPanels', () => {
  afterEach(() => {
    cleanup();
  });

  it.each([
    ['vocab', 'vocab-section'],
    ['quests', 'quests-section'],
    ['alphabet', 'alphabet-section'],
    ['stories', 'stories-section'],
    ['middle_school', 'ms-section'],
    ['gcse', 'gcse-section'],
    ['scoring', 'scoring-section'],
  ] as const)('renders %s panel for subTab=%s', (subTab, testId) => {
    render(<ContentAuditTabPanels {...makeProps(subTab)} />);
    expect(screen.getByTestId(testId)).toBeTruthy();
  });
});
