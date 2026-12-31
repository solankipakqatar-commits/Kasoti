import crypto from 'node:crypto';
import type {
  AnswerOption,
  AppBootstrapPayload,
  CompletedGameSummary,
  GamePublic,
  GuessItem,
  LeaderboardEntry,
  MemberPublic,
  NotificationItem,
  QuestionItem,
} from '../src/types/kasauti.ts';
import { AUTHORIZED_MEMBERS, getMemberById } from './auth.ts';
import {
  getStore,
  MAX_QUESTIONS,
  saveStore,
  type StoredGame,
  type StoredNotification,
  VALID_ANSWERS,
} from './store.ts';

/**
 * Smart name normalization:
 * - Lowercases & removes diacritics
 * - Drops dots and apostrophes so "Dr. A.P.J. Abdul Kalam" matches "dr apj abdul kalam"
 * - Replaces remaining punctuation with spaces and collapses whitespace
 * Exact normalized equality prevents single-word partial clues from winning.
 */
export function normalizeGuessName(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeQuestionText(input: string): string {
  return input.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function buildPublicMembers(onlineIds: Set<string>): MemberPublic[] {
  return AUTHORIZED_MEMBERS.map((m) => ({
    id: m.id,
    name: m.name,
    initials: m.initials,
    email: m.email,
    accentTone: m.accentTone,
    isOnline: onlineIds.has(m.id),
  }));
}

export function serializeGameForMember(game: StoredGame, viewerMemberId: string): GamePublic {
  const isViewerHost = game.hostId === viewerMemberId;
  const shouldRevealSecret = game.status !== 'active' || isViewerHost;

  return {
    id: game.id,
    gameNumber: game.gameNumber,
    status: game.status,
    hostId: game.hostId,
    hostName: game.hostName,
    isViewerHost,
    hiddenName: shouldRevealSecret ? game.hiddenName : null,
    questionsUsed: game.questionsUsed,
    questionsRemaining: Math.max(0, game.maxQuestions - game.questionsUsed),
    maxQuestions: game.maxQuestions,
    participantIds: [...game.participantIds],
    winnerId: game.winnerId,
    winnerName: game.winnerName,
    startedAt: game.startedAt,
    endedAt: game.endedAt,
    durationSeconds: game.durationSeconds,
    questions: game.questions.map((q) => ({ ...q })),
    guesses: game.guesses.map((g) => ({ ...g })),
  };
}

export function serializeCompletedGame(game: StoredGame): CompletedGameSummary {
  const participantNames = game.participantIds
    .map((id) => getMemberById(id)?.name)
    .filter((name): name is string => Boolean(name));

  return {
    id: game.id,
    gameNumber: game.gameNumber,
    status: game.status === 'won' ? 'won' : 'game_over',
    hostId: game.hostId,
    hostName: game.hostName,
    hiddenName: game.hiddenName,
    winnerId: game.winnerId,
    winnerName: game.winnerName,
    participantIds: [...game.participantIds],
    participantNames,
    questionsUsed: game.questionsUsed,
    durationSeconds: game.durationSeconds ?? 0,
    startedAt: game.startedAt,
    endedAt: game.endedAt ?? game.startedAt,
    questions: game.questions.map((q) => ({ ...q })),
    guesses: game.guesses.map((g) => ({ ...g })),
  };
}

export function getHistorySummaries(): CompletedGameSummary[] {
  return [...getStore().completedGames]
    .sort((a, b) => b.gameNumber - a.gameNumber)
    .map(serializeCompletedGame);
}

export function getLastCompletedSummary(): CompletedGameSummary | null {
  const completed = getStore().completedGames;
  if (completed.length === 0) return null;
  const latest = completed.reduce((acc, g) => (g.gameNumber > acc.gameNumber ? g : acc), completed[0]);
  return serializeCompletedGame(latest);
}

export function computeLeaderboard(onlineIds: Set<string>): LeaderboardEntry[] {
  const store = getStore();
  const statsMap = new Map<
    string,
    {
      wins: number;
      gamesParticipated: number;
      correctGuesses: number;
      incorrectGuesses: number;
      winningQuestionsTotal: number;
    }
  >();

  for (const member of AUTHORIZED_MEMBERS) {
    statsMap.set(member.id, {
      wins: 0,
      gamesParticipated: 0,
      correctGuesses: 0,
      incorrectGuesses: 0,
      winningQuestionsTotal: 0,
    });
  }

  for (const game of store.completedGames) {
    const participants = new Set<string>(game.participantIds.filter((id) => id !== game.hostId));
    for (const q of game.questions) {
      if (q.askedById !== game.hostId) participants.add(q.askedById);
    }
    for (const g of game.guesses) {
      if (g.guessedById !== game.hostId) participants.add(g.guessedById);
      const entry = statsMap.get(g.guessedById);
      if (entry && g.guessedById !== game.hostId) {
        if (g.isCorrect) {
          entry.correctGuesses += 1;
        } else {
          entry.incorrectGuesses += 1;
        }
      }
    }

    for (const memberId of participants) {
      const entry = statsMap.get(memberId);
      if (entry) {
        entry.gamesParticipated += 1;
      }
    }

    if (game.status === 'won' && game.winnerId && game.winnerId !== game.hostId) {
      const winnerStats = statsMap.get(game.winnerId);
      if (winnerStats) {
        winnerStats.wins += 1;
        winnerStats.winningQuestionsTotal += game.questionsUsed;
      }
    }
  }

  const rows: LeaderboardEntry[] = AUTHORIZED_MEMBERS.map((member) => {
    const s = statsMap.get(member.id)!;
    const winPercentage =
      s.gamesParticipated > 0 ? Math.round((s.wins / s.gamesParticipated) * 1000) / 10 : 0;
    return {
      rank: 0,
      memberId: member.id,
      memberName: member.name,
      initials: member.initials,
      accentTone: member.accentTone,
      isOnline: onlineIds.has(member.id),
      wins: s.wins,
      gamesParticipated: s.gamesParticipated,
      correctGuesses: s.correctGuesses,
      incorrectGuesses: s.incorrectGuesses,
      winPercentage,
      winningQuestionsTotal: s.winningQuestionsTotal,
    };
  });

  rows.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.winPercentage !== a.winPercentage) return b.winPercentage - a.winPercentage;
    if (b.correctGuesses !== a.correctGuesses) return b.correctGuesses - a.correctGuesses;
    if (a.wins > 0 && b.wins > 0 && a.winningQuestionsTotal !== b.winningQuestionsTotal) {
      return a.winningQuestionsTotal - b.winningQuestionsTotal;
    }
    if (b.gamesParticipated !== a.gamesParticipated) return b.gamesParticipated - a.gamesParticipated;
    return a.memberName.localeCompare(b.memberName);
  });

  return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

export function serializeNotification(n: StoredNotification, memberId: string): NotificationItem {
  return {
    id: n.id,
    gameId: n.gameId,
    gameNumber: n.gameNumber,
    hostId: n.hostId,
    hostName: n.hostName,
    title: n.title,
    message: n.message,
    gameStatus: n.gameStatus,
    createdAt: n.createdAt,
    isRead: n.readByMemberIds.includes(memberId),
  };
}

export function getNotificationsForMember(memberId: string): {
  notifications: NotificationItem[];
  unreadCount: number;
} {
  const list = getStore()
    .notifications.filter((n) => n.targetMemberIds.includes(memberId))
    .slice(0, 30)
    .map((n) => serializeNotification(n, memberId));

  const unreadCount = list.filter((n) => !n.isRead).length;
  return { notifications: list, unreadCount };
}

export function buildBootstrapPayload(memberId: string, onlineIds: Set<string>): AppBootstrapPayload {
  const store = getStore();
  const member = getMemberById(memberId);
  if (!member) {
    throw new Error('Member not found');
  }
  const { notifications, unreadCount } = getNotificationsForMember(memberId);

  return {
    me: {
      id: member.id,
      name: member.name,
      initials: member.initials,
      email: member.email,
      accentTone: member.accentTone,
      isOnline: onlineIds.has(member.id),
    },
    members: buildPublicMembers(onlineIds),
    activeGame: store.activeGame ? serializeGameForMember(store.activeGame, memberId) : null,
    lastCompletedGame: getLastCompletedSummary(),
    history: getHistorySummaries(),
    leaderboard: computeLeaderboard(onlineIds),
    notifications,
    unreadCount,
    totalGamesPlayed: store.completedGames.length,
    serverNow: new Date().toISOString(),
  };
}

function updateNotificationStatus(gameId: string, status: 'won' | 'game_over'): void {
  const store = getStore();
  for (const n of store.notifications) {
    if (n.gameId === gameId) {
      n.gameStatus = status;
    }
  }
}

export interface EngineResult<T> {
  ok: true;
  data: T;
}

export interface EngineError {
  ok: false;
  status: number;
  error: string;
}

export function startNewGame(
  hostMemberId: string,
  rawHiddenName: string
): EngineResult<{ game: StoredGame; notification: StoredNotification }> | EngineError {
  const store = getStore();
  if (store.activeGame && store.activeGame.status === 'active') {
    return { ok: false, status: 409, error: 'A Kasauti game is already active. Join the live game room.' };
  }

  const host = getMemberById(hostMemberId);
  if (!host) {
    return { ok: false, status: 403, error: 'Unauthorized member.' };
  }

  const cleaned = rawHiddenName.trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 80) {
    return { ok: false, status: 400, error: 'Enter a hidden name between 2 and 80 characters.' };
  }

  const normalized = normalizeGuessName(cleaned);
  if (!normalized) {
    return { ok: false, status: 400, error: 'The hidden name must contain letters or numbers.' };
  }

  const now = new Date().toISOString();
  const gameNumber = store.nextGameNumber;
  store.nextGameNumber += 1;

  const game: StoredGame = {
    id: crypto.randomUUID(),
    gameNumber,
    status: 'active',
    hostId: host.id,
    hostName: host.name,
    hiddenName: cleaned,
    hiddenNameNormalized: normalized,
    questionsUsed: 0,
    maxQuestions: MAX_QUESTIONS,
    participantIds: [],
    winnerId: null,
    winnerName: null,
    startedAt: now,
    endedAt: null,
    durationSeconds: null,
    questions: [],
    guesses: [],
  };

  store.activeGame = game;

  const targetMemberIds = AUTHORIZED_MEMBERS.filter((m) => m.id !== host.id).map((m) => m.id);
  const notification: StoredNotification = {
    id: crypto.randomUUID(),
    gameId: game.id,
    gameNumber: game.gameNumber,
    hostId: host.id,
    hostName: host.name,
    title: 'NEW KASAUTI GAME!',
    message: `${host.name} has started a new Kasauti challenge. A mysterious name has been selected. Can you guess it within 20 questions?`,
    gameStatus: 'active',
    targetMemberIds,
    readByMemberIds: [],
    createdAt: now,
  };

  store.notifications.unshift(notification);
  if (store.notifications.length > 60) {
    store.notifications = store.notifications.slice(0, 60);
  }

  saveStore();
  return { ok: true, data: { game, notification } };
}

export function registerParticipant(memberId: string): StoredGame | null {
  const store = getStore();
  const game = store.activeGame;
  if (!game || game.status !== 'active') return null;
  if (memberId === game.hostId) return game;

  if (!game.participantIds.includes(memberId)) {
    game.participantIds.push(memberId);
    saveStore();
  }
  return game;
}

export function submitQuestion(
  memberId: string,
  rawQuestion: string
): EngineResult<{ game: StoredGame; question: QuestionItem }> | EngineError {
  const store = getStore();
  const game = store.activeGame;
  if (!game || game.status !== 'active') {
    return { ok: false, status: 409, error: 'No active Kasauti game is currently running.' };
  }

  if (memberId === game.hostId) {
    return { ok: false, status: 403, error: 'The Game Host cannot ask questions in their own game.' };
  }

  if (game.questionsUsed >= game.maxQuestions) {
    return { ok: false, status: 409, error: 'All 20 questions have already been answered.' };
  }

  const member = getMemberById(memberId);
  if (!member) {
    return { ok: false, status: 403, error: 'Unauthorized member.' };
  }

  const text = rawQuestion.trim().replace(/\s+/g, ' ');
  if (text.length < 4 || text.length > 240) {
    return { ok: false, status: 400, error: 'Please enter a question between 4 and 240 characters.' };
  }

  const normText = normalizeQuestionText(text);
  const duplicate = game.questions.some(
    (q) => q.askedById === memberId && q.status === 'pending' && normalizeQuestionText(q.text) === normText
  );
  if (duplicate) {
    return { ok: false, status: 409, error: 'You already have that exact question waiting for the host.' };
  }

  if (!game.participantIds.includes(memberId)) {
    game.participantIds.push(memberId);
  }

  const question: QuestionItem = {
    id: crypto.randomUUID(),
    questionNumber: null,
    askedById: member.id,
    askedByName: member.name,
    text,
    answer: null,
    status: 'pending',
    askedAt: new Date().toISOString(),
    answeredAt: null,
  };

  game.questions.push(question);
  saveStore();

  return { ok: true, data: { game, question } };
}

export function answerQuestion(
  hostMemberId: string,
  questionId: string,
  answerRaw: string
):
  | EngineResult<{ game: StoredGame; question: QuestionItem; endedGameOver: boolean }>
  | EngineError {
  const store = getStore();
  const game = store.activeGame;
  if (!game || game.status !== 'active') {
    return { ok: false, status: 409, error: 'No active Kasauti game is currently running.' };
  }

  if (hostMemberId !== game.hostId) {
    return { ok: false, status: 403, error: 'Only the Game Host can answer questions.' };
  }

  const answer = answerRaw.trim().toUpperCase() as AnswerOption;
  if (!VALID_ANSWERS.includes(answer)) {
    return { ok: false, status: 400, error: 'Choose YES, NO, MAYBE, SOMETIMES, or NOT APPLICABLE.' };
  }

  const question = game.questions.find((q) => q.id === questionId);
  if (!question) {
    return { ok: false, status: 404, error: 'Question not found.' };
  }

  if (question.status === 'answered') {
    return { ok: false, status: 409, error: 'This question has already been answered.' };
  }

  if (game.questionsUsed >= game.maxQuestions) {
    return { ok: false, status: 409, error: 'Maximum of 20 questions has been reached.' };
  }

  const now = new Date().toISOString();
  game.questionsUsed += 1;
  question.questionNumber = game.questionsUsed;
  question.answer = answer;
  question.status = 'answered';
  question.answeredAt = now;

  let endedGameOver = false;
  if (game.questionsUsed >= game.maxQuestions && game.status === 'active') {
    endedGameOver = true;
    game.status = 'game_over';
    game.endedAt = now;
    game.durationSeconds = Math.max(
      1,
      Math.round((new Date(now).getTime() - new Date(game.startedAt).getTime()) / 1000)
    );
    updateNotificationStatus(game.id, 'game_over');
    store.completedGames.push(structuredClone(game));
    store.activeGame = null;
  }

  saveStore();
  return { ok: true, data: { game, question, endedGameOver } };
}

export function submitGuess(
  memberId: string,
  rawGuess: string
): EngineResult<{ game: StoredGame; guess: GuessItem; won: boolean }> | EngineError {
  const store = getStore();
  const game = store.activeGame;
  if (!game || game.status !== 'active') {
    return { ok: false, status: 409, error: 'No active Kasauti game is currently running.' };
  }

  if (memberId === game.hostId) {
    return { ok: false, status: 403, error: 'The Game Host cannot submit guesses in their own game.' };
  }

  const member = getMemberById(memberId);
  if (!member) {
    return { ok: false, status: 403, error: 'Unauthorized member.' };
  }

  const guessText = rawGuess.trim().replace(/\s+/g, ' ');
  if (guessText.length < 2 || guessText.length > 80) {
    return { ok: false, status: 400, error: 'Enter a guess between 2 and 80 characters.' };
  }

  const normalizedGuess = normalizeGuessName(guessText);
  if (!normalizedGuess) {
    return { ok: false, status: 400, error: 'Your guess must contain letters or numbers.' };
  }

  const duplicate = game.guesses.some(
    (g) => g.guessedById === memberId && normalizeGuessName(g.guessText) === normalizedGuess
  );
  if (duplicate) {
    return { ok: false, status: 409, error: 'You already submitted that guess in this round.' };
  }

  if (!game.participantIds.includes(memberId)) {
    game.participantIds.push(memberId);
  }

  const now = new Date().toISOString();
  const isCorrect = normalizedGuess === game.hiddenNameNormalized;

  const guess: GuessItem = {
    id: crypto.randomUUID(),
    guessedById: member.id,
    guessedByName: member.name,
    guessText,
    isCorrect,
    submittedAt: now,
  };

  game.guesses.push(guess);

  if (isCorrect) {
    game.status = 'won';
    game.winnerId = member.id;
    game.winnerName = member.name;
    game.endedAt = now;
    game.durationSeconds = Math.max(
      1,
      Math.round((new Date(now).getTime() - new Date(game.startedAt).getTime()) / 1000)
    );
    updateNotificationStatus(game.id, 'won');
    store.completedGames.push(structuredClone(game));
    store.activeGame = null;
  }

  saveStore();
  return { ok: true, data: { game, guess, won: isCorrect } };
}

export function markNotificationRead(memberId: string, notificationId?: string): void {
  const store = getStore();
  let changed = false;
  for (const n of store.notifications) {
    if (!n.targetMemberIds.includes(memberId)) continue;
    if (notificationId && n.id !== notificationId) continue;
    if (!n.readByMemberIds.includes(memberId)) {
      n.readByMemberIds.push(memberId);
      changed = true;
    }
  }
  if (changed) {
    saveStore();
  }
}
