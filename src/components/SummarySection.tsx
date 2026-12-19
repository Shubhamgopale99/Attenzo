import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Share2,
} from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceStatus,
  PeriodSummary,
  SummaryPeriod,
} from '../types/attendance';
import {
  ATTENDANCE_STATUSES,
  formatDateKey,
  formatTotalWorkingHours,
  formatWorkingDuration,
  getMonthName,
  getRecordOvertimeMinutes,
  getRecordWorkingMinutes,
  parseDateKey,
  STATUS_META,
} from '../utils/attendanceUtils';

interface SummarySectionProps {
  summary: PeriodSummary;
  periodRecords: AttendanceRecord[];
  period: SummaryPeriod;
  onChangePeriod: (p: SummaryPeriod) => void;
  onStepPeriod: (delta: -1 | 1) => void;
  onDrillToMonth: (year: number, month: number) => void;
  onEditDate: (dateKey: string) => void;
  onOpenShare: (period: SummaryPeriod) => void;
}

export function SummarySection({
  summary,
  periodRecords,
  period,
  onChangePeriod,
  onStepPeriod,
  onDrillToMonth,
  onEditDate,
  onOpenShare,
}: SummarySectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'All'>('All');

  const filteredDailyRecords = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return periodRecords.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!query) return true;
      const { dayName } = parseDateKey(r.date);
      return (
        r.date.toLowerCase().includes(query) ||
        dayName.toLowerCase().includes(query) ||
        r.status.toLowerCase().includes(query) ||
        r.note.toLowerCase().includes(query)
      );
    });
  }, [periodRecords, searchTerm, statusFilter]);

  const barSegments = useMemo(() => {
    const total = summary.totalRecords;
    if (total === 0) return [];
    const items: { status: AttendanceStatus; count: number; pct: number }[] = [
      { status: 'Present', count: summary.present, pct: (summary.present / total) * 100 },
      { status: 'WFH', count: summary.wfh, pct: (summary.wfh / total) * 100 },
      { status: 'Half Day', count: summary.halfDay, pct: (summary.halfDay / total) * 100 },
      { status: 'On Leave', count: summary.onLeave, pct: (summary.onLeave / total) * 100 },
      { status: 'Absent', count: summary.absent, pct: (summary.absent / total) * 100 },
      { status: 'Holiday', count: summary.holiday, pct: (summary.holiday / total) * 100 },
    ];
    return items.filter((item) => item.count > 0);
  }, [summary]);

  const maxMonthlyTotal = useMemo(() => {
    const maxVal = Math.max(
      ...summary.monthlyRows.map(
        (r) => r.present + r.wfh + r.halfDay + r.onLeave + r.absent,
      ),
      1,
    );
    return maxVal;
  }, [summary.monthlyRows]);

  return (
    <section
      aria-label="Attendance summaries and logs"
      data-buddy-card="Attendance Summary"
      className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl overflow-hidden transition-colors"
    >
      <div className="px-6 py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div
            role="tablist"
            aria-label="Summary timeframe"
            className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0F172A] rounded-xl"
          >
            {(['monthly', 'quarterly', 'yearly'] as SummaryPeriod[]).map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => onChangePeriod(p)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#1E293B] text-[#111827] dark:text-[#F8FAFC] shadow-xs'
                      : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center border border-[#E2E8F0] dark:border-[#334155] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => onStepPeriod(-1)}
                aria-label={`Previous ${period}`}
                className="p-2 text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStepPeriod(1)}
                aria-label={`Next ${period}`}
                className="p-2 text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors border-l border-[#E2E8F0] dark:border-[#334155]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap">
              {summary.label}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEditDate(formatDateKey(new Date()))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#374151] dark:text-[#CBD5E1] bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
          <button
            type="button"
            onClick={() => onOpenShare(period)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#172554]/60 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/60 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            Export & Share
          </button>
        </div>
      </div>

      {/* Distribution bar */}
      <div className="px-6 py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#374151] dark:text-[#CBD5E1]">
            Status Distribution · {summary.totalRecords} logged days · Total Worked{' '}
            <strong className="font-mono text-[#111827] dark:text-[#F8FAFC] tabular-nums">
              {formatTotalWorkingHours(
                summary.totalWorkingMinutes + summary.totalOvertimeMinutes,
              )}
            </strong>
            {summary.totalOvertimeMinutes > 0 && (
              <span className="font-mono text-[#B45309] dark:text-[#FBBF24] ml-1.5 tabular-nums">
                ({formatTotalWorkingHours(summary.totalOvertimeMinutes)} OT)
              </span>
            )}
          </span>
          <span className="text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
            Avg In {summary.avgLoginTime} · Out {summary.avgLogoutTime}
          </span>
        </div>

        {barSegments.length > 0 ? (
          <div className="h-2.5 w-full bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full overflow-hidden flex">
            {barSegments.map((seg) => (
              <div
                key={seg.status}
                title={`${seg.status}: ${seg.count} days (${Math.round(seg.pct)}%)`}
                style={{ width: `${seg.pct}%` }}
                className={`${STATUS_META[seg.status].barClass} transition-all`}
              />
            ))}
          </div>
        ) : (
          <div className="h-2.5 w-full bg-[#F1F5F9] dark:bg-[#1E293B] rounded-full" />
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#4B5563] dark:text-[#94A3B8]">
          {ATTENDANCE_STATUSES.map((st) => {
            const count =
              st === 'Present'
                ? summary.present
                : st === 'WFH'
                  ? summary.wfh
                  : st === 'Half Day'
                    ? summary.halfDay
                    : st === 'On Leave'
                      ? summary.onLeave
                      : st === 'Absent'
                        ? summary.absent
                        : summary.holiday;
            return (
              <span key={st} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-xs ${STATUS_META[st].barClass}`}
                />
                <span>
                  {st}: <strong className="font-medium text-[#111827] dark:text-[#F8FAFC]">{count}</strong>
                </span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Period Detail Content */}
      {period === 'monthly' ? (
        <div>
          <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/60 dark:bg-[#0F172A]/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by date, day, or note..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto">
              {(['All', ...ATTENDANCE_STATUSES] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatusFilter(opt)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === opt
                      ? 'bg-[#111827] dark:bg-[#1A73E8] text-white'
                      : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-white dark:hover:bg-[#1E293B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {filteredDailyRecords.length === 0 ? (
            <div className="px-6 py-14 text-center space-y-3">
              <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                No attendance logs found for {getMonthName(summary.month)} {summary.year}
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
                Your daily first laptop login and switch-off logout are captured automatically, or you can manually record any day.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onEditDate(
                      `${summary.year}-${String(summary.month).padStart(2, '0')}-01`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Log First Entry
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] bg-[#F8FAFC]/40 dark:bg-[#0F172A]/40">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Login</th>
                    <th className="py-3 px-4">Logout</th>
                    <th className="py-3 px-4">Shift Hrs</th>
                    <th className="py-3 px-4">Overtime</th>
                    <th className="py-3 px-4">Total Hrs</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Note</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                  {filteredDailyRecords.map((rec) => {
                    const { dayName } = parseDateKey(rec.date);
                    const meta = STATUS_META[rec.status];
                    const worked = getRecordWorkingMinutes(rec);
                    const overtime = getRecordOvertimeMinutes(rec);
                    return (
                      <tr
                        key={rec.date}
                        className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50 transition-colors h-11"
                      >
                        <td className="py-2.5 px-6 font-mono text-xs text-[#111827] dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                          {rec.date}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#4B5563] dark:text-[#94A3B8] whitespace-nowrap">
                          {dayName}
                        </td>
                        <td className={`py-2.5 px-4 text-xs font-semibold whitespace-nowrap ${meta.textClass}`}>
                          {rec.status}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#111827] dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                          {rec.loginTime}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#111827] dark:text-[#F8FAFC] tabular-nums whitespace-nowrap">
                          {rec.logoutTime || '--:--'}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#4B5563] dark:text-[#CBD5E1] tabular-nums whitespace-nowrap">
                          {formatWorkingDuration(worked)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#B45309] dark:text-[#FBBF24] tabular-nums whitespace-nowrap">
                          {overtime > 0 ? `+${formatWorkingDuration(overtime)}` : '—'}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] tabular-nums whitespace-nowrap">
                          {formatWorkingDuration(worked + overtime)}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                          {rec.source === 'auto' ? 'Auto' : 'Manual'}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#4B5563] dark:text-[#94A3B8] max-w-xs truncate">
                          {rec.note || '—'}
                        </td>
                        <td className="py-2.5 px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEditDate(rec.date)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] hover:text-[#1557B0] px-2 py-1 rounded-md hover:bg-[#EFF6FF] dark:hover:bg-[#172554]/60 transition-colors"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {period === 'quarterly'
                  ? `Q${summary.quarter} ${summary.year} Monthly Volume`
                  : `${summary.year} Annual Attendance Volume`}
              </h3>
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Click a month below to inspect daily entries
              </span>
            </div>

            <div
              className={`grid gap-3 items-end h-44 pt-4 ${
                period === 'quarterly' ? 'grid-cols-3' : 'grid-cols-6 sm:grid-cols-12'
              }`}
            >
              {summary.monthlyRows.map((row) => {
                const total =
                  row.present + row.wfh + row.halfDay + row.onLeave + row.absent;
                const heightPct = total > 0 ? Math.max((total / maxMonthlyTotal) * 100, 8) : 0;

                return (
                  <button
                    key={row.month}
                    type="button"
                    onClick={() => onDrillToMonth(row.year, row.month)}
                    className="group flex flex-col items-center h-full justify-end gap-2 focus-visible:outline-none"
                  >
                    <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums group-hover:text-[#1A73E8] dark:group-hover:text-[#60A5FA]">
                      {row.trackedDays > 0 ? `${row.attendanceRate}%` : '—'}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end bg-[#F8FAFC] dark:bg-[#0F172A] rounded-t-lg overflow-hidden border border-[#E2E8F0] dark:border-[#1E293B] group-hover:border-[#1A73E8]/50 transition-colors">
                      {total > 0 && (
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full flex flex-col-reverse overflow-hidden"
                        >
                          {row.present > 0 && (
                            <div
                              style={{ height: `${(row.present / total) * 100}%` }}
                              className="w-full bg-[#16A34A]"
                            />
                          )}
                          {row.wfh > 0 && (
                            <div
                              style={{ height: `${(row.wfh / total) * 100}%` }}
                              className="w-full bg-[#1A73E8]"
                            />
                          )}
                          {row.halfDay > 0 && (
                            <div
                              style={{ height: `${(row.halfDay / total) * 100}%` }}
                              className="w-full bg-[#0D9488]"
                            />
                          )}
                          {row.onLeave > 0 && (
                            <div
                              style={{ height: `${(row.onLeave / total) * 100}%` }}
                              className="w-full bg-[#D97706]"
                            />
                          )}
                          {row.absent > 0 && (
                            <div
                              style={{ height: `${(row.absent / total) * 100}%` }}
                              className="w-full bg-[#DC2626]"
                            />
                          )}
                        </div>
                      )}
                    </div>
                    <span className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1] group-hover:text-[#1A73E8] dark:group-hover:text-[#60A5FA]">
                      {row.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] bg-[#F8FAFC]/40 dark:bg-[#0F172A]/40">
                  <th className="py-3 px-6">Month</th>
                  <th className="py-3 px-4 text-right">Present</th>
                  <th className="py-3 px-4 text-right">WFH</th>
                  <th className="py-3 px-4 text-right">Half Day</th>
                  <th className="py-3 px-4 text-right">On Leave</th>
                  <th className="py-3 px-4 text-right">Absent</th>
                  <th className="py-3 px-4 text-right">Shift Hrs</th>
                  <th className="py-3 px-4 text-right">Overtime</th>
                  <th className="py-3 px-6 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                {summary.monthlyRows.map((row) => (
                  <tr
                    key={row.month}
                    onClick={() => onDrillToMonth(row.year, row.month)}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/50 cursor-pointer transition-colors h-11"
                  >
                    <td className="py-2.5 px-6 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap">
                      {row.monthLabel}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                      {row.present}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#1A73E8] dark:text-[#60A5FA] tabular-nums">
                      {row.wfh}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                      {row.halfDay}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                      {row.onLeave}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                      {row.absent}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                      {formatTotalWorkingHours(row.totalWorkingMinutes)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-medium text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                      {row.totalOvertimeMinutes > 0
                        ? `+${formatTotalWorkingHours(row.totalOvertimeMinutes)}`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                      {row.trackedDays > 0 ? `${row.attendanceRate}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
