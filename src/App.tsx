import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, X } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { EndGameModal } from './components/EndGameModal';
import { HistoryView } from './components/HistoryView';
import { LeaderboardView } from './components/LeaderboardView';
import { LiveRoomView } from './components/LiveRoomView';
import { LoginView } from './components/LoginView';
import { NotificationDrawer } from './components/NotificationDrawer';
import { StartGameModal } from './components/StartGameModal';
import { TopNav, type AppView } from './components/TopNav';
import {
  fetchState,
  getInMemoryToken,
  joinActiveGame,
  logout,
  markNotificationsRead,
} from './lib/api';
import {
  playAnswerTick,
  playGameOverTone,
  playNewGameChime,
  playQuestionSent,
  playWinFanfare,
  playWrongGuess,
  setAudioMuted,
} from './lib/audio';
import type {
  AppBootstrapPayload,
  CompletedGameSummary,
  NotificationItem,
  ServerEvent,
} from './types/kasauti';

interface LiveAlertToast {
  id: string;
  title: string;
  message: string;
  canJoin: boolean;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [appState, setAppState] = useState<AppBootstrapPayload | null>(null);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [showStartModal, setShowStartModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [endGameReveal, setEndGameReveal] = useState<CompletedGameSummary | null>(null);
  const [historyFocusGame, setHistoryFocusGame] = useState<CompletedGameSummary | null>(null);
  const [liveToast, setLiveToast] = useState<LiveAlertToast | null>(null);
  const [audioMuted, setAudioMutedState] = useState(false);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(false);

  const showToast = useCallback((toast: LiveAlertToast) => {
    setLiveToast(toast);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setLiveToast(null);
    }, 8500);
  }, []);

  const syncServerClock = useCallback((serverNowIso: string | undefined) => {
    if (!serverNowIso) return;
    const ms = new Date(serverNowIso).getTime();
    if (!Number.isNaN(ms)) {
      setServerClockOffsetMs(ms - Date.now());
    }
  }, []);

  const applyBootstrap = useCallback(
    (payload: AppBootstrapPayload) => {
      setAppState(payload);
      syncServerClock(payload.serverNow);
    },
    [syncServerClock]
  );

  // Attempt restoring remembered HttpOnly cookie session on initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const state = await fetchState();
        if (!cancelled) {
          applyBootstrap(state);
        }
      } catch {
        // Not signed in yet
      } finally {
        if (!cancelled) {
          setBooting(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyBootstrap]);

  // WebSocket lifecycle tied to authenticated member session
  const memberId = appState?.me.id ?? null;

  useEffect(() => {
    if (!memberId) {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    shouldReconnectRef.current = true;
    let attempt = 0;

    const connect = () => {
      if (!shouldReconnectRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const socket = new WebSocket(url);
      wsRef.current = socket;

      socket.onopen = () => {
        attempt = 0;
        const token = getInMemoryToken();
        if (token) {
          socket.send(JSON.stringify({ type: 'auth', token }));
        }
      };

      socket.onmessage = (evt) => {
        let msg: ServerEvent;
        try {
          msg = JSON.parse(evt.data) as ServerEvent;
        } catch {
          return;
        }

        switch (msg.type) {
          case 'state:sync':
            applyBootstrap(msg.payload);
            break;

          case 'presence:update': {
            const onlineSet = new Set(msg.onlineMemberIds);
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                me: { ...prev.me, isOnline: onlineSet.has(prev.me.id) },
                members: prev.members.map((m) => ({ ...m, isOnline: onlineSet.has(m.id) })),
                leaderboard: prev.leaderboard.map((entry) => ({
                  ...entry,
                  isOnline: onlineSet.has(entry.memberId),
                })),
              };
            });
            break;
          }

          case 'game:updated':
            syncServerClock(msg.serverNow);
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                activeGame: msg.activeGame,
                lastCompletedGame: msg.lastCompletedGame ?? prev.lastCompletedGame,
                totalGamesPlayed: msg.totalGamesPlayed,
              };
            });
            break;

          case 'game:started':
            syncServerClock(msg.serverNow);
            setEndGameReveal(null);
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                activeGame: msg.activeGame,
              };
            });
            if (msg.notification) {
              playNewGameChime();
              showToast({
                id: msg.notification.id,
                title: msg.notification.title,
                message: msg.notification.message,
                canJoin: true,
              });
            }
            break;

          case 'question:asked':
            playQuestionSent();
            setAppState((prev) => {
              if (!prev) return prev;
              return { ...prev, activeGame: msg.activeGame };
            });
            break;

          case 'question:answered':
            playAnswerTick();
            setAppState((prev) => {
              if (!prev) return prev;
              return { ...prev, activeGame: msg.activeGame };
            });
            break;

          case 'guess:submitted':
            if (!msg.guess.isCorrect) {
              playWrongGuess();
            }
            setAppState((prev) => {
              if (!prev) return prev;
              return { ...prev, activeGame: msg.activeGame };
            });
            break;

          case 'game:won':
            syncServerClock(msg.serverNow);
            playWinFanfare();
            setLiveToast(null);
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                activeGame: null,
                lastCompletedGame: msg.completed,
                history: msg.history,
                leaderboard: msg.leaderboard,
                totalGamesPlayed: msg.totalGamesPlayed,
              };
            });
            setEndGameReveal(msg.completed);
            break;

          case 'game:over':
            syncServerClock(msg.serverNow);
            playGameOverTone();
            setLiveToast(null);
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                activeGame: null,
                lastCompletedGame: msg.completed,
                history: msg.history,
                leaderboard: msg.leaderboard,
                totalGamesPlayed: msg.totalGamesPlayed,
              };
            });
            setEndGameReveal(msg.completed);
            break;

          case 'notifications:updated':
            setAppState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                notifications: msg.notifications,
                unreadCount: msg.unreadCount,
              };
            });
            break;

          case 'toast':
            showToast({
              id: String(Date.now()),
              title: msg.level === 'success' ? 'Update' : 'Kasauti',
              message: msg.message,
              canJoin: false,
            });
            break;
        }
      };

      socket.onclose = () => {
        if (!shouldReconnectRef.current) return;
        const delay = Math.min(8000, 800 * Math.pow(1.6, attempt));
        attempt += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [memberId, applyBootstrap, showToast, syncServerClock]);

  const handleToggleAudio = () => {
    setAudioMutedState((prev) => {
      const next = !prev;
      setAudioMuted(next);
      return next;
    });
  };

  const handleJoinLiveGame = async () => {
    setLiveToast(null);
    setShowNotifications(false);
    setActiveView('room');
    if (appState?.activeGame && !appState.activeGame.isViewerHost) {
      try {
        await joinActiveGame();
      } catch {
        // Already viewing live room via WebSocket state
      }
    }
  };

  const handleJoinFromNotification = async (item: NotificationItem) => {
    try {
      await markNotificationsRead(item.id);
    } catch {
      // Ignore read error during navigation
    }
    await handleJoinLiveGame();
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await markNotificationsRead();
      setAppState((prev) =>
        prev ? { ...prev, notifications: res.notifications, unreadCount: res.unreadCount } : prev
      );
    } catch {
      // Ignore transient error
    }
  };

  const handleLogout = async () => {
    shouldReconnectRef.current = false;
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    await logout();
    setAppState(null);
    setEndGameReveal(null);
    setShowNotifications(false);
    setShowStartModal(false);
    setLiveToast(null);
    setActiveView('dashboard');
  };

  const handleStartKasauti = () => {
    if (appState?.activeGame) {
      handleJoinLiveGame();
      return;
    }
    setEndGameReveal(null);
    setShowStartModal(true);
  };

  if (booting) {
    return (
      <div className="min-h-screen stage-backdrop flex items-center justify-center">
        <div className="text-center">
          <div className="font-display text-3xl font-semibold text-[#F5F1E8] tracking-tight">
            KASAUTI
          </div>
          <p className="mt-2 text-xs text-[#9BA3B4]">Unlocking the mystery room...</p>
        </div>
      </div>
    );
  }

  if (!appState) {
    return (
      <LoginView
        onSuccess={(payload) => {
          applyBootstrap(payload);
          setActiveView(payload.activeGame ? 'room' : 'dashboard');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen stage-backdrop flex flex-col">
      <TopNav
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          if (view === 'room' && appState.activeGame && !appState.activeGame.isViewerHost) {
            joinActiveGame().catch(() => {});
          }
        }}
        me={appState.me}
        unreadCount={appState.unreadCount}
        hasActiveGame={Boolean(appState.activeGame)}
        onOpenNotifications={() => setShowNotifications(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeView === 'dashboard' && (
          <DashboardView
            me={appState.me}
            members={appState.members}
            activeGame={appState.activeGame}
            history={appState.history}
            leaderboard={appState.leaderboard}
            notifications={appState.notifications}
            unreadCount={appState.unreadCount}
            totalGamesPlayed={appState.totalGamesPlayed}
            onStartKasauti={handleStartKasauti}
            onJoinGame={handleJoinLiveGame}
            onViewHistory={() => setActiveView('history')}
            onViewLeaderboard={() => setActiveView('leaderboard')}
            onOpenNotifications={() => setShowNotifications(true)}
            onSelectHistoryGame={(game) => {
              setHistoryFocusGame(game);
              setActiveView('history');
            }}
          />
        )}

        {activeView === 'room' && (
          <LiveRoomView
            me={appState.me}
            members={appState.members}
            activeGame={appState.activeGame}
            serverClockOffsetMs={serverClockOffsetMs}
            audioMuted={audioMuted}
            onToggleAudio={handleToggleAudio}
            onStartKasauti={handleStartKasauti}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            history={appState.history}
            initialSelectedGame={historyFocusGame}
            onClearInitialSelection={() => setHistoryFocusGame(null)}
          />
        )}

        {activeView === 'leaderboard' && (
          <LeaderboardView
            leaderboard={appState.leaderboard}
            totalGamesPlayed={appState.totalGamesPlayed}
            myId={appState.me.id}
          />
        )}
      </main>

      <footer className="border-t subtle-hairline mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#7D8596]">
          <span>KASAUTI · Private Department Guessing Challenge</span>
          <span>Eight authorized members · Real-time synchronized room</span>
        </div>
      </footer>

      {/* Private Host Start Game Modal */}
      <StartGameModal
        open={showStartModal}
        hostName={appState.me.name}
        onClose={() => setShowStartModal(false)}
        onStarted={(game) => {
          setShowStartModal(false);
          setAppState((prev) => (prev ? { ...prev, activeGame: game } : prev));
          setActiveView('room');
        }}
      />

      {/* Notifications Drawer */}
      <NotificationDrawer
        open={showNotifications}
        notifications={appState.notifications}
        unreadCount={appState.unreadCount}
        onClose={() => setShowNotifications(false)}
        onMarkAllRead={handleMarkAllRead}
        onJoinFromNotification={handleJoinFromNotification}
      />

      {/* Winner Celebration / Game Over Reveal Modal */}
      <EndGameModal
        completedGame={endGameReveal}
        onClose={() => setEndGameReveal(null)}
        onPlayAgain={handleStartKasauti}
      />

      {/* Real-Time Pop-In Game Start Alert Toast */}
      {liveToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl border gold-hairline bg-[#131722] p-5 shadow-2xl animate-toast-slide"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-[#E8C574]">
              <Bell className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold tracking-wider uppercase">
                {liveToast.title}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="Dismiss notification"
              className="text-[#9BA3B4] hover:text-[#F5F1E8] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#E5DFD3]">{liveToast.message}</p>
          {liveToast.canJoin && (
            <button
              type="button"
              onClick={() => {
                markNotificationsRead(liveToast.id).catch(() => {});
                handleJoinLiveGame();
              }}
              className="mt-4 h-9 px-4 rounded-lg bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>JOIN GAME</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
