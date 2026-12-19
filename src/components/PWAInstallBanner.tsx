import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  hasMobileBottomNav?: boolean;
}

export function PWAInstallBanner({ hasMobileBottomNav = false }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, isIOS, isMobile, isDismissed, install, dismissBanner } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Never show when already installed as standalone app or dismissed recently
  if (isInstalled || isDismissed) return null;

  // Notify automatically on mobile visits (Android, iOS, or any installable browser)
  const shouldNotify = isInstallable || isMobile;
  if (!shouldNotify) return null;

  const bottomOffsetClass = hasMobileBottomNav
    ? 'bottom-[74px] md:bottom-5'
    : 'bottom-5';

  return (
    <>
      <div
        role="region"
        aria-label="Install Attenzo mobile app"
        className={`no-print fixed left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm ${bottomOffsetClass} z-50 bg-white dark:bg-[#0F172A] border border-[#BFDBFE] dark:border-[#1E40AF] rounded-2xl shadow-xl p-4 flex items-start gap-3 transition-colors`}
      >
        <div className="w-10 h-10 rounded-xl bg-[#1A73E8] text-white flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Install Attenzo App
          </p>
          <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] mt-0.5 leading-snug">
            {isInstallable
              ? 'Add Attenzo to your home screen for instant full-screen access.'
              : isIOS
                ? 'Install Attenzo on your iPhone or iPad for a native app experience.'
                : 'Open browser menu and tap Add to Home screen to install Attenzo.'}
          </p>

          <div className="mt-3 flex items-center gap-2">
            {isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-xl transition-colors whitespace-nowrap"
              >
                {isIOS ? <Share className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                How to Install
              </button>
            )}
            <button
              type="button"
              onClick={dismissBanner}
              className="px-3 py-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] rounded-xl transition-colors"
            >
              Later
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Dismiss install notification"
          className="p-1 text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] rounded-lg transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Attenzo instructions"
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-[#111827] dark:text-[#F8FAFC]">
                {isIOS ? 'Install on iPhone / iPad' : 'Install on Mobile Browser'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close instructions"
                className="p-1 text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#374151] dark:text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> in the top-right corner to launch Attenzo as an app.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#374151] dark:text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                <li>
                  Tap your browser&apos;s <strong>Menu</strong> icon (three dots).
                </li>
                <li>
                  Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
                <li>
                  Confirm to place <strong>Attenzo</strong> on your home screen.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl text-sm font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
