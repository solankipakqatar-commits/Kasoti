import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  createSession,
  destroySession,
  extractTokenFromHeaders,
  getMemberById,
  resolveSessionToken,
  verifyCredentials,
  type AuthorizedMember,
} from './server/auth.ts';
import {
  answerQuestion,
  buildBootstrapPayload,
  computeLeaderboard,
  getHistorySummaries,
  getNotificationsForMember,
  markNotificationRead,
  registerParticipant,
  serializeCompletedGame,
  serializeGameForMember,
  serializeNotification,
  startNewGame,
  submitGuess,
  submitQuestion,
} from './server/gameEngine.ts';
import { getStore } from './server/store.ts';
import type { ServerEvent } from './src/types/kasauti.ts';

interface AuthedRequest extends Request {
  member?: AuthorizedMember;
  sessionToken?: string;
}

interface AuthedSocket extends WebSocket {
  memberId?: string;
  isAlive?: boolean;
}

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Track multi-tab/multi-device WebSocket connections per member
const memberSockets = new Map<string, Set<AuthedSocket>>();

function getOnlineMemberIds(): Set<string> {
  const online = new Set<string>();
  for (const [memberId, sockets] of memberSockets.entries()) {
    if (sockets.size > 0) {
      online.add(memberId);
    }
  }
  return online;
}

function sendJson(socket: AuthedSocket, payload: ServerEvent): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function broadcastToMember(memberId: string, event: ServerEvent): void {
  const sockets = memberSockets.get(memberId);
  if (!sockets) return;
  for (const ws of sockets) {
    sendJson(ws, event);
  }
}

function broadcastPerMember(builder: (memberId: string) => ServerEvent | null): void {
  for (const [memberId, sockets] of memberSockets.entries()) {
    if (sockets.size === 0) continue;
    const event = builder(memberId);
    if (!event) continue;
    for (const ws of sockets) {
      sendJson(ws, event);
    }
  }
}

function broadcastPresence(): void {
  const onlineMemberIds = Array.from(getOnlineMemberIds());
  broadcastPerMember(() => ({ type: 'presence:update', onlineMemberIds }));
}

function verifyMutationOrigin(req: Request, res: Response, next: NextFunction): void {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith === 'XMLHttpRequest') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host.split(',')[0].trim()) {
        next();
        return;
      }
    } catch {
      // fall through to reject
    }
  }
  // Allow Bearer-only API clients that explicitly send Authorization header
  if (req.headers.authorization?.toLowerCase().startsWith('bearer ')) {
    next();
    return;
  }
  res.status(403).json({ error: 'Invalid request origin.' });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractTokenFromHeaders(req.headers.authorization, req.headers.cookie);
  const member = resolveSessionToken(token);
  if (!member || !token) {
    res.status(401).json({ error: 'Please sign in to access KASAUTI.' });
    return;
  }
  req.member = member;
  req.sessionToken = token;
  next();
}

// --- Auth Routes ---
app.post('/api/auth/login', verifyMutationOrigin, (req: Request, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const rememberMe = Boolean(req.body?.rememberMe);

  const member = verifyCredentials(email, password);
  if (!member) {
    res.status(401).json({
      error: 'Invalid email or password. Only the eight authorized department members can sign in.',
    });
    return;
  }

  const { token } = createSession(member.id, rememberMe);
  res.setHeader('Set-Cookie', buildSessionCookie(token, rememberMe));

  const payload = buildBootstrapPayload(member.id, getOnlineMemberIds());
  res.json({
    sessionToken: token,
    rememberMe,
    state: payload,
  });
});

app.post('/api/auth/logout', verifyMutationOrigin, (req: Request, res: Response) => {
  const token = extractTokenFromHeaders(req.headers.authorization, req.headers.cookie);
  destroySession(token);
  res.setHeader('Set-Cookie', buildClearSessionCookie());
  res.json({ ok: true });
});

// Explicit rejection if anyone tries public registration
app.post('/api/auth/register', (_req: Request, res: Response) => {
  res.status(403).json({ error: 'Public registration is disabled for this private department game.' });
});

app.get('/api/state', requireAuth, (req: AuthedRequest, res: Response) => {
  const payload = buildBootstrapPayload(req.member!.id, getOnlineMemberIds());
  res.json(payload);
});

// --- Game Lifecycle Routes ---
app.post('/api/game/start', verifyMutationOrigin, requireAuth, (req: AuthedRequest, res: Response) => {
  const hiddenName = typeof req.body?.hiddenName === 'string' ? req.body.hiddenName : '';
  const result = startNewGame(req.member!.id, hiddenName);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const { game, notification } = result.data;
  const serverNow = new Date().toISOString();

  broadcastPerMember((memberId) => {
    const isTarget = notification.targetMemberIds.includes(memberId);
    return {
      type: 'game:started',
      activeGame: serializeGameForMember(game, memberId),
      notification: isTarget ? serializeNotification(notification, memberId) : null,
      serverNow,
    };
  });

  broadcastPerMember((memberId) => {
    if (!notification.targetMemberIds.includes(memberId)) return null;
    const { notifications, unreadCount } = getNotificationsForMember(memberId);
    return { type: 'notifications:updated', notifications, unreadCount };
  });

  res.status(201).json({
    activeGame: serializeGameForMember(game, req.member!.id),
    serverNow,
  });
});

app.post('/api/game/join', verifyMutationOrigin, requireAuth, (req: AuthedRequest, res: Response) => {
  const game = registerParticipant(req.member!.id);
  if (!game) {
    res.status(409).json({ error: 'No active Kasauti game right now.' });
    return;
  }
  const serverNow = new Date().toISOString();
  const totalGamesPlayed = getStore().completedGames.length;
  broadcastPerMember((memberId) => ({
    type: 'game:updated',
    activeGame: serializeGameForMember(game, memberId),
    lastCompletedGame: null,
    totalGamesPlayed,
    serverNow,
  }));
  res.json({ activeGame: serializeGameForMember(game, req.member!.id) });
});

app.post('/api/game/questions', verifyMutationOrigin, requireAuth, (req: AuthedRequest, res: Response) => {
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const result = submitQuestion(req.member!.id, text);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const { game, question } = result.data;
  broadcastPerMember((memberId) => ({
    type: 'question:asked',
    activeGame: serializeGameForMember(game, memberId),
    question,
  }));

  res.status(201).json({
    activeGame: serializeGameForMember(game, req.member!.id),
    question,
  });
});

app.post(
  '/api/game/questions/:questionId/answer',
  verifyMutationOrigin,
  requireAuth,
  (req: AuthedRequest, res: Response) => {
    const questionId = typeof req.params.questionId === 'string' ? req.params.questionId : '';
    const answer = typeof req.body?.answer === 'string' ? req.body.answer : '';
    const result = answerQuestion(req.member!.id, questionId, answer);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const { game, question, endedGameOver } = result.data;
    const serverNow = new Date().toISOString();

    if (endedGameOver) {
      const completed = serializeCompletedGame(game);
      const history = getHistorySummaries();
      const leaderboard = computeLeaderboard(getOnlineMemberIds());
      const totalGamesPlayed = getStore().completedGames.length;

      broadcastPerMember((memberId) => ({
        type: 'game:over',
        game: serializeGameForMember(game, memberId),
        completed,
        history,
        leaderboard,
        totalGamesPlayed,
        serverNow,
      }));

      broadcastPerMember((memberId) => {
        const { notifications, unreadCount } = getNotificationsForMember(memberId);
        return { type: 'notifications:updated', notifications, unreadCount };
      });
    } else {
      broadcastPerMember((memberId) => ({
        type: 'question:answered',
        activeGame: serializeGameForMember(game, memberId),
        question,
      }));
    }

    res.json({
      activeGame: endedGameOver ? null : serializeGameForMember(game, req.member!.id),
      endedGameOver,
      completed: endedGameOver ? serializeCompletedGame(game) : null,
      question,
    });
  }
);

app.post('/api/game/guesses', verifyMutationOrigin, requireAuth, (req: AuthedRequest, res: Response) => {
  const guessText = typeof req.body?.guess === 'string' ? req.body.guess : '';
  const result = submitGuess(req.member!.id, guessText);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  const { game, guess, won } = result.data;
  const serverNow = new Date().toISOString();

  if (won) {
    const completed = serializeCompletedGame(game);
    const history = getHistorySummaries();
    const leaderboard = computeLeaderboard(getOnlineMemberIds());
    const totalGamesPlayed = getStore().completedGames.length;

    broadcastPerMember((memberId) => ({
      type: 'game:won',
      game: serializeGameForMember(game, memberId),
      completed,
      history,
      leaderboard,
      totalGamesPlayed,
      serverNow,
    }));

    broadcastPerMember((memberId) => {
      const { notifications, unreadCount } = getNotificationsForMember(memberId);
      return { type: 'notifications:updated', notifications, unreadCount };
    });
  } else {
    broadcastPerMember((memberId) => ({
      type: 'guess:submitted',
      activeGame: serializeGameForMember(game, memberId),
      guess,
    }));
  }

  res.status(201).json({
    activeGame: won ? null : serializeGameForMember(game, req.member!.id),
    guess,
    won,
    completed: won ? serializeCompletedGame(game) : null,
  });
});

app.post('/api/notifications/read', verifyMutationOrigin, requireAuth, (req: AuthedRequest, res: Response) => {
  const notificationId =
    typeof req.body?.notificationId === 'string' ? req.body.notificationId : undefined;
  markNotificationRead(req.member!.id, notificationId);
  const { notifications, unreadCount } = getNotificationsForMember(req.member!.id);
  broadcastToMember(req.member!.id, { type: 'notifications:updated', notifications, unreadCount });
  res.json({ notifications, unreadCount });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Create HTTP server & attach WebSocket server on the same port
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function registerAuthenticatedSocket(ws: AuthedSocket, memberId: string): void {
  if (ws.memberId) return;
  ws.memberId = memberId;
  let set = memberSockets.get(memberId);
  const wasOffline = !set || set.size === 0;
  if (!set) {
    set = new Set();
    memberSockets.set(memberId, set);
  }
  set.add(ws);

  const payload = buildBootstrapPayload(memberId, getOnlineMemberIds());
  sendJson(ws, { type: 'state:sync', payload });

  if (wasOffline) {
    broadcastPresence();
  }
}

wss.on('connection', (socket, req) => {
  const ws = socket as AuthedSocket;
  ws.isAlive = true;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  // Attempt cookie-based auth immediately on handshake
  const cookieToken = extractTokenFromHeaders(undefined, req.headers.cookie);
  const cookieMember = resolveSessionToken(cookieToken);
  if (cookieMember) {
    registerAuthenticatedSocket(ws, cookieMember.id);
  }

  // Fallback auth timeout for sockets that authenticate via first frame
  const authTimer = setTimeout(() => {
    if (!ws.memberId) {
      ws.close(4001, 'Authentication required');
    }
  }, 5000);

  ws.on('message', (raw) => {
    let parsed: { type?: string; token?: string };
    try {
      parsed = JSON.parse(raw.toString()) as { type?: string; token?: string };
    } catch {
      return;
    }

    if (parsed.type === 'auth' && typeof parsed.token === 'string') {
      const member = resolveSessionToken(parsed.token);
      if (!member) {
        ws.close(4001, 'Invalid session');
        return;
      }
      clearTimeout(authTimer);
      registerAuthenticatedSocket(ws, member.id);
      return;
    }

    if (parsed.type === 'ping' && ws.memberId) {
      ws.isAlive = true;
    }
  });

  ws.on('close', () => {
    clearTimeout(authTimer);
    if (!ws.memberId) return;
    const set = memberSockets.get(ws.memberId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) {
        memberSockets.delete(ws.memberId);
        broadcastPresence();
      }
    }
  });
});

// Keepalive sweep to prune dropped sockets and update presence accurately
const heartbeatInterval = setInterval(() => {
  for (const client of wss.clients) {
    const ws = client as AuthedSocket;
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 25000);

wss.on('close', () => {
  clearInterval(heartbeatInterval);
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`KASAUTI server running on http://localhost:${PORT}`);
  });
}

// Keep unused import check happy if needed
void getMemberById;

startServer().catch((err) => {
  console.error('Failed to start KASAUTI server:', err);
  process.exit(1);
});
