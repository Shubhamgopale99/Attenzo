import { useState } from 'react';
import { ArrowRight, BellRing, Clock, FileSpreadsheet, Laptop, ShieldCheck } from 'lucide-react';
import { ATTENZO_DARK_LOGO_URL } from '../utils/attendanceUtils';
import { Footer } from './Footer';

const BACKGROUND_VIDEO_ID = 'Jox6R5-rIH0';
const BACKGROUND_VIDEO_URL = `https://www.youtube-nocookie.com/embed/${BACKGROUND_VIDEO_ID}?autoplay=1&mute=1&loop=1&playlist=${BACKGROUND_VIDEO_ID}&controls=0&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&disablekb=1&fs=0`;

interface SignInScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.996 11.996 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.996 11.996 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.996 11.996 0 0 0 1.29 6.62l3.99 3.14C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export function SignInScreen({
  onSignIn,
  isSigningIn,
  authError,
}: SignInScreenProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#020617] text-white flex flex-col">
      {/* Full-bleed looping muted YouTube background video */}
      <div
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#020617]"
        aria-hidden="true"
      >
        <iframe
          src={BACKGROUND_VIDEO_URL}
          title="Background showcase video"
          allow="autoplay; encrypted-media; picture-in-picture"
          tabIndex={-1}
          loading="eager"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 min-w-full min-h-full w-[177.78vh] h-[56.25vw] max-w-none border-0 opacity-75"
        />
        {/* Layered dark scrim & vignette so foreground copy stays razor sharp */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#020617]/82 via-[#0B1120]/66 to-[#020617]/85" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(2,6,23,0.62)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/92 via-transparent to-[#020617]/55" />
      </div>

      {/* Minimal Header — Logo + Single Sign-In Action */}
      <header className="relative z-10 border-b border-white/10 bg-[#020617]/45">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <span className="inline-flex items-center shrink-0">
            {!logoError ? (
              <span className="h-10 sm:h-11 w-28 sm:w-32 overflow-hidden rounded-lg flex items-center justify-center bg-[#0D1524]/85 border border-white/15">
                <img
                  src={ATTENZO_DARK_LOGO_URL}
                  alt="Attenzo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-auto object-cover"
                />
              </span>
            ) : (
              <span className="text-xl font-semibold tracking-tight text-white">
                Attenzo
              </span>
            )}
          </span>

          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#0F172A] bg-white hover:bg-slate-100 disabled:opacity-60 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GoogleIcon />
            <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Hero Copy & Primary Sign-In */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-sm font-semibold tracking-wide text-[#60A5FA] uppercase">
              Attenzo — Smart Attendance. Simplified.
            </p>
            <h1
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_18px_rgba(2,6,23,0.75)]"
              style={{ textWrap: 'balance' }}
            >
              From daily login to leadership report—in one click.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl drop-shadow-[0_1px_10px_rgba(2,6,23,0.7)]">
              A corporate daily attendance app that captures check-ins on login, tracks working hours and overtime, sends smart reminders, and exports executive-ready Excel and PDF summaries.
            </p>

            {authError && (
              <div className="p-4 rounded-xl bg-[#450A0A]/85 border border-[#EF4444]/40 text-sm text-[#FCA5A5] max-w-xl">
                {authError}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#0F172A] bg-white hover:bg-slate-100 disabled:opacity-60 rounded-xl shadow-lg shadow-black/35 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GoogleIcon />
                <span>{isSigningIn ? 'Connecting Google Account...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4 text-[#1A73E8]" />
              </button>

              <span className="inline-flex items-center gap-2 text-xs text-slate-200/90 drop-shadow-[0_1px_8px_rgba(2,6,23,0.8)]">
                <ShieldCheck className="w-4 h-4 text-[#4ADE80] shrink-0" />
                Private to your Google account · Synced across devices
              </span>
            </div>
          </div>

          {/* Translucent Feature Overview Card */}
          <div className="lg:col-span-5 bg-[#0B1120]/74 border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/45 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-white/10">
              {!logoError ? (
                <div className="w-40 sm:w-44 h-16 sm:h-[72px] overflow-hidden rounded-xl flex items-center justify-center bg-[#0D1524] border border-white/15 shrink-0">
                  <img
                    src={ATTENZO_DARK_LOGO_URL}
                    alt="Attenzo — Smart Attendance. Simplified."
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="w-full h-auto object-cover"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#172554] text-[#60A5FA] flex items-center justify-center shrink-0">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <span className="text-xl font-semibold text-white">Attenzo</span>
                </div>
              )}

              <div className="sm:text-right">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Daily Session
                </p>
                <p className="text-xs font-mono text-[#60A5FA] tabular-nums mt-0.5">
                  09:00 In · 18:00 Out · OT
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#1E3A8A]/45 border border-[#3B82F6]/25 text-[#60A5FA] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Auto Boot Check-In & Switch-Off Logout
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    Logs your arrival on first daily open, auto-calculates overtime after 6:00 PM while your device is active, and captures switch-off logout.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#14532D]/45 border border-[#22C55E]/25 text-[#4ADE80] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    10:00 AM & 6:00 PM Daily Reminders
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    Prompts at 10:00 AM for attendance confirmation and at 6:00 PM with a one-tap real-time logout action.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#78350F]/45 border border-[#F59E0B]/25 text-[#FBBF24] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Presentable Excel & PDF Reports
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    Export formatted .xlsx workbooks and polished PDF summaries for Monthly, Quarterly, and Yearly periods.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Integrated Developer Footer over Background Video */}
      <Footer hasMobileBottomNav={false} variant="overlay" />
    </div>
  );
}
