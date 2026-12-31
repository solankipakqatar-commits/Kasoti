import { Trophy } from 'lucide-react';
import { padTwo } from '../lib/format';
import type { LeaderboardEntry } from '../types/kasauti';

interface LeaderboardViewProps {
  leaderboard: LeaderboardEntry[];
  totalGamesPlayed: number;
  myId: string;
}

export function LeaderboardView({ leaderboard, totalGamesPlayed, myId }: LeaderboardViewProps) {
  const podium = leaderboard.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E8C574] tracking-wider uppercase">
            Guessing Rankings
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Kasauti Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[#9BA3B4]">
            Updated automatically after every completed round. Hosting a game never awards a win.
          </p>
        </div>
        <div className="text-sm font-mono-tabular text-[#CBD0DC]">
          {totalGamesPlayed} completed {totalGamesPlayed === 1 ? 'round' : 'rounds'}
        </div>
      </div>

      {/* Top 3 Highlight Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {podium.map((entry, idx) => (
          <div
            key={entry.memberId}
            className={`rounded-2xl border p-6 bg-[#131722] ${
              idx === 0 && entry.wins > 0 ? 'gold-hairline' : 'subtle-hairline'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono-tabular text-xs font-semibold text-[#E8C574]">
                Rank {padTwo(entry.rank)}
              </span>
              {idx === 0 && entry.wins > 0 && <Trophy className="w-4 h-4 text-[#D4A853]" />}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#1C2232] border subtle-hairline flex items-center justify-center text-xs font-semibold text-[#F5F1E8] shrink-0">
                {entry.initials}
              </div>
              <div className="min-w-0">
                <div className="font-display text-xl font-semibold text-[#F5F1E8] truncate">
                  {entry.memberName}
                </div>
                <div className="text-xs text-[#9BA3B4]">
                  {entry.isOnline ? 'Online' : 'Offline'}
                </div>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t subtle-hairline grid grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] text-[#9BA3B4]">Wins</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#E8C574]">
                  {entry.wins}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#9BA3B4]">Win Rate</div>
                <div className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#F5F1E8]">
                  {entry.winPercentage}%
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Complete 8-Member Standings Table */}
      <section className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b subtle-hairline text-xs text-[#9BA3B4]">
                <th className="py-3.5 pl-6 pr-3 font-medium whitespace-nowrap">Rank</th>
                <th className="py-3.5 px-3 font-medium whitespace-nowrap">Team Member</th>
                <th className="py-3.5 px-3 font-medium text-right whitespace-nowrap">Wins</th>
                <th className="py-3.5 px-3 font-medium text-right whitespace-nowrap">Games Participated</th>
                <th className="py-3.5 px-3 font-medium text-right whitespace-nowrap">Correct Guesses</th>
                <th className="py-3.5 px-3 font-medium text-right whitespace-nowrap">Incorrect Guesses</th>
                <th className="py-3.5 px-3 font-medium text-right whitespace-nowrap">Win %</th>
                <th className="py-3.5 pl-3 pr-6 font-medium text-right whitespace-nowrap">
                  Questions Used in Wins
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F1E8]/8 text-sm">
              {leaderboard.map((entry) => {
                const isMe = entry.memberId === myId;
                return (
                  <tr
                    key={entry.memberId}
                    className={isMe ? 'bg-[#D4A853]/[0.05]' : 'hover:bg-white/[0.02] transition-colors'}
                  >
                    <td className="py-4 pl-6 pr-3 font-mono-tabular font-semibold text-[#E8C574] whitespace-nowrap">
                      {padTwo(entry.rank)}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-[#F5F1E8]">{entry.memberName}</span>
                        {isMe && <span className="text-xs text-[#E8C574]">(You)</span>}
                      </div>
                    </td>
                    <td className="py-4 px-3 text-right font-mono-tabular font-semibold text-[#F5F1E8] whitespace-nowrap">
                      {entry.wins}
                    </td>
                    <td className="py-4 px-3 text-right font-mono-tabular text-[#CBD0DC] whitespace-nowrap">
                      {entry.gamesParticipated}
                    </td>
                    <td className="py-4 px-3 text-right font-mono-tabular text-emerald-300 whitespace-nowrap">
                      {entry.correctGuesses}
                    </td>
                    <td className="py-4 px-3 text-right font-mono-tabular text-rose-300 whitespace-nowrap">
                      {entry.incorrectGuesses}
                    </td>
                    <td className="py-4 px-3 text-right font-mono-tabular text-[#E5DFD3] whitespace-nowrap">
                      {entry.winPercentage}%
                    </td>
                    <td className="py-4 pl-3 pr-6 text-right font-mono-tabular text-[#9BA3B4] whitespace-nowrap">
                      {entry.winningQuestionsTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
