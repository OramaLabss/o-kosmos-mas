export type GreekWearable = 'laurel_wreath' | 'hermes_cap' | 'sun_crown' | 'aegean_cap';

export type MythicCompanion =
  | 'athena_owl'
  | 'baby_pegasus'
  | 'aegean_dolphin'
  | 'golden_griffin';

export type ReleaseStatus = 'locked' | 'scheduled' | 'unlocked';

export type LevelAvailability =
  | 'completed'
  | 'current'
  | 'unlocked'
  | 'teacher_locked'
  | 'sequence_locked';

export type LaurelSkill = 'Perseverance' | 'Curiosity' | 'Kindness' | 'Teamwork';

export interface ChildProfile {
  id: string;
  displayName: string;
  age: number;
  classroomId: string | null; // null = Family Self-Paced Mode
  wearable: GreekWearable;
  companion: MythicCompanion;
  starBalance: number;
  laurelPoints: number;
  dailyMinutesToday: number;
  completedLevelIds: string[];
  levelStars: Record<string, number>;
  unlockedGifts: string[];
}

export interface CurriculumLevel {
  id: string;
  levelIndex: number; // 1-based
  termNumber: 1 | 2 | 3;
  title: string;
  titleEl: string;
  skillTopic: string;
  skillTopicEl: string;
  islandName: string;
  islandNameEl: string;
  rewardGiftLabel?: string;
  rewardGiftLabelEl?: string;
}

export interface ClassLevelRelease {
  levelId: string;
  status: ReleaseStatus;
  releaseAt: string | null; // ISO date string when scheduled
  completedCount: number;
  playingCount: number;
}

export interface ClassroomStudentSummary {
  id: string;
  displayName: string;
  companion: MythicCompanion;
  wearable: GreekWearable;
  laurelPoints: number;
  statusLabel: string;
  linkedChildId?: string;
}

export interface Classroom {
  id: string;
  schoolName: string;
  className: string;
  teacherDisplayName: string;
  classCode: string;
  activeTerm: 1 | 2 | 3;
  totalStudents: number;
  connectedFamilies: number;
  releases: Record<string, ClassLevelRelease>;
  students: ClassroomStudentSummary[];
}

export interface LaurelPointEvent {
  id: string;
  childId: string;
  childName: string;
  skillName: LaurelSkill;
  points: number;
  note: string;
  createdAtLabel: string;
}

export interface ClassStoryPost {
  id: string;
  classroomId: string;
  authorName: string;
  schoolName: string;
  message: string;
  createdAtLabel: string;
  childName?: string;
}

export interface FamilySettings {
  parentName: string;
  parentPin: string; // 4-digit PIN for demo/local Parent Gate
  dailyLimitMinutes: number;
  dailyLimitEnabled: boolean;
  bedtimeStoryTime: string; // e.g. '19:30'
  bedtimeModeEnabled: boolean;
}

export interface FableChoice {
  id: string;
  label: string;
  labelEl: string;
  tone: 'gold' | 'cobalt';
  outcomeText: string;
  outcomeTextEl: string;
  audioId: import('./greekAudioCatalog').GreekAudioId;
}

export interface AesopFable {
  id: string;
  title: string;
  titleEl: string;
  imageSrc: string;
  durationLabel: string;
  durationSeconds: number;
  sceneCaption: string;
  sceneCaptionEl: string;
  moral: string;
  moralEl: string;
  paletteAccent: string;
  promptQuestion: string;
  promptQuestionEl: string;
  introAudioId: import('./greekAudioCatalog').GreekAudioId;
  moralAudioId: import('./greekAudioCatalog').GreekAudioId;
  featuredWordIds: import('./greekAudioCatalog').GreekAudioId[];
  choices: [FableChoice, FableChoice];
}
