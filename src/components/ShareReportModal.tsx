import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileSpreadsheet,
  FileText,
  Mail,
  Share2,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  SummaryPeriod,
  UserSettings,
} from '../types/attendance';
import {
  ATTENZO_DARK_LOGO_URL,
  ATTENZO_LIGHT_LOGO_URL,
  computePeriodSummary,
  filterRecordsForPeriod,
  formatShareableReportText,
  formatTotalWorkingHours,
} from '../utils/attendanceUtils';
import { exportExcelReport, exportPdfReport } from '../utils/reportExport';

interface ShareReportModalProps {
  isOpen: boolean;
  initialPeriod: SummaryPeriod;
  year: number;
  month: number;
  quarter: number;
  allRecords: AttendanceRecord[];
  settings: UserSettings | null;
  onClose: () => void;
}

export function ShareReportModal({
  isOpen,
  initialPeriod,
  year,
  month,
  quarter,
  allRecords,
  settings,
  onClose,
}: ShareReportModalProps) {
  const [reportPeriod, setReportPeriod] = useState<SummaryPeriod>(initialPeriod);
  const [copied, setCopied] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const summary = useMemo(
    () => computePeriodSummary(allRecords, reportPeriod, year, month, quarter),
    [allRecords, reportPeriod, year, month, quarter],
  );

  const scopedRecords = useMemo(
    () => filterRecordsForPeriod(allRecords, reportPeriod, year, month, quarter),
    [allRecords, reportPeriod, year, month, quarter],
  );

  const reportText = useMemo(
    () => formatShareableReportText(summary, scopedRecords, settings),
    [summary, scopedRecords, settings],
  );

  if (!isOpen) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const area = document.createElement('textarea');
      area.value = reportText;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleExportExcel() {
    setIsExportingExcel(true);
    setExportStatus(null);
    try {
      await exportExcelReport(summary, scopedRecords, settings);
      setExportStatus('Excel (.xlsx) workbook downloaded');
      window.setTimeout(() => setExportStatus(null), 3000);
    } finally {
      setIsExportingExcel(false);
    }
  }

  function handleExportPdf() {
    exportPdfReport(summary, scopedRecords, settings);
    setExportStatus('PDF report downloaded');
    window.setTimeout(() => setExportStatus(null), 3000);
  }

  function handleEmailShare() {
    const subject = encodeURIComponent(
      `Attenzo Summary — ${summary.label} (${settings?.displayName || 'Member'})`,
    );
    const body = encodeURIComponent(reportText);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  async function handleNativeShare() {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `Attenzo Summary — ${summary.label}`,
        text: reportText,
      });
    } catch {
      // User canceled
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/50 backdrop-blur-[2px]"
    >
      <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="no-print px-6 py-5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-10 w-28 overflow-hidden rounded-lg flex items-center justify-center bg-white dark:bg-[#0D1524] border border-[#E2E8F0] dark:border-[#1E293B] shrink-0">
              <img
                src={ATTENZO_LIGHT_LOGO_URL}
                alt="Attenzo"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover block dark:hidden"
              />
              <img
                src={ATTENZO_DARK_LOGO_URL}
                alt="Attenzo"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover hidden dark:block"
              />
            </span>
            <div>
              <h2
                id="share-report-title"
                className="text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]"
              >
                Export & Share Report
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Download presentable Excel (.xlsx) or PDF reports, or share text summaries
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-2 text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="no-print px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC]/60 dark:bg-[#0F172A]/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/60 dark:bg-[#1E293B] rounded-xl">
            {(['monthly', 'quarterly', 'yearly'] as SummaryPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReportPeriod(p)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 ${
                  reportPeriod === p
                    ? 'bg-white dark:bg-[#0F172A] text-[#111827] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-[#111827] dark:text-[#F8FAFC]">
            {summary.label}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Executive Card Preview */}
          <div className="print-surface border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-5 bg-[#F8FAFC]/50 dark:bg-[#0F172A]/60 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#1E293B]">
              <div>
                <p className="text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA]">
                  Attenzo Executive Report
                </p>
                <h3 className="text-lg font-semibold text-[#111827] dark:text-[#F8FAFC] mt-0.5">
                  {summary.label}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {settings?.displayName} {settings?.email ? `· ${settings.email}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Working Hours</p>
                <p className="text-2xl font-semibold font-mono text-[#1A73E8] dark:text-[#60A5FA] tabular-nums">
                  {formatTotalWorkingHours(
                    summary.totalWorkingMinutes + summary.totalOvertimeMinutes,
                  )}
                </p>
                <p className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  Shift {formatTotalWorkingHours(summary.totalWorkingMinutes)} + OT {formatTotalWorkingHours(summary.totalOvertimeMinutes)} · {summary.attendanceRate}% {summary.period === 'monthly' ? 'monthly rate' : 'monthly avg rate'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Present (Office)</span>
                <p className="font-mono font-semibold text-[#15803D] dark:text-[#4ADE80] text-base tabular-nums mt-0.5">
                  {summary.present} d
                </p>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Work From Home</span>
                <p className="font-mono font-semibold text-[#1A73E8] dark:text-[#60A5FA] text-base tabular-nums mt-0.5">
                  {summary.wfh} d
                </p>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Overtime Hours</span>
                <p className="font-mono font-semibold text-[#B45309] dark:text-[#FBBF24] text-base tabular-nums mt-0.5">
                  {formatTotalWorkingHours(summary.totalOvertimeMinutes)}
                </p>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Half Day / Leave</span>
                <p className="font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF] text-base tabular-nums mt-0.5">
                  {summary.halfDay} / {summary.onLeave} d
                </p>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Absent</span>
                <p className="font-mono font-semibold text-[#B91C1C] dark:text-[#F87171] text-base tabular-nums mt-0.5">
                  {summary.absent} d
                </p>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Avg In / Out</span>
                <p className="font-mono font-semibold text-[#111827] dark:text-[#F8FAFC] text-base tabular-nums mt-0.5">
                  {summary.avgLoginTime}–{summary.avgLogoutTime}
                </p>
              </div>
            </div>
          </div>

          {exportStatus && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/50 border border-[#BBF7D0] dark:border-[#166534] text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
              {exportStatus}
            </div>
          )}

          {/* Copyable Plain-Text Preview */}
          <div className="no-print">
            <label
              htmlFor="share-text-preview"
              className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
            >
              Formatted Text Summary (for Slack, Teams, WhatsApp, or Email)
            </label>
            <textarea
              id="share-text-preview"
              readOnly
              rows={7}
              value={reportText}
              className="w-full p-3.5 text-xs font-mono text-[#1F2937] dark:text-[#E2E8F0] bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none resize-none"
            />
          </div>
        </div>

        <div className="no-print px-6 py-4 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExportingExcel}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {isExportingExcel ? 'Preparing Excel...' : 'Export Excel (.xlsx)'}
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              Export PDF
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5 text-[#4B5563] dark:text-[#94A3B8]" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>

            <button
              type="button"
              onClick={handleEmailShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5 text-[#4B5563] dark:text-[#94A3B8]" />
              Email
            </button>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F8FAFC] dark:hover:bg-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 text-[#4B5563] dark:text-[#94A3B8]" />
                Share
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
