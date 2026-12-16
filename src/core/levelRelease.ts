import type {
  ClassLevelRelease,
  CurriculumLevel,
  LevelAvailability,
} from './types';
export { AESOP_FABLES } from './aesopFablesData';

export const CURRICULUM_LEVELS: CurriculumLevel[] = [
  {
    id: 'level-1',
    levelIndex: 1,
    termNumber: 1,
    title: 'Harbor Hello',
    titleEl: 'Χαιρετισμοί στο Λιμάνι',
    skillTopic: 'Greetings & First Words',
    skillTopicEl: 'Χαιρετισμοί & Πρώτες Λέξεις',
    islandName: 'Aegean Harbor',
    islandNameEl: 'Λιμάνι του Αιγαίου',
  },
  {
    id: 'level-2',
    levelIndex: 2,
    termNumber: 1,
    title: 'Olive Grove Numbers',
    titleEl: 'Αριθμοί στον Ελαιώνα',
    skillTopic: 'Counting 1 to 10',
    skillTopicEl: 'Αριθμοί 1–10',
    islandName: 'Olive Grove',
    islandNameEl: 'Ελαιώνας',
  },
  {
    id: 'level-3',
    levelIndex: 3,
    termNumber: 1,
    title: 'Family & Home',
    titleEl: 'Οικογένεια & Σπίτι',
    skillTopic: 'My Family & Home',
    skillTopicEl: 'Η Οικογένειά μου',
    islandName: 'Dolphin Cove',
    islandNameEl: 'Όρμος Δελφινιών',
  },
  {
    id: 'level-4',
    levelIndex: 4,
    termNumber: 2,
    title: 'Aegean Animal Friends',
    titleEl: 'Φίλοι του Αιγαίου',
    skillTopic: 'Friendly Animals',
    skillTopicEl: 'Ζώα της Φύσης',
    islandName: 'Isle of Crete',
    islandNameEl: 'Νησί της Κρήτης',
    rewardGiftLabel: 'Cycladic Amphora Chest',
    rewardGiftLabelEl: 'Αμφορέας Κρήτης',
  },
  {
    id: 'level-5',
    levelIndex: 5,
    termNumber: 2,
    title: 'Colours & Shapes',
    titleEl: 'Χρώματα & Σχήματα',
    skillTopic: 'Bright Colours & Shapes',
    skillTopicEl: 'Χρώματα & Σχήματα',
    islandName: 'Colour Island',
    islandNameEl: 'Νησί των Χρωμάτων',
    rewardGiftLabel: 'Athena Owl Perch',
    rewardGiftLabelEl: 'Κουκουβάγια της Αθηνάς',
  },
  {
    id: 'level-6',
    levelIndex: 6,
    termNumber: 2,
    title: 'Agora Market Treats',
    titleEl: 'Γεύσεις της Αγοράς',
    skillTopic: 'Food & Fruit',
    skillTopicEl: 'Φαγητό & Φρούτα',
    islandName: 'Delphi Bay',
    islandNameEl: 'Κόλπος των Δελφών',
    rewardGiftLabel: 'Baby Pegasus Plushie',
    rewardGiftLabelEl: 'Μικρός Πήγασος',
  },
  {
    id: 'level-7',
    levelIndex: 7,
    termNumber: 3,
    title: 'Sky, Sun & Nature',
    titleEl: 'Φύση & Καιρός',
    skillTopic: 'Weather & Nature',
    skillTopicEl: 'Καιρός & Φύση',
    islandName: 'Olympus Foothills',
    islandNameEl: 'Πρόποδες Ολύμπου',
    rewardGiftLabel: 'Helios Sun Crown',
    rewardGiftLabelEl: 'Στέμμα του Ήλιου',
  },
  {
    id: 'level-8',
    levelIndex: 8,
    termNumber: 3,
    title: 'Ithaca Story Quest',
    titleEl: 'Μύθοι της Ιθάκης',
    skillTopic: 'Aesop’s Fables & Heroes',
    skillTopicEl: 'Μύθοι του Αισώπου',
    islandName: 'Ithaca Harbor',
    islandNameEl: 'Λιμάνι Ιθάκης',
    rewardGiftLabel: 'Golden Odyssey Ship',
    rewardGiftLabelEl: 'Χρυσό Καράβι Οδύσσειας',
  },
];

export function resolveLevelState(params: {
  classroomId: string | null;
  level: CurriculumLevel;
  completedLevelIds: Set<string>;
  prevLevelId?: string;
  classRelease?: ClassLevelRelease;
  now?: Date;
}): LevelAvailability {
  const { classroomId, level, completedLevelIds, prevLevelId, classRelease, now = new Date() } =
    params;

  if (completedLevelIds.has(level.id)) {
    return 'completed';
  }

  if (classroomId) {
    const isReleased =
      classRelease?.status === 'unlocked' ||
      (classRelease?.status === 'scheduled' &&
        classRelease.releaseAt !== null &&
        new Date(classRelease.releaseAt) <= now);

    if (!isReleased) {
      return 'teacher_locked';
    }

    const prevDone =
      level.levelIndex === 1 || (prevLevelId ? completedLevelIds.has(prevLevelId) : true);
    return prevDone ? 'current' : 'unlocked';
  }

  if (level.levelIndex === 1 || (prevLevelId && completedLevelIds.has(prevLevelId))) {
    return 'current';
  }

  return 'sequence_locked';
}

export function getNextScheduledRelease(
  releases: Record<string, ClassLevelRelease>,
): { level: CurriculumLevel; release: ClassLevelRelease } | null {
  for (const level of CURRICULUM_LEVELS) {
    const rel = releases[level.id];
    if (rel && rel.status === 'scheduled') {
      return { level, release: rel };
    }
  }
  return null;
}
