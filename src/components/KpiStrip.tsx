import type { PeriodSummary } from '../types/attendance';
import {
  formatTotalWorkingHours,
  formatWorkingDuration,
  getMonthWeekdayCount,
} from '../utils/attendanceUtils';

interface KpiStripProps {
  summary: PeriodSummary;
  monthlySummary?: PeriodSummary;
}

export function KpiStrip({ summary, monthlySummary }: KpiStripProps) {
  const leaveAndAbsent = summary.onLeave + summary.absent;
  const monthMetrics = monthlySummary ?? summary;
  const weekdaysInMonth = getMonthWeekdayCount(
    monthMetrics.year,
    monthMetrics.month,
  );

  return (
    <section
      aria-label="Period metrics"
      data-buddy-card="Attendance KPIs"
      className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] dark:divide-[#1E293B] transition-colors"
    >
      <div className="p-6">
        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          Monthly Attendance Rate · {monthMetrics.label}
        </p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC] font-mono tabular-nums">
          {monthMetrics.trackedDays > 0 ? `${monthMetrics.attendanceRate}%` : '—'}
        </p>
        <p className="mt-1.5 text-xs text-[#4B5563] dark:text-[#94A3B8] tabular-nums">
          {monthMetrics.effectiveDays} of {monthMetrics.trackedDays} logged · {weekdaysInMonth} weekdays in month
        </p>
      </div>

      <div className="p-6">
        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          Total Working Hours · {summary.label}
        </p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-[#1A73E8] dark:text-[#60A5FA] font-mono tabular-nums">
          {formatTotalWorkingHours(
            summary.totalWorkingMinutes + summary.totalOvertimeMinutes,
          )}
        </p>
        <p className="mt-1.5 text-xs text-[#4B5563] dark:text-[#94A3B8] tabular-nums">
          {summary.totalOvertimeMinutes > 0
            ? `Shift ${formatTotalWorkingHours(summary.totalWorkingMinutes)} + OT ${formatTotalWorkingHours(summary.totalOvertimeMinutes)} · Avg ${formatWorkingDuration(summary.avgWorkingMinutes)}/d`
            : `Avg ${formatWorkingDuration(summary.avgWorkingMinutes)}/day · ${summary.avgLoginTime}–${summary.avgLogoutTime}`}
        </p>
      </div>

      <div className="p-6">
        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          Present & WFH Split
        </p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-[#15803D] dark:text-[#4ADE80] font-mono tabular-nums">
          {summary.present + summary.wfh}
          <span className="text-base font-normal text-[#64748B] dark:text-[#94A3B8] ml-1.5">days</span>
        </p>
        <p className="mt-1.5 text-xs text-[#4B5563] dark:text-[#94A3B8] tabular-nums">
          {summary.present} Present · {summary.wfh} WFH · {summary.halfDay} Half Day
        </p>
      </div>

      <div className="p-6">
        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          Leave & Absent
        </p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC] font-mono tabular-nums">
          {leaveAndAbsent}
          <span className="text-base font-normal text-[#64748B] dark:text-[#94A3B8] ml-1.5">days</span>
        </p>
        <p className="mt-1.5 text-xs text-[#4B5563] dark:text-[#94A3B8] tabular-nums">
          {summary.onLeave} On Leave · {summary.absent} Absent · {summary.holiday} Holiday
        </p>
      </div>
    </section>
  );
}
