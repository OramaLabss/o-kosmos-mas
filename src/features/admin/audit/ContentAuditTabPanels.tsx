import type { ContentAuditSnapshot } from '../../../core/contentAuditCatalog';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import { AlphabetAuditSection } from './AlphabetAuditSection';
import { GcseAuditSection } from './GcseAuditSection';
import { MiddleSchoolAuditSection } from './MiddleSchoolAuditSection';
import { QuestsAuditSection } from './QuestsAuditSection';
import { ScoringRulesSection } from './ScoringRulesSection';
import { StoriesAuditSection } from './StoriesAuditSection';
import { VocabAuditSection, type VocabFilter } from './VocabAuditSection';

export type AuditSubTab =
  | 'vocab'
  | 'quests'
  | 'alphabet'
  | 'stories'
  | 'middle_school'
  | 'gcse'
  | 'scoring';

export interface ContentAuditTabPanelsProps {
  subTab: AuditSubTab;
  snapshot: ContentAuditSnapshot;
  searchQuery: string;
  vocabFilter: VocabFilter;
  onVocabFilterChange: (filter: VocabFilter) => void;
  brokenImages: Record<string, boolean>;
  onImageError: (url: string) => void;
  activeAudioId: string | null;
  onPlayAudio: (id: GreekAudioId) => void;
}

export function ContentAuditTabPanels({
  subTab,
  snapshot,
  searchQuery,
  vocabFilter,
  onVocabFilterChange,
  brokenImages,
  onImageError,
  activeAudioId,
  onPlayAudio,
}: ContentAuditTabPanelsProps) {
  if (subTab === 'vocab') {
    return (
      <VocabAuditSection
        snapshot={snapshot}
        searchQuery={searchQuery}
        vocabFilter={vocabFilter}
        onVocabFilterChange={onVocabFilterChange}
        brokenImages={brokenImages}
        onImageError={onImageError}
        activeAudioId={activeAudioId}
        onPlayAudio={onPlayAudio}
      />
    );
  }

  if (subTab === 'quests') {
    return (
      <QuestsAuditSection
        snapshot={snapshot}
        searchQuery={searchQuery}
        activeAudioId={activeAudioId}
        onPlayAudio={onPlayAudio}
      />
    );
  }

  if (subTab === 'alphabet') {
    return (
      <AlphabetAuditSection
        snapshot={snapshot}
        searchQuery={searchQuery}
        activeAudioId={activeAudioId}
        onPlayAudio={onPlayAudio}
      />
    );
  }

  if (subTab === 'stories') {
    return (
      <StoriesAuditSection
        snapshot={snapshot}
        activeAudioId={activeAudioId}
        onPlayAudio={onPlayAudio}
      />
    );
  }

  if (subTab === 'middle_school') {
    return <MiddleSchoolAuditSection snapshot={snapshot} searchQuery={searchQuery} />;
  }

  if (subTab === 'gcse') {
    return <GcseAuditSection snapshot={snapshot} searchQuery={searchQuery} />;
  }

  return <ScoringRulesSection snapshot={snapshot} />;
}
