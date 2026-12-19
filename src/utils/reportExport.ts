import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AttendanceRecord,
  PeriodSummary,
  UserSettings,
} from '../types/attendance';
import {
  formatDateKey,
  formatTotalWorkingHours,
  formatWorkingDuration,
  getRecordOvertimeMinutes,
  getRecordWorkingMinutes,
  parseDateKey,
} from './attendanceUtils';

function buildExportFileBase(summary: PeriodSummary): string {
  if (summary.period === 'monthly') {
    return `Attenzo-${summary.year}-${String(summary.month).padStart(2, '0')}`;
  }
  if (summary.period === 'quarterly') {
    return `Attenzo-${summary.year}-Q${summary.quarter}`;
  }
  return `Attenzo-${summary.year}-Annual`;
}

export async function exportExcelReport(
  summary: PeriodSummary,
  records: AttendanceRecord[],
  settings: UserSettings | null,
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Attenzo';
  workbook.created = new Date();

  const memberName = settings?.displayName || 'Workspace Member';
  const memberEmail = settings?.email || '';
  const combinedMinutes = summary.totalWorkingMinutes + summary.totalOvertimeMinutes;

  // Sheet 1: Executive Summary
  const summarySheet = workbook.addWorksheet('Executive Summary', {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { width: 28 },
    { width: 18 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];

  // Title Banner
  summarySheet.mergeCells('A1:I1');
  const titleCell = summarySheet.getCell('A1');
  titleCell.value = `Attenzo — ${summary.label}`;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1A73E8' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(1).height = 34;

  summarySheet.mergeCells('A2:I2');
  const subCell = summarySheet.getCell('A2');
  subCell.value = `Member: ${memberName}${memberEmail ? ` (${memberEmail})` : ''}   |   Generated: ${formatDateKey(new Date())}`;
  subCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
  subCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF8FAFC' },
  };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  summarySheet.getRow(2).height = 22;

  // KPI Overview Block
  summarySheet.addRow([]);
  const kpiHeader = summarySheet.addRow(['Key Performance Metric', 'Value', 'Notes']);
  kpiHeader.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF1E293B' } };
  kpiHeader.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    cell.border = { bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } } };
  });

  const kpiRows = [
    [
      summary.period === 'monthly' ? 'Monthly Attendance Rate' : 'Attendance Rate (Monthly Avg)',
      `${summary.attendanceRate}%`,
      `${summary.effectiveDays} of ${summary.trackedDays} tracked working days`,
    ],
    [
      'Total Working Hours (Incl. OT)',
      formatTotalWorkingHours(combinedMinutes),
      `Shift ${formatTotalWorkingHours(summary.totalWorkingMinutes)} + Overtime ${formatTotalWorkingHours(summary.totalOvertimeMinutes)} (Avg ${formatWorkingDuration(summary.avgWorkingMinutes)}/day)`,
    ],
    [
      'Overtime Working Hours',
      formatTotalWorkingHours(summary.totalOvertimeMinutes),
      `Logged across ${summary.overtimeDays} day(s)`,
    ],
    ['Average Login / Logout', `${summary.avgLoginTime} — ${summary.avgLogoutTime}`, 'Across Present, WFH & Half-Day logs'],
    ['Present (In Office)', summary.present, 'Days'],
    ['Work From Home (WFH)', summary.wfh, 'Days'],
    ['Half Day', summary.halfDay, 'Days'],
    ['On Leave', summary.onLeave, 'Days'],
    ['Absent', summary.absent, 'Days'],
    ['Holiday', summary.holiday, 'Non-working public/company holidays'],
  ];

  for (const r of kpiRows) {
    const row = summarySheet.addRow(r);
    row.height = 20;
    row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
    row.getCell(2).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    row.getCell(3).font = { name: 'Calibri', size: 10, color: { argb: 'FF64748B' } };
    row.eachCell((cell) => {
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } } };
    });
  }

  // Monthly Comparative Table
  summarySheet.addRow([]);
  const monthlyTitle = summarySheet.addRow(['Monthly Breakdown']);
  monthlyTitle.getCell(1).font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };

  const mHeader = summarySheet.addRow([
    'Month',
    'Present',
    'WFH',
    'Half Day',
    'On Leave',
    'Absent',
    'Shift Hrs',
    'Overtime Hrs',
    'Attendance %',
  ]);
  mHeader.height = 24;
  mHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  mHeader.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  summary.monthlyRows.forEach((m, idx) => {
    const row = summarySheet.addRow([
      m.monthLabel,
      m.present,
      m.wfh,
      m.halfDay,
      m.onLeave,
      m.absent,
      formatTotalWorkingHours(m.totalWorkingMinutes),
      m.totalOvertimeMinutes > 0 ? formatTotalWorkingHours(m.totalOvertimeMinutes) : '0h 00m',
      m.trackedDays > 0 ? `${m.attendanceRate}%` : '—',
    ]);
    row.height = 21;
    const bg = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    row.eachCell((cell, colNumber) => {
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colNumber === 8 && m.totalOvertimeMinutes > 0,
        color: { argb: colNumber === 8 && m.totalOvertimeMinutes > 0 ? 'FFB45309' : 'FF1E293B' },
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 ? 'left' : 'center',
        indent: colNumber === 1 ? 1 : 0,
      };
    });
  });

  // Sheet 2: Daily Attendance Log
  const logSheet = workbook.addWorksheet('Daily Attendance Log', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });
  logSheet.columns = [
    { width: 13 },
    { width: 8 },
    { width: 13 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 34 },
  ];

  logSheet.mergeCells('A1:J1');
  const logBanner = logSheet.getCell('A1');
  logBanner.value = `Attenzo Daily Attendance & Working Hours — ${summary.label}`;
  logBanner.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  logBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A73E8' } };
  logBanner.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  logSheet.getRow(1).height = 30;

  logSheet.mergeCells('A2:J2');
  const logMeta = logSheet.getCell('A2');
  logMeta.value = `${memberName}${memberEmail ? ` · ${memberEmail}` : ''} · Total Working Hours: ${formatTotalWorkingHours(combinedMinutes)} (Shift ${formatTotalWorkingHours(summary.totalWorkingMinutes)} + Overtime ${formatTotalWorkingHours(summary.totalOvertimeMinutes)})`;
  logMeta.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
  logMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  logMeta.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  logSheet.getRow(2).height = 20;

  const logHeader = logSheet.addRow([
    'Date',
    'Day',
    'Status',
    'Login Time',
    'Logout Time',
    'Shift Hours',
    'Overtime',
    'Total Hours',
    'Capture Source',
    'Note',
  ]);
  logHeader.height = 24;
  logHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const statusArgb: Record<string, string> = {
    Present: 'FF15803D',
    WFH: 'FF1A73E8',
    'Half Day': 'FF0F766E',
    'On Leave': 'FFB45309',
    Absent: 'FFB91C1C',
    Holiday: 'FF64748B',
  };

  sorted.forEach((rec, idx) => {
    const { dayName } = parseDateKey(rec.date);
    const shiftMins = getRecordWorkingMinutes(rec);
    const otMins = getRecordOvertimeMinutes(rec);
    const totalDayMins = shiftMins + otMins;
    const row = logSheet.addRow([
      rec.date,
      dayName,
      rec.status,
      rec.loginTime,
      rec.logoutTime || '--:--',
      formatWorkingDuration(shiftMins),
      otMins > 0 ? formatWorkingDuration(otMins) : '—',
      formatWorkingDuration(totalDayMins),
      rec.source === 'auto' ? 'Auto' : 'Manual',
      rec.note || '',
    ]);
    row.height = 20;
    const bg = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    row.eachCell((cell, colNumber) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFE2E8F0' } } };
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colNumber === 3 || (colNumber === 7 && otMins > 0),
        color: {
          argb:
            colNumber === 3
              ? statusArgb[rec.status] || 'FF1E293B'
              : colNumber === 7 && otMins > 0
                ? 'FFB45309'
                : 'FF1E293B',
        },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 10 ? 'left' : 'center',
      };
    });
  });

  const totalRow = logSheet.addRow([
    'TOTAL',
    `${sorted.length} days`,
    '',
    '',
    '',
    formatTotalWorkingHours(summary.totalWorkingMinutes),
    formatTotalWorkingHours(summary.totalOvertimeMinutes),
    formatTotalWorkingHours(combinedMinutes),
    '',
    `Attendance Rate: ${summary.attendanceRate}%`,
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF1A73E8' } },
      bottom: { style: 'thin', color: { argb: 'FF1A73E8' } },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${buildExportFileBase(summary)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportPdfReport(
  summary: PeriodSummary,
  records: AttendanceRecord[],
  settings: UserSettings | null,
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const memberName = settings?.displayName || 'Workspace Member';
  const memberEmail = settings?.email || '';
  const combinedMinutes = summary.totalWorkingMinutes + summary.totalOvertimeMinutes;

  // Google 4-color precision top strip
  const segW = pageWidth / 4;
  doc.setFillColor(26, 115, 232); // #1A73E8
  doc.rect(0, 0, segW, 2.2, 'F');
  doc.setFillColor(52, 168, 83); // #34A853
  doc.rect(segW, 0, segW, 2.2, 'F');
  doc.setFillColor(251, 188, 5); // #FBBC05
  doc.rect(segW * 2, 0, segW, 2.2, 'F');
  doc.setFillColor(234, 67, 53); // #EA4335
  doc.rect(segW * 3, 0, segW, 2.2, 'F');

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(17, 24, 39);
  doc.text('Attenzo', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('SMART ATTENDANCE · WORKING HOURS & OVERTIME REPORT', 14, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(26, 115, 232);
  doc.text(summary.label, pageWidth - 14, 15, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${memberName}${memberEmail ? ` · ${memberEmail}` : ''}`,
    pageWidth - 14,
    20,
    { align: 'right' },
  );

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 24, pageWidth - 14, 24);

  // Executive KPI Strip (4 boxes)
  const boxY = 28;
  const boxW = (pageWidth - 28 - 9) / 4;
  const boxH = 21;
  const kpis = [
    {
      label: 'ATTENDANCE RATE',
      value: summary.trackedDays > 0 ? `${summary.attendanceRate}%` : '—',
      sub: `${summary.effectiveDays}/${summary.trackedDays} days`,
    },
    {
      label: 'TOTAL WORKING HRS',
      value: formatTotalWorkingHours(combinedMinutes),
      sub: `Shift ${formatTotalWorkingHours(summary.totalWorkingMinutes)} + OT ${formatTotalWorkingHours(summary.totalOvertimeMinutes)}`,
    },
    {
      label: 'OVERTIME HOURS',
      value: formatTotalWorkingHours(summary.totalOvertimeMinutes),
      sub: `${summary.overtimeDays} OT day(s) · Avg ${formatWorkingDuration(summary.avgWorkingMinutes)}/d`,
    },
    {
      label: 'PRESENT / WFH',
      value: `${summary.present} / ${summary.wfh}`,
      sub: `${summary.halfDay} Half · ${summary.onLeave} Leave · ${summary.absent} Abs`,
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, boxY, boxW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x + 3, boxY + 5.5);

    doc.setFontSize(11);
    doc.setTextColor(17, 24, 39);
    doc.text(kpi.value, x + 3, boxY + 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(kpi.sub, x + 3, boxY + 17.5);
  });

  let nextY = boxY + boxH + 7;

  // Monthly Comparative Breakdown (for Quarterly & Yearly)
  if (summary.period !== 'monthly') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(17, 24, 39);
    doc.text('Monthly Performance Breakdown', 14, nextY);
    nextY += 3;

    autoTable(doc, {
      startY: nextY,
      head: [[
        'Month',
        'Present',
        'WFH',
        'Half',
        'Leave',
        'Absent',
        'Shift Hrs',
        'Overtime',
        'Rate',
      ]],
      body: summary.monthlyRows.map((row) => [
        row.monthLabel,
        String(row.present),
        String(row.wfh),
        String(row.halfDay),
        String(row.onLeave),
        String(row.absent),
        formatTotalWorkingHours(row.totalWorkingMinutes),
        row.totalOvertimeMinutes > 0
          ? formatTotalWorkingHours(row.totalOvertimeMinutes)
          : '—',
        row.trackedDays > 0 ? `${row.attendanceRate}%` : '—',
      ]),
      styles: { fontSize: 8.2, cellPadding: 2.3, textColor: [30, 41, 59] },
      headStyles: { fillColor: [26, 115, 232], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 14, right: 14 },
    });

    const lastAutoTable = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable;
    nextY = (lastAutoTable?.finalY ?? nextY + 20) + 8;
  }

  // Daily Attendance Log Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('Daily Attendance, Working Hours & Overtime Ledger', 14, nextY);

  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const statusRgb: Record<string, [number, number, number]> = {
    Present: [21, 128, 61],
    WFH: [26, 115, 232],
    'Half Day': [15, 118, 110],
    'On Leave': [180, 83, 9],
    Absent: [185, 28, 28],
    Holiday: [100, 116, 139],
  };

  autoTable(doc, {
    startY: nextY + 3,
    head: [['Date', 'Day', 'Status', 'In', 'Out', 'Shift', 'OT', 'Total', 'Source', 'Note']],
    body:
      sorted.length > 0
        ? sorted.map((r) => {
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
              r.source === 'auto' ? 'Auto' : 'Manual',
              r.note || '—',
            ];
          })
        : [['—', '—', 'No entries in this period', '—', '—', '—', '—', '—', '—', '—']],
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 21 },
      1: { cellWidth: 10 },
      2: { cellWidth: 17, fontStyle: 'bold' },
      3: { cellWidth: 12 },
      4: { cellWidth: 12 },
      5: { cellWidth: 14 },
      6: { cellWidth: 14 },
      7: { cellWidth: 14 },
      8: { cellWidth: 14 },
      9: { cellWidth: 'auto' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 2) {
        const val = String(data.cell.raw);
        if (statusRgb[val]) {
          data.cell.styles.textColor = statusRgb[val];
        }
      }
      if (data.section === 'body' && data.column.index === 6) {
        const val = String(data.cell.raw);
        if (val !== '—') {
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 16 },
  });

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Attenzo Smart Attendance · ${summary.label}`,
      14,
      pageH - 8,
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageH - 8, {
      align: 'right',
    });
  }

  doc.save(`${buildExportFileBase(summary)}.pdf`);
}
