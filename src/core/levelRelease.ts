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
    title: 'Harbor Counting',
    titleEl: 'Μέτρημα στο Λιμάνι',
    skillTopic: 'Number Foundations',
    skillTopicEl: 'Αριθμοί 1–10',
    islandName: 'Aegean Harbor',
    islandNameEl: 'Λιμάνι του Αιγαίου',
  },
  {
    id: 'level-2',
    levelIndex: 2,
    termNumber: 1,
    title: 'Olive Grove Letters',
    titleEl: 'Γράμματα στην Ελιά',
    skillTopic: 'Greek Phonics & Sounds',
    skillTopicEl: 'Ελληνικά Γράμματα',
    islandName: 'Olive Grove',
    islandNameEl: 'Ελαιώνας',
  },
  {
    id: 'level-3',
    levelIndex: 3,
    termNumber: 1,
    title: 'Dolphin Sums',
    titleEl: 'Αθροίσματα Δελφινιών',
    skillTopic: 'Addition & Subtraction',
    skillTopicEl: 'Πρόσθεση & Αφαίρεση',
    islandName: 'Dolphin Cove',
    islandNameEl: 'Όρμος Δελφινιών',
  },
  {
    id: 'level-4',
    levelIndex: 4,
    termNumber: 2,
    title: 'Crete Maze',
    titleEl: 'Λαβύρινθος της Κρήτης',
    skillTopic: 'Shapes & Symmetry',
    skillTopicEl: 'Σχήματα & Συμμετρία',
    islandName: 'Isle of Crete',
    islandNameEl: 'Νησί της Κρήτης',
    rewardGiftLabel: 'Cycladic Amphora Chest',
    rewardGiftLabelEl: 'Αμφορέας Κρήτης',
  },
  {
    id: 'level-5',
    levelIndex: 5,
    termNumber: 2,
    title: 'Isle of Patterns',
    titleEl: 'Νησί των Μοτίβων',
    skillTopic: 'Sequences & Greek Words',
    skillTopicEl: 'Μοτίβα & Λέξεις',
    islandName: 'Pattern Island',
    islandNameEl: 'Νησί των Μοτίβων',
    rewardGiftLabel: 'Athena Owl Perch',
    rewardGiftLabelEl: 'Κουκουβάγια της Αθηνάς',
  },
  {
    id: 'level-6',
    levelIndex: 6,
    termNumber: 2,
    title: 'Isle of Fractions',
    titleEl: 'Νησί των Κλασμάτων',
    skillTopic: 'Halves & Quarters',
    skillTopicEl: 'Μισά & Τέταρτα',
    islandName: 'Delphi Bay',
    islandNameEl: 'Κόλπος των Δελφών',
    rewardGiftLabel: 'Baby Pegasus Plushie',
    rewardGiftLabelEl: 'Μικρός Πήγασος',
  },
  {
    id: 'level-7',
    levelIndex: 7,
    termNumber: 3,
    title: 'Mount Olympus Measures',
    titleEl: 'Μετρήσεις στον Όλυμπο',
    skillTopic: 'Length & Time',
    skillTopicEl: 'Μήκος & Ώρα',
    islandName: 'Olympus Foothills',
    islandNameEl: 'Πρόποδες Ολύμπου',
    rewardGiftLabel: 'Helios Sun Crown',
    rewardGiftLabelEl: 'Στέμμα του Ήλιου',
  },
  {
    id: 'level-8',
    levelIndex: 8,
    termNumber: 3,
    title: 'Ithaca Odyssey Quest',
    titleEl: 'Ταξίδι στην Ιθάκη',
    skillTopic: 'Story Problem Solving',
    skillTopicEl: 'Ιστορίες & Λογική',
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
