import type {
  AnswerOption,
  AppBootstrapPayload,
  CompletedGameSummary,
  GamePublic,
  GuessItem,
  NotificationItem,
  QuestionItem,
} from '../types/kasauti';

// In-memory bearer token only (never written to localStorage or sessionStorage).
// When "Remember Me" is checked, the server also sets an HttpOnly SameSite=None Secure cookie.
let inMemoryToken: string | null = null;

export function setInMemoryToken(token: string | null): void {
  inMemoryToken = token;
}

export function getInMemoryToken(): string | null {
  return inMemoryToken;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : 'Something went wrong. Please try again.';
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export async function login(email: string, password: string, rememberMe: boolean): Promise<{
  sessionToken: string;
  rememberMe: boolean;
  state: AppBootstrapPayload;
}> {
  const data = await request<{
    sessionToken: string;
    rememberMe: boolean;
    state: AppBootstrapPayload;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, rememberMe }),
  });
  setInMemoryToken(data.sessionToken);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } finally {
    setInMemoryToken(null);
  }
}

export function fetchState(): Promise<AppBootstrapPayload> {
  return request<AppBootstrapPayload>('/api/state', { method: 'GET' });
}

export function startGame(hiddenName: string): Promise<{ activeGame: GamePublic; serverNow: string }> {
  return request('/api/game/start', {
    method: 'POST',
    body: JSON.stringify({ hiddenName }),
  });
}

export function joinActiveGame(): Promise<{ activeGame: GamePublic }> {
  return request('/api/game/join', { method: 'POST' });
}

export function askQuestion(text: string): Promise<{ activeGame: GamePublic; question: QuestionItem }> {
  return request('/api/game/questions', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function submitHostAnswer(
  questionId: string,
  answer: AnswerOption
): Promise<{
  activeGame: GamePublic | null;
  endedGameOver: boolean;
  completed: CompletedGameSummary | null;
  question: QuestionItem;
}> {
  return request(`/api/game/questions/${encodeURIComponent(questionId)}/answer`, {
    method: 'POST',
    body: JSON.stringify({ answer }),
  });
}

export function submitPlayerGuess(guess: string): Promise<{
  activeGame: GamePublic | null;
  guess: GuessItem;
  won: boolean;
  completed: CompletedGameSummary | null;
}> {
  return request('/api/game/guesses', {
    method: 'POST',
    body: JSON.stringify({ guess }),
  });
}

export function markNotificationsRead(notificationId?: string): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  return request('/api/notifications/read', {
    method: 'POST',
    body: JSON.stringify(notificationId ? { notificationId } : {}),
  });
}
