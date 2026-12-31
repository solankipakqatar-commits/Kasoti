import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Send,
  Volume2,
  VolumeX,
  XCircle,
  HelpCircle,
} from 'lucide-react';
import { askQuestion, ApiError, submitHostAnswer, submitPlayerGuess } from '../lib/api';
import { formatClockTime, formatDuration, getAnswerStyle, padTwo } from '../lib/format';
import type { AnswerOption, GamePublic, MemberPublic } from '../types/kasauti';

interface LiveRoomViewProps {
  me: MemberPublic;
  members: MemberPublic[];
  activeGame: GamePublic | null;
  serverClockOffsetMs: number;
  audioMuted: boolean;
  onToggleAudio: () => void;
  onStartKasauti: () => void;
  onGameEndedLocally?: () => void;
}

const LOCKBOX_IMG = '/src/assets/images/kasauti_lockbox_sealed_1798721003481.jpg';
const ANSWER_OPTIONS: { value: AnswerOption; label: string; style: string }[] = [
  {
    value: 'YES',
    label: 'YES',
    style: 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/25',
  },
  {
    value: 'NO',
    label: 'NO',
    style: 'border-rose-400/35 bg-rose-500/12 text-rose-200 hover:bg-rose-500/25',
  },
  {
    value: 'MAYBE',
    label: 'MAYBE',
    style: 'border-amber-400/35 bg-amber-500/12 text-amber-200 hover:bg-amber-500/25',
  },
  {
    value: 'SOMETIMES',
    label: 'SOMETIMES',
    style: 'border-sky-400/35 bg-sky-500/12 text-sky-200 hover:bg-sky-500/25',
  },
  {
    value: 'NOT APPLICABLE',
    label: 'NOT APPLICABLE',
    style: 'border-slate-400/35 bg-slate-500/14 text-slate-200 hover:bg-slate-500/25',
  },
];

export function LiveRoomView({
  me,
  members,
  activeGame,
  serverClockOffsetMs,
  audioMuted,
  onToggleAudio,
  onStartKasauti,
}: LiveRoomViewProps) {
  const [questionText, setQuestionText] = useState('');
  const [questionSubmitting, setQuestionSubmitting] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [questionNotice, setQuestionNotice] = useState<string | null>(null);

  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [hostError, setHostError] = useState<string | null>(null);

  const [guessText, setGuessText] = useState('');
  const [guessSubmitting, setGuessSubmitting] = useState(false);
  const [guessError, setGuessError] = useState<string | null>(null);
  const [wrongGuessBanner, setWrongGuessBanner] = useState<string | null>(null);

  const [hostRevealSecret, setHostRevealSecret] = useState(false);
  const [lockImgFailed, setLockImgFailed] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Synced elapsed game timer based on authoritative server startedAt
  useEffect(() => {
    if (!activeGame) {
      setElapsedSec(0);
      return;
    }
    const startMs = new Date(activeGame.startedAt).getTime();
    const update = () => {
      const serverNowMs = Date.now() + serverClockOffsetMs;
      setElapsedSec(Math.max(0, Math.floor((serverNowMs - startMs) / 1000)));
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [activeGame?.id, activeGame?.startedAt, serverClockOffsetMs]);

  // Reset host peek & transient alerts whenever the game changes
  useEffect(() => {
    setHostRevealSecret(false);
    setWrongGuessBanner(null);
    setQuestionError(null);
    setGuessError(null);
    setHostError(null);
    setQuestionNotice(null);
  }, [activeGame?.id]);

  if (!activeGame) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="rounded-2xl border subtle-hairline bg-[#131722] p-10 sm:p-14">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D4A853]/12 border border-[#D4A853]/30 flex items-center justify-center text-[#E8C574]">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="mt-6 font-display text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
            The Live Room Is Quiet
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#9BA3B4] max-w-md mx-auto leading-relaxed">
            No Kasauti challenge is active right now. Start a new round, privately lock a hidden name, and the other seven members will be alerted immediately.
          </p>
          <button
            type="button"
            onClick={onStartKasauti}
            className="mt-8 h-12 px-7 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Lock className="w-4 h-4" />
            <span>START A NEW KASAUTI GAME</span>
          </button>
        </div>
      </div>
    );
  }

  const isHost = activeGame.isViewerHost;
  const pendingQuestions = activeGame.questions.filter((q) => q.status === 'pending');
  const answeredQuestions = activeGame.questions
    .filter((q) => q.status === 'answered')
    .sort((a, b) => (a.questionNumber ?? 0) - (b.questionNumber ?? 0));
  const sortedGuesses = [...activeGame.guesses].reverse();
  const progressPct = Math.min(100, (activeGame.questionsUsed / activeGame.maxQuestions) * 100);

  async function handleAskQuestion(e: React.FormEvent) {
    e.preventDefault();
    setQuestionError(null);
    setQuestionNotice(null);
    const trimmed = questionText.trim();
    if (trimmed.length < 4) {
      setQuestionError('Write a clear question (at least 4 characters).');
      return;
    }

    setQuestionSubmitting(true);
    try {
      await askQuestion(trimmed);
      setQuestionText('');
      setQuestionNotice('Question sent to the host. Pending questions do not count until answered.');
      window.setTimeout(() => setQuestionNotice(null), 3500);
    } catch (err) {
      setQuestionError(err instanceof ApiError ? err.message : 'Unable to submit your question.');
    } finally {
      setQuestionSubmitting(false);
    }
  }

  async function handleAnswer(questionId: string, answer: AnswerOption) {
    setHostError(null);
    setAnsweringId(questionId);
    try {
      await submitHostAnswer(questionId, answer);
    } catch (err) {
      setHostError(err instanceof ApiError ? err.message : 'Could not save answer.');
    } finally {
      setAnsweringId(null);
    }
  }

  async function handleSubmitGuess(e: React.FormEvent) {
    e.preventDefault();
    setGuessError(null);
    setWrongGuessBanner(null);
    const trimmed = guessText.trim();
    if (trimmed.length < 2) {
      setGuessError('Enter the full name you want to guess.');
      return;
    }

    setGuessSubmitting(true);
    try {
      const res = await submitPlayerGuess(trimmed);
      setGuessText('');
      if (!res.won) {
        setWrongGuessBanner('INCORRECT GUESS — TRY AGAIN!');
      }
    } catch (err) {
      setGuessError(err instanceof ApiError ? err.message : 'Unable to submit your guess.');
    } finally {
      setGuessSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-9 space-y-8">
      {/* Live Challenge Header Band */}
      <section className="rounded-2xl border gold-hairline bg-[#131722] p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#E8C574] font-medium">
              <span>Game #{padTwo(activeGame.gameNumber)}</span>
              <span aria-hidden="true">·</span>
              <span>LIVE</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular inline-flex items-center gap-1 text-[#CBD0DC]">
                <Clock className="w-3.5 h-3.5 text-[#D4A853]" />
                {formatDuration(elapsedSec)}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#F5F1E8] tracking-tight">
              KASAUTI — LIVE CHALLENGE
            </h1>
            <p className="text-sm text-[#9BA3B4]">
              <span className="text-[#CBD0DC] font-medium">GAME HOST:</span>{' '}
              <span className="text-[#F5F1E8] font-semibold">{activeGame.hostName}</span>
              {isHost && <span className="ml-2 text-[#E8C574] text-xs">(You are hosting)</span>}
            </p>
          </div>

          {/* 20-Question Counter & Mute */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-5 px-5 py-3.5 rounded-xl bg-[#0B0E15] border subtle-hairline">
              <div>
                <div className="text-[11px] text-[#9BA3B4] uppercase tracking-wider">
                  Questions Used
                </div>
                <div
                  key={activeGame.questionsUsed}
                  className="mt-0.5 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#F5F1E8] animate-counter-pop"
                >
                  {activeGame.questionsUsed}{' '}
                  <span className="text-base font-medium text-[#7D8596]">/ 20</span>
                </div>
              </div>
              <div className="h-9 w-px bg-[#F5F1E8]/10" />
              <div>
                <div className="text-[11px] text-[#9BA3B4] uppercase tracking-wider">
                  Remaining
                </div>
                <div
                  className={`mt-0.5 font-mono-tabular text-2xl sm:text-3xl font-bold ${
                    activeGame.questionsRemaining <= 5 ? 'text-rose-300' : 'text-[#E8C574]'
                  }`}
                >
                  {activeGame.questionsRemaining}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={audioMuted ? 'Unmute game sounds' : 'Mute game sounds'}
              className="h-11 px-4 rounded-xl border subtle-hairline bg-[#0B0E15] hover:bg-[#191F2D] text-[#E5DFD3] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {audioMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-[#9BA3B4]" />
                  <span>Sound off</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#E8C574]" />
                  <span>Sound on</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 20-Segment Progress Track */}
        <div className="mt-6">
          <div className="h-2 w-full rounded-full bg-[#0B0E15] overflow-hidden">
            <div
              className={`h-full transition-transform duration-300 ease-out origin-left ${
                activeGame.questionsRemaining <= 5 ? 'bg-rose-400' : 'bg-[#D4A853]'
              }`}
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#7D8596] font-mono-tabular">
            <span>Only answered questions consume the limit</span>
            <span>{pendingQuestions.length} pending in queue</span>
          </div>
        </div>
      </section>

      {/* Main Arena Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Center Column: Lockbox, Ask Box, Pending Queue, History Table */}
        <div className="lg:col-span-8 space-y-8">
          {/* Hidden Name Lockbox */}
          <section className="rounded-2xl border subtle-hairline bg-[#131722] p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden border gold-hairline shrink-0 bg-[#0B0E15]">
              {!lockImgFailed ? (
                <img
                  src={LOCKBOX_IMG}
                  alt="Sealed Kasauti mystery lockbox"
                  referrerPolicy="no-referrer"
                  onError={() => setLockImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D4A853]">
                  <Lock className="w-10 h-10" />
                </div>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0">
              <p className="text-xs font-medium text-[#E8C574] tracking-wider uppercase">
                HIDDEN NAME
              </p>
              {isHost ? (
                <>
                  <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                    <span className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8] break-words">
                      {hostRevealSecret ? activeGame.hiddenName : '••••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHostRevealSecret((prev) => !prev)}
                      className="h-9 px-3 rounded-lg border gold-hairline bg-[#0B0E15] hover:bg-[#191F2D] text-[#E8C574] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      {hostRevealSecret ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Reveal to me</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-[#9BA3B4] leading-relaxed">
                    Only you can view the answer during the active round. Kept hidden by default in case you share your screen. You cannot change it or submit guesses.
                  </p>
                </>
              ) : (
                <>
                  <div className="mt-2 inline-flex items-center gap-2.5 font-display text-2xl sm:text-3xl font-semibold text-[#F5F1E8]">
                    <Lock className="w-6 h-6 text-[#D4A853]" />
                    <span>SECRET</span>
                  </div>
                  <p className="mt-2 text-xs text-[#9BA3B4] leading-relaxed">
                    Locked securely on the server until someone guesses the exact name or question 20 is answered. Ask sharp questions below to narrow it down.
                  </p>
                </>
              )}
            </div>
          </section>

          {/* Ask Your Question (Guessers Only) */}
          {!isHost && (
            <section className="rounded-2xl border subtle-hairline bg-[#131722] p-6">
              <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                ASK YOUR QUESTION
              </h2>
              <p className="mt-1 text-xs text-[#9BA3B4]">
                Open queue — submit a yes/no style question for {activeGame.hostName} to answer.
              </p>

              <form onSubmit={handleAskQuestion} className="mt-4 space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    maxLength={240}
                    value={questionText}
                    onChange={(e) => {
                      setQuestionText(e.target.value);
                      if (questionError) setQuestionError(null);
                    }}
                    placeholder="e.g., Is this person a sports personality?"
                    disabled={questionSubmitting || activeGame.questionsUsed >= 20}
                    className="flex-1 h-12 px-4 rounded-xl bg-[#0B0E15] border border-[#F5F1E8]/14 text-[#F5F1E8] placeholder:text-[#667085] text-sm focus:outline-none focus:border-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/25 transition-colors disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={questionSubmitting || activeGame.questionsUsed >= 20}
                    className="h-12 px-6 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    <span>{questionSubmitting ? 'Sending...' : 'Send Question'}</span>
                  </button>
                </div>

                {questionError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {questionError}
                  </p>
                )}
                {questionNotice && (
                  <p className="text-xs text-emerald-300">{questionNotice}</p>
                )}
              </form>
            </section>
          )}

          {/* Pending Question Queue */}
          <section className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-4 border-b subtle-hairline flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#E8C574]" />
                <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                  Pending Questions Queue
                </h2>
              </div>
              <span className="text-xs font-mono-tabular text-[#9BA3B4]">
                {pendingQuestions.length} waiting
              </span>
            </div>

            {hostError && (
              <div className="mx-6 mt-4 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200">
                {hostError}
              </div>
            )}

            {pendingQuestions.length === 0 ? (
              <div className="px-6 py-8 text-sm text-[#9BA3B4]">
                No unanswered questions right now.{' '}
                {isHost
                  ? 'Wait for the guessers to send their next question.'
                  : 'Ask a question above to keep the round moving.'}
              </div>
            ) : (
              <div className="divide-y divide-[#F5F1E8]/8">
                {pendingQuestions.map((q) => {
                  const isBusy = answeringId === q.id;
                  return (
                    <div key={q.id} className="px-6 py-5 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-xs text-[#9BA3B4]">
                            <span className="font-semibold text-[#E8C574]">{q.askedByName}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono-tabular">{formatClockTime(q.askedAt)}</span>
                            <span aria-hidden="true"> · </span>
                            <span>Pending</span>
                          </div>
                          <p className="mt-1.5 text-base font-medium text-[#F5F1E8] leading-snug">
                            {q.text}
                          </p>
                        </div>
                      </div>

                      {isHost ? (
                        <div className="flex flex-wrap gap-2">
                          {ANSWER_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAnswer(q.id, opt.value)}
                              className={`h-10 px-4 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${opt.style}`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#7D8596]">
                          Waiting for {activeGame.hostName} to answer...
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Shared Answered Question History */}
          <section className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-4 border-b subtle-hairline flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#F5F1E8]">
                Shared Question History
              </h2>
              <span className="text-xs font-mono-tabular text-[#E8C574]">
                {answeredQuestions.length} / 20 answered
              </span>
            </div>

            {answeredQuestions.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#9BA3B4]">
                Answered questions will appear here sequentially from 01 to 20 for everyone in real time.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b subtle-hairline text-xs text-[#9BA3B4]">
                      <th className="py-3 pl-6 pr-3 font-medium whitespace-nowrap">Question Number</th>
                      <th className="py-3 px-3 font-medium whitespace-nowrap">Asked By</th>
                      <th className="py-3 px-3 font-medium min-w-[220px]">Question</th>
                      <th className="py-3 px-3 font-medium whitespace-nowrap">Host’s Answer</th>
                      <th className="py-3 pl-3 pr-6 font-medium whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F1E8]/8 text-sm">
                    {answeredQuestions.map((q) => {
                      const ans = getAnswerStyle(q.answer);
                      return (
                        <tr key={q.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 pl-6 pr-3 font-mono-tabular font-semibold text-[#E8C574] whitespace-nowrap">
                            {padTwo(q.questionNumber ?? 0)}
                          </td>
                          <td className="py-3.5 px-3 text-[#CBD0DC] whitespace-nowrap">
                            {q.askedByName}
                          </td>
                          <td className="py-3.5 px-3 text-[#F5F1E8] leading-snug">
                            {q.text}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-md border text-xs font-semibold ${ans.className}`}
                            >
                              {ans.label}
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 pr-6 text-xs text-[#9BA3B4] whitespace-nowrap">
                            Answered
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Guessing Panel & 8-Member Participation Roster */}
        <div className="lg:col-span-4 space-y-8">
          {/* Separate Guessing Section */}
          <section className="rounded-2xl border gold-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-5 border-b subtle-hairline">
              <p className="text-xs font-medium text-[#E8C574]">Final Answer</p>
              <h2 className="mt-1 font-display text-xl font-semibold text-[#F5F1E8]">
                WHO DO YOU THINK IT IS?
              </h2>
            </div>

            <div className="p-6">
              {isHost ? (
                <p className="text-sm text-[#9BA3B4] leading-relaxed">
                  You are the Game Host for this round, so guessing is disabled for your account. Monitor incoming guesses below while answering questions.
                </p>
              ) : (
                <form onSubmit={handleSubmitGuess} className="space-y-3">
                  <input
                    type="text"
                    maxLength={80}
                    value={guessText}
                    onChange={(e) => {
                      setGuessText(e.target.value);
                      if (guessError) setGuessError(null);
                      if (wrongGuessBanner) setWrongGuessBanner(null);
                    }}
                    placeholder="Enter the exact name..."
                    disabled={guessSubmitting}
                    className="w-full h-12 px-4 rounded-xl bg-[#0B0E15] border border-[#F5F1E8]/14 text-[#F5F1E8] placeholder:text-[#667085] text-sm focus:outline-none focus:border-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/25 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={guessSubmitting}
                    className="w-full h-11 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {guessSubmitting ? 'Checking guess...' : 'Submit Guess'}
                  </button>

                  {guessError && (
                    <p role="alert" className="text-xs text-rose-300">
                      {guessError}
                    </p>
                  )}

                  {wrongGuessBanner && (
                    <div
                      role="alert"
                      className="px-4 py-3 rounded-xl bg-rose-500/12 border border-rose-400/35 text-xs font-semibold text-rose-200 flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>{wrongGuessBanner}</span>
                    </div>
                  )}

                  <p className="text-[11px] text-[#7D8596] leading-relaxed">
                    Smart match ignores capitalization, punctuation, and extra spaces. Submitted guesses cannot be edited.
                  </p>
                </form>
              )}
            </div>

            <div className="border-t subtle-hairline">
              <div className="px-6 py-3 flex items-center justify-between text-xs text-[#9BA3B4]">
                <span>Submitted Guesses</span>
                <span className="font-mono-tabular">{activeGame.guesses.length}</span>
              </div>

              {sortedGuesses.length === 0 ? (
                <div className="px-6 pb-6 text-xs text-[#7D8596]">
                  No guesses submitted yet in this round.
                </div>
              ) : (
                <div className="divide-y divide-[#F5F1E8]/8 max-h-[320px] overflow-y-auto">
                  {sortedGuesses.map((g) => (
                    <div key={g.id} className="px-6 py-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3B4]">
                        <span className="font-medium text-[#E5DFD3]">{g.guessedByName}</span>
                        <span className="font-mono-tabular">{formatClockTime(g.submittedAt)}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#F5F1E8] break-words">
                          {g.guessText}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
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
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* 8-Member Participants Panel */}
          <section className="rounded-2xl border subtle-hairline bg-[#131722] overflow-hidden">
            <div className="px-6 py-4 border-b subtle-hairline flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-[#F5F1E8]">
                Participants
              </h2>
              <span className="text-xs font-mono-tabular text-[#9BA3B4]">
                {members.filter((m) => m.isOnline).length}/8 online
              </span>
            </div>

            <div className="divide-y divide-[#F5F1E8]/8">
              {members.map((member) => {
                const isMemberHost = member.id === activeGame.hostId;
                const qCount = activeGame.questions.filter((q) => q.askedById === member.id).length;
                const gCount = activeGame.guesses.filter((g) => g.guessedById === member.id).length;
                const joined = activeGame.participantIds.includes(member.id);

                let statusLabel = 'Waiting';
                if (isMemberHost) {
                  statusLabel = 'Game Host';
                } else if (qCount > 0 || gCount > 0) {
                  statusLabel = `${qCount} Q · ${gCount} G`;
                } else if (joined) {
                  statusLabel = 'Joined';
                }

                return (
                  <div
                    key={member.id}
                    className="px-6 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-8 h-8 rounded-full bg-[#1C2232] border subtle-hairline flex items-center justify-center text-[11px] font-semibold text-[#F5F1E8] shrink-0">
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
                          {member.id === me.id && (
                            <span className="ml-1 text-xs font-normal text-[#7D8596]">(You)</span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#7D8596]">
                          {member.isOnline ? 'Online' : 'Offline'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-mono-tabular whitespace-nowrap shrink-0 ${
                        isMemberHost ? 'text-[#E8C574] font-semibold' : 'text-[#9BA3B4]'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
