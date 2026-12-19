import { useEffect, useState } from 'react';
import { Check, Clock, Edit3, LogOut, PlusCircle } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus, UserSettings } from '../types/attendance';
import {
  formatDateKey,
  formatHumanDate,
  formatTimeHHMM,
  formatWorkingDuration,
  getPersonalizedWelcome,
  getRecordOvertimeMinutes,
  getRecordWorkingMinutes,
  OVERTIME_START_MINUTES,
  sanitizeOvertimeMinutes,
  splitShiftAndOvertimeMinutes,
  STATUS_META,
} from '../utils/attendanceUtils';

interface TodayCheckInBannerProps {
  todayRecord: AttendanceRecord | undefined;
  settings: UserSettings;
  autoCaptureNote: string | null;
  isUpdating: boolean;
  onQuickSetStatus: (status: AttendanceStatus) => void;
  onRecordLogoutNow: () => void;
  onSaveTodayOvertime: (overtimeMinutes: number) => Promise<void>;
  onOpenEditToday: () => void;
}

const QUICK_STATUSES: AttendanceStatus[] = [
  'Present',
  'WFH',
  'Half Day',
  'On Leave',
  'Absent',
];

const QUICK_OT_PRESETS = [
  { label: '+30m', minutes: 30 },
  { label: '+1h', minutes: 60 },
  { label: '+2h', minutes: 120 },
];

export function TodayCheckInBanner({
  todayRecord,
  settings,
  autoCaptureNote,
  isUpdating,
  onQuickSetStatus,
  onRecordLogoutNow,
  onSaveTodayOvertime,
  onOpenEditToday,
}: TodayCheckInBannerProps) {
  const [now, setNow] = useState(() => new Date());
  const [isOvertimeOpen, setIsOvertimeOpen] = useState(false);
  const [otHours, setOtHours] = useState(0);
  const [otMinutes, setOtMinutes] = useState(0);
  const [isSavingOt, setIsSavingOt] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const storedOvertimeMinutes = todayRecord
    ? getRecordOvertimeMinutes(todayRecord)
    : 0;

  useEffect(() => {
    setOtHours(Math.floor(storedOvertimeMinutes / 60));
    setOtMinutes(storedOvertimeMinutes % 60);
  }, [storedOvertimeMinutes, isOvertimeOpen]);

  const todayKey = formatDateKey(now);
  const currentHHMM = formatTimeHHMM(now);
  const activeMeta = todayRecord ? STATUS_META[todayRecord.status] : null;
  const welcome = getPersonalizedWelcome(settings.displayName, now);

  const isWorkStatus =
    todayRecord &&
    (todayRecord.status === 'Present' ||
      todayRecord.status === 'WFH' ||
      todayRecord.status === 'Half Day');

  const canLogOvertime =
    Boolean(todayRecord) &&
    todayRecord?.status !== 'On Leave' &&
    todayRecord?.status !== 'Absent';

  const hasLoggedOut =
    Boolean(todayRecord?.logoutTime) && todayRecord?.logoutTime !== '--:--';

  const savedOvertimeMinutes = todayRecord
    ? getRecordOvertimeMinutes(todayRecord)
    : 0;

  const liveSplit =
    todayRecord && isWorkStatus && todayRecord.loginTime !== '--:--'
      ? hasLoggedOut
        ? {
            shiftMinutes: getRecordWorkingMinutes(todayRecord),
            overtimeMinutes: splitShiftAndOvertimeMinutes(
              todayRecord.loginTime,
              todayRecord.logoutTime,
            ).overtimeMinutes,
          }
        : splitShiftAndOvertimeMinutes(todayRecord.loginTime, currentHHMM)
      : { shiftMinutes: 0, overtimeMinutes: 0 };

  const liveElapsedMinutes = liveSplit.shiftMinutes;
  const currentOvertimeMinutes = isWorkStatus
    ? Math.max(savedOvertimeMinutes, liveSplit.overtimeMinutes)
    : savedOvertimeMinutes;

  const nowMinsOfDay = now.getHours() * 60 + now.getMinutes();
  const isAutoOvertimeActive =
    Boolean(isWorkStatus) &&
    !hasLoggedOut &&
    todayRecord?.loginTime !== '--:--' &&
    nowMinsOfDay > OVERTIME_START_MINUTES;

  const draftOvertimeTotal = sanitizeOvertimeMinutes(otHours * 60 + otMinutes);

  function applyDraftOt(total: number) {
    const clamped = sanitizeOvertimeMinutes(total);
    setOtHours(Math.floor(clamped / 60));
    setOtMinutes(clamped % 60);
  }

  async function handleSaveOt() {
    setIsSavingOt(true);
    try {
      await onSaveTodayOvertime(draftOvertimeTotal);
      setIsOvertimeOpen(false);
    } finally {
      setIsSavingOt(false);
    }
  }

  return (
    <section
      aria-label="Welcome and today's login attendance"
      data-buddy-card="Today's Check-In"
      className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 sm:p-8 transition-colors"
    >
      {/* Personalized Welcome Message & Daily Quote */}
      <div className="pb-6 mb-6 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span>{settings.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>{formatHumanDate(todayKey)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Target {settings.workStartTarget}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
            {welcome.greeting}
          </h1>
        </div>

        <figure className="lg:max-w-lg lg:text-right">
          <blockquote className="text-sm italic text-[#374151] dark:text-[#CBD5E1] leading-relaxed">
            “{welcome.quote.text}”
          </blockquote>
          <figcaption className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            — {welcome.quote.author}
          </figcaption>
        </figure>
      </div>

      {/* Today's Attendance & Real-time Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-4">
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
              {todayRecord
                ? `Today: ${todayRecord.status}`
                : 'Today: Pending Check-In'}
            </h2>
            <span className="font-mono text-lg sm:text-xl font-medium text-[#1A73E8] dark:text-[#60A5FA] tabular-nums">
              {todayRecord ? `In ${todayRecord.loginTime}` : currentHHMM}
            </span>
            {todayRecord && hasLoggedOut && (
              <span className="font-mono text-lg sm:text-xl font-medium text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                Out {todayRecord.logoutTime}
              </span>
            )}
            {currentOvertimeMinutes > 0 && (
              <span className="font-mono text-base sm:text-lg font-medium text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                OT +{formatWorkingDuration(currentOvertimeMinutes)}
              </span>
            )}
          </div>

          <p className="text-sm text-[#4B5563] dark:text-[#94A3B8]">
            {todayRecord ? (
              <>
                {todayRecord.source === 'auto'
                  ? 'Auto-recorded on first daily session'
                  : 'Manually updated'}
                {isWorkStatus && liveElapsedMinutes > 0
                  ? ` · ${hasLoggedOut ? 'Shift worked' : 'Active elapsed'}: ${formatWorkingDuration(liveElapsedMinutes)}`
                  : ''}
                {currentOvertimeMinutes > 0
                  ? ` · ${isAutoOvertimeActive ? 'Auto OT (after 6:00 PM)' : 'Overtime'}: ${formatWorkingDuration(currentOvertimeMinutes)}`
                  : ''}
                {todayRecord.note ? ` · ${todayRecord.note}` : ''}
              </>
            ) : (
              autoCaptureNote ||
              'Automatic capture is paused or skipped for today. Select a status to record today manually.'
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Quick status selector for today"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0F172A] rounded-xl border border-transparent dark:border-[#1E293B]"
          >
            {QUICK_STATUSES.map((status) => {
              const isSelected = todayRecord?.status === status;
              const meta = STATUS_META[status];
              return (
                <button
                  key={status}
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onQuickSetStatus(status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] ${
                    isSelected
                      ? `bg-white dark:bg-[#1E293B] ${meta.textClass} shadow-xs border border-[#E2E8F0] dark:border-[#334155]`
                      : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>

          {isWorkStatus && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={onRecordLogoutNow}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              {hasLoggedOut ? 'Update Logout Now' : 'Record Logout Now'}
            </button>
          )}

          <button
            type="button"
            disabled={isUpdating}
            onClick={() => {
              if (canLogOvertime) {
                setIsOvertimeOpen((prev) => !prev);
              } else {
                onOpenEditToday();
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#451A03]/45 border border-[#FDE68A] dark:border-[#92400E] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/50 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            {currentOvertimeMinutes > 0
              ? `OT: ${formatWorkingDuration(currentOvertimeMinutes)}`
              : 'Add Overtime'}
          </button>

          <button
            type="button"
            onClick={onOpenEditToday}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-[#111827] dark:text-[#F1F5F9] bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {todayRecord ? (
              <>
                <Edit3 className="w-3.5 h-3.5 text-[#4B5563] dark:text-[#94A3B8]" />
                Edit Times & Note
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-[#1A73E8] dark:text-[#60A5FA]" />
                Log Today
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline Quick Overtime Drawer */}
      {isOvertimeOpen && canLogOvertime && (
        <div className="mt-5 pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Log Overtime Working Hours for Today
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Work after 6:00 PM (18:00) is calculated as overtime automatically while your device is active. Add extra manual hours here if needed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              {QUICK_OT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyDraftOt(draftOvertimeTotal + preset.minutes)}
                  className="px-2.5 py-1.5 text-xs font-mono font-medium text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#451A03]/45 border border-[#FDE68A] dark:border-[#92400E] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <input
                  type="number"
                  min={0}
                  max={24}
                  aria-label="Today overtime hours"
                  value={otHours}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                    if (v === 24) setOtMinutes(0);
                    setOtHours(v);
                  }}
                  className="w-16 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
                <span>hrs</span>
              </label>

              <label className="inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <input
                  type="number"
                  min={0}
                  max={59}
                  step={5}
                  disabled={otHours >= 24}
                  aria-label="Today overtime minutes"
                  value={otMinutes}
                  onChange={(e) =>
                    setOtMinutes(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                  }
                  className="w-16 px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
                <span>mins</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              {draftOvertimeTotal > 0 && (
                <button
                  type="button"
                  onClick={() => applyDraftOt(0)}
                  className="px-2.5 py-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOvertimeOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingOt}
                onClick={() => void handleSaveOt()}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                {isSavingOt ? 'Saving...' : 'Save Overtime'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeMeta && (
        <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Status: <strong className={`font-medium ${activeMeta.textClass}`}>{activeMeta.label}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Login: <strong className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC] tabular-nums">{todayRecord?.loginTime}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Logout:{' '}
              <strong className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                {hasLoggedOut ? todayRecord?.logoutTime : 'Active (auto on switch-off)'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Total Today:{' '}
              <strong className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                {liveElapsedMinutes + currentOvertimeMinutes > 0
                  ? formatWorkingDuration(liveElapsedMinutes + currentOvertimeMinutes)
                  : '—'}
              </strong>
              {currentOvertimeMinutes > 0 && (
                <span className="ml-1 font-mono text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                  (incl. {formatWorkingDuration(currentOvertimeMinutes)} OT)
                </span>
              )}
            </span>
          </div>
          <span>
            Auto-logout {settings.autoLogoutEnabled ? 'active on switch-off' : 'paused'}
          </span>
        </div>
      )}
    </section>
  );
}
