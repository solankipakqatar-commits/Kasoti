import { Bell, CheckCheck, X, ArrowRight } from 'lucide-react';
import { formatDateTime } from '../lib/format';
import type { NotificationItem } from '../types/kasauti';

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  onClose: () => void;
  onMarkAllRead: () => void;
  onJoinFromNotification: (item: NotificationItem) => void;
}

export function NotificationDrawer({
  open,
  notifications,
  unreadCount,
  onClose,
  onMarkAllRead,
  onJoinFromNotification,
}: NotificationDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close notifications"
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-xs"
      />

      <aside
        role="dialog"
        aria-label="Notifications"
        className="relative z-10 w-full max-w-md h-full bg-[#0E1118] border-l subtle-hairline flex flex-col animate-toast-slide"
      >
        <div className="px-6 py-5 border-b subtle-hairline flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#D4A853]" />
            <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">Notifications</h2>
            {unreadCount > 0 && (
              <span className="text-xs text-[#E8C574] font-mono-tabular">
                {unreadCount} unread
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg hover:bg-white/5 text-[#9BA3B4] hover:text-[#F5F1E8] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="px-6 py-3 border-b subtle-hairline flex justify-end">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-medium text-[#E8C574] hover:text-[#F5F1E8] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-[#F5F1E8]/8">
          {notifications.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Bell className="w-8 h-8 text-[#475066] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#E5DFD3]">No notifications yet</p>
              <p className="mt-1 text-xs text-[#9BA3B4]">
                When another team member starts a Kasauti challenge, your live alert appears here.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isActive = item.gameStatus === 'active';
              return (
                <div
                  key={item.id}
                  className={`px-6 py-5 transition-colors ${
                    item.isRead ? 'bg-transparent' : 'bg-[#D4A853]/[0.05]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#9BA3B4]">
                        <span className="font-mono-tabular">Game #{String(item.gameNumber).padStart(2, '0')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.hostName}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isActive
                              ? 'text-[#E8C574] font-medium'
                              : item.gameStatus === 'won'
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }
                        >
                          {isActive ? 'Live' : item.gameStatus === 'won' ? 'Solved' : 'Game Over'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-[#F5F1E8]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#CBD0DC]">
                        {item.message}
                      </p>
                    </div>
                    {!item.isRead && (
                      <span
                        aria-label="Unread"
                        className="mt-1 w-2 h-2 rounded-full bg-[#D4A853] shrink-0"
                      />
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono-tabular text-[#7D8596]">
                      {formatDateTime(item.createdAt)}
                    </span>
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => onJoinFromNotification(item)}
                        className="px-3.5 py-2 rounded-lg bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span>JOIN GAME</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
