export type AnswerOption =
  | 'YES'
  | 'NO'
  | 'MAYBE'
  | 'SOMETIMES'
  | 'NOT APPLICABLE';

export type GameStatus = 'active' | 'won' | 'game_over';

export type QuestionStatus = 'pending' | 'answered';

export interface MemberPublic {
  id: string;
  name: string;
  initials: string;
  email: string;
  accentTone: string;
  isOnline: boolean;
}

export interface QuestionItem {
  id: string;
  questionNumber: number | null;
  askedById: string;
  askedByName: string;
  text: string;
  answer: AnswerOption | null;
  status: QuestionStatus;
  askedAt: string;
  answeredAt: string | null;
}

export interface GuessItem {
  id: string;
  guessedById: string;
  guessedByName: string;
  guessText: string;
  isCorrect: boolean;
  submittedAt: string;
}

export interface GamePublic {
  id: string;
  gameNumber: number;
  status: GameStatus;
  hostId: string;
  hostName: string;
  isViewerHost: boolean;
  /** Strictly null for non-hosts while status === 'active'. */
  hiddenName: string | null;
  questionsUsed: number;
  questionsRemaining: number;
  maxQuestions: number;
  participantIds: string[];
  winnerId: string | null;
  winnerName: string | null;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number | null;
  questions: QuestionItem[];
  guesses: GuessItem[];
}

export interface CompletedGameSummary {
  id: string;
  gameNumber: number;
  status: 'won' | 'game_over';
  hostId: string;
  hostName: string;
  hiddenName: string;
  winnerId: string | null;
  winnerName: string | null;
  participantIds: string[];
  participantNames: string[];
  questionsUsed: number;
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
  questions: QuestionItem[];
  guesses: GuessItem[];
}

export interface NotificationItem {
  id: string;
  gameId: string;
  gameNumber: number;
  hostId: string;
  hostName: string;
  title: string;
  message: string;
  gameStatus: GameStatus;
  createdAt: string;
  isRead: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  memberId: string;
  memberName: string;
  initials: string;
  accentTone: string;
  isOnline: boolean;
  wins: number;
  gamesParticipated: number;
  correctGuesses: number;
  incorrectGuesses: number;
  winPercentage: number;
  winningQuestionsTotal: number;
}

export interface AppBootstrapPayload {
  me: MemberPublic;
  members: MemberPublic[];
  activeGame: GamePublic | null;
  lastCompletedGame: CompletedGameSummary | null;
  history: CompletedGameSummary[];
  leaderboard: LeaderboardEntry[];
  notifications: NotificationItem[];
  unreadCount: number;
  totalGamesPlayed: number;
  serverNow: string;
}

export type ServerEvent =
  | { type: 'state:sync'; payload: AppBootstrapPayload }
  | { type: 'presence:update'; onlineMemberIds: string[] }
  | { type: 'game:updated'; activeGame: GamePublic | null; lastCompletedGame: CompletedGameSummary | null; totalGamesPlayed: number; serverNow: string }
  | { type: 'game:started'; activeGame: GamePublic; notification: NotificationItem | null; serverNow: string }
  | { type: 'game:won'; game: GamePublic; completed: CompletedGameSummary; history: CompletedGameSummary[]; leaderboard: LeaderboardEntry[]; totalGamesPlayed: number; serverNow: string }
  | { type: 'game:over'; game: GamePublic; completed: CompletedGameSummary; history: CompletedGameSummary[]; leaderboard: LeaderboardEntry[]; totalGamesPlayed: number; serverNow: string }
  | { type: 'question:asked'; activeGame: GamePublic; question: QuestionItem }
  | { type: 'question:answered'; activeGame: GamePublic; question: QuestionItem }
  | { type: 'guess:submitted'; activeGame: GamePublic; guess: GuessItem }
  | { type: 'notifications:updated'; notifications: NotificationItem[]; unreadCount: number }
  | { type: 'toast'; level: 'info' | 'success' | 'warning'; message: string };
