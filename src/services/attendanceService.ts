import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AttendanceRecord,
  AttendanceStatus,
  DefaultAutoStatus,
  LogoutSource,
  UserSettings,
} from '../types/attendance';
import {
  formatDateKey,
  formatTimeHHMM,
  isValidTargetTimeString,
  isValidTimeString,
  isWeekendDate,
  parseDateKey,
  sanitizeDisplayName,
  sanitizeNote,
  sanitizeOvertimeMinutes,
  splitShiftAndOvertimeMinutes,
} from '../utils/attendanceUtils';

const LAST_SEEN_STORAGE_PREFIX = 'autoattend_last_seen_';
const FIRST_VISIT_STORAGE_PREFIX = 'attenzo_first_visit_';

export interface FirstVisitRecord {
  dateKey: string;
  timeHHMM: string;
  timestamp: number;
}

export function recordFirstVisitTimestamp(date: Date = new Date()): FirstVisitRecord {
  const dateKey = formatDateKey(date);
  const existing = readFirstVisitTimestamp(dateKey);
  if (existing) return existing;

  const entry: FirstVisitRecord = {
    dateKey,
    timeHHMM: formatTimeHHMM(date),
    timestamp: date.getTime(),
  };
  try {
    localStorage.setItem(`${FIRST_VISIT_STORAGE_PREFIX}${dateKey}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function readFirstVisitTimestamp(dateKey: string): FirstVisitRecord | null {
  try {
    const raw = localStorage.getItem(`${FIRST_VISIT_STORAGE_PREFIX}${dateKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirstVisitRecord>;
    if (
      typeof parsed.dateKey === 'string' &&
      typeof parsed.timeHHMM === 'string' &&
      typeof parsed.timestamp === 'number' &&
      parsed.dateKey === dateKey &&
      isValidTargetTimeString(parsed.timeHHMM)
    ) {
      return parsed as FirstVisitRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export interface LocalSessionHeartbeat {
  dateKey: string;
  timeHHMM: string;
  timestamp: number;
}

export function saveLocalSessionHeartbeat(
  uid: string,
  dateKey: string,
  timeHHMM: string,
): void {
  try {
    const payload: LocalSessionHeartbeat = {
      dateKey,
      timeHHMM,
      timestamp: Date.now(),
    };
    localStorage.setItem(`${LAST_SEEN_STORAGE_PREFIX}${uid}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function readLocalSessionHeartbeat(uid: string): LocalSessionHeartbeat | null {
  try {
    const raw = localStorage.getItem(`${LAST_SEEN_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSessionHeartbeat>;
    if (
      typeof parsed.dateKey === 'string' &&
      typeof parsed.timeHHMM === 'string' &&
      typeof parsed.timestamp === 'number'
    ) {
      return parsed as LocalSessionHeartbeat;
    }
    return null;
  } catch {
    return null;
  }
}

export async function ensureUserSettings(user: User): Promise<UserSettings> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const existing = snap.data() as Partial<UserSettings>;
    const needsMigration =
      existing.autoLogoutEnabled === undefined ||
      existing.morningReminderTime === undefined ||
      existing.eveningReminderTime === undefined ||
      existing.notificationsEnabled === undefined;

    const hydrated: UserSettings = {
      uid: user.uid,
      displayName: existing.displayName || sanitizeDisplayName(user.displayName || 'Workspace Member'),
      email: existing.email ?? (user.email || '').slice(0, 160),
      defaultStatus: existing.defaultStatus || 'Present',
      autoCaptureEnabled: existing.autoCaptureEnabled ?? true,
      autoLogoutEnabled: existing.autoLogoutEnabled ?? true,
      skipWeekends: existing.skipWeekends ?? true,
      workStartTarget: existing.workStartTarget || '09:30',
      morningReminderTime: existing.morningReminderTime || '10:00',
      eveningReminderTime: existing.eveningReminderTime || '18:00',
      notificationsEnabled: existing.notificationsEnabled ?? true,
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
    };

    if (needsMigration) {
      try {
        await updateDoc(userRef, {
          autoLogoutEnabled: hydrated.autoLogoutEnabled,
          morningReminderTime: hydrated.morningReminderTime,
          eveningReminderTime: hydrated.eveningReminderTime,
          notificationsEnabled: hydrated.notificationsEnabled,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    return hydrated;
  }

  const initialSettings: UserSettings = {
    uid: user.uid,
    displayName: sanitizeDisplayName(
      user.displayName || user.email?.split('@')[0] || 'Workspace Member',
    ),
    email: (user.email || '').slice(0, 160),
    defaultStatus: 'Present',
    autoCaptureEnabled: true,
    autoLogoutEnabled: true,
    skipWeekends: true,
    workStartTarget: '09:30',
    morningReminderTime: '10:00',
    eveningReminderTime: '18:00',
    notificationsEnabled: true,
  };

  try {
    await setDoc(userRef, {
      ...initialSettings,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return initialSettings;
}

export async function updateUserSettings(
  uid: string,
  updates: {
    displayName?: string;
    defaultStatus?: DefaultAutoStatus;
    autoCaptureEnabled?: boolean;
    autoLogoutEnabled?: boolean;
    skipWeekends?: boolean;
    workStartTarget?: string;
    morningReminderTime?: string;
    eveningReminderTime?: string;
    notificationsEnabled?: boolean;
  },
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = sanitizeDisplayName(updates.displayName);
  }
  if (updates.defaultStatus !== undefined) {
    payload.defaultStatus = updates.defaultStatus;
  }
  if (updates.autoCaptureEnabled !== undefined) {
    payload.autoCaptureEnabled = updates.autoCaptureEnabled;
  }
  if (updates.autoLogoutEnabled !== undefined) {
    payload.autoLogoutEnabled = updates.autoLogoutEnabled;
  }
  if (updates.skipWeekends !== undefined) {
    payload.skipWeekends = updates.skipWeekends;
  }
  if (updates.workStartTarget !== undefined) {
    payload.workStartTarget = isValidTargetTimeString(updates.workStartTarget)
      ? updates.workStartTarget
      : '09:30';
  }
  if (updates.morningReminderTime !== undefined) {
    payload.morningReminderTime = isValidTargetTimeString(updates.morningReminderTime)
      ? updates.morningReminderTime
      : '10:00';
  }
  if (updates.eveningReminderTime !== undefined) {
    payload.eveningReminderTime = isValidTargetTimeString(updates.eveningReminderTime)
      ? updates.eveningReminderTime
      : '18:00';
  }
  if (updates.notificationsEnabled !== undefined) {
    payload.notificationsEnabled = updates.notificationsEnabled;
  }

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type AutoCaptureResult =
  | { outcome: 'captured'; record: AttendanceRecord }
  | { outcome: 'already_recorded'; record: AttendanceRecord }
  | { outcome: 'disabled' }
  | { outcome: 'weekend_skipped' };

export async function autoCaptureTodayAttendance(
  uid: string,
  settings: UserSettings,
): Promise<AutoCaptureResult> {
  if (!settings.autoCaptureEnabled) {
    return { outcome: 'disabled' };
  }

  const now = new Date();
  const todayKey = formatDateKey(now);

  if (settings.skipWeekends && isWeekendDate(todayKey)) {
    return { outcome: 'weekend_skipped' };
  }

  const path = `users/${uid}/attendance/${todayKey}`;
  const recordRef = doc(db, 'users', uid, 'attendance', todayKey);

  let existingSnap;
  try {
    existingSnap = await getDoc(recordRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    return {
      outcome: 'already_recorded',
      record: existingSnap.data() as AttendanceRecord,
    };
  }

  const { year, month, quarter } = parseDateKey(todayKey);
  const firstVisit = readFirstVisitTimestamp(todayKey);
  const loginTime = firstVisit ? firstVisit.timeHHMM : formatTimeHHMM(now);
  const statusToRecord = settings.defaultStatus || 'Present';
  const newRecord: AttendanceRecord = {
    uid,
    date: todayKey,
    year,
    month,
    quarter,
    status: statusToRecord,
    loginTime,
    logoutTime: '--:--',
    workingMinutes: 0,
    overtimeMinutes: 0,
    logoutSource: 'pending',
    source: 'auto',
    note: firstVisit
      ? `Auto-recorded on first daily visit (${firstVisit.timeHHMM})`
      : 'Auto-recorded on first daily session',
  };

  try {
    await setDoc(recordRef, {
      ...newRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return { outcome: 'captured', record: newRecord };
}

export async function recordLogoutTime(
  uid: string,
  dateKey: string,
  loginTime: string,
  logoutTime: string,
  logoutSource: LogoutSource,
  existingOvertimeMinutes: number = 0,
): Promise<{ workingMinutes: number; overtimeMinutes: number }> {
  const path = `users/${uid}/attendance/${dateKey}`;
  const recordRef = doc(db, 'users', uid, 'attendance', dateKey);
  const normalizedOut = isValidTargetTimeString(logoutTime)
    ? logoutTime
    : formatTimeHHMM(new Date());
  const { shiftMinutes, overtimeMinutes: autoOvertime } =
    splitShiftAndOvertimeMinutes(loginTime, normalizedOut);
  const overtimeMinutes = Math.max(
    sanitizeOvertimeMinutes(existingOvertimeMinutes),
    autoOvertime,
  );

  try {
    await updateDoc(recordRef, {
      logoutTime: normalizedOut,
      workingMinutes: shiftMinutes,
      overtimeMinutes,
      logoutSource,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return { workingMinutes: shiftMinutes, overtimeMinutes };
}

export async function reconcileSwitchOffLogout(
  uid: string,
  records: AttendanceRecord[],
  autoLogoutEnabled: boolean,
): Promise<string | null> {
  if (!autoLogoutEnabled) return null;
  const heartbeat = readLocalSessionHeartbeat(uid);
  if (!heartbeat) return null;

  const todayKey = formatDateKey(new Date());
  // Reconcile if the last active session was on a prior calendar day OR >2 minutes ago before reopening
  const isPriorDay = heartbeat.dateKey < todayKey;
  const isPreviousSameDaySession =
    heartbeat.dateKey === todayKey && Date.now() - heartbeat.timestamp > 2 * 60 * 1000;

  if (!isPriorDay && !isPreviousSameDaySession) {
    return null;
  }

  const target = records.find((r) => r.date === heartbeat.dateKey);
  if (!target) return null;

  const isWorkDay =
    target.status === 'Present' ||
    target.status === 'WFH' ||
    target.status === 'Half Day';
  const needsLogout =
    !target.logoutTime ||
    target.logoutTime === '--:--' ||
    target.logoutSource === 'pending';

  if (!isWorkDay || !needsLogout || target.loginTime === '--:--') {
    return null;
  }

  await recordLogoutTime(
    uid,
    target.date,
    target.loginTime,
    heartbeat.timeHHMM,
    'auto',
    target.overtimeMinutes,
  );
  return `${target.date} at ${heartbeat.timeHHMM}`;
}

export async function updateRecordOvertime(
  uid: string,
  dateKey: string,
  overtimeMinutes: number,
): Promise<number> {
  const path = `users/${uid}/attendance/${dateKey}`;
  const recordRef = doc(db, 'users', uid, 'attendance', dateKey);
  const cleanOvertime = sanitizeOvertimeMinutes(overtimeMinutes);

  try {
    await updateDoc(recordRef, {
      overtimeMinutes: cleanOvertime,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return cleanOvertime;
}

export async function upsertAttendanceRecord(
  uid: string,
  params: {
    dateKey: string;
    status: AttendanceStatus;
    loginTime: string;
    logoutTime: string;
    overtimeMinutes?: number;
    note: string;
    isExisting: boolean;
  },
): Promise<void> {
  const { dateKey, status, note, isExisting } = params;
  const path = `users/${uid}/attendance/${dateKey}`;
  const recordRef = doc(db, 'users', uid, 'attendance', dateKey);

  const isNonWork =
    status === 'On Leave' || status === 'Absent' || status === 'Holiday';
  const overtimeBlocked = status === 'On Leave' || status === 'Absent';

  const normalizedLogin = isNonWork
    ? '--:--'
    : isValidTargetTimeString(params.loginTime)
      ? params.loginTime
      : formatTimeHHMM(new Date());

  const normalizedLogout = isNonWork
    ? '--:--'
    : isValidTimeString(params.logoutTime)
      ? params.logoutTime
      : '--:--';

  const isWorkDay =
    status === 'Present' || status === 'WFH' || status === 'Half Day';

  const split = isWorkDay
    ? splitShiftAndOvertimeMinutes(normalizedLogin, normalizedLogout)
    : { shiftMinutes: 0, overtimeMinutes: 0 };

  const workingMinutes = split.shiftMinutes;

  const cleanOvertime = overtimeBlocked
    ? 0
    : Math.max(
        sanitizeOvertimeMinutes(params.overtimeMinutes),
        split.overtimeMinutes,
      );

  const logoutSource: LogoutSource =
    normalizedLogout === '--:--' ? 'pending' : 'manual';

  const cleanNote = sanitizeNote(note);

  if (isExisting) {
    try {
      await updateDoc(recordRef, {
        status,
        loginTime: normalizedLogin,
        logoutTime: normalizedLogout,
        workingMinutes,
        overtimeMinutes: cleanOvertime,
        logoutSource,
        source: 'manual',
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const { year, month, quarter } = parseDateKey(dateKey);

  try {
    await setDoc(recordRef, {
      uid,
      date: dateKey,
      year,
      month,
      quarter,
      status,
      loginTime: normalizedLogin,
      logoutTime: normalizedLogout,
      workingMinutes,
      overtimeMinutes: cleanOvertime,
      logoutSource,
      source: 'manual',
      note: cleanNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAttendanceRecord(uid: string, dateKey: string): Promise<void> {
  const path = `users/${uid}/attendance/${dateKey}`;
  const recordRef = doc(db, 'users', uid, 'attendance', dateKey);
  try {
    await deleteDoc(recordRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAttendanceRecords(
  uid: string,
  onData: (records: AttendanceRecord[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `users/${uid}/attendance`;
  const q = query(
    collection(db, path),
    where('uid', '==', uid),
    limit(1000),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as AttendanceRecord);
      items.sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
