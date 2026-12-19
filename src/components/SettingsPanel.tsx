import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Bike, Car, Check, Copy, Download, Laptop, LogOut, Moon, Share, Smartphone, Sun, UserRound, Volume2, VolumeX } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  getSoundEnabled,
  isHoverCapableDevice,
  playToggleChime,
  setSoundEnabled,
} from '../utils/soundEffects';
import type { DefaultAutoStatus, ThemeMode, UserSettings } from '../types/attendance';
import {
  DEFAULT_FEMALE_COLORS,
  DEFAULT_MALE_COLORS,
  type BuddyConfig,
} from '../buddy/types';

interface SettingsPanelProps {
  settings: UserSettings;
  theme: ThemeMode;
  notificationPermission: NotificationPermission | 'unsupported';
  buddyConfig: BuddyConfig;
  onChangeBuddyConfig: (next: BuddyConfig) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onRequestNotificationPermission: () => Promise<void>;
  onSendTestNotification: () => void;
  onSaveSettings: (updates: {
    displayName: string;
    defaultStatus: DefaultAutoStatus;
    autoCaptureEnabled: boolean;
    autoLogoutEnabled: boolean;
    skipWeekends: boolean;
    workStartTarget: string;
    morningReminderTime: string;
    eveningReminderTime: string;
    notificationsEnabled: boolean;
  }) => Promise<void>;
  onSignOut: () => void;
}

export function SettingsPanel({
  settings,
  theme,
  notificationPermission,
  buddyConfig,
  onChangeBuddyConfig,
  onChangeTheme,
  onRequestNotificationPermission,
  onSendTestNotification,
  onSaveSettings,
  onSignOut,
}: SettingsPanelProps) {
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [defaultStatus, setDefaultStatus] = useState<DefaultAutoStatus>(
    settings.defaultStatus,
  );
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState(
    settings.autoCaptureEnabled,
  );
  const [autoLogoutEnabled, setAutoLogoutEnabled] = useState(
    settings.autoLogoutEnabled,
  );
  const [skipWeekends, setSkipWeekends] = useState(settings.skipWeekends);
  const [workStartTarget, setWorkStartTarget] = useState(settings.workStartTarget);
  const [morningReminderTime, setMorningReminderTime] = useState(
    settings.morningReminderTime || '10:00',
  );
  const [eveningReminderTime, setEveningReminderTime] = useState(
    settings.eveningReminderTime || '18:00',
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    settings.notificationsEnabled ?? true,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showMobileGuide, setShowMobileGuide] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(getSoundEnabled);
  const [hoverCapable] = useState<boolean>(isHoverCapableDevice);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundEnabledState(next);
    playToggleChime(next);
  };

  useEffect(() => {
    setDisplayName(settings.displayName);
    setDefaultStatus(settings.defaultStatus);
    setAutoCaptureEnabled(settings.autoCaptureEnabled);
    setAutoLogoutEnabled(settings.autoLogoutEnabled);
    setSkipWeekends(settings.skipWeekends);
    setWorkStartTarget(settings.workStartTarget);
    setMorningReminderTime(settings.morningReminderTime || '10:00');
    setEveningReminderTime(settings.eveningReminderTime || '18:00');
    setNotificationsEnabled(settings.notificationsEnabled ?? true);
  }, [settings]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setSavedFlag(false);
    try {
      await onSaveSettings({
        displayName,
        defaultStatus,
        autoCaptureEnabled,
        autoLogoutEnabled,
        skipWeekends,
        workStartTarget,
        morningReminderTime,
        eveningReminderTime,
        notificationsEnabled,
      });
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyStartupUrl() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 sm:p-8 space-y-6 transition-colors"
      >
        <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
          <h2 className="text-lg font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Automation, Reminders & Profile
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Configure daily boot-up login, switch-off auto-logout, and 10:00 AM / 6:00 PM reminders.
          </p>
        </div>

        <div className="space-y-5">
          <div>
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
            >
              Display Name (shown on Excel & PDF reports)
            </label>
            <input
              id="settings-display-name"
              type="text"
              maxLength={100}
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                Auto-record first daily login
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Captures attendance automatically the first time Attenzo opens each day.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoCaptureEnabled}
              onClick={() => setAutoCaptureEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                autoCaptureEnabled ? 'bg-[#1A73E8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform ${
                  autoCaptureEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-start justify-between gap-4 py-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                Auto-record logout on laptop switch-off
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Captures your logout timestamp when closing the browser or shutting down your laptop, and reconciles working hours on next boot.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoLogoutEnabled}
              onClick={() => setAutoLogoutEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                autoLogoutEnabled ? 'bg-[#1A73E8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform ${
                  autoLogoutEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5">
                Default Auto-Capture Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Present', 'WFH'] as DefaultAutoStatus[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDefaultStatus(option)}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                      defaultStatus === option
                        ? 'bg-[#EFF6FF] dark:bg-[#172554]/60 border-[#BFDBFE] dark:border-[#1E40AF] text-[#1A73E8] dark:text-[#60A5FA]'
                        : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    {option === 'Present' ? 'Present (Office)' : 'WFH'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-start-target"
                className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Target Login Time
              </label>
              <input
                id="settings-start-target"
                type="time"
                value={workStartTarget}
                onChange={(e) => setWorkStartTarget(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                Daily 10:00 AM & 6:00 PM notifications
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Alerts you at morning check-in and evening logout with a one-click logout action.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              onClick={() => setNotificationsEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                notificationsEnabled ? 'bg-[#1A73E8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform ${
                  notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="morning-reminder-time"
                className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Morning Attendance Alert
              </label>
              <input
                id="morning-reminder-time"
                type="time"
                value={morningReminderTime}
                onChange={(e) => setMorningReminderTime(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
            </div>

            <div>
              <label
                htmlFor="evening-reminder-time"
                className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
              >
                Evening Logout Alert
              </label>
              <input
                id="evening-reminder-time"
                type="time"
                value={eveningReminderTime}
                onChange={(e) => setEveningReminderTime(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC]">
                Skip weekends automatically
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Do not auto-log Saturday or Sunday opens (manual logging still works anytime).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={skipWeekends}
              onClick={() => setSkipWeekends((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                skipWeekends ? 'bg-[#1A73E8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform ${
                  skipWeekends ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-4">
          <span className="text-xs text-[#16A34A] dark:text-[#4ADE80] font-medium">
            {savedFlag ? 'Preferences saved' : ''}
          </span>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      <div className="lg:col-span-5 space-y-6">
        {/* Appearance Theme Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Appearance Mode
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Switch between fresh Google Light and sleek Obsidian Dark themes.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl border transition-colors ${
                theme === 'light'
                  ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1A73E8]'
                  : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Sun className="w-4 h-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl border transition-colors ${
                theme === 'dark'
                  ? 'bg-[#172554]/80 border-[#1E40AF] text-[#60A5FA]'
                  : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Moon className="w-4 h-4" />
              Dark Mode
            </button>
          </div>
        </div>

        {/* Interface Sounds Card (speaker with sound waves or cross; hover sounds via setupHoverSound) */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                soundEnabled
                  ? 'bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA]'
                  : 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Interface Sounds
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {hoverCapable
                  ? soundEnabled
                    ? 'Subtle hover feedback enabled and remembered.'
                    : 'Click to turn on hover sounds (browser audio starts silent).'
                  : soundEnabled
                    ? 'Interface audio unlocked for supported interactions.'
                    : 'Sound effects are muted. Tap to enable.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Turn interface sounds off' : 'Turn interface sounds on'}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'bg-[#1A73E8] border-[#1A73E8] text-white hover:bg-[#1557B0]'
                : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#374151] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                On
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                Off
              </>
            )}
          </button>
        </div>

        {/* Corporate Buddy Character Settings Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <UserRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  3D Corporate Buddy
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Scenes, expressions, and weather adapt automatically.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Show 3D Corporate Buddy"
              aria-checked={buddyConfig.enabled}
              onClick={() =>
                onChangeBuddyConfig({ ...buddyConfig, enabled: !buddyConfig.enabled })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                buddyConfig.enabled ? 'bg-[#1A73E8]' : 'bg-[#CBD5E1] dark:bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform ${
                  buddyConfig.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {buddyConfig.enabled ? (
            <div className="space-y-4 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map((gender) => {
                  const active = buddyConfig.gender === gender;
                  return (
                    <button
                      key={gender}
                      type="button"
                      onClick={() => {
                        if (active) return;
                        const isDefaultName =
                          (buddyConfig.gender === 'male' && buddyConfig.name === 'Alex') ||
                          (buddyConfig.gender === 'female' && buddyConfig.name === 'Maya');
                        onChangeBuddyConfig({
                          ...buddyConfig,
                          gender,
                          name: isDefaultName
                            ? gender === 'female'
                              ? 'Maya'
                              : 'Alex'
                            : buddyConfig.name,
                          colors:
                            gender === 'female'
                              ? { ...DEFAULT_FEMALE_COLORS }
                              : { ...DEFAULT_MALE_COLORS },
                        });
                      }}
                      className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-[#172554]/60 border-[#BFDBFE] dark:border-[#1E40AF] text-[#1A73E8] dark:text-[#60A5FA]'
                          : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#4B5563] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      {gender === 'male' ? 'Male Executive' : 'Female Executive'}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="buddy-name-input"
                  className="block text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-1.5"
                >
                  Character Name (printed on ID badge)
                </label>
                <input
                  id="buddy-name-input"
                  type="text"
                  maxLength={24}
                  value={buddyConfig.name}
                  onChange={(e) =>
                    onChangeBuddyConfig({ ...buddyConfig, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs text-[#111827] dark:text-[#F8FAFC] bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ['coat', buddyConfig.gender === 'female' ? 'Blazer' : 'Suit'],
                    ['shirt', 'Shirt'],
                    [
                      'bottom',
                      buddyConfig.gender === 'female' &&
                      buddyConfig.femaleBottomStyle === 'skirt'
                        ? 'Skirt'
                        : 'Trousers',
                    ],
                    ['accent', buddyConfig.gender === 'female' ? 'Accent' : 'Tie'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex flex-col items-center gap-1 cursor-pointer">
                    <input
                      type="color"
                      value={buddyConfig.colors[key]}
                      onChange={(e) =>
                        onChangeBuddyConfig({
                          ...buddyConfig,
                          colors: { ...buddyConfig.colors, [key]: e.target.value },
                        })
                      }
                      className="w-8 h-8 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-transparent cursor-pointer"
                    />
                    <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{label}</span>
                  </label>
                ))}
              </div>

              {buddyConfig.gender === 'female' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBuddyConfig({
                        ...buddyConfig,
                        femaleBlazer: !buddyConfig.femaleBlazer,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      buddyConfig.femaleBlazer
                        ? 'border-[#1A73E8] bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA]'
                        : 'border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    Tailored Blazer
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBuddyConfig({
                        ...buddyConfig,
                        femaleBottomStyle:
                          buddyConfig.femaleBottomStyle === 'skirt' ? 'trousers' : 'skirt',
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-xs font-medium text-[#374151] dark:text-[#CBD5E1]"
                  >
                    {buddyConfig.femaleBottomStyle === 'skirt'
                      ? 'Pencil Skirt'
                      : 'Trousers'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBuddyConfig({
                        ...buddyConfig,
                        femaleGlasses: !buddyConfig.femaleGlasses,
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      buddyConfig.femaleGlasses
                        ? 'border-[#1A73E8] bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA]'
                        : 'border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    Eyeglasses
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Logout Commute Vehicle
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeBuddyConfig({ ...buddyConfig, vehicle: 'car' })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      buddyConfig.vehicle === 'car'
                        ? 'border-[#1A73E8] bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA]'
                        : 'border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" /> Car
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBuddyConfig({ ...buddyConfig, vehicle: 'motorcycle' })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      buddyConfig.vehicle === 'motorcycle'
                        ? 'border-[#1A73E8] bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA]'
                        : 'border-[#E2E8F0] dark:border-[#334155] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" /> Motorcycle
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                Your buddy automatically switches scenes throughout the day (morning login, desk focus, creative brainstorm, goal run, evening commute home) and reacts to live weather and attendance status.
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              The 3D corporate buddy is turned off. Flip the switch above anytime to bring them back.
            </p>
          )}
        </div>

        {/* Desktop Notifications Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFFBEB] dark:bg-[#451A03]/50 text-[#D97706] dark:text-[#FBBF24] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Browser Push Notifications
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Status:{' '}
                <strong className="font-medium text-[#111827] dark:text-[#F8FAFC] capitalize">
                  {notificationPermission}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {notificationPermission !== 'granted' &&
              notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void onRequestNotificationPermission()}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl transition-colors"
                >
                  Enable Desktop Notifications
                </button>
              )}
            <button
              type="button"
              onClick={onSendTestNotification}
              className="px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] rounded-xl transition-colors"
            >
              Send Test Alert
            </button>
          </div>
        </div>

        {/* Mobile App Installation Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#F0FDF4] dark:bg-[#052E16]/50 text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Install Mobile App
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {isInstalled
                  ? 'Attenzo is already installed as an app on this device.'
                  : 'Add Attenzo to your phone or desktop home screen.'}
              </p>
            </div>
          </div>

          {!isInstalled && (
            <div className="space-y-2.5">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install Attenzo App
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowMobileGuide((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1A73E8] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-[#172554]/60 hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/60 rounded-xl transition-colors"
                >
                  {isIOS ? <Share className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  {isIOS ? 'How to Install on iPhone' : 'How to Install on Phone'}
                </button>
              )}

              {showMobileGuide && (
                <ol className="text-xs text-[#4B5563] dark:text-[#CBD5E1] space-y-1 list-decimal list-inside bg-[#F8FAFC] dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-3">
                  {isIOS ? (
                    <>
                      <li>Tap the <strong>Share</strong> icon in Safari.</li>
                      <li>Choose <strong>Add to Home Screen</strong>.</li>
                      <li>Tap <strong>Add</strong> to finish installing.</li>
                    </>
                  ) : (
                    <>
                      <li>Open your browser&apos;s <strong>Menu</strong> (⋮).</li>
                      <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                      <li>Confirm to launch Attenzo full-screen.</li>
                    </>
                  )}
                </ol>
              )}
            </div>
          )}
        </div>

        {/* Startup Setup Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#172554]/60 text-[#1A73E8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Automatic Laptop Boot & Shutdown Setup
            </h3>
          </div>
          <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] leading-relaxed">
            Pin this tab or set it as your browser startup page. Opening your laptop captures login automatically; closing your browser or switching off your laptop saves your logout time and calculates daily working hours.
          </p>
          <button
            type="button"
            onClick={handleCopyStartupUrl}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] bg-[#F8FAFC] dark:bg-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] border border-[#E2E8F0] dark:border-[#334155] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />}
            {copiedUrl ? 'Startup URL Copied' : 'Copy Startup Page URL'}
          </button>
        </div>

        {/* Account Session Card */}
        <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-2xl p-6 space-y-4">
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Signed-in Google Account</p>
            <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mt-1">
              {settings.email || settings.displayName}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#DC2626] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#450A0A]/50 hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/50 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
