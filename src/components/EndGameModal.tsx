import { useState } from 'react';
import { Trophy, LockOpen, X, ArrowRight } from 'lucide-react';
import { formatDurationHuman } from '../lib/format';
import type { CompletedGameSummary } from '../types/kasauti';

interface EndGameModalProps {
  completedGame: CompletedGameSummary | null;
  onClose: () => void;
  onPlayAgain: () => void;
}

const TROPHY_IMG = '/src/assets/images/kasauti_trophy_reveal_1798721003302.jpg';
const GAMEOVER_IMG = '/src/assets/images/kasauti_gameover_vault_1798721004703.jpg';

const SHIMMER_PIECES = [
  { left: '12%', delay: '0ms', color: '#E8C574' },
  { left: '24%', delay: '180ms', color: '#34D399' },
  { left: '38%', delay: '90ms', color: '#F5F1E8' },
  { left: '52%', delay: '260ms', color: '#D4A853' },
  { left: '66%', delay: '140ms', color: '#E8C574' },
  { left: '78%', delay: '320ms', color: '#34D399' },
  { left: '88%', delay: '60ms', color: '#F5F1E8' },
];

export function EndGameModal({ completedGame, onClose, onPlayAgain }: EndGameModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!completedGame) return null;

  const isWin = completedGame.status === 'won';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <button
        type="button"
        aria-label="Close reveal"
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full max-w-2xl rounded-2xl overflow-hidden bg-[#111520] border shadow-2xl animate-modal-rise my-auto ${
          isWin ? 'gold-hairline' : 'border-rose-400/30'
        }`}
      >
        {isWin && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden z-20">
            {SHIMMER_PIECES.map((piece, idx) => (
              <span
                key={idx}
                className="absolute top-2 w-2 h-3 rounded-xs animate-shimmer-drop"
                style={{
                  left: piece.left,
                  animationDelay: piece.delay,
                  backgroundColor: piece.color,
                }}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-lg bg-black/40 hover:bg-black/65 text-[#E5DFD3] flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-5 relative min-h-[200px] sm:min-h-[340px] bg-[#0B0E15]">
            {!imgFailed ? (
              <img
                src={isWin ? TROPHY_IMG : GAMEOVER_IMG}
                alt={isWin ? 'Golden Kasauti winner trophy' : 'Opened empty Kasauti vault'}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E15]">
                {isWin ? (
                  <Trophy className="w-16 h-16 text-[#D4A853]" />
                ) : (
                  <LockOpen className="w-16 h-16 text-rose-300" />
                )}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111520] via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#111520]" />
          </div>

          <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p
                className={`text-xs font-semibold tracking-wider uppercase ${
                  isWin ? 'text-[#E8C574]' : 'text-rose-300'
                }`}
              >
                {isWin ? 'CONGRATULATIONS!' : '20 QUESTIONS COMPLETED!'}
              </p>

              <h2 className="mt-2 font-display text-3xl font-semibold text-[#F5F1E8] leading-tight">
                {isWin ? 'YOU CRACKED KASAUTI!' : 'GAME OVER!'}
              </h2>

              <p className="mt-2 text-sm text-[#CBD0DC] leading-relaxed">
                {isWin
                  ? 'Brilliant guessing! You solved the mystery!'
                  : 'Nobody could identify the hidden name! The mystery remains undefeated! Better luck next time.'}
              </p>

              <div className="mt-6 rounded-xl bg-[#0B0E15] border subtle-hairline p-4">
                <div className="text-[11px] uppercase tracking-wider text-[#9BA3B4]">
                  Hidden Name Revealed
                </div>
                <div className="mt-1 font-display text-2xl font-semibold text-[#E8C574] break-words">
                  {completedGame.hiddenName}
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {isWin && (
                  <div>
                    <dt className="text-xs text-[#9BA3B4]">Winner</dt>
                    <dd className="font-semibold text-emerald-300">{completedGame.winnerName}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-[#9BA3B4]">Game Host</dt>
                  <dd className="font-medium text-[#F5F1E8]">{completedGame.hostName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9BA3B4]">
                    {isWin ? 'Total Questions Used' : 'Questions Asked'}
                  </dt>
                  <dd className="font-mono-tabular font-semibold text-[#F5F1E8]">
                    {completedGame.questionsUsed} / 20
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9BA3B4]">
                    {isWin ? 'Time Taken' : 'Final Game Duration'}
                  </dt>
                  <dd className="font-mono-tabular font-semibold text-[#F5F1E8]">
                    {formatDurationHuman(completedGame.durationSeconds)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[#9BA3B4]">
                    {isWin ? `Total Participants (${completedGame.participantNames.length})` : 'Participants'}
                  </dt>
                  <dd className="mt-0.5 text-xs text-[#CBD0DC] leading-relaxed">
                    {completedGame.participantNames.length > 0
                      ? completedGame.participantNames.join(', ')
                      : 'Only host joined'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 h-11 px-5 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>PLAY AGAIN</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-11 px-4 rounded-xl border subtle-hairline text-xs font-medium text-[#CBD0DC] hover:text-[#F5F1E8] hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
