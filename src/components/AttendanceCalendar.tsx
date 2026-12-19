import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { AttendanceRecord } from '../types/attendance';
import {
  formatDateKey,
  formatWorkingDuration,
  getMonthCalendarCells,
  getMonthName,
  getRecordOvertimeMinutes,
  getRecordWorkingMinutes,
  STATUS_META,
} from '../utils/attendanceUtils';

interface AttendanceCalendarProps {
  year: number;
  month: number;
  recordsByDate: Map<string, AttendanceRecord>;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AttendanceCalendar({
  year,
  month,
  recordsByDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  onSelectDate,
}: AttendanceCalendarProps) {
  const cells = getMonthCalendarCells(year, month);
  const todayKey = formatDateKey(new Date());

  return (
    <section
      aria-label="Monthly attendance calendar"
      data-buddy-card="Monthly Calendar"
      className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl overflow-hidden transition-colors"
    >
      <div className="px-6 py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
            {getMonthName(month)} {year}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Click any date to record or override status, login/logout times, and notes
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onJumpToday}
            className="px-3 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Today
          </button>
          <div className="flex items-center border border-[#E2E8F0] dark:border-[#334155] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={onPrevMonth}
              aria-label="Previous month"
              className="p-2 text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              aria-label="Next month"
              className="p-2 text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] transition-colors border-l border-[#E2E8F0] dark:border-[#334155]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#172554]/60 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Date
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className={`py-2 px-1.5 sm:py-2.5 sm:px-3 text-[11px] sm:text-xs text-center sm:text-left ${
              day === 'Sun'
                ? 'font-semibold text-[#DC2626] dark:text-[#F87171]'
                : 'font-medium text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            <span className="sm:hidden">{day.slice(0, 2)}</span>
            <span className="hidden sm:inline">{day}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
        {cells.map((cell) => {
          const record = recordsByDate.get(cell.dateKey);
          const meta = record ? STATUS_META[record.status] : null;
          const workedMins = record ? getRecordWorkingMinutes(record) : 0;
          const overtimeMins = record ? getRecordOvertimeMinutes(record) : 0;

          const cellBgClass = cell.isSunday
            ? cell.inCurrentMonth
              ? 'bg-[#FEF2F2]/65 dark:bg-[#450A0A]/25 hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40'
              : 'bg-[#FEF2F2]/30 dark:bg-[#450A0A]/15 text-[#DC2626]/50 dark:text-[#F87171]/50 hover:bg-[#FEF2F2]/50 dark:hover:bg-[#450A0A]/25'
            : cell.inCurrentMonth
              ? 'bg-white dark:bg-[#111827] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60'
              : 'bg-[#F8FAFC]/60 dark:bg-[#0B1120]/70 text-[#94A3B8] dark:text-[#475569] hover:bg-[#F1F5F9]/70 dark:hover:bg-[#1E293B]/40';

          const dayNumberClass = cell.isToday
            ? 'font-semibold text-[#1A73E8] dark:text-[#60A5FA]'
            : cell.isSunday
              ? cell.inCurrentMonth
                ? 'font-semibold text-[#DC2626] dark:text-[#F87171]'
                : 'font-medium text-[#DC2626]/55 dark:text-[#F87171]/55'
              : cell.inCurrentMonth
                ? 'font-medium text-[#111827] dark:text-[#F1F5F9]'
                : 'text-[#94A3B8] dark:text-[#475569]';

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey)}
              className={`min-h-[68px] sm:min-h-[112px] p-1.5 sm:p-3 text-left flex flex-col justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1A73E8] ${cellBgClass} ${
                cell.isToday ? 'ring-1 ring-inset ring-[#1A73E8]/60 bg-[#EFF6FF]/25 dark:bg-[#172554]/30' : ''
              }`}
            >
              <div className="flex items-center justify-between w-full gap-1">
                <span className={`text-[11px] sm:text-xs font-mono tabular-nums ${dayNumberClass}`}>
                  {cell.day}
                </span>
                {record && (
                  <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums hidden sm:inline">
                    {record.loginTime}
                  </span>
                )}
              </div>

              {record && meta ? (
                <div className="mt-1 sm:mt-2 space-y-0.5 min-w-0 w-full">
                  <div
                    className={`text-[10px] sm:text-xs font-semibold truncate ${meta.textClass}`}
                  >
                    {meta.shortLabel}
                  </div>
                  <div className="hidden sm:block text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] truncate tabular-nums">
                    {workedMins > 0
                      ? formatWorkingDuration(workedMins)
                      : record.source === 'auto'
                        ? 'Auto'
                        : 'Manual'}
                  </div>
                  {overtimeMins > 0 && (
                    <div className="hidden sm:block text-[11px] font-mono font-medium text-[#B45309] dark:text-[#FBBF24] truncate tabular-nums">
                      +{formatWorkingDuration(overtimeMins)} OT
                    </div>
                  )}
                </div>
              ) : cell.isSunday ? (
                <div
                  className={`mt-1 sm:mt-2 text-[10px] sm:text-xs font-semibold truncate ${
                    cell.inCurrentMonth
                      ? 'text-[#DC2626] dark:text-[#F87171]'
                      : 'text-[#DC2626]/55 dark:text-[#F87171]/55'
                  }`}
                >
                  <span className="sm:hidden">Off</span>
                  <span className="hidden sm:inline">Weekly Off</span>
                </div>
              ) : (
                <div className="mt-1 sm:mt-2 text-[10px] sm:text-[11px] text-[#94A3B8] dark:text-[#475569] truncate">
                  {cell.isWeekend ? (
                    <>
                      <span className="sm:hidden">Wk</span>
                      <span className="hidden sm:inline">Weekend</span>
                    </>
                  ) : cell.inCurrentMonth ? (
                    '—'
                  ) : (
                    ''
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
