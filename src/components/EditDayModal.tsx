import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import type { AttendanceRecord, AttendanceStatus } from '../types/attendance';
import {
  ATTENDANCE_STATUSES,
  formatHumanDate,
  formatTimeHHMM,
  formatWorkingDuration,
  getRecordOvertimeMinutes,
  sanitizeOvertimeMinutes,
  splitShiftAndOvertimeMinutes,
  STATUS_META,
} from '../utils/attendanceUtils';

interface EditDayModalProps {
  dateKey: string | null;
  existingRecord: AttendanceRecord | undefined;
  onClose: () => void;
  onSave: (payload: {
    dateKey: string;
    status: AttendanceStatus;
    loginTime: string;
    logoutTime: string;
    overtimeMinutes: number;
    note: string;
    isExisting: boolean;
  }) => Promise<void>;
  onDelete: (dateKey: string) => Promise<void>;
}

const OT_PRESETS = [
  { label: '+30m', minutes: 30 },
  { label: '+1h', minutes: 60 },
  { label: '+2h', minutes: 120 },
  { label: '+3h', minutes: 180 },
];

export function EditDayModal({
  dateKey,
  existingRecord,
  onClose,
  onSave,
  onDelete,
}: EditDayModalProps) {
  const [status, setStatus] = useState<AttendanceStatus>('Present');
  const [loginTime, setLoginTime] = useState('09:00');
  const [logoutTime, setLogoutTime] = useState('');
  const [overtimeHours, setOvertimeHours] = useState(0);
  const [overtimeMins, setOvertimeMins] = useState(0);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!dateKey) return;
    setFormError(null);
    if (existingRecord) {
      setStatus(existingRecord.status);
      setLoginTime(
        existingRecord.loginTime === '--:--'
          ? '09:00'
          : existingRecord.loginTime,
      );
      setLogoutTime(
        existingRecord.logoutTime && existingRecord.logoutTime !== '--:--'
          ? existingRecord.logoutTime
          : '',
      );
      const existingOt = getRecordOvertimeMinutes(existingRecord);
      setOvertimeHours(Math.floor(existingOt / 60));
      setOvertimeMins(existingOt % 60);
      setNote(existingRecord.note);
    } else {
      setStatus('Present');
      setLoginTime(formatTimeHHMM(new Date()));
      setLogoutTime('');
      setOvertimeHours(0);
      setOvertimeMins(0);
      setNote('');
    }
  }, [dateKey, existingRecord]);

  if (!dateKey) return null;

  const timeNotApplicable =
    status === 'On Leave' || status === 'Absent' || status === 'Holiday';
  const overtimeBlocked = status === 'On Leave' || status === 'Absent';

  const isWorkDay =
    status === 'Present' || status === 'WFH' || status === 'Half Day';
  const previewSplit = isWorkDay
    ? splitShiftAndOvertimeMinutes(loginTime, logoutTime || '--:--')
    : { shiftMinutes: 0, overtimeMinutes: 0 };

  const previewShiftMinutes = previewSplit.shiftMinutes;

  const previewOvertimeMinutes = overtimeBlocked
    ? 0
    : Math.max(
        sanitizeOvertimeMinutes(overtimeHours * 60 + overtimeMins),
        previewSplit.overtimeMinutes,
      );

  const previewTotalMinutes = previewShiftMinutes + previewOvertimeMinutes;

  function applyOvertimeTotal(totalMins: number) {
    const clamped = sanitizeOvertimeMinutes(totalMins);
    setOvertimeHours(Math.floor(clamped / 60));
    setOvertimeMins(clamped % 60);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!dateKey) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      await onSave({
        dateKey,
        status,
        loginTime: timeNotApplicable ? '--:--' : loginTime,
        logoutTime: timeNotApplicable ? '--:--' : logoutTime || '--:--',
        overtimeMinutes: previewOvertimeMinutes,
        note,
        isExisting: Boolean(existingRecord),
      });
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save attendance entry.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove() {
    if (!dateKey || !existingRecord) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      await onDelete(dateKey);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to delete entry.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-day-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px]"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
              {dateKey}
            </p>
            <h2
              id="edit-day-title"
              className="text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]"
            >
              {formatHumanDate(dateKey)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {existingRecord && (
            <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Current record:{' '}
              <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                {existingRecord.status}
              </span>{' '}
              · {existingRecord.source === 'auto' ? 'Auto-captured' : 'Manual'}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-2">
              Attendance Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ATTENDANCE_STATUSES.map((option) => {
                const meta = STATUS_META[option];
                const selected = status === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatus(option)}
                    className={`px-3 py-2.5 text-left rounded-xl border text-xs font-medium transition-colors ${
                      selected
                        ? `${meta.surfaceClass} ${meta.borderClass} ${meta.textClass}`
                        : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B] text-[#374151] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    <div className="font-semibold">{meta.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5 truncate">
                      {meta.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="login-time-input"
                className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                First Login Time
              </label>
              <input
                id="login-time-input"
                type="time"
                value={loginTime}
                disabled={timeNotApplicable}
                onChange={(e) => setLoginTime(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] disabled:bg-[#F8FAFC] dark:disabled:bg-[#1E293B] disabled:text-[#94A3B8]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="logout-time-input"
                  className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                >
                  Logout Time
                </label>
                {!timeNotApplicable && (
                  <button
                    type="button"
                    onClick={() => setLogoutTime(formatTimeHHMM(new Date()))}
                    className="text-[11px] font-medium text-[#1A73E8] dark:text-[#60A5FA] hover:underline"
                  >
                    Set Now
                  </button>
                )}
              </div>
              <input
                id="logout-time-input"
                type="time"
                value={logoutTime}
                disabled={timeNotApplicable}
                onChange={(e) => setLogoutTime(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] disabled:bg-[#F8FAFC] dark:disabled:bg-[#1E293B] disabled:text-[#94A3B8]"
              />
            </div>
          </div>

          {/* Overtime Working Hours */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1]">
                Overtime Working Hours (auto after 6:00 PM)
              </label>
              {!overtimeBlocked && (
                <div className="flex items-center gap-1.5">
                  {OT_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        applyOvertimeTotal(previewOvertimeMinutes + preset.minutes)
                      }
                      className="px-2 py-1 text-[11px] font-mono font-medium text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#451A03]/45 border border-[#FDE68A] dark:border-[#92400E] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/50 rounded-md transition-colors whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                  {previewOvertimeMinutes > 0 && (
                    <button
                      type="button"
                      onClick={() => applyOvertimeTotal(0)}
                      className="px-2 py-1 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="overtime-hours-input"
                  className="block text-[11px] text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Overtime Hours (0–24)
                </label>
                <input
                  id="overtime-hours-input"
                  type="number"
                  min={0}
                  max={24}
                  step={1}
                  disabled={overtimeBlocked}
                  value={overtimeBlocked ? 0 : overtimeHours}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(24, Number(e.target.value) || 0));
                    if (val === 24) setOvertimeMins(0);
                    setOvertimeHours(val);
                  }}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] disabled:bg-[#F8FAFC] dark:disabled:bg-[#1E293B] disabled:text-[#94A3B8]"
                />
              </div>

              <div>
                <label
                  htmlFor="overtime-minutes-input"
                  className="block text-[11px] text-[#64748B] dark:text-[#94A3B8] mb-1"
                >
                  Overtime Minutes (0–59)
                </label>
                <input
                  id="overtime-minutes-input"
                  type="number"
                  min={0}
                  max={59}
                  step={5}
                  disabled={overtimeBlocked || overtimeHours >= 24}
                  value={overtimeBlocked ? 0 : overtimeMins}
                  onChange={(e) =>
                    setOvertimeMins(
                      Math.max(0, Math.min(59, Number(e.target.value) || 0)),
                    )
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] disabled:bg-[#F8FAFC] dark:disabled:bg-[#1E293B] disabled:text-[#94A3B8]"
                />
              </div>
            </div>
          </div>

          <div className="px-3.5 py-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                Shift Working Hours
              </span>
              <span className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                {timeNotApplicable
                  ? 'Not applicable'
                  : previewShiftMinutes > 0
                    ? formatWorkingDuration(previewShiftMinutes)
                    : 'Pending logout'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                Overtime Hours
              </span>
              <span className="font-mono font-medium text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                {previewOvertimeMinutes > 0
                  ? `+${formatWorkingDuration(previewOvertimeMinutes)}`
                  : '0h 00m'}
              </span>
            </div>
            <div className="pt-1.5 border-t border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
              <span className="font-medium text-[#111827] dark:text-[#F8FAFC]">
                Total Day Working Hours
              </span>
              <span className="font-mono font-semibold text-[#1A73E8] dark:text-[#60A5FA] tabular-nums">
                {previewTotalMinutes > 0
                  ? formatWorkingDuration(previewTotalMinutes)
                  : overtimeBlocked
                    ? '0h 00m'
                    : 'Pending'}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="day-note-input"
                className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
              >
                Note (optional)
              </label>
              <span className="text-[11px] text-[#94A3B8] font-mono tabular-nums">
                {note.length}/240
              </span>
            </div>
            <textarea
              id="day-note-input"
              rows={2}
              maxLength={240}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Release deployment overtime, client meeting, medical leave..."
              className="w-full px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] resize-none"
            />
          </div>

          {formError && (
            <p className="text-xs text-[#DC2626] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#450A0A]/50 border border-[#FECACA] dark:border-[#991B1B] rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            {existingRecord ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/50 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Entry
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] dark:text-[#CBD5E1] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                {isSubmitting ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
