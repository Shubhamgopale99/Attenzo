import type { Timestamp } from 'firebase/firestore';

export type AttendanceStatus =
  | 'Present'
  | 'WFH'
  | 'Half Day'
  | 'On Leave'
  | 'Absent'
  | 'Holiday';

export type AttendanceSource = 'auto' | 'manual';

export type LogoutSource = 'auto' | 'manual' | 'pending';

export type SummaryPeriod = 'monthly' | 'quarterly' | 'yearly';

export type DefaultAutoStatus = 'Present' | 'WFH';

export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  uid: string;
  displayName: string;
  email: string;
  defaultStatus: DefaultAutoStatus;
  autoCaptureEnabled: boolean;
  autoLogoutEnabled: boolean;
  skipWeekends: boolean;
  workStartTarget: string;
  morningReminderTime: string;
  eveningReminderTime: string;
  notificationsEnabled: boolean;
  createdAt?: Timestamp | Date | unknown;
  updatedAt?: Timestamp | Date | unknown;
}

export interface AttendanceRecord {
  uid: string;
  date: string;
  year: number;
  month: number;
  quarter: number;
  status: AttendanceStatus;
  loginTime: string;
  logoutTime?: string;
  workingMinutes?: number;
  overtimeMinutes?: number;
  logoutSource?: LogoutSource;
  source: AttendanceSource;
  note: string;
  createdAt?: Timestamp | Date | unknown;
  updatedAt?: Timestamp | Date | unknown;
}

export interface MonthlyBreakdownRow {
  year: number;
  month: number;
  monthLabel: string;
  shortLabel: string;
  present: number;
  wfh: number;
  halfDay: number;
  onLeave: number;
  absent: number;
  holiday: number;
  trackedDays: number;
  effectiveDays: number;
  attendanceRate: number;
  avgLoginTime: string;
  avgLogoutTime: string;
  totalWorkingMinutes: number;
  avgWorkingMinutes: number;
  totalOvertimeMinutes: number;
  overtimeDays: number;
}

export interface PeriodSummary {
  period: SummaryPeriod;
  label: string;
  year: number;
  month: number;
  quarter: number;
  present: number;
  wfh: number;
  halfDay: number;
  onLeave: number;
  absent: number;
  holiday: number;
  totalRecords: number;
  trackedDays: number;
  effectiveDays: number;
  attendanceRate: number;
  avgLoginTime: string;
  avgLogoutTime: string;
  totalWorkingMinutes: number;
  avgWorkingMinutes: number;
  totalOvertimeMinutes: number;
  overtimeDays: number;
  autoCount: number;
  manualCount: number;
  monthlyRows: MonthlyBreakdownRow[];
}
