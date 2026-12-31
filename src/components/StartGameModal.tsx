import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { ApiError, startGame } from '../lib/api';
import type { GamePublic } from '../types/kasauti';

interface StartGameModalProps {
  open: boolean;
  hostName: string;
  onClose: () => void;
  onStarted: (game: GamePublic) => void;
}

export function StartGameModal({ open, hostName, onClose, onStarted }: StartGameModalProps) {
  const [hiddenName, setHiddenName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleaned = hiddenName.trim();
    if (cleaned.length < 2) {
      setError('Enter a valid hidden name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await startGame(cleaned);
      setHiddenName('');
      onStarted(res.activeGame);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not start the game right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Cancel game setup"
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="choose-hidden-name-title"
        className="relative z-10 w-full max-w-lg rounded-2xl bg-[#111520] border gold-hairline p-6 sm:p-8 shadow-2xl animate-modal-rise"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4A853]/15 border border-[#D4A853]/30 flex items-center justify-center text-[#E8C574]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#E8C574] font-medium">
                Game Host · {hostName}
              </p>
              <h2
                id="choose-hidden-name-title"
                className="font-display text-2xl font-semibold text-[#F5F1E8]"
              >
                CHOOSE YOUR HIDDEN NAME
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg hover:bg-white/5 text-[#9BA3B4] hover:text-[#F5F1E8] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#CBD0DC] leading-relaxed">
          Enter any person’s name—a celebrity, historical figure, fictional character, politician, sports personality, or anyone else. Once locked, it cannot be changed and stays hidden from the other seven members on the server.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="hidden-name-input"
              className="block text-sm font-medium text-[#E5DFD3] mb-2"
            >
              Hidden Name
            </label>
            <input
              id="hidden-name-input"
              type="text"
              autoFocus
              maxLength={80}
              value={hiddenName}
              onChange={(e) => {
                setHiddenName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter the Hidden Name"
              disabled={submitting}
              className="w-full h-12 px-4 rounded-xl bg-[#0B0E15] border border-[#F5F1E8]/15 text-[#F5F1E8] placeholder:text-[#667085] text-base focus:outline-none focus:border-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/25 transition-colors"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-[#7D8596]">
              <span>Never sent to other players while the round is active</span>
              <span className="font-mono-tabular">{hiddenName.length}/80</span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#CBD0DC] py-3 px-4 rounded-xl bg-[#0B0E15]/80 border subtle-hairline">
            <ShieldCheck className="w-4 h-4 text-[#D4A853] shrink-0 mt-0.5" />
            <span>
              The other seven department members will immediately receive a live notification to join this round. You will answer their questions using YES, NO, MAYBE, SOMETIMES, or NOT APPLICABLE.
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-400/30 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 px-5 rounded-xl border subtle-hairline text-sm font-medium text-[#CBD0DC] hover:text-[#F5F1E8] hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-6 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Locking Secret...' : 'HIDE NAME & START GAME'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
