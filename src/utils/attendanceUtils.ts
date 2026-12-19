import type {
  AttendanceRecord,
  AttendanceStatus,
  MonthlyBreakdownRow,
  PeriodSummary,
  SummaryPeriod,
  UserSettings,
} from '../types/attendance';

export const ATTENZO_LIGHT_LOGO_URL =
  '/assets/aistudio/Light_Mode_a61b56a5.png';

export const ATTENZO_DARK_LOGO_URL =
  '/assets/aistudio/Dark_Mode_c99e98f4.png';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Present',
  'WFH',
  'Half Day',
  'On Leave',
  'Absent',
  'Holiday',
];

export interface StatusMeta {
  label: AttendanceStatus;
  shortLabel: string;
  description: string;
  color: string;
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  barClass: string;
}

export const STATUS_META: Record<AttendanceStatus, StatusMeta> = {
  Present: {
    label: 'Present',
    shortLabel: 'Present',
    description: 'In-office attendance',
    color: '#16A34A',
    textClass: 'text-[#15803D] dark:text-[#4ADE80]',
    surfaceClass: 'bg-[#F0FDF4] dark:bg-[#052E16]/40',
    borderClass: 'border-[#BBF7D0] dark:border-[#166534]',
    barClass: 'bg-[#16A34A]',
  },
  WFH: {
    label: 'WFH',
    shortLabel: 'WFH',
    description: 'Work from home',
    color: '#1A73E8',
    textClass: 'text-[#1A73E8] dark:text-[#60A5FA]',
    surfaceClass: 'bg-[#EFF6FF] dark:bg-[#172554]/50',
    borderClass: 'border-[#BFDBFE] dark:border-[#1E40AF]',
    barClass: 'bg-[#1A73E8]',
  },
  'Half Day': {
    label: 'Half Day',
    shortLabel: 'Half Day',
    description: 'Partial workday logged',
    color: '#0D9488',
    textClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    surfaceClass: 'bg-[#F0FDFA] dark:bg-[#042F2E]/50',
    borderClass: 'border-[#99F6E4] dark:border-[#115E59]',
    barClass: 'bg-[#0D9488]',
  },
  'On Leave': {
    label: 'On Leave',
    shortLabel: 'Leave',
    description: 'Approved time off',
    color: '#D97706',
    textClass: 'text-[#B45309] dark:text-[#FBBF24]',
    surfaceClass: 'bg-[#FFFBEB] dark:bg-[#451A03]/45',
    borderClass: 'border-[#FDE68A] dark:border-[#92400E]',
    barClass: 'bg-[#D97706]',
  },
  Absent: {
    label: 'Absent',
    shortLabel: 'Absent',
    description: 'Unplanned absence',
    color: '#DC2626',
    textClass: 'text-[#B91C1C] dark:text-[#F87171]',
    surfaceClass: 'bg-[#FEF2F2] dark:bg-[#450A0A]/45',
    borderClass: 'border-[#FECACA] dark:border-[#991B1B]',
    barClass: 'bg-[#DC2626]',
  },
  Holiday: {
    label: 'Holiday',
    shortLabel: 'Holiday',
    description: 'Public or company holiday',
    color: '#64748B',
    textClass: 'text-[#475569] dark:text-[#94A3B8]',
    surfaceClass: 'bg-[#F8FAFC] dark:bg-[#1E293B]',
    borderClass: 'border-[#CBD5E1] dark:border-[#334155]',
    barClass: 'bg-[#94A3B8]',
  },
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatTimeHHMM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseTimeToMinutes(timeStr: string | undefined): number | null {
  if (!timeStr || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)) {
    return null;
  }
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export const OVERTIME_START_MINUTES = 18 * 60; // 18:00 (6:00 PM)

export function computeWorkingMinutes(
  loginTime: string | undefined,
  logoutTime: string | undefined,
): number {
  const start = parseTimeToMinutes(loginTime);
  const end = parseTimeToMinutes(logoutTime);
  if (start === null || end === null) return 0;
  if (end <= start) return 0;
  return Math.min(1440, end - start);
}

/**
 * Splits a working span into regular shift minutes (up to 18:00 / 6:00 PM)
 * and automatic overtime minutes (after 18:00 / 6:00 PM) with zero double-counting.
 */
export function splitShiftAndOvertimeMinutes(
  loginTime: string | undefined,
  logoutTime: string | undefined,
  overtimeStartMinutes: number = OVERTIME_START_MINUTES,
): { shiftMinutes: number; overtimeMinutes: number } {
  const start = parseTimeToMinutes(loginTime);
  const end = parseTimeToMinutes(logoutTime);
  if (start === null || end === null || end <= start) {
    return { shiftMinutes: 0, overtimeMinutes: 0 };
  }
  const cappedEnd = Math.min(1440, end);
  const shiftEnd = Math.min(cappedEnd, overtimeStartMinutes);
  const shiftMinutes = Math.max(0, shiftEnd - start);
  const otStart = Math.max(start, overtimeStartMinutes);
  const overtimeMinutes = Math.max(0, cappedEnd - otStart);
  return { shiftMinutes, overtimeMinutes };
}

export function formatWorkingDuration(minutes: number | undefined): string {
  if (minutes === undefined || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${pad2(m)}m`;
}

export function formatTotalWorkingHours(minutes: number): string {
  if (!minutes || minutes <= 0) return '0h 00m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${pad2(m)}m`;
}

export function parseDateKey(dateKey: string): {
  year: number;
  month: number;
  quarter: number;
  day: number;
  dayOfWeek: number;
  dayName: string;
} {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const dt = new Date(year, month - 1, day);
  return {
    year,
    month,
    quarter: Math.ceil(month / 3),
    day,
    dayOfWeek: dt.getDay(),
    dayName: DAY_NAMES[dt.getDay()] ?? '',
  };
}

export function isWeekendDate(dateKey: string): boolean {
  const { dayOfWeek } = parseDateKey(dateKey);
  return dayOfWeek === 0 || dayOfWeek === 6;
}

export function formatHumanDate(dateKey: string): string {
  const { year, month, day, dayName } = parseDateKey(dateKey);
  return `${dayName}, ${SHORT_MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? '';
}

export function getShortMonthName(month: number): string {
  return SHORT_MONTH_NAMES[month - 1] ?? '';
}

export function getMonthsInQuarter(quarter: number): number[] {
  const start = (quarter - 1) * 3 + 1;
  return [start, start + 1, start + 2];
}

export function sanitizeNote(note: string): string {
  return note.trim().slice(0, 240);
}

export function sanitizeDisplayName(name: string): string {
  const cleaned = name.trim().slice(0, 100);
  return cleaned.length > 0 ? cleaned : 'Workspace Member';
}

export function isValidTimeString(time: string): boolean {
  return /^(--:--|([01]\d|2[0-3]):[0-5]\d)$/.test(time);
}

export function isValidTargetTimeString(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
  isSunday: boolean;
  isToday: boolean;
}

export function getMonthCalendarCells(year: number, month: number): CalendarCell[] {
  const todayKey = formatDateKey(new Date());
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: CalendarCell[] = [];

  const prevMonthDays = new Date(year, month - 1, 0).getDate();
  for (let i = startOffset - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    const prevDate = new Date(year, month - 2, dayNum);
    const dateKey = formatDateKey(prevDate);
    cells.push({
      dateKey,
      day: dayNum,
      inCurrentMonth: false,
      isWeekend: isWeekendDate(dateKey),
      isSunday: prevDate.getDay() === 0,
      isToday: dateKey === todayKey,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${year}-${pad2(month)}-${pad2(d)}`;
    const dt = new Date(year, month - 1, d);
    cells.push({
      dateKey,
      day: d,
      inCurrentMonth: true,
      isWeekend: isWeekendDate(dateKey),
      isSunday: dt.getDay() === 0,
      isToday: dateKey === todayKey,
    });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= remaining; d++) {
    const nextDate = new Date(year, month, d);
    const dateKey = formatDateKey(nextDate);
    cells.push({
      dateKey,
      day: d,
      inCurrentMonth: false,
      isWeekend: isWeekendDate(dateKey),
      isSunday: nextDate.getDay() === 0,
      isToday: dateKey === todayKey,
    });
  }

  return cells;
}

export function sanitizeOvertimeMinutes(minutes: number | undefined): number {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes)) return 0;
  return Math.max(0, Math.min(1440, Math.round(minutes)));
}

function isWorkAttendanceStatus(status: AttendanceStatus): boolean {
  return status === 'Present' || status === 'WFH' || status === 'Half Day';
}

export function getRecordWorkingMinutes(rec: AttendanceRecord): number {
  if (
    isWorkAttendanceStatus(rec.status) &&
    rec.loginTime &&
    rec.loginTime !== '--:--' &&
    rec.logoutTime &&
    rec.logoutTime !== '--:--'
  ) {
    return splitShiftAndOvertimeMinutes(rec.loginTime, rec.logoutTime).shiftMinutes;
  }
  if (typeof rec.workingMinutes === 'number' && rec.workingMinutes > 0) {
    return rec.workingMinutes;
  }
  return computeWorkingMinutes(rec.loginTime, rec.logoutTime);
}

export function getRecordOvertimeMinutes(rec: AttendanceRecord): number {
  const stored = sanitizeOvertimeMinutes(rec.overtimeMinutes);
  if (
    isWorkAttendanceStatus(rec.status) &&
    rec.loginTime &&
    rec.loginTime !== '--:--' &&
    rec.logoutTime &&
    rec.logoutTime !== '--:--'
  ) {
    const autoOt = splitShiftAndOvertimeMinutes(rec.loginTime, rec.logoutTime).overtimeMinutes;
    return Math.max(stored, autoOt);
  }
  return stored;
}

export function getRecordTotalMinutes(rec: AttendanceRecord): number {
  return getRecordWorkingMinutes(rec) + getRecordOvertimeMinutes(rec);
}

function computeAvgClockTime(
  records: AttendanceRecord[],
  field: 'loginTime' | 'logoutTime',
): string {
  const validMinutes: number[] = [];
  for (const r of records) {
    if (r.status === 'Present' || r.status === 'WFH' || r.status === 'Half Day') {
      const mins = parseTimeToMinutes(r[field]);
      if (mins !== null) {
        validMinutes.push(mins);
      }
    }
  }
  if (validMinutes.length === 0) return '--:--';
  const avg = Math.round(validMinutes.reduce((acc, v) => acc + v, 0) / validMinutes.length);
  return `${pad2(Math.floor(avg / 60))}:${pad2(avg % 60)}`;
}

function computeWorkingStats(records: AttendanceRecord[]): {
  totalWorkingMinutes: number;
  avgWorkingMinutes: number;
  totalOvertimeMinutes: number;
  overtimeDays: number;
} {
  let totalShift = 0;
  let totalOvertime = 0;
  let overtimeDays = 0;
  let daysWithHours = 0;
  for (const r of records) {
    const shiftMins = getRecordWorkingMinutes(r);
    const otMins = getRecordOvertimeMinutes(r);
    totalShift += shiftMins;
    if (otMins > 0) {
      totalOvertime += otMins;
      overtimeDays += 1;
    }
    if (shiftMins + otMins > 0) {
      daysWithHours += 1;
    }
  }
  const combinedTotal = totalShift + totalOvertime;
  return {
    totalWorkingMinutes: totalShift,
    avgWorkingMinutes: daysWithHours > 0 ? Math.round(combinedTotal / daysWithHours) : 0,
    totalOvertimeMinutes: totalOvertime,
    overtimeDays,
  };
}

export function getMonthWeekdayCount(year: number, month: number): number {
  const daysInMonth = new Date(year, month, 0).getDate();
  let weekdays = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dayOfWeek = new Date(year, month - 1, d).getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      weekdays++;
    }
  }
  return weekdays;
}

function buildMonthlyRow(
  year: number,
  month: number,
  records: AttendanceRecord[],
): MonthlyBreakdownRow {
  let present = 0;
  let wfh = 0;
  let halfDay = 0;
  let onLeave = 0;
  let absent = 0;
  let holiday = 0;

  for (const r of records) {
    if (r.status === 'Present') present++;
    else if (r.status === 'WFH') wfh++;
    else if (r.status === 'Half Day') halfDay++;
    else if (r.status === 'On Leave') onLeave++;
    else if (r.status === 'Absent') absent++;
    else if (r.status === 'Holiday') holiday++;
  }

  const trackedDays = present + wfh + halfDay + onLeave + absent;
  const effectiveDays = present + wfh + halfDay * 0.5;
  const attendanceRate =
    trackedDays > 0 ? Math.round((effectiveDays / trackedDays) * 1000) / 10 : 0;
  const workStats = computeWorkingStats(records);

  return {
    year,
    month,
    monthLabel: `${getMonthName(month)} ${year}`,
    shortLabel: getShortMonthName(month),
    present,
    wfh,
    halfDay,
    onLeave,
    absent,
    holiday,
    trackedDays,
    effectiveDays,
    attendanceRate,
    avgLoginTime: computeAvgClockTime(records, 'loginTime'),
    avgLogoutTime: computeAvgClockTime(records, 'logoutTime'),
    totalWorkingMinutes: workStats.totalWorkingMinutes,
    avgWorkingMinutes: workStats.avgWorkingMinutes,
    totalOvertimeMinutes: workStats.totalOvertimeMinutes,
    overtimeDays: workStats.overtimeDays,
  };
}

export function filterRecordsForPeriod(
  records: AttendanceRecord[],
  period: SummaryPeriod,
  year: number,
  month: number,
  quarter: number,
): AttendanceRecord[] {
  return records.filter((r) => {
    if (r.year !== year) return false;
    if (period === 'monthly') return r.month === month;
    if (period === 'quarterly') return r.quarter === quarter;
    return true;
  });
}

export function computePeriodSummary(
  allRecords: AttendanceRecord[],
  period: SummaryPeriod,
  year: number,
  month: number,
  quarter: number,
): PeriodSummary {
  const scoped = filterRecordsForPeriod(allRecords, period, year, month, quarter);

  let present = 0;
  let wfh = 0;
  let halfDay = 0;
  let onLeave = 0;
  let absent = 0;
  let holiday = 0;
  let autoCount = 0;
  let manualCount = 0;

  for (const r of scoped) {
    if (r.status === 'Present') present++;
    else if (r.status === 'WFH') wfh++;
    else if (r.status === 'Half Day') halfDay++;
    else if (r.status === 'On Leave') onLeave++;
    else if (r.status === 'Absent') absent++;
    else if (r.status === 'Holiday') holiday++;

    if (r.source === 'auto') autoCount++;
    else manualCount++;
  }

  const monthsToBuild =
    period === 'monthly'
      ? [month]
      : period === 'quarterly'
        ? getMonthsInQuarter(quarter)
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const monthlyRows = monthsToBuild.map((m) =>
    buildMonthlyRow(
      year,
      m,
      allRecords.filter((r) => r.year === year && r.month === m),
    ),
  );

  const trackedDays = present + wfh + halfDay + onLeave + absent;
  const effectiveDays = present + wfh + halfDay * 0.5;

  // Calculate Attendance Rate strictly on a monthly basis
  const activeMonths = monthlyRows.filter((m) => m.trackedDays > 0);
  const attendanceRate =
    period === 'monthly'
      ? monthlyRows[0]?.attendanceRate ?? 0
      : activeMonths.length > 0
        ? Math.round(
            (activeMonths.reduce((acc, m) => acc + m.attendanceRate, 0) /
              activeMonths.length) *
              10,
          ) / 10
        : 0;

  const workStats = computeWorkingStats(scoped);

  const label =
    period === 'monthly'
      ? `${getMonthName(month)} ${year}`
      : period === 'quarterly'
        ? `Q${quarter} ${year} (${getShortMonthName(monthsToBuild[0])}–${getShortMonthName(monthsToBuild[2])})`
        : `FY ${year} Annual Summary`;

  return {
    period,
    label,
    year,
    month,
    quarter,
    present,
    wfh,
    halfDay,
    onLeave,
    absent,
    holiday,
    totalRecords: scoped.length,
    trackedDays,
    effectiveDays,
    attendanceRate,
    avgLoginTime: computeAvgClockTime(scoped, 'loginTime'),
    avgLogoutTime: computeAvgClockTime(scoped, 'logoutTime'),
    totalWorkingMinutes: workStats.totalWorkingMinutes,
    avgWorkingMinutes: workStats.avgWorkingMinutes,
    totalOvertimeMinutes: workStats.totalOvertimeMinutes,
    overtimeDays: workStats.overtimeDays,
    autoCount,
    manualCount,
    monthlyRows,
  };
}

export function formatShareableReportText(
  summary: PeriodSummary,
  records: AttendanceRecord[],
  settings: UserSettings | null,
): string {
  const memberName = settings?.displayName || 'Workspace Member';
  const combinedMinutes = summary.totalWorkingMinutes + summary.totalOvertimeMinutes;
  const lines: string[] = [
    `ATTENZO SUMMARY — ${summary.label.toUpperCase()}`,
    `Member: ${memberName}${settings?.email ? ` (${settings.email})` : ''}`,
    `Generated: ${formatDateKey(new Date())}`,
    '',
    `Attendance Rate (${summary.period === 'monthly' ? 'Monthly' : 'Monthly Avg'}): ${summary.attendanceRate}% (${summary.effectiveDays} / ${summary.trackedDays} tracked days)`,
    `Total Working Hours: ${formatTotalWorkingHours(combinedMinutes)} (Shift ${formatTotalWorkingHours(summary.totalWorkingMinutes)} + Overtime ${formatTotalWorkingHours(summary.totalOvertimeMinutes)} · Avg ${formatWorkingDuration(summary.avgWorkingMinutes)}/day)`,
    `Overtime Logged: ${formatTotalWorkingHours(summary.totalOvertimeMinutes)} across ${summary.overtimeDays} day(s)`,
    `Average Login / Logout: ${summary.avgLoginTime} — ${summary.avgLogoutTime}`,
    '',
    'Status Breakdown:',
    `- Present (Office): ${summary.present} days`,
    `- Work From Home (WFH): ${summary.wfh} days`,
    `- Half Day: ${summary.halfDay} days`,
    `- On Leave: ${summary.onLeave} days`,
    `- Absent: ${summary.absent} days`,
    `- Holidays: ${summary.holiday} days`,
  ];

  if (summary.period !== 'monthly') {
    lines.push('', 'Monthly Breakdown:');
    for (const row of summary.monthlyRows) {
      lines.push(
        `- ${row.shortLabel}: ${row.attendanceRate}% | Shift ${formatTotalWorkingHours(row.totalWorkingMinutes)} | OT ${formatTotalWorkingHours(row.totalOvertimeMinutes)} | Present ${row.present}, WFH ${row.wfh}, Half ${row.halfDay}, Leave ${row.onLeave}, Absent ${row.absent}`,
      );
    }
  } else if (records.length > 0) {
    lines.push('', 'Daily Log:');
    const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
    for (const r of sorted) {
      const { dayName } = parseDateKey(r.date);
      const logout = r.logoutTime || '--:--';
      const shiftHrs = formatWorkingDuration(getRecordWorkingMinutes(r));
      const otMins = getRecordOvertimeMinutes(r);
      const otText = otMins > 0 ? ` · OT ${formatWorkingDuration(otMins)}` : '';
      const noteText = r.note ? ` — ${r.note}` : '';
      lines.push(
        `- ${r.date} (${dayName}): ${r.status} | In ${r.loginTime} · Out ${logout} · Shift ${shiftHrs}${otText}${noteText}`,
      );
    }
  }

  return lines.join('\n');
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvContent(records: AttendanceRecord[]): string {
  const header = [
    'Date',
    'Day',
    'Status',
    'Login Time',
    'Logout Time',
    'Shift Hours',
    'Overtime Hours',
    'Total Hours',
    'Capture Source',
    'Note',
  ];
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const rows = sorted.map((r) => {
    const { dayName } = parseDateKey(r.date);
    const shiftMins = getRecordWorkingMinutes(r);
    const otMins = getRecordOvertimeMinutes(r);
    return [
      r.date,
      dayName,
      r.status,
      r.loginTime,
      r.logoutTime || '--:--',
      formatWorkingDuration(shiftMins),
      otMins > 0 ? formatWorkingDuration(otMins) : '—',
      formatWorkingDuration(shiftMins + otMins),
      r.source === 'auto' ? 'Auto (First Boot)' : 'Manual',
      r.note,
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return [header.join(','), ...rows].join('\n');
}

export interface DailyQuote {
  text: string;
  author: string;
}

const DAILY_QUOTES: DailyQuote[] = [
  { text: 'Consistency is what transforms average into excellence.', author: 'Robin Sharma' },
  { text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
  { text: 'Small daily improvements over time lead to stunning results.', author: 'Robin Sharma' },
  { text: 'Either you run the day, or the day runs you.', author: 'Jim Rohn' },
  { text: 'Well begun is half done.', author: 'Aristotle' },
  { text: 'Clarity precedes mastery.', author: 'Robin Sharma' },
  { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
  { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
  { text: 'Simplicity is about subtracting the obvious and adding the meaningful.', author: 'John Maeda' },
  { text: 'Your future is created by what you do today, not tomorrow.', author: 'Robert Kiyosaki' },
  { text: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh' },
  { text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { text: 'Quality is not an act, it is a habit.', author: 'Aristotle' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Make each day your masterpiece.', author: 'John Wooden' },
  { text: 'Work smarter, stay steady, and let momentum compound.', author: 'James Clear' },
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
  { text: 'Calm focus outperforms frantic effort every time.', author: 'Cal Newport' },
];

export function getPersonalizedWelcome(
  displayName: string,
  now: Date = new Date(),
): {
  greeting: string;
  firstName: string;
  quote: DailyQuote;
} {
  const hour = now.getHours();
  const timeGreeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const trimmed = displayName.trim();
  const firstName = trimmed ? trimmed.split(/\s+/)[0] : 'there';

  const dateSeed = formatDateKey(now);
  const seedStr = `${dateSeed}:${trimmed.toLowerCase()}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const quote = DAILY_QUOTES[hash % DAILY_QUOTES.length];

  return {
    greeting: `${timeGreeting}, ${firstName}`,
    firstName,
    quote,
  };
}

