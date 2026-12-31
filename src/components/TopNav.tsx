import { Bell, LogOut } from 'lucide-react';
import type { MemberPublic } from '../types/kasauti';

export type AppView = 'dashboard' | 'room' | 'history' | 'leaderboard';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  me: MemberPublic;
  unreadCount: number;
  hasActiveGame: boolean;
  onOpenNotifications: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'room', label: 'Live Room' },
  { id: 'history', label: 'History' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export function TopNav({
  activeView,
  onNavigate,
  me,
  unreadCount,
  hasActiveGame,
  onOpenNotifications,
  onLogout,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b subtle-hairline bg-[#090B10]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F5F1E8] hover:text-[#E8C574] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded-md"
        >
          KASAUTI
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 lg:gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded-sm ${
                  isActive ? 'text-[#E8C574]' : 'text-[#9BA3B4] hover:text-[#F5F1E8]'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'room' && hasActiveGame && (
                  <span
                    aria-label="Live game in progress"
                    className="inline-block ml-2 w-1.5 h-1.5 rounded-full bg-[#D4A853] align-middle"
                  />
                )}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#D4A853]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notification trigger, current member identity & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            className="relative w-10 h-10 rounded-lg border subtle-hairline bg-[#131722] hover:bg-[#191F2D] text-[#E5DFD3] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] shrink-0"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D4A853] text-[#090B10] font-mono-tabular text-[11px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onLogout}
            title={`Sign out (${me.name})`}
            className="h-10 px-3 sm:px-4 rounded-lg border subtle-hairline bg-[#131722] hover:bg-[#191F2D] text-[#E5DFD3] hover:text-[#F5F1E8] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <span className="hidden sm:inline max-w-[120px] truncate">{me.name}</span>
            <LogOut className="w-3.5 h-3.5 text-[#9BA3B4]" />
            <span className="sm:hidden">Sign out</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip (compact, keeps sticky total well under 15% cap) */}
      <nav
        aria-label="Mobile"
        className="md:hidden border-t subtle-hairline px-2 flex items-center justify-between"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 py-2.5 text-xs font-medium text-center transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive
                  ? 'text-[#E8C574] border-[#D4A853]'
                  : 'text-[#9BA3B4] border-transparent hover:text-[#F5F1E8]'
              }`}
            >
              {item.label}
              {item.id === 'room' && hasActiveGame ? ' ·' : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
