import { useState } from 'react';
import { History, X, CheckCircle2, XCircle } from 'lucide-react';
import {
  formatClockTime,
  formatDateTime,
  formatDurationHuman,
  getAnswerStyle,
  padTwo,
} from '../lib/format';
import type { CompletedGameSummary } from '../types/kasauti';

interface HistoryViewProps {
  history: CompletedGameSummary[];
  initialSelectedGame?: CompletedGameSummary | null;
  onClearInitialSelection?: () => void;
}

export function HistoryView({
  history,
  initialSelectedGame,
  onClearInitialSelection,
}: HistoryViewProps) {
  const [selected, setSelected] = useState<CompletedGameSummary | null>(
    initialSelectedGame ?? null
  );

  const activeSelection = selected ?? initialSelectedGame ?? null;

  function closeModal() {
    setSelected(null);
    onClearInitialSelection?.();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E8C574] tracking-wider uppercase">
            Permanent Archive
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            Kasauti Game History
          </h1>
          <p className="mt-2 text-sm text-[#9BA3B4]">
            Completed rounds reveal the hidden name, winner, duration, and full question-and-guess transcript.
          </p>
        </div>
        <div className="text-sm font-mono-tabular text-[#CBD0DC]">
          {history.length} {history.length === 1 ? 'game' : 'games'} recorded
        </div>
      </div>

      <section className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
        {history.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <History className="w-10 h-10 text-[#475066] mx-auto mb-3" />
            <p className="text-base font-medium text-[#F5F1E8]">No completed games yet</p>
            <p className="mt-1 text-sm text-[#9BA3B4]">
              Once a Kasauti round finishes by correct guess or after 20 questions, its full record will be stored here permanently.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b subtle-hairline text-xs text-[#9BA3B4]">
                  <th className="py-3.5 pl-6 pr-3 font-medium whitespace-nowrap">Game #</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Hidden Name</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Game Host</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Winner</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Questions</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Duration</th>
                  <th className="py-3.5 px-3 font-medium whitespace-nowrap">Status</th>
                  <th className="py-3.5 pl-3 pr-6 font-medium whitespace-nowrap">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F1E8]/8 text-sm">
                {history.map((game) => (
                  <tr
                    key={game.id}
                    onClick={() => setSelected(game)}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <td className="py-4 pl-6 pr-3 font-mono-tabular font-semibold text-[#E8C574] whitespace-nowrap">
                      #{padTwo(game.gameNumber)}
                    </td>
                    <td className="py-4 px-3 font-semibold text-[#F5F1E8] whitespace-nowrap">
                      {game.hiddenName}
                    </td>
                    <td className="py-4 px-3 text-[#CBD0DC] whitespace-nowrap">
                      {game.hostName}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      {game.winnerName ? (
                        <span className="text-emerald-300 font-medium">{game.winnerName}</span>
                      ) : (
                        <span className="text-[#7D8596]">—</span>
                      )}
                    </td>
                    <td className="py-4 px-3 font-mono-tabular text-[#CBD0DC] whitespace-nowrap">
                      {game.questionsUsed} / 20
                    </td>
                    <td className="py-4 px-3 font-mono-tabular text-[#CBD0DC] whitespace-nowrap">
                      {formatDurationHuman(game.durationSeconds)}
                    </td>
                    <td className="py-4 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          game.status === 'won' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {game.status === 'won' ? 'Solved' : 'Game Over'}
                      </span>
                    </td>
                    <td className="py-4 pl-3 pr-6 text-xs font-mono-tabular text-[#7D8596] whitespace-nowrap">
                      {formatDateTime(game.endedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Transcript Detail Modal */}
      {activeSelection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close transcript"
            onClick={closeModal}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-3xl max-h-[88vh] rounded-2xl bg-[#111520] border gold-hairline flex flex-col overflow-hidden animate-modal-rise"
          >
            <div className="px-6 py-5 border-b subtle-hairline flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-mono-tabular text-[#E8C574]">
                  Game #{padTwo(activeSelection.gameNumber)} ·{' '}
                  {activeSelection.status === 'won' ? 'Solved' : 'Game Over'}
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8]">
                  {activeSelection.hiddenName}
                </h2>
                <p className="mt-1 text-xs text-[#9BA3B4]">
                  Host: {activeSelection.hostName}
                  {activeSelection.winnerName ? ` · Winner: ${activeSelection.winnerName}` : ''}
                  {` · ${activeSelection.questionsUsed}/20 questions · ${formatDurationHuman(activeSelection.durationSeconds)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="w-9 h-9 rounded-lg hover:bg-white/5 text-[#9BA3B4] hover:text-[#F5F1E8] flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#F5F1E8] mb-2">Participants</h3>
                <p className="text-xs text-[#CBD0DC] leading-relaxed">
                  {activeSelection.participantNames.length > 0
                    ? activeSelection.participantNames.join(', ')
                    : 'No guessers recorded'}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F5F1E8] mb-3">
                  Questions ({activeSelection.questions.filter((q) => q.status === 'answered').length})
                </h3>
                {activeSelection.questions.filter((q) => q.status === 'answered').length === 0 ? (
                  <p className="text-xs text-[#7D8596]">No questions were answered in this round.</p>
                ) : (
                  <div className="divide-y divide-[#F5F1E8]/8 rounded-xl border subtle-hairline bg-[#0B0E15]">
                    {activeSelection.questions
                      .filter((q) => q.status === 'answered')
                      .sort((a, b) => (a.questionNumber ?? 0) - (b.questionNumber ?? 0))
                      .map((q) => {
                        const ans = getAnswerStyle(q.answer);
                        return (
                          <div
                            key={q.id}
                            className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                          >
                            <div className="min-w-0">
                              <span className="font-mono-tabular text-xs font-semibold text-[#E8C574] mr-2">
                                {padTwo(q.questionNumber ?? 0)}
                              </span>
                              <span className="text-[#F5F1E8]">{q.text}</span>
                              <span className="block sm:inline sm:ml-2 text-xs text-[#7D8596]">
                                — {q.askedByName}
                              </span>
                            </div>
                            <span
                              className={`inline-block self-start sm:self-center px-2.5 py-0.5 rounded border text-[11px] font-semibold shrink-0 ${ans.className}`}
                            >
                              {ans.label}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F5F1E8] mb-3">
                  Submitted Guesses ({activeSelection.guesses.length})
                </h3>
                {activeSelection.guesses.length === 0 ? (
                  <p className="text-xs text-[#7D8596]">No guesses were submitted in this round.</p>
                ) : (
                  <div className="divide-y divide-[#F5F1E8]/8 rounded-xl border subtle-hairline bg-[#0B0E15]">
                    {activeSelection.guesses.map((g) => (
                      <div
                        key={g.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#F5F1E8]">{g.guessText}</span>
                          <span className="ml-2 text-xs text-[#9BA3B4]">
                            by {g.guessedByName} · {formatClockTime(g.submittedAt)}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            g.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {g.isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Correct</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Incorrect</span>
                            </>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
