import fs from 'node:fs';
import path from 'node:path';
import type { AnswerOption, GameStatus, GuessItem, QuestionItem } from '../src/types/kasauti.ts';

export interface StoredGame {
  id: string;
  gameNumber: number;
  status: GameStatus;
  hostId: string;
  hostName: string;
  hiddenName: string;
  hiddenNameNormalized: string;
  questionsUsed: number;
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

export interface StoredNotification {
  id: string;
  gameId: string;
  gameNumber: number;
  hostId: string;
  hostName: string;
  title: string;
  message: string;
  gameStatus: GameStatus;
  targetMemberIds: string[];
  readByMemberIds: string[];
  createdAt: string;
}

export interface StoreSchema {
  version: number;
  nextGameNumber: number;
  activeGame: StoredGame | null;
  completedGames: StoredGame[];
  notifications: StoredNotification[];
}

export const MAX_QUESTIONS = 20;
export const VALID_ANSWERS: readonly AnswerOption[] = [
  'YES',
  'NO',
  'MAYBE',
  'SOMETIMES',
  'NOT APPLICABLE',
];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'kasauti-store.json');

function createEmptyStore(): StoreSchema {
  return {
    version: 1,
    nextGameNumber: 1,
    activeGame: null,
    completedGames: [],
    notifications: [],
  };
}

let state: StoreSchema = createEmptyStore();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): StoreSchema {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      state = createEmptyStore();
      return state;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    state = {
      version: 1,
      nextGameNumber: typeof parsed.nextGameNumber === 'number' && parsed.nextGameNumber >= 1 ? parsed.nextGameNumber : 1,
      activeGame: parsed.activeGame ?? null,
      completedGames: Array.isArray(parsed.completedGames) ? parsed.completedGames : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    };
  } catch {
    state = createEmptyStore();
  }
  return state;
}

export function getStore(): StoreSchema {
  return state;
}

export function saveStore(): void {
  ensureDataDir();
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, STORE_FILE);
}

loadStore();
