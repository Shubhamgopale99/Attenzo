import { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Settings,
  Share2,
} from 'lucide-react';
import {
  ATTENZO_DARK_LOGO_URL,
  ATTENZO_LIGHT_LOGO_URL,
} from '../utils/attendanceUtils';

export type WorkspaceTab = 'overview' | 'calendar' | 'summaries' | 'settings';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenShare: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'summaries', label: 'Summaries', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function TopBar({ activeTab, onSelectTab, onOpenShare }: TopBarProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <>
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#1E293B] transition-colors pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            aria-label="Attenzo home"
            className="inline-flex items-center text-lg sm:text-xl font-semibold tracking-tight text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] rounded-lg"
          >
            {!logoError ? (
              <span className="h-9 w-24 sm:h-10 sm:w-32 overflow-hidden rounded-lg flex items-center justify-center bg-white dark:bg-[#0D1524] border border-[#E2E8F0] dark:border-[#1E293B] shrink-0">
                <img
                  src={ATTENZO_LIGHT_LOGO_URL}
                  alt="Attenzo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-auto object-cover block dark:hidden"
                />
                <img
                  src={ATTENZO_DARK_LOGO_URL}
                  alt="Attenzo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-auto object-cover hidden dark:block"
                />
              </span>
            ) : (
              <span>Attenzo</span>
            )}
          </button>

          {/* Desktop / Tablet navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A73E8] rounded-sm ${
                    isActive
                      ? 'text-[#1A73E8] dark:text-[#60A5FA]'
                      : 'text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1A73E8] dark:bg-[#60A5FA] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenShare}
              aria-label="Share Report"
              className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1A73E8] hover:bg-[#1557B0] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1A73E8]"
            >
              <Share2 className="w-4 h-4 sm:hidden" />
              <span className="hidden sm:inline">Share Report</span>
              <span className="sm:hidden">Share</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab navigation (native app feel on phones) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print md:hidden fixed inset-x-0 bottom-0 z-30 bg-white dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-[#1E293B] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_rgba(15,23,42,0.12)]"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#1A73E8] dark:text-[#60A5FA]'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
