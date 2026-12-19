import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed top-[72px] left-1/2 -translate-x-1/2 z-[55] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#D97706] text-white text-xs font-medium shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      Offline mode — showing cached app shell
    </div>
  );
}
