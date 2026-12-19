import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Bell, CheckCircle2, Clock, LogOut, X } from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  autoCaptureTodayAttendance,
  deleteAttendanceRecord,
  ensureUserSettings,
  reconcileSwitchOffLogout,
  recordFirstVisitTimestamp,
  recordLogoutTime,
  saveLocalSessionHeartbeat,
  subscribeAttendanceRecords,
  updateRecordOvertime,
  updateUserSettings,
  upsertAttendanceRecord,
} from './services/attendanceService';
import type {
  AttendanceRecord,
  AttendanceStatus,
  DefaultAutoStatus,
  SummaryPeriod,
  ThemeMode,
  UserSettings,
} from './types/attendance';
import {
  computePeriodSummary,
  filterRecordsForPeriod,
  formatDateKey,
  formatTimeHHMM,
  formatWorkingDuration,
  getRecordOvertimeMinutes,
  OVERTIME_START_MINUTES,
  parseTimeToMinutes,
  sanitizeOvertimeMinutes,
  splitShiftAndOvertimeMinutes,
} from './utils/attendanceUtils';
import { AttendanceCalendar } from './components/AttendanceCalendar';
import { EditDayModal } from './components/EditDayModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { KpiStrip } from './components/KpiStrip';
import { SettingsPanel } from './components/SettingsPanel';
import { ShareReportModal } from './components/ShareReportModal';
import { SignInScreen } from './components/SignInScreen';
import { SummarySection } from './components/SummarySection';
import { TodayCheckInBanner } from './components/TodayCheckInBanner';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { setupHoverSound } from './utils/soundEffects';
import { CorpBuddyOverlay } from './buddy/CorpBuddyOverlay';
import {
  loadBuddyConfig,
  saveBuddyConfig,
  type BuddyConfig,
  type BuddyExpression,
  type BuddyLifecycleScene,
  type WeatherData,
  type WeatherMode,
} from './buddy/types';
import { fetchLocalWeather } from './buddy/weatherService';

const THEME_STORAGE_KEY = 'autoattend_theme';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function WorkspaceApp() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(getNotificationPermissionState);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [period, setPeriod] = useState<SummaryPeriod>('monthly');

  const initialNow = useMemo(() => new Date(), []);
  const [selectedYear, setSelectedYear] = useState(initialNow.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(initialNow.getMonth() + 1);
  const [selectedQuarter, setSelectedQuarter] = useState(
    Math.ceil((initialNow.getMonth() + 1) / 3),
  );

  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareInitialPeriod, setShareInitialPeriod] = useState<SummaryPeriod>('monthly');

  const [isQuickUpdating, setIsQuickUpdating] = useState(false);
  const [autoCaptureBanner, setAutoCaptureBanner] = useState<string | null>(null);
  const [autoCaptureNote, setAutoCaptureNote] = useState<string | null>(null);

  // Daily 10:00 AM & 6:00 PM reminder alerts
  const [morningAlertVisible, setMorningAlertVisible] = useState(false);
  const [eveningAlertVisible, setEveningAlertVisible] = useState(false);

  const capturedForDayRef = useRef<string | null>(null);
  const reconciledSessionRef = useRef(false);

  // CorpBuddy 3D Corporate Employee & Live Weather state (fully automatic)
  const [buddyConfig, setBuddyConfig] = useState<BuddyConfig>(loadBuddyConfig);
  const [eventSceneOverride, setEventSceneOverride] = useState<{
    scene: BuddyLifecycleScene;
    expr: BuddyExpression;
    nonce: number;
  } | null>(null);
  const [nowTick, setNowTick] = useState(() => new Date());
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);

  // Record exact first daily visit timestamp immediately upon app load
  useEffect(() => {
    recordFirstVisitTimestamp(new Date());
  }, []);

  // Enable subtle interface hover sounds on hover-capable devices (choice persisted)
  useEffect(() => {
    return setupHoverSound();
  }, []);

  // Advance workday clock every minute for automatic scene transitions
  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist CorpBuddy character preferences
  useEffect(() => {
    saveBuddyConfig(buddyConfig);
  }, [buddyConfig]);

  // Fetch live Open-Meteo local weather (with Pune, India fallback)
  const refreshWeather = useCallback(async () => {
    const data = await fetchLocalWeather();
    setWeatherData(data);
  }, []);

  useEffect(() => {
    void refreshWeather();
  }, [refreshWeather]);

  const triggerEventScene = useCallback(
    (scene: BuddyLifecycleScene, expr: BuddyExpression) => {
      setEventSceneOverride({ scene, expr, nonce: Date.now() });
    },
    [],
  );

  // Sync theme class on <html> and persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setSettings(null);
        setRecords([]);
        capturedForDayRef.current = null;
        reconciledSessionRef.current = false;
      }
    });
    return unsubscribe;
  }, []);

  // Initialize user settings & trigger daily auto-capture once per day
  const runDailyAutoCapture = useCallback(
    async (uid: string, currentSettings: UserSettings) => {
      const todayKey = formatDateKey(new Date());
      const captureToken = `${uid}:${todayKey}`;
      if (capturedForDayRef.current === captureToken) return;
      capturedForDayRef.current = captureToken;

      try {
        const result = await autoCaptureTodayAttendance(uid, currentSettings);
        if (result.outcome === 'captured') {
          setAutoCaptureBanner(
            `First visit login recorded automatically at ${result.record.loginTime} (${result.record.status}).`,
          );
          setAutoCaptureNote(null);
          triggerEventScene('login', 'happy');
        } else if (result.outcome === 'weekend_skipped') {
          setAutoCaptureNote('Weekend auto-capture is skipped per your preferences.');
        } else if (result.outcome === 'disabled') {
          setAutoCaptureNote('Automatic daily capture is paused in Settings.');
        } else {
          setAutoCaptureNote(null);
        }
      } catch (err) {
        capturedForDayRef.current = null;
        setSyncError(
          err instanceof Error ? err.message : 'Unable to complete daily auto-capture.',
        );
      }
    },
    [triggerEventScene],
  );

  // Bootstrap settings and Firestore subscription when authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    let isCancelled = false;
    let unsubscribeRecords: (() => void) | undefined;

    async function initWorkspace(activeUser: User) {
      setLoadingWorkspace(true);
      setSyncError(null);
      try {
        const userSettings = await ensureUserSettings(activeUser);
        if (isCancelled) return;
        setSettings(userSettings);

        unsubscribeRecords = subscribeAttendanceRecords(
          activeUser.uid,
          (items) => {
            if (!isCancelled) {
              setRecords(items);
              setLoadingWorkspace(false);
            }
          },
          (err) => {
            if (!isCancelled) {
              setSyncError(err.message);
              setLoadingWorkspace(false);
            }
          },
        );

        await runDailyAutoCapture(activeUser.uid, userSettings);
      } catch (err) {
        if (!isCancelled) {
          setSyncError(
            err instanceof Error ? err.message : 'Unable to load workspace.',
          );
          setLoadingWorkspace(false);
        }
      }
    }

    void initWorkspace(user);

    return () => {
      isCancelled = true;
      if (unsubscribeRecords) unsubscribeRecords();
    };
  }, [authReady, user, runDailyAutoCapture]);

  const recordsByDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of records) {
      map.set(rec.date, rec);
    }
    return map;
  }, [records]);

  const todayKey = formatDateKey(new Date());
  const todayRecord = recordsByDate.get(todayKey);

  // Reconcile any unclosed switch-off logout from previous session once records arrive
  useEffect(() => {
    if (!user || !settings || loadingWorkspace || reconciledSessionRef.current) return;
    if (records.length === 0) return;
    reconciledSessionRef.current = true;

    void reconcileSwitchOffLogout(user.uid, records, settings.autoLogoutEnabled).then(
      (reconciledMsg) => {
        if (reconciledMsg) {
          setAutoCaptureBanner(
            `Auto-logout reconciled for laptop switch-off (${reconciledMsg}).`,
          );
        }
      },
    );
  }, [user, settings, records, loadingWorkspace]);

  // Continuous heartbeat + automatic post-6:00 PM overtime + switch-off auto-logout capture
  const lastAutoOtRef = useRef<string>('');
  useEffect(() => {
    if (!user || !settings) return;

    const syncActiveSessionAndOvertime = () => {
      const now = new Date();
      const currentDayKey = formatDateKey(now);
      const currentHHMM = formatTimeHHMM(now);
      saveLocalSessionHeartbeat(user.uid, currentDayKey, currentHHMM);

      if (document.visibilityState !== 'visible') return;
      const nowMins = now.getHours() * 60 + now.getMinutes();
      if (nowMins <= OVERTIME_START_MINUTES) return;

      const rec = recordsByDate.get(currentDayKey);
      if (
        !rec ||
        (rec.status !== 'Present' && rec.status !== 'WFH' && rec.status !== 'Half Day') ||
        !rec.loginTime ||
        rec.loginTime === '--:--' ||
        rec.logoutSource === 'manual'
      ) {
        return;
      }

      const { overtimeMinutes: autoOt } = splitShiftAndOvertimeMinutes(
        rec.loginTime,
        currentHHMM,
      );
      const existingOt = sanitizeOvertimeMinutes(rec.overtimeMinutes);
      const cacheKey = `${user.uid}:${currentDayKey}:${autoOt}`;
      if (autoOt > existingOt && lastAutoOtRef.current !== cacheKey) {
        lastAutoOtRef.current = cacheKey;
        void updateRecordOvertime(user.uid, currentDayKey, autoOt);
      }
    };

    syncActiveSessionAndOvertime();
    const interval = window.setInterval(syncActiveSessionAndOvertime, 60_000);

    const handleShutdownOrHide = () => {
      const now = new Date();
      const currentDayKey = formatDateKey(now);
      const currentHHMM = formatTimeHHMM(now);
      saveLocalSessionHeartbeat(user.uid, currentDayKey, currentHHMM);

      if (!settings.autoLogoutEnabled) return;
      const rec = recordsByDate.get(currentDayKey);
      if (
        rec &&
        (rec.status === 'Present' || rec.status === 'WFH' || rec.status === 'Half Day') &&
        rec.loginTime !== '--:--' &&
        rec.logoutSource !== 'manual'
      ) {
        void recordLogoutTime(
          user.uid,
          currentDayKey,
          rec.loginTime,
          currentHHMM,
          'auto',
          rec.overtimeMinutes,
        );
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        const currentDayKey = formatDateKey(new Date());
        if (capturedForDayRef.current !== `${user.uid}:${currentDayKey}`) {
          void runDailyAutoCapture(user.uid, settings);
        }
        syncActiveSessionAndOvertime();
      } else if (document.visibilityState === 'hidden') {
        saveLocalSessionHeartbeat(user.uid, formatDateKey(new Date()), formatTimeHHMM(new Date()));
      }
    };

    window.addEventListener('pagehide', handleShutdownOrHide);
    window.addEventListener('beforeunload', handleShutdownOrHide);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', handleShutdownOrHide);
      window.removeEventListener('beforeunload', handleShutdownOrHide);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [user, settings, recordsByDate, runDailyAutoCapture]);

  // Daily 10:00 AM Attendance & 6:00 PM Logout Notification Scheduler
  const sendBrowserNotification = useCallback(
    (title: string, body: string) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        const notif = new Notification(title, { body });
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      }
    },
    [],
  );

  useEffect(() => {
    if (!user || !settings || !settings.notificationsEnabled) {
      setMorningAlertVisible(false);
      setEveningAlertVisible(false);
      return;
    }

    const evaluateReminders = () => {
      const now = new Date();
      const currentDayKey = formatDateKey(now);
      const nowMins = now.getHours() * 60 + now.getMinutes();

      const morningMins = parseTimeToMinutes(settings.morningReminderTime) ?? 10 * 60;
      const eveningMins = parseTimeToMinutes(settings.eveningReminderTime) ?? 18 * 60;

      const rec = recordsByDate.get(currentDayKey);
      const isWorkDay =
        !rec ||
        rec.status === 'Present' ||
        rec.status === 'WFH' ||
        rec.status === 'Half Day';
      const hasLoggedOut =
        Boolean(rec?.logoutTime) && rec?.logoutTime !== '--:--';

      // Morning 10:00 AM reminder window (10:00 AM - 5:59 PM)
      const morningDismissedKey = `autoattend_dismiss_am_${user.uid}_${currentDayKey}`;
      const morningNotifKey = `autoattend_notified_am_${user.uid}_${currentDayKey}`;
      const isMorningDismissed = localStorage.getItem(morningDismissedKey) === '1';

      if (nowMins >= morningMins && nowMins < eveningMins && !isMorningDismissed) {
        setMorningAlertVisible(true);
        if (localStorage.getItem(morningNotifKey) !== '1') {
          localStorage.setItem(morningNotifKey, '1');
          sendBrowserNotification(
            `Attenzo · ${settings.morningReminderTime} Attendance Reminder`,
            rec
              ? `Today is logged as ${rec.status} at ${rec.loginTime}. Confirm or switch to WFH/Leave if needed.`
              : 'Good morning! Confirm your attendance status for today.',
          );
        }
      } else {
        setMorningAlertVisible(false);
      }

      // Evening 6:00 PM logout reminder window (6:00 PM onwards if not logged out yet)
      const eveningDismissedKey = `autoattend_dismiss_pm_${user.uid}_${currentDayKey}`;
      const eveningNotifKey = `autoattend_notified_pm_${user.uid}_${currentDayKey}`;
      const isEveningDismissed = localStorage.getItem(eveningDismissedKey) === '1';

      if (
        nowMins >= eveningMins &&
        isWorkDay &&
        !hasLoggedOut &&
        !isEveningDismissed
      ) {
        setEveningAlertVisible(true);
        if (localStorage.getItem(eveningNotifKey) !== '1') {
          localStorage.setItem(eveningNotifKey, '1');
          sendBrowserNotification(
            `Attenzo · ${settings.eveningReminderTime} Logout Reminder`,
            'Time to wrap up! Click Record Logout Now in Attenzo to capture your real-time logout.',
          );
        }
      } else {
        setEveningAlertVisible(false);
      }
    };

    evaluateReminders();
    const timer = window.setInterval(evaluateReminders, 20_000);
    return () => window.clearInterval(timer);
  }, [user, settings, recordsByDate, sendBrowserNotification]);

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotificationPermission(perm);
  };

  const handleSendTestNotification = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        sendBrowserNotification(
          'Attenzo Reminder Active',
          'You will receive daily attendance alerts at 10:00 AM and logout alerts at 6:00 PM.',
        );
        return;
      }
    }
    setAutoCaptureBanner(
      'In-app reminder active. Enable desktop notifications in browser permissions for OS popups.',
    );
  };

  const dismissMorningAlert = () => {
    if (user) {
      localStorage.setItem(`autoattend_dismiss_am_${user.uid}_${todayKey}`, '1');
    }
    setMorningAlertVisible(false);
  };

  const dismissEveningAlert = () => {
    if (user) {
      localStorage.setItem(`autoattend_dismiss_pm_${user.uid}_${todayKey}`, '1');
    }
    setEveningAlertVisible(false);
  };

  const monthlySummary = useMemo(
    () =>
      computePeriodSummary(
        records,
        'monthly',
        selectedYear,
        selectedMonth,
        selectedQuarter,
      ),
    [records, selectedYear, selectedMonth, selectedQuarter],
  );

  const activeSummary = useMemo(
    () =>
      computePeriodSummary(
        records,
        period,
        selectedYear,
        selectedMonth,
        selectedQuarter,
      ),
    [records, period, selectedYear, selectedMonth, selectedQuarter],
  );

  const periodRecords = useMemo(
    () =>
      filterRecordsForPeriod(
        records,
        period,
        selectedYear,
        selectedMonth,
        selectedQuarter,
      ),
    [records, period, selectedYear, selectedMonth, selectedQuarter],
  );

  const handleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In could not be completed.',
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleQuickSetTodayStatus = async (status: AttendanceStatus) => {
    if (!user) return;
    setIsQuickUpdating(true);
    try {
      const existing = recordsByDate.get(todayKey);
      const isNonWork =
        status === 'On Leave' || status === 'Absent' || status === 'Holiday';

      const timeToUse = isNonWork
        ? '--:--'
        : existing && existing.loginTime !== '--:--'
          ? existing.loginTime
          : formatTimeHHMM(new Date());

      await upsertAttendanceRecord(user.uid, {
        dateKey: todayKey,
        status,
        loginTime: timeToUse,
        logoutTime: isNonWork ? '--:--' : existing?.logoutTime || '--:--',
        overtimeMinutes:
          status === 'On Leave' || status === 'Absent'
            ? 0
            : existing
              ? getRecordOvertimeMinutes(existing)
              : 0,
        note: existing?.note || '',
        isExisting: Boolean(existing),
      });
      setEventSceneOverride(null);
    } finally {
      setIsQuickUpdating(false);
    }
  };

  const handleSaveTodayOvertime = async (overtimeMinutes: number) => {
    if (!user) return;
    const existing = recordsByDate.get(todayKey);
    if (!existing) {
      setEditingDateKey(todayKey);
      return;
    }
    const saved = await updateRecordOvertime(user.uid, todayKey, overtimeMinutes);
    setAutoCaptureBanner(
      saved > 0
        ? `Overtime updated for today: ${formatWorkingDuration(saved)}.`
        : 'Overtime cleared for today.',
    );
  };

  const handleRecordLogoutNow = async () => {
    if (!user) return;
    setIsQuickUpdating(true);
    try {
      const nowHHMM = formatTimeHHMM(new Date());
      const existing = recordsByDate.get(todayKey);

      if (!existing) {
        const fallbackStatus: AttendanceStatus = settings?.defaultStatus || 'Present';
        await upsertAttendanceRecord(user.uid, {
          dateKey: todayKey,
          status: fallbackStatus,
          loginTime: nowHHMM,
          logoutTime: nowHHMM,
          overtimeMinutes: 0,
          note: 'Logged out in real time',
          isExisting: false,
        });
        setAutoCaptureBanner(`Real-time logout recorded at ${nowHHMM}.`);
      } else {
        const loginToUse =
          existing.loginTime && existing.loginTime !== '--:--'
            ? existing.loginTime
            : nowHHMM;
        const { workingMinutes, overtimeMinutes } = await recordLogoutTime(
          user.uid,
          todayKey,
          loginToUse,
          nowHHMM,
          'manual',
          existing.overtimeMinutes,
        );
        const totalMins = workingMinutes + overtimeMinutes;
        const otLabel =
          overtimeMinutes > 0
            ? ` (incl. ${formatWorkingDuration(overtimeMinutes)} OT)`
            : '';
        setAutoCaptureBanner(
          `Logout recorded at ${nowHHMM} · Total worked today: ${formatWorkingDuration(totalMins)}${otLabel}.`,
        );
      }
      dismissEveningAlert();
      triggerEventScene('logout', 'dancing');
    } finally {
      setIsQuickUpdating(false);
    }
  };

  const handleSaveDay = async (payload: {
    dateKey: string;
    status: AttendanceStatus;
    loginTime: string;
    logoutTime: string;
    overtimeMinutes: number;
    note: string;
    isExisting: boolean;
  }) => {
    if (!user) return;
    await upsertAttendanceRecord(user.uid, payload);
  };

  const handleDeleteDay = async (dateKey: string) => {
    if (!user) return;
    await deleteAttendanceRecord(user.uid, dateKey);
  };

  const handleSaveSettings = async (updates: {
    displayName: string;
    defaultStatus: DefaultAutoStatus;
    autoCaptureEnabled: boolean;
    autoLogoutEnabled: boolean;
    skipWeekends: boolean;
    workStartTarget: string;
    morningReminderTime: string;
    eveningReminderTime: string;
    notificationsEnabled: boolean;
  }) => {
    if (!user || !settings) return;
    await updateUserSettings(user.uid, updates);
    setSettings({ ...settings, ...updates });
  };

  const handleStepMonth = (delta: -1 | 1) => {
    let nextMonth = selectedMonth + delta;
    let nextYear = selectedYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setSelectedYear(nextYear);
    setSelectedMonth(nextMonth);
    setSelectedQuarter(Math.ceil(nextMonth / 3));
  };

  const handleStepPeriod = (delta: -1 | 1) => {
    if (period === 'monthly') {
      handleStepMonth(delta);
    } else if (period === 'quarterly') {
      let nextQ = selectedQuarter + delta;
      let nextYear = selectedYear;
      if (nextQ < 1) {
        nextQ = 4;
        nextYear -= 1;
      } else if (nextQ > 4) {
        nextQ = 1;
        nextYear += 1;
      }
      setSelectedYear(nextYear);
      setSelectedQuarter(nextQ);
      setSelectedMonth((nextQ - 1) * 3 + 1);
    } else {
      setSelectedYear((y) => y + delta);
    }
  };

  const handleJumpToday = () => {
    const now = new Date();
    const m = now.getMonth() + 1;
    setSelectedYear(now.getFullYear());
    setSelectedMonth(m);
    setSelectedQuarter(Math.ceil(m / 3));
  };

  const handleDrillToMonth = (year: number, month: number) => {
    setSelectedYear(year);
    setSelectedMonth(month);
    setSelectedQuarter(Math.ceil(month / 3));
    setPeriod('monthly');
  };

  const handleOpenShare = (targetPeriod: SummaryPeriod = period) => {
    setShareInitialPeriod(targetPeriod);
    setIsShareOpen(true);
  };

  // Automatic Workday Director: derives scenes, expressions, weather & hints purely from context
  const autoBuddyState = useMemo(() => {
    const nowMins = nowTick.getHours() * 60 + nowTick.getMinutes();
    const eveningMins = parseTimeToMinutes(settings?.eveningReminderTime || '18:00') ?? 18 * 60;
    const targetStartMins = parseTimeToMinutes(settings?.workStartTarget || '09:30') ?? 9 * 60 + 30;
    const loginMins = todayRecord?.loginTime ? parseTimeToMinutes(todayRecord.loginTime) : null;
    const hasLoggedOut = Boolean(todayRecord?.logoutTime) && todayRecord?.logoutTime !== '--:--';
    const overtimeMins = todayRecord ? getRecordOvertimeMinutes(todayRecord) : 0;

    // 1. Live weather mode (automatic from Open-Meteo or attendance status)
    let weather: WeatherMode = weatherData?.mode || 'clear';
    if (todayRecord?.status === 'On Leave') {
      weather = 'vacation';
    } else if (
      loginMins !== null &&
      !hasLoggedOut &&
      loginMins > targetStartMins + 15 &&
      nowMins - loginMins >= 0 &&
      nowMins - loginMins < 15
    ) {
      weather = 'late';
    }

    // 2. If user just triggered login or logout event scene, respect it cleanly
    if (eventSceneOverride) {
      return {
        scene: eventSceneOverride.scene,
        expr: eventSceneOverride.expr,
        nonce: eventSceneOverride.nonce,
        weather,
        hint: '',
      };
    }

    // 3. Attendance-status driven states
    if (todayRecord?.status === 'On Leave') {
      return { scene: 'idle' as BuddyLifecycleScene, expr: 'happy' as BuddyExpression, nonce: 0, weather: 'vacation' as WeatherMode, hint: '' };
    }
    if (todayRecord?.status === 'Absent') {
      return { scene: 'idle' as BuddyLifecycleScene, expr: 'sad' as BuddyExpression, nonce: 0, weather, hint: 'Marked absent today' };
    }
    if (todayRecord?.status === 'Holiday') {
      return { scene: 'idle' as BuddyLifecycleScene, expr: 'dancing' as BuddyExpression, nonce: 0, weather, hint: 'Happy holiday!' };
    }
    if (hasLoggedOut) {
      return { scene: 'logout' as BuddyLifecycleScene, expr: 'happy' as BuddyExpression, nonce: 1, weather, hint: '' };
    }

    // 4. Time-of-day automatic corporate workday schedule
    if (nowMins >= eveningMins) {
      if (overtimeMins > 0) {
        return { scene: 'overloaded' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 2, weather, hint: 'Working overtime' };
      }
      return { scene: 'idle' as BuddyLifecycleScene, expr: 'confused' as BuddyExpression, nonce: 3, weather, hint: 'Wrap-up time!' };
    }
    if (nowMins >= 16 * 60 + 30) {
      if (overtimeMins > 0 || (loginMins !== null && nowMins - loginMins >= 7 * 60)) {
        return { scene: 'achievement' as BuddyLifecycleScene, expr: 'happy' as BuddyExpression, nonce: 4, weather, hint: '' };
      }
      return { scene: 'work' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 5, weather, hint: '' };
    }
    if (nowMins >= 14 * 60) {
      if (overtimeMins > 0) {
        return { scene: 'overloaded' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 6, weather, hint: '' };
      }
      return { scene: 'work' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 7, weather, hint: '' };
    }
    if (nowMins >= 12 * 60 + 30) {
      return { scene: 'creative' as BuddyLifecycleScene, expr: 'happy' as BuddyExpression, nonce: 8, weather, hint: '' };
    }
    if (nowMins >= 10 * 60 + 30) {
      return { scene: 'work' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 9, weather, hint: '' };
    }
    if (nowMins >= 8 * 60) {
      return { scene: 'greeting' as BuddyLifecycleScene, expr: 'happy' as BuddyExpression, nonce: 10, weather, hint: '' };
    }
    return { scene: 'work' as BuddyLifecycleScene, expr: 'neutral' as BuddyExpression, nonce: 11, weather, hint: '' };
  }, [nowTick, settings, todayRecord, weatherData, eventSceneOverride]);

  const buddyGreetingName =
    (settings?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Friend')
      .trim()
      .split(/\s+/)[0] || 'Friend';

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 border-2 border-[#1A73E8] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Loading Attenzo workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SignInScreen
          onSignIn={handleSignIn}
          isSigningIn={isSigningIn}
          authError={authError}
        />
        <CorpBuddyOverlay
          config={buddyConfig}
          userName="Friend"
          activeScene="greeting"
          sceneNonce={0}
          activeExpression="happy"
          expressionNonce={0}
          effectiveWeather={weatherData?.mode || 'clear'}
        />
        <OfflineIndicator />
        <PWAInstallBanner hasMobileBottomNav={false} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#111827] dark:text-[#F1F5F9] transition-colors">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenShare={() => handleOpenShare(period)}
      />

      <main className="no-print max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-8 pb-8 sm:pb-12 space-y-5 sm:space-y-8">
        {/* Workspace Utility Bar: Reminder Schedule & Desktop Notification Opt-in */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span>
              Reminders:{' '}
              <strong className="font-mono font-medium text-[#111827] dark:text-[#F8FAFC] tabular-nums">
                {settings?.morningReminderTime || '10:00'} & {settings?.eveningReminderTime || '18:00'}
              </strong>
            </span>
            {notificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => void handleRequestNotificationPermission()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] hover:underline"
              >
                <Bell className="w-3.5 h-3.5" />
                Enable desktop alerts
              </button>
            )}
          </div>
        </div>

        {/* 10:00 AM Attendance Check Notification Banner */}
        {morningAlertVisible && (
          <div className="bg-[#EFF6FF] dark:bg-[#172554]/50 border border-[#BFDBFE] dark:border-[#1E40AF] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#1A73E8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {settings?.morningReminderTime || '10:00'} AM Attendance Check-In
                </p>
                <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-0.5">
                  {todayRecord
                    ? `Today is currently marked as ${todayRecord.status} (logged in at ${todayRecord.loginTime}).`
                    : 'Please confirm your attendance status for today.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void handleQuickSetTodayStatus('Present');
                  dismissMorningAlert();
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
              >
                Confirm Present
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleQuickSetTodayStatus('WFH');
                  dismissMorningAlert();
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-lg transition-colors"
              >
                Mark WFH
              </button>
              <button
                type="button"
                onClick={dismissMorningAlert}
                aria-label="Dismiss morning reminder"
                className="p-1.5 text-[#4B5563] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#1E293B] rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* 6:00 PM Real-Time Logout Notification Banner */}
        {eveningAlertVisible && (
          <div className="bg-[#FFFBEB] dark:bg-[#451A03]/45 border border-[#FDE68A] dark:border-[#92400E] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <Bell className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  {settings?.eveningReminderTime || '18:00'} PM Logout Reminder
                </p>
                <p className="text-xs text-[#4B5563] dark:text-[#CBD5E1] mt-0.5">
                  Press Record Logout Now to capture your exact real-time logout timestamp and total working hours.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isQuickUpdating}
                onClick={() => void handleRecordLogoutNow()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Record Logout Now
              </button>
              <button
                type="button"
                onClick={dismissEveningAlert}
                aria-label="Dismiss logout reminder"
                className="p-1.5 text-[#4B5563] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#1E293B] rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {autoCaptureBanner && (
          <div className="bg-[#F0FDF4] dark:bg-[#052E16]/45 border border-[#BBF7D0] dark:border-[#166534] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#15803D] dark:text-[#4ADE80]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{autoCaptureBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setAutoCaptureBanner(null)}
              aria-label="Dismiss notification"
              className="p-1 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#DCFCE7] dark:hover:bg-[#166534]/50 rounded-md transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {syncError && (
          <div className="bg-[#FEF2F2] dark:bg-[#450A0A]/45 border border-[#FECACA] dark:border-[#991B1B] rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-[#B91C1C] dark:text-[#F87171]">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="text-xs font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {loadingWorkspace || !settings ? (
          <div className="space-y-6">
            <div className="h-44 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl animate-pulse" />
            <div className="h-28 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl animate-pulse" />
            <div className="h-96 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <TodayCheckInBanner
                  todayRecord={todayRecord}
                  settings={settings}
                  autoCaptureNote={autoCaptureNote}
                  isUpdating={isQuickUpdating}
                  onQuickSetStatus={handleQuickSetTodayStatus}
                  onRecordLogoutNow={handleRecordLogoutNow}
                  onSaveTodayOvertime={handleSaveTodayOvertime}
                  onOpenEditToday={() => setEditingDateKey(todayKey)}
                />

                <KpiStrip summary={activeSummary} monthlySummary={monthlySummary} />

                <AttendanceCalendar
                  year={selectedYear}
                  month={selectedMonth}
                  recordsByDate={recordsByDate}
                  onPrevMonth={() => handleStepMonth(-1)}
                  onNextMonth={() => handleStepMonth(1)}
                  onJumpToday={handleJumpToday}
                  onSelectDate={setEditingDateKey}
                />

                <SummarySection
                  summary={activeSummary}
                  periodRecords={periodRecords}
                  period={period}
                  onChangePeriod={setPeriod}
                  onStepPeriod={handleStepPeriod}
                  onDrillToMonth={handleDrillToMonth}
                  onEditDate={setEditingDateKey}
                  onOpenShare={handleOpenShare}
                />
              </>
            )}

            {activeTab === 'calendar' && (
              <>
                <KpiStrip summary={monthlySummary} monthlySummary={monthlySummary} />
                <AttendanceCalendar
                  year={selectedYear}
                  month={selectedMonth}
                  recordsByDate={recordsByDate}
                  onPrevMonth={() => handleStepMonth(-1)}
                  onNextMonth={() => handleStepMonth(1)}
                  onJumpToday={handleJumpToday}
                  onSelectDate={setEditingDateKey}
                />
              </>
            )}

            {activeTab === 'summaries' && (
              <>
                <KpiStrip summary={activeSummary} monthlySummary={monthlySummary} />
                <SummarySection
                  summary={activeSummary}
                  periodRecords={periodRecords}
                  period={period}
                  onChangePeriod={setPeriod}
                  onStepPeriod={handleStepPeriod}
                  onDrillToMonth={handleDrillToMonth}
                  onEditDate={setEditingDateKey}
                  onOpenShare={handleOpenShare}
                />
              </>
            )}

            {activeTab === 'settings' && (
              <SettingsPanel
                settings={settings}
                theme={theme}
                notificationPermission={notificationPermission}
                buddyConfig={buddyConfig}
                onChangeBuddyConfig={setBuddyConfig}
                onChangeTheme={setTheme}
                onRequestNotificationPermission={handleRequestNotificationPermission}
                onSendTestNotification={handleSendTestNotification}
                onSaveSettings={handleSaveSettings}
                onSignOut={() => void signOutUser()}
              />
            )}
          </>
        )}
      </main>

      <EditDayModal
        dateKey={editingDateKey}
        existingRecord={editingDateKey ? recordsByDate.get(editingDateKey) : undefined}
        onClose={() => setEditingDateKey(null)}
        onSave={handleSaveDay}
        onDelete={handleDeleteDay}
      />

      <ShareReportModal
        key={`${shareInitialPeriod}-${isShareOpen}`}
        isOpen={isShareOpen}
        initialPeriod={shareInitialPeriod}
        year={selectedYear}
        month={selectedMonth}
        quarter={selectedQuarter}
        allRecords={records}
        settings={settings}
        onClose={() => setIsShareOpen(false)}
      />

      <CorpBuddyOverlay
        config={buddyConfig}
        userName={buddyGreetingName}
        activeScene={autoBuddyState.scene}
        sceneNonce={autoBuddyState.nonce}
        activeExpression={autoBuddyState.expr}
        expressionNonce={autoBuddyState.nonce}
        effectiveWeather={autoBuddyState.weather}
        statusBubbleHint={autoBuddyState.hint}
        onSceneComplete={(next) => {
          if (next === 'work') {
            setEventSceneOverride(null);
          }
        }}
      />

      <Footer hasMobileBottomNav={true} />

      <OfflineIndicator />
      <PWAInstallBanner hasMobileBottomNav={true} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
