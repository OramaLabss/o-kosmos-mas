import type {
  ClassroomAnalyticsBundle,
  StudentAnalyticsSummary,
} from '../services/platformSupabase';
import { sanitizeSafeImageUrl } from './urlSafety';

function escapeCsvField(value: string | number): string {
  const str = String(value ?? '');
  const safeStr = typeof value === 'string' && /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safeStr)) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

function escapeHtml(value: string | number): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildTermProgressCsv(params: {
  schoolName: string;
  className: string;
  teacherDisplayName: string;
  activeTerm: number;
  students: StudentAnalyticsSummary[];
}): string {
  const { schoolName, className, teacherDisplayName, activeTerm, students } = params;

  const headers = [
    'School',
    'Class',
    'Teacher',
    'Term',
    'Student',
    'Levels Completed',
    'Total Stars',
    'Games Played',
    'Avg Accuracy (%)',
    'Best Score',
    'Stories Completed',
    'Favorite Game',
    'Souvenirs',
    'Last Active',
  ];

  const rows = students.map((student) => [
    schoolName,
    className,
    teacherDisplayName,
    `Term ${activeTerm}`,
    student.displayName,
    student.levelsCompleted,
    student.totalStars,
    student.gamesPlayed,
    student.avgAccuracyPct,
    student.bestScore,
    student.storiesCompleted,
    student.favoriteGame,
    student.souvenirLabels.join('; '),
    student.lastActiveLabel,
  ]);

  const lines = [headers, ...rows].map((row) => row.map(escapeCsvField).join(','));
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadTermProgressCsv(filename: string, csvContent: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openPrintableTermReport(params: {
  schoolName: string;
  schoolLogoUrl?: string | null;
  className: string;
  teacherDisplayName: string;
  activeTerm: number;
  analytics: ClassroomAnalyticsBundle;
}): boolean {
  if (typeof window === 'undefined') return false;
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    return false;
  }

  const { schoolName, schoolLogoUrl, className, teacherDisplayName, activeTerm, analytics } = params;
  const safeSchool = escapeHtml(schoolName);
  const safeClass = escapeHtml(className);
  const safeTeacher = escapeHtml(teacherDisplayName);
  const validatedLogo = sanitizeSafeImageUrl(schoolLogoUrl);
  const safeLogo = validatedLogo ? escapeHtml(validatedLogo) : '';
  const generatedDate = escapeHtml(
    new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date()),
  );

  const studentRowsHtml =
    analytics.students.length > 0
      ? analytics.students
          .map(
            (st) => `
          <tr>
            <td class="bold">${escapeHtml(st.displayName)}</td>
            <td class="num">${escapeHtml(st.levelsCompleted)}</td>
            <td class="num">${escapeHtml(st.totalStars)} ★</td>
            <td class="num">${escapeHtml(st.gamesPlayed)}</td>
            <td class="num">${escapeHtml(st.avgAccuracyPct)}%</td>
            <td class="num">${escapeHtml(st.bestScore)}%</td>
            <td class="num">${escapeHtml(st.storiesCompleted)}</td>
            <td>${escapeHtml(st.favoriteGame)}</td>
            <td>${escapeHtml(st.souvenirLabels.length > 0 ? st.souvenirLabels.join(', ') : '—')}</td>
            <td>${escapeHtml(st.lastActiveLabel)}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="10" class="empty">No students linked to this class yet.</td></tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Term ${escapeHtml(activeTerm)} Progress Report — ${safeSchool} (${safeClass})</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4 landscape; margin: 14mm; }
    body {
      margin: 0;
      padding: 20px;
      font-family: ui-rounded, 'Nunito', system-ui, -apple-system, sans-serif;
      color: #0B2545;
      background: #FFFFFF;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 3px solid #0B4F9C;
      padding-bottom: 14px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 52px;
      height: 52px;
      object-fit: contain;
      border: 2px solid #BFD8F6;
      border-radius: 12px;
      padding: 4px;
      background: #FFFFFF;
    }
    .eyebrow {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #0B4F9C;
    }
    h1 {
      margin: 2px 0 0;
      font-size: 21px;
      font-weight: 900;
    }
    .meta {
      text-align: right;
      font-size: 12px;
      font-weight: 700;
      color: #334E6E;
    }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin: 18px 0;
    }
    .kpi {
      border: 2px solid #BFD8F6;
      border-radius: 14px;
      padding: 12px 14px;
      background: #EDF5FF;
    }
    .kpi-label {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      color: #334E6E;
    }
    .kpi-val {
      margin-top: 4px;
      font-size: 22px;
      font-weight: 900;
      color: #0B2545;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 12px;
    }
    th, td {
      border: 1.5px solid #BFD8F6;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #0B2545;
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    tr:nth-child(even) td {
      background: #F8FBFF;
    }
    td.bold { font-weight: 900; }
    td.num { font-variant-numeric: tabular-nums; text-align: right; font-weight: 800; }
    td.empty { text-align: center; padding: 20px; color: #334E6E; font-weight: 700; }
    .footer {
      margin-top: 16px;
      font-size: 11px;
      font-weight: 700;
      color: #334E6E;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      ${safeLogo ? `<img src="${safeLogo}" alt="${safeSchool} logo" class="logo" />` : ''}
      <div>
        <div class="eyebrow">Mythiko Chorio × ${safeSchool} • Αναφορά Προόδου Τριμήνου</div>
        <h1>Term ${escapeHtml(activeTerm)} Progress Report — ${safeClass}</h1>
      </div>
    </div>
    <div class="meta">
      <div><strong>Teacher:</strong> ${safeTeacher}</div>
      <div><strong>Generated:</strong> ${generatedDate}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">Avg Game Accuracy</div>
      <div class="kpi-val">${escapeHtml(analytics.avgAccuracyPct)}%</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Odyssey Levels Done</div>
      <div class="kpi-val">${escapeHtml(analytics.totalLevelsCompleted)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Mini-Games Played</div>
      <div class="kpi-val">${escapeHtml(analytics.totalGamesPlayed)}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Aesop Fables Finished</div>
      <div class="kpi-val">${escapeHtml(analytics.totalStoriesCompleted)}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Student</th>
        <th>Levels</th>
        <th>Stars</th>
        <th>Games</th>
        <th>Avg Acc</th>
        <th>Best</th>
        <th>Stories</th>
        <th>Favorite Game</th>
        <th>Souvenirs</th>
        <th>Last Active</th>
      </tr>
    </thead>
    <tbody>
      ${studentRowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <span>Mythiko Chorio (Μυθικό Χωριό) × ${safeSchool}</span>
    <span>Source: ${analytics.source === 'cloud' ? 'Synced Classroom Progress' : 'Local Classroom Progress'}</span>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 180);
    });
  </script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  return true;
}
