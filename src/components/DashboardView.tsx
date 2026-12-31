import { useState } from 'react';
import { ArrowRight, Bell, Lock, Play, Trophy } from 'lucide-react';
import { formatDateTime, formatDurationHuman } from '../lib/format';
import type {
  CompletedGameSummary,
  GamePublic,
  LeaderboardEntry,
  MemberPublic,
  NotificationItem,
} from '../types/kasauti';

interface DashboardViewProps {
  me: MemberPublic;
  members: MemberPublic[];
  activeGame: GamePublic | null;
  history: CompletedGameSummary[];
  leaderboard: LeaderboardEntry[];
  notifications: NotificationItem[];
  unreadCount: number;
  totalGamesPlayed: number;
  onStartKasauti: () => void;
  onJoinGame: () => void;
  onViewHistory: () => void;
  onViewLeaderboard: () => void;
  onOpenNotifications: () => void;
  onSelectHistoryGame: (game: CompletedGameSummary) => void;
}

const HERO_IMG = '/src/assets/images/kasauti_vault_hero_1798721003180.jpg';

export function DashboardView({
  me,
  members,
  activeGame,
  history,
  leaderboard,
  notifications,
  unreadCount,
  totalGamesPlayed,
  onStartKasauti,
  onJoinGame,
  onViewHistory,
  onViewLeaderboard,
  onOpenNotifications,
  onSelectHistoryGame,
}: DashboardViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const onlineCount = members.filter((m) => m.isOnline).length;
  const recentGames = history.slice(0, 4);
  const topLeaders = leaderboard.slice(0, 5);
  const latestGame = history[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border subtle-hairline bg-[#0E1118] min-h-[280px] sm:min-h-[320px] flex items-center">
        {!imgFailed ? (
          <img
            src={HERO_IMG}
            alt="Kasauti midnight studio stage with brushed-gold mystery lockbox"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-right opacity-85"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_50%,rgba(212,168,83,0.18),transparent_55%),linear-gradient(135deg,#0B0E15,#161B28)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B10] via-[#090B10]/88 to-[#090B10]/30" />

        <div className="relative z-10 p-7 sm:p-10 lg:p-12 max-w-2xl">
          <p className="text-xs font-medium text-[#E8C574] tracking-wider uppercase">
            Signed in as {me.name} · {onlineCount} of 8 online
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F5F1E8] leading-[1.1] [text-wrap:balance]">
            WELCOME TO KASAUTI
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#CBD0DC] leading-relaxed">
            The Ultimate Department Guessing Challenge!
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {activeGame ? (
              <button
                type="button"
                onClick={onJoinGame}
                className="h-12 px-7 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {activeGame.isViewerHost ? 'OPEN YOUR LIVE GAME' : 'JOIN LIVE GAME'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartKasauti}
                className="h-12 px-7 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4" />
                <span>START KASAUTI</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNotifications}
              className="h-12 px-5 rounded-xl border border-[#F5F1E8]/15 bg-[#131722]/85 hover:bg-[#191F2D] text-[#F5F1E8] font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Bell className="w-4 h-4 text-[#E8C574]" />
              <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width Key Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="rounded-xl border subtle-hairline bg-[#131722] p-5">
          <div className="text-xs text-[#9BA3B4]">Active Game</div>
          <div className="mt-2 font-display text-2xl font-semibold text-[#F5F1E8]">
            {activeGame ? `Game #${String(activeGame.gameNumber).padStart(2, '0')}` : 'Idle'}
          </div>
          <div className="mt-1 text-xs text-[#9BA3B4]">
            {activeGame ? `Host: ${activeGame.hostName}` : 'Ready to launch'}
          </div>
        </div>

        <div className="rounded-xl border subtle-hairline bg-[#131722] p-5">
          <div className="text-xs text-[#9BA3B4]">Questions Remaining</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#E8C574]">
            {activeGame ? `${activeGame.questionsRemaining} / 20` : '20 / 20'}
          </div>
          <div className="mt-1 text-xs text-[#9BA3B4]">
            {activeGame ? `${activeGame.questionsUsed} answered so far` : 'Max per challenge'}
          </div>
        </div>

        <div className="rounded-xl border subtle-hairline bg-[#131722] p-5">
          <div className="text-xs text-[#9BA3B4]">Total Games Played</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#F5F1E8]">
            {totalGamesPlayed}
          </div>
          <div className="mt-1 text-xs text-[#9BA3B4] truncate">
            {latestGame
              ? latestGame.winnerName
                ? `Last winner: ${latestGame.winnerName}`
                : 'Last round: Game Over'
              : 'No completed games yet'}
          </div>
        </div>

        <div className="rounded-xl border subtle-hairline bg-[#131722] p-5">
          <div className="text-xs text-[#9BA3B4]">Department Online</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#F5F1E8]">
            {onlineCount} / 8
          </div>
          <div className="mt-1 text-xs text-[#9BA3B4]">
            Real-time room presence
          </div>
        </div>
      </section>

      {/* Main Split: Active Challenge & Roster */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Active Game Spotlight */}
          <div className="rounded-2xl border gold-hairline bg-[#131722] p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b subtle-hairline">
              <div>
                <p className="text-xs font-medium text-[#E8C574]">Currently Active Game</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F1E8]">
                  {activeGame
                    ? `Kasauti Challenge #${String(activeGame.gameNumber).padStart(2, '0')}`
                    : 'No Active Challenge Right Now'}
                </h2>
              </div>
              {activeGame && (
                <button
                  type="button"
                  onClick={onJoinGame}
                  className="px-4 py-2.5 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Enter Live Room</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeGame ? (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <div className="text-xs text-[#9BA3B4]">Game Host</div>
                  <div className="mt-1 text-base font-semibold text-[#F5F1E8]">
                    {activeGame.hostName}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#9BA3B4]">Hidden Name</div>
                  <div className="mt-1 text-base font-semibold text-[#E8C574] inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>{activeGame.isViewerHost ? 'Locked (Host View)' : 'SECRET'}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#9BA3B4]">Progress</div>
                  <div className="mt-1 font-mono-tabular text-base font-semibold text-[#F5F1E8]">
                    {activeGame.questionsUsed} / 20 used · {activeGame.guesses.length} guesses
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#9BA3B4] leading-relaxed max-w-lg">
                  Any of the eight team members can start the next round, secretly choose a name, and notify the other seven players in real time.
                </p>
                <button
                  type="button"
                  onClick={onStartKasauti}
                  className="px-5 py-2.5 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  START KASAUTI
                </button>
              </div>
            )}
          </div>

          {/* Previous Game Results */}
          <div className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-5 border-b subtle-hairline flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                Previous Game Results
              </h2>
              <button
                type="button"
                onClick={onViewHistory}
                className="text-xs font-medium text-[#E8C574] hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
              >
                View full history
              </button>
            </div>

            {recentGames.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#9BA3B4]">
                Completed rounds will appear here permanently with revealed hidden names and winners.
              </div>
            ) : (
              <div className="divide-y divide-[#F5F1E8]/8">
                {recentGames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onSelectHistoryGame(game)}
                    className="w-full text-left px-6 py-4 hover:bg-white/[0.03] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-mono-tabular text-[#E8C574] font-medium">
                          #{String(game.gameNumber).padStart(2, '0')}
                        </span>
                        <span className="font-semibold text-[#F5F1E8] truncate">
                          {game.hiddenName}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#9BA3B4]">
                        <span>Host: {game.hostName}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {game.winnerName ? `Winner: ${game.winnerName}` : 'No winner (Game Over)'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">{game.questionsUsed}/20 Qs</span>
                      </div>
                    </div>
                    <div className="text-xs font-mono-tabular text-[#7D8596] shrink-0 sm:text-right">
                      <div>{formatDurationHuman(game.durationSeconds)}</div>
                      <div className="mt-0.5">{formatDateTime(game.endedAt)}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: 8 Team Members & Leaderboard Preview */}
        <div className="lg:col-span-5 space-y-8">
          {/* Department Roster */}
          <div className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-5 border-b subtle-hairline flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                Department Team
              </h2>
              <span className="text-xs font-mono-tabular text-[#9BA3B4]">
                {onlineCount} online
              </span>
            </div>
            <div className="divide-y divide-[#F5F1E8]/8">
              {members.map((member) => {
                const isHost = activeGame?.hostId === member.id;
                const isMe = member.id === me.id;
                return (
                  <div
                    key={member.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 rounded-full bg-[#1C2232] border subtle-hairline flex items-center justify-center text-xs font-semibold text-[#F5F1E8] shrink-0">
                        {member.initials}
                        <span
                          aria-label={member.isOnline ? 'Online' : 'Offline'}
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#131722] ${
                            member.isOnline ? 'bg-emerald-400' : 'bg-[#475066]'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F5F1E8] truncate">
                          {member.name}
                          {isMe && (
                            <span className="ml-1.5 text-xs font-normal text-[#9BA3B4]">(You)</span>
                          )}
                        </div>
                        <div className="text-xs text-[#7D8596] truncate">
                          {member.isOnline ? 'Online' : 'Offline'}
                          {isHost ? ' · Game Host' : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Kasauti Leaderboard Snapshot */}
          <div className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-5 border-b subtle-hairline flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D4A853]" />
                <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                  Top Standings
                </h2>
              </div>
              <button
                type="button"
                onClick={onViewLeaderboard}
                className="text-xs font-medium text-[#E8C574] hover:text-[#F5F1E8] transition-colors whitespace-nowrap"
              >
                Full table
              </button>
            </div>
            <div className="divide-y divide-[#F5F1E8]/8">
              {topLeaders.map((entry) => (
                <div
                  key={entry.memberId}
                  className="px-6 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-xs font-semibold text-[#E8C574] w-5 shrink-0">
                      {String(entry.rank).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-[#F5F1E8] truncate">
                      {entry.memberName}
                    </span>
                  </div>
                  <div className="text-xs font-mono-tabular text-[#CBD0DC] whitespace-nowrap shrink-0">
                    {entry.wins} {entry.wins === 1 ? 'win' : 'wins'} · {entry.winPercentage}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Alerts Snippet */}
          {notifications.length > 0 && unreadCount > 0 && (
            <div className="rounded-2xl border gold-hairline bg-[#D4A853]/[0.06] p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#E8C574]">
                  {unreadCount} unread game {unreadCount === 1 ? 'notification' : 'notifications'}
                </p>
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  className="text-xs font-medium text-[#F5F1E8] underline underline-offset-4 whitespace-nowrap"
                >
                  Open alerts
                </button>
              </div>
              <p className="mt-2 text-xs text-[#CBD0DC] leading-relaxed">
                {notifications[0].message}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
