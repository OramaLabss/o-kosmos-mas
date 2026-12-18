import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Download,
  MessageSquarePlus,
  Printer,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { HomeworkMatrixPanel } from '../../components/ui/HomeworkMatrixPanel';
import {
  MythAvatar,
  MythBadge,
  MythButton,
  MythCard,
  getCompanionLabel,
  getCompanionLabelEl,
} from '../../components/ui/MythPrimitives';
import { WordMasteryPanel } from '../../components/ui/WordMasteryPanel';
import type { ChildLevelProgressRecord } from '../../core/homeworkMatrix';
import {
  buildTermProgressCsv,
  downloadTermProgressCsv,
  openPrintableTermReport,
} from '../../core/termReportExport';
import type { Classroom, ClassroomStudentSummary, SchoolSummary } from '../../core/types';
import { buildWordMasterySummary } from '../../core/wordMasteryInsights';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';
import type { ClassroomAnalyticsBundle } from '../../services/platformSupabase';
import { showToast } from '../../store/useToastStore';
import { StudentInsightsModal } from './StudentInsightsModal';
import type { TeacherTab } from './teacherPortalUtils';

interface ClassOverviewTabProps {
  school: SchoolSummary;
  classroom: Classroom;
  analytics: ClassroomAnalyticsBundle | null;
  effectiveHomeworkProgress: ChildLevelProgressRecord[];
  learningEvents: ChildLearningEventRecord[];
  loadingAnalytics: boolean;
  loadingWordMastery: boolean;
  onRefreshAnalytics: () => void;
  onSelectTab: (tab: TeacherTab) => void;
  onAwardLaurel: (student: ClassroomStudentSummary) => void;
  onOpenStoryModal: () => void;
}

export function ClassOverviewTab({
  school,
  classroom,
  analytics,
  effectiveHomeworkProgress,
  learningEvents,
  loadingAnalytics,
  loadingWordMastery,
  onRefreshAnalytics,
  onSelectTab,
  onAwardLaurel,
  onOpenStoryModal,
}: ClassOverviewTabProps) {
  const [wordMasteryFilterId, setWordMasteryFilterId] = useState<string>('all');
  const [insightsStudentId, setInsightsStudentId] = useState<string | null>(null);

  const effectiveWordMasteryFilterId =
    wordMasteryFilterId !== 'all' && classroom.students.some((s) => s.id === wordMasteryFilterId)
      ? wordMasteryFilterId
      : 'all';

  const wordMasteryStudent = useMemo(
    () =>
      effectiveWordMasteryFilterId === 'all'
        ? null
        : (classroom.students.find((s) => s.id === effectiveWordMasteryFilterId) ?? null),
    [classroom.students, effectiveWordMasteryFilterId],
  );

  const teacherWordMasterySummary = useMemo(
    () =>
      buildWordMasterySummary(
        learningEvents,
        wordMasteryStudent ? wordMasteryStudent.id : undefined,
      ),
    [learningEvents, wordMasteryStudent],
  );

  const analyticsByStudentId = useMemo(
    () => new Map((analytics?.students ?? []).map((s) => [s.studentId, s])),
    [analytics],
  );

  const insightsStudent = useMemo(
    () => classroom.students.find((s) => s.id === insightsStudentId) ?? null,
    [classroom.students, insightsStudentId],
  );
  const insightsSummary = insightsStudent
    ? (analyticsByStudentId.get(insightsStudent.id) ?? null)
    : null;

  const handleExportCsv = () => {
    if (!analytics) return;
    const csv = buildTermProgressCsv({
      schoolName: school.name,
      className: classroom.className,
      teacherDisplayName: classroom.teacherDisplayName,
      activeTerm: classroom.activeTerm,
      students: analytics.students,
    });
    const safeSlug = classroom.className
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const filename = `${safeSlug || 'classroom'}-term-${classroom.activeTerm}-progress.csv`;
    downloadTermProgressCsv(filename, csv);
    showToast({
      message: 'Term Progress CSV exported!',
      subMessage: filename,
      tone: 'olive',
    });
  };

  const handlePrintTermReport = () => {
    if (!analytics) return;
    const opened = openPrintableTermReport({
      schoolName: school.name,
      schoolLogoUrl: school.logoUrl,
      className: classroom.className,
      teacherDisplayName: classroom.teacherDisplayName,
      activeTerm: classroom.activeTerm,
      analytics,
    });
    if (!opened) {
      showToast({
        message: 'Popups blocked',
        subMessage: 'Please allow popups for this site to print the Term Progress Report.',
        tone: 'danger',
      });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] sm:text-[22px] font-black text-aegean-navy">
              Class Learning Insights
            </h2>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Αναλυτικά Τάξης • Live game accuracy, Odyssey islands, and Aesop fables across your
              class.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <MythBadge tone={analytics?.source === 'cloud' ? 'olive' : 'cobalt'}>
              {analytics?.source === 'cloud' ? 'Synced Live' : 'Local Classroom Progress'}
            </MythBadge>
            <MythButton
              variant="white"
              size="sm"
              disabled={!analytics || loadingAnalytics}
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </MythButton>
            <MythButton
              variant="gold"
              size="sm"
              disabled={!analytics || loadingAnalytics}
              icon={<Printer className="h-3.5 w-3.5" />}
              onClick={handlePrintTermReport}
            >
              Print Report
            </MythButton>
            <MythButton
              variant="white"
              size="sm"
              disabled={loadingAnalytics}
              icon={
                <RefreshCw className={`h-3.5 w-3.5 ${loadingAnalytics ? 'animate-spin' : ''}`} />
              }
              onClick={onRefreshAnalytics}
            >
              Refresh
            </MythButton>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
            <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Avg Game Accuracy
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-aegean-cobalt">
              {analytics ? `${analytics.avgAccuracyPct}%` : '—'}
            </p>
          </div>

          <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
            <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Odyssey Levels Done
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-olive-green">
              {analytics ? analytics.totalLevelsCompleted : '—'}
            </p>
          </div>

          <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
            <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Greek Mini-Games Played
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-aegean-navy">
              {analytics ? analytics.totalGamesPlayed : '—'}
            </p>
          </div>

          <div className="myth-panel-static rounded-[18px] p-4 tabular-nums">
            <p className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted">
              Aesop Fables Finished
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-terracotta-deep">
              {analytics ? analytics.totalStoriesCompleted : '—'}
            </p>
          </div>
        </div>
      </MythCard>

      <HomeworkMatrixPanel
        students={classroom.students}
        releases={classroom.releases}
        progressRecords={effectiveHomeworkProgress}
        learningEvents={learningEvents}
        loading={loadingAnalytics}
        onOpenReleases={() => onSelectTab('releases')}
      />

      <WordMasteryPanel
        summary={teacherWordMasterySummary}
        subjectName={
          wordMasteryStudent
            ? wordMasteryStudent.displayName
            : `All Class (${classroom.students.length})`
        }
        subtitle="Λεξιλόγιο Τάξης • Track Greek words heard in the 3D Village, Stories, and Mini-Games across your class or per student."
        loading={loadingWordMastery}
        headerRight={
          <select
            aria-label="Filter Greek word mastery by student"
            value={effectiveWordMasteryFilterId}
            onChange={(e) => setWordMasteryFilterId(e.target.value)}
            className="min-h-[36px] rounded-[12px] border-2 border-aegean-border bg-aegean-mist px-3 py-1 text-xs sm:text-sm font-extrabold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
          >
            <option value="all">All Class ({classroom.students.length})</option>
            {classroom.students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.displayName}
              </option>
            ))}
          </select>
        }
      />

      <MythCard interactive={false} className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-black text-aegean-navy">
              Students &amp; Progress ({classroom.students.length})
            </h2>
            <p className="text-sm font-bold text-aegean-navy-muted">
              Μαθητές Τάξης • Award positive Laurel Points or open individual learning insights.
            </p>
          </div>
          <MythButton
            variant="cobalt"
            size="portal"
            icon={<MessageSquarePlus className="h-4 w-4" />}
            onClick={onOpenStoryModal}
          >
            Post Update to Class Story
          </MythButton>
        </div>

        {classroom.students.length === 0 ? (
          <div className="flex flex-col items-center gap-3.5 rounded-2xl border-2 border-dashed border-aegean-border bg-aegean-mist/50 p-8 text-center">
            <p className="text-lg font-black text-aegean-navy">
              No explorers connected yet — share your Class Invite Link in the Parent Codes tab to
              invite families!
            </p>
            <p className="max-w-md text-sm font-bold text-aegean-navy-muted">
              Once a parent links their explorer using{' '}
              <strong className="text-aegean-navy">{classroom.classCode}</strong> or a personal
              invite link, their progress appears here automatically.
            </p>
            <MythButton
              variant="cobalt"
              size="portal"
              icon={<QrCode className="h-4 w-4" />}
              onClick={() => onSelectTab('codes')}
            >
              Go to Parent Codes
            </MythButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {classroom.students.map((student) => {
              const summary = analyticsByStudentId.get(student.id);
              return (
                <div
                  key={student.id}
                  className="flex flex-col justify-between gap-3.5 rounded-[20px] border-2 border-aegean-border bg-aegean-mist/45 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <MythAvatar
                        name={student.displayName}
                        wearable={student.wearable}
                        companion={student.companion}
                        size="md"
                        preferCompanionArt={student.displayName !== 'Elena'}
                      />
                      <div>
                        <p className="text-[17px] font-black text-aegean-navy">
                          {student.displayName}
                        </p>
                        <p className="text-xs font-bold text-aegean-navy-muted">
                          {student.statusLabel}
                        </p>
                        <p className="mt-0.5 text-xs font-extrabold text-aegean-cobalt">
                          {getCompanionLabelEl(student.companion)} •{' '}
                          {getCompanionLabel(student.companion)}
                        </p>
                      </div>
                    </div>

                    <MythBadge tone="olive" className="shrink-0 tabular-nums">
                      <Award className="h-3.5 w-3.5" />
                      {student.laurelPoints}
                    </MythBadge>
                  </div>

                  <div className="rounded-xl border border-aegean-border bg-cycladic-white px-3 py-2 text-xs font-extrabold text-aegean-navy tabular-nums">
                    {summary ? (
                      <>
                        {summary.levelsCompleted} Levels • {summary.avgAccuracyPct}% Acc •{' '}
                        {summary.storiesCompleted} Stories • {summary.souvenirLabels.length}{' '}
                        Trophies
                      </>
                    ) : (
                      'Loading student insights...'
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <MythButton
                      variant="gold"
                      size="sm"
                      icon={<Award className="h-4 w-4" />}
                      onClick={() => onAwardLaurel(student)}
                    >
                      Award Laurel (+1 ★)
                    </MythButton>
                    <MythButton
                      variant="white"
                      size="sm"
                      icon={<BarChart3 className="h-4 w-4" />}
                      onClick={() => setInsightsStudentId(student.id)}
                    >
                      Insights
                    </MythButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </MythCard>

      <StudentInsightsModal
        student={insightsStudent}
        summary={insightsSummary}
        onClose={() => setInsightsStudentId(null)}
        onAwardLaurel={onAwardLaurel}
      />
    </div>
  );
}
