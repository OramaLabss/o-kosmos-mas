export type GreekWearable = 'laurel_wreath' | 'hermes_cap' | 'sun_crown' | 'aegean_cap';

export type MythicCompanion =
  | 'athena_owl'
  | 'baby_pegasus'
  | 'aegean_dolphin'
  | 'golden_griffin';

export type ReleaseStatus = 'locked' | 'scheduled' | 'unlocked';

export type HomeworkCategory =
  | 'odyssey'
  | 'alphabet'
  | 'words'
  | 'spelling'
  | 'middle_school'
  | 'gcse';

export type SchoolTier = 'lower_school' | 'middle_school' | 'gcse';

export function inferSchoolTierFromAge(age?: number): SchoolTier {
  if (typeof age !== 'number' || Number.isNaN(age) || age <= 7) {
    return 'lower_school';
  }
  if (age <= 11) {
    return 'middle_school';
  }
  return 'gcse';
}

/**
 * Resolves the appropriate school tier for a child profile:
 * - If linked to a teacher classroom, respects the classroom's tier (inferred from active releases or class name).
 * - Otherwise (parent/family setup), infers the tier from the child's age.
 */
export function resolveChildSchoolTier(
  child: Pick<ChildProfile, 'age' | 'classroomId'> | null | undefined,
  classroom: Pick<Classroom, 'id' | 'className' | 'releases'> | null | undefined,
): SchoolTier {
  if (!child) return 'lower_school';

  if (child.classroomId && classroom && classroom.id === child.classroomId) {
    const className = classroom.className.toLowerCase();
    if (/\bgcse\b|\byear\s*(?:7|8|9|10|11)\b|\by(?:7|8|9|10|11)\b|\b1gk0\b/.test(className)) {
      return 'gcse';
    }
    if (/\bmiddle\b|\byear\s*(?:3|4|5|6)\b|\by(?:3|4|5|6)\b|δ-στ|γ-στ/.test(className)) {
      return 'middle_school';
    }
    if (/\blower\b|\breception\b|\byear\s*(?:1|2)\b|\by(?:1|2)\b|\br-y2\b/.test(className)) {
      return 'lower_school';
    }

    const releaseKeys = Object.keys(classroom.releases ?? {});
    const hasGcseRelease = releaseKeys.some(
      (id) => id.startsWith('gcse-') && classroom.releases[id]?.status !== 'locked',
    );
    if (hasGcseRelease) return 'gcse';

    const hasMiddleRelease = releaseKeys.some(
      (id) => id.startsWith('ms-') && classroom.releases[id]?.status !== 'locked',
    );
    if (hasMiddleRelease) return 'middle_school';
  }

  return inferSchoolTierFromAge(child.age);
}

export function getChildHomePath(
  child: Pick<ChildProfile, 'age' | 'classroomId'> | null | undefined,
  classroom: Pick<Classroom, 'id' | 'className' | 'releases'> | null | undefined,
): '/kid/home' | '/kid/middle-school' | '/kid/gcse' {
  const tier = resolveChildSchoolTier(child, classroom);
  if (tier === 'gcse') return '/kid/gcse';
  if (tier === 'middle_school') return '/kid/middle-school';
  return '/kid/home';
}

export type LevelAvailability =
  | 'completed'
  | 'current'
  | 'unlocked'
  | 'teacher_locked'
  | 'sequence_locked';

export type LaurelSkill = 'Perseverance' | 'Curiosity' | 'Kindness' | 'Teamwork';

export interface ChildMiniGameStats {
  gamesPlayed: number;
  totalScore: number;
  averageScore: number;
}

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
  miniGameStats?: ChildMiniGameStats;
}

export interface CurriculumLevel {
  id: string;
  levelIndex: number; // 1-based
  termNumber: 1 | 2 | 3;
  category?: HomeworkCategory; // defaults to 'odyssey' when omitted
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
  dueAt?: string | null; // ISO date/timestamp for when homework is due before the next lesson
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

export type AccountRole = 'parent' | 'teacher';

export type SchoolAccessStatus = 'active' | 'trial' | 'paused';
export type SchoolPlanTier = 'pilot' | 'starter' | 'school' | 'enterprise';

export interface SchoolSummary {
  id: string;
  name: string;
  countryCode: string;
  logoUrl?: string | null;
  teacherJoinCode: string;
  role: 'school_admin' | 'teacher';
  accessStatus?: SchoolAccessStatus;
  planTier?: SchoolPlanTier;
  allowedDomains?: string[];
  maxTeachers?: number | null;
  maxStudents?: number | null;
}

export interface SchoolOnboardingRequest {
  id: string;
  requesterUserId?: string;
  requesterEmail?: string;
  requesterName?: string;
  schoolName: string;
  countryCode: string;
  requestedDomain?: string | null;
  estimatedTeachers?: number | null;
  estimatedStudents?: number | null;
  notes?: string | null;
  status: 'pending' | 'approved' | 'declined';
  approvedSchoolId?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface AdminSchoolAllowedEmail {
  id: string;
  email: string;
  role: 'school_admin' | 'teacher';
  createdAt: string;
}

export interface AdminSchoolTeacher {
  userId: string;
  displayName: string;
  email: string;
  role: 'school_admin' | 'teacher';
  status: 'active' | 'revoked';
  classCount: number;
  studentCount: number;
  joinedAt: string;
}

export interface AdminSchoolRecord {
  id: string;
  name: string;
  countryCode: string;
  logoUrl?: string | null;
  teacherJoinCode: string;
  accessStatus: SchoolAccessStatus;
  planTier: SchoolPlanTier;
  allowedDomains: string[];
  maxTeachers: number | null;
  maxStudents: number | null;
  adminNotes?: string | null;
  createdAt: string;
  teacherCount: number;
  classroomCount: number;
  studentCount: number;
  familyCount: number;
  allowedEmails: AdminSchoolAllowedEmail[];
  teachers: AdminSchoolTeacher[];
}

export interface AdminParentChildRecord {
  id: string;
  displayName: string;
  age: number;
  wearable: GreekWearable;
  companion: MythicCompanion;
  starBalance: number;
  laurelPoints: number;
  streakDays: number;
  dailyMinutesToday: number;
  completedLevelsCount: number;
  classroomId: string | null;
  className?: string | null;
  schoolId?: string | null;
  schoolName?: string | null;
  lastActive?: string | null;
  createdAt: string;
}

export interface AdminParentAccountRecord {
  userId: string;
  familyId: string | null;
  parentName: string;
  email: string;
  createdAt: string;
  lastSignInAt?: string | null;
  dailyLimitMinutes: number;
  dailyLimitEnabled: boolean;
  bedtimeModeEnabled: boolean;
  bedtimeStoryTime: string;
  hasParentPin: boolean;
  childCount: number;
  linkedChildCount: number;
  children: AdminParentChildRecord[];
}

export interface AdminDashboardSummary {
  totalSchools: number;
  activeSchools: number;
  trialSchools: number;
  pausedSchools: number;
  totalTeachers: number;
  totalClassrooms: number;
  totalStudents: number;
  totalFamilies: number;
  pendingRequests: number;
  totalParentAccounts?: number;
  totalChildProfiles?: number;
  schoolLinkedStudents?: number;
  selfPacedStudents?: number;
  parentsWithSchoolLink?: number;
  activeChildrenLast7Days?: number;
}

export interface AdminDashboardData {
  summary: AdminDashboardSummary;
  schools: AdminSchoolRecord[];
  requests: SchoolOnboardingRequest[];
  parents: AdminParentAccountRecord[];
}

export interface ParentInviteSummary {
  id: string;
  classroomId: string;
  schoolId: string | null;
  inviteCode: string;
  invitedEmail?: string | null;
  childHintName?: string | null;
  expiresAt: string;
  redeemedAt?: string | null;
  redeemedChildId?: string | null;
}

export interface InvitePreview {
  ok: boolean;
  inviteType?: 'personal_invite' | 'class_code';
  code?: string;
  schoolName?: string;
  schoolLogoUrl?: string | null;
  className?: string;
  teacherDisplayName?: string;
  childHintName?: string | null;
  error?: string;
}

export type WeeklyQuestType = 'story' | 'mini_game' | 'odyssey_level';

export interface WeeklyQuest {
  id: string;
  classroomId: string;
  questType: WeeklyQuestType;
  /** story id (e.g. 'tortoise-and-hare'), mini-game type (e.g. 'listen_match'), or level id (e.g. 'level-3') */
  targetId: string;
  titleEl: string;
  titleEn: string;
  teacherNote?: string | null;
  startsOn: string; // YYYY-MM-DD
  endsOn: string; // YYYY-MM-DD
  createdAt: string;
}

export interface SchoolStaffMember {
  userId: string;
  displayName: string;
  role: 'school_admin' | 'teacher';
  status: 'active' | 'revoked';
  joinedAt: string;
  classCount: number;
  studentCount: number;
  isSelf: boolean;
}

export interface Classroom {
  id: string;
  schoolId?: string | null;
  schoolName: string;
  schoolLogoUrl?: string | null;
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
  nextNodeKey?: string;
}

export interface StoryImageHotspot {
  id: string;
  wordId: import('./greekAudioCatalog').GreekAudioId;
  xPct: number; // 0..100 horizontal % on story illustration
  yPct: number; // 0..100 vertical % on story illustration
  /** Optional chapter numbers where this hotspot is highlighted as the active reading target */
  accentChapters?: number[];
}

export interface StoryNodeChoice {
  id: string;
  label: string;
  labelEl: string;
  tone: 'gold' | 'cobalt';
  nextNodeKey: string;
}

export interface StoryChapterNode {
  nodeKey: string;
  nodeType: 'intro' | 'choice_outcome' | 'moral';
  chapterNumber: number; // 1..7
  totalChapters?: number; // default 7
  chapterTitleEl?: string;
  chapterTitleEn?: string;
  sortOrder: number;
  textEl: string;
  textEn: string;
  promptEl?: string;
  promptEn?: string;
  /** Optional target Greek word the child is gently invited to find & read aloud on this screen */
  readPromptWordId?: import('./greekAudioCatalog').GreekAudioId;
  /** Optional scene-specific 16:9 storybook illustration (falls back to fable.imageSrc) */
  imageSrc?: string;
  /** Optional scene-specific glowing clickable hotspots aligned to this chapter's illustration */
  hotspots?: StoryImageHotspot[];
  audioId: import('./greekAudioCatalog').GreekAudioId;
  wordIds?: import('./greekAudioCatalog').GreekAudioId[];
  choices?: StoryNodeChoice[];
  nextNodeKey?: string;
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
  hotspots: StoryImageHotspot[];
  choices: [FableChoice, FableChoice];
  startNodeKey: string;
  nodes: Record<string, StoryChapterNode>;
}

export interface VocabularyWord {
  id: import('./greekAudioCatalog').GreekAudioId;
  wordEl: string;
  wordEn: string;
  phonetic?: string;
  category: 'ui' | 'word' | 'nature' | 'mythology' | 'home' | 'animals';
  audioUrlEl: string;
  imageUrl?: string | null;
}

export type MiniGameType = 'listen_match' | 'letter_builder' | 'agora_memory';

export interface MiniGameResult {
  gameType: MiniGameType;
  levelId?: string;
  islandId?: string;
  starsEarned: number; // 1..3
  score: number; // 0..100
  accuracy: number; // 0..1
  timeSpentSecs: number;
  hintsUsed: number;
  attempts: number;
  souvenir?: {
    type: string;
    labelEl: string;
    labelEn: string;
  };
}
