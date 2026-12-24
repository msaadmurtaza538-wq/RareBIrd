import type { Server as HttpServer, IncomingMessage } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import type { ClientMessage, ServerMessage } from '../src/types/game';
import { SlidingWindowRateLimiter } from '../src/logic/rateLimiter';
import { PartyStore, type PartyUpdateBroadcast } from './partyStore';

interface ClientMeta {
  id: string;
  ip: string;
  partyCode: string | null;
  playerId: string | null;
  isAlive: boolean;
  violations: number;
}

const MAX_MESSAGE_BYTES = 4096;
const MAX_TOTAL_CONNECTIONS = 1000;
const MAX_CONNECTIONS_PER_IP = 20;
const MAX_VIOLATIONS_BEFORE_CLOSE = 8;

function sendJson(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasUnsafeKeys(obj: unknown): boolean {
  if (!isPlainObject(obj)) return false;
  for (const key of Object.keys(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (isPlainObject(obj[key]) && hasUnsafeKeys(obj[key])) {
      return true;
    }
  }
  return false;
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  return (req.socket.remoteAddress ?? 'unknown').slice(0, 64);
}

function isAllowedOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser / local CLI / health probe
  try {
    const parsed = new URL(origin);
    const hostHeader = (req.headers['x-forwarded-host'] || req.headers.host || '')
      .toString()
      .split(',')[0]
      .trim()
      .split(':')[0]
      .toLowerCase();
    const originHost = parsed.hostname.toLowerCase();

    if (originHost === hostHeader) return true;
    if (originHost === 'localhost' || originHost === '127.0.0.1') return true;
    if (originHost.endsWith('.run.app')) return true;
    return false;
  } catch {
    return false;
  }
}

export function attachWebSocketServer(httpServer: HttpServer, store: PartyStore): WebSocketServer {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: MAX_MESSAGE_BYTES,
    verifyClient: ({ req }, done) => {
      if (!isAllowedOrigin(req)) {
        done(false, 403, 'Forbidden origin');
        return;
      }
      if (clients.size >= MAX_TOTAL_CONNECTIONS) {
        done(false, 503, 'Server busy');
        return;
      }
      const ip = getClientIp(req);
      if (!connLimiter.allow(ip)) {
        done(false, 429, 'Too many connections');
        return;
      }
      const activeForIp = connectionsByIp.get(ip) ?? 0;
      if (activeForIp >= MAX_CONNECTIONS_PER_IP) {
        done(false, 429, 'Too many open tabs from this address');
        return;
      }
      done(true);
    },
  });

  const clients = new Map<WebSocket, ClientMeta>();
  const connectionsByIp = new Map<string, number>();
  const rooms = new Map<string, Set<WebSocket>>();

  const connLimiter = new SlidingWindowRateLimiter(40, 60_000);
  const actionLimiter = new SlidingWindowRateLimiter(45, 10_000);
  const ipActionLimiter = new SlidingWindowRateLimiter(180, 10_000);
  const joinLimiter = new SlidingWindowRateLimiter(15, 30_000);

  function addSocketToRoom(code: string, ws: WebSocket): void {
    let room = rooms.get(code);
    if (!room) {
      room = new Set();
      rooms.set(code, room);
    }
    room.add(ws);
  }

  function removeSocketFromRoom(code: string, ws: WebSocket): void {
    const room = rooms.get(code);
    if (!room) return;
    room.delete(ws);
    if (room.size === 0) {
      rooms.delete(code);
    }
  }

  function evictPreviousPlayerSocket(code: string, playerId: string, keepSocket: WebSocket): void {
    const room = rooms.get(code);
    if (!room) return;
    for (const sock of room) {
      if (sock === keepSocket) continue;
      const m = clients.get(sock);
      if (m && m.playerId === playerId) {
        m.partyCode = null;
        m.playerId = null;
        room.delete(sock);
        try {
          sock.close(4000, 'Replaced by reconnected session');
        } catch {
          // ignore close errors
        }
      }
    }
  }

  function broadcastToParty(code: string, payload: PartyUpdateBroadcast): void {
    const room = rooms.get(code);
    if (!room) return;
    for (const sock of room) {
      if (payload.clearAnswers) {
        sendJson(sock, {
          type: 'round:my_answers',
          roundNumber: payload.party.currentRound,
          answers: [],
        });
      }
      sendJson(sock, { type: 'party:state', party: payload.party });
      if (payload.event) {
        sendJson(sock, { type: 'party:event', event: payload.event });
      }
    }
  }

  store.setTimerExpireHandler((code, broadcast) => {
    broadcastToParty(code, broadcast);
  });

  function detachClientFromCurrentParty(ws: WebSocket, meta: ClientMeta, explicitLeave: boolean): void {
    if (!meta.partyCode || !meta.playerId) return;
    const code = meta.partyCode;
    const playerId = meta.playerId;

    meta.partyCode = null;
    meta.playerId = null;
    removeSocketFromRoom(code, ws);

    if (explicitLeave) {
      const result = store.leaveParty(code, playerId);
      sendJson(ws, { type: 'party:left', reason: 'You left the party.' });
      if (result.ok && !result.data.partyClosed && result.data.broadcast) {
        broadcastToParty(code, result.data.broadcast);
      }
    } else {
      const broadcast = store.markDisconnected(code, playerId);
      if (broadcast) {
        broadcastToParty(code, broadcast);
      }
    }
  }

  function recordViolation(ws: WebSocket, meta: ClientMeta, code: string, message: string): void {
    meta.violations += 1;
    sendJson(ws, { type: 'error', code, message });
    if (meta.violations >= MAX_VIOLATIONS_BEFORE_CLOSE) {
      try {
        ws.close(1008, 'Rate limit exceeded');
      } catch {
        // ignore close errors
      }
    }
  }

  wss.on('connection', (ws, req) => {
    const ip = getClientIp(req);
    connectionsByIp.set(ip, (connectionsByIp.get(ip) ?? 0) + 1);

    const meta: ClientMeta = {
      id: Math.random().toString(36).slice(2),
      ip,
      partyCode: null,
      playerId: null,
      isAlive: true,
      violations: 0,
    };
    clients.set(ws, meta);

    sendJson(ws, { type: 'connected', categories: store.getCategories() });

    ws.on('pong', () => {
      meta.isAlive = true;
    });

    ws.on('message', (raw) => {
      if (!actionLimiter.allow(`${meta.ip}:${meta.id}`) || !ipActionLimiter.allow(meta.ip)) {
        recordViolation(ws, meta, 'RATE_LIMITED', 'Too many actions at once. Please wait a moment.');
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.toString('utf8'));
      } catch {
        recordViolation(ws, meta, 'BAD_JSON', 'Invalid message format.');
        return;
      }

      if (!isPlainObject(parsed) || typeof parsed.type !== 'string' || hasUnsafeKeys(parsed)) {
        recordViolation(ws, meta, 'BAD_MESSAGE', 'Invalid message payload.');
        return;
      }

      const msg = parsed as unknown as ClientMessage;

      switch (msg.type) {
        case 'ping': {
          sendJson(ws, { type: 'pong', serverTime: Date.now() });
          return;
        }

        case 'party:create': {
          if (!joinLimiter.allow(meta.ip)) {
            recordViolation(ws, meta, 'RATE_LIMITED', 'Too many requests. Please slow down.');
            return;
          }
          if (typeof msg.nickname !== 'string' || typeof msg.avatarId !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Nickname and avatar are required.' });
            return;
          }
          detachClientFromCurrentParty(ws, meta, true);
          const result = store.createParty(msg.nickname, msg.avatarId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          meta.partyCode = result.data.credentials.partyCode;
          meta.playerId = result.data.credentials.playerId;
          addSocketToRoom(meta.partyCode, ws);
          sendJson(ws, { type: 'session:issued', credentials: result.data.credentials });
          broadcastToParty(meta.partyCode, result.data.broadcast);
          return;
        }

        case 'party:quick_play': {
          if (!joinLimiter.allow(meta.ip)) {
            recordViolation(ws, meta, 'RATE_LIMITED', 'Too many requests. Please slow down.');
            return;
          }
          if (typeof msg.nickname !== 'string' || typeof msg.avatarId !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Nickname and avatar are required.' });
            return;
          }
          detachClientFromCurrentParty(ws, meta, true);
          const result = store.createQuickPlay(msg.nickname, msg.avatarId, msg.settings);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          meta.partyCode = result.data.credentials.partyCode;
          meta.playerId = result.data.credentials.playerId;
          addSocketToRoom(meta.partyCode, ws);
          sendJson(ws, { type: 'session:issued', credentials: result.data.credentials });
          sendJson(ws, { type: 'round:my_answers', roundNumber: 1, answers: [] });
          broadcastToParty(meta.partyCode, result.data.broadcast);
          return;
        }

        case 'party:join': {
          if (!joinLimiter.allow(meta.ip)) {
            recordViolation(ws, meta, 'RATE_LIMITED', 'Too many join attempts. Please wait a moment.');
            return;
          }
          if (
            typeof msg.code !== 'string' ||
            typeof msg.nickname !== 'string' ||
            typeof msg.avatarId !== 'string'
          ) {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Code, nickname, and avatar are required.' });
            return;
          }
          const result = store.joinParty(
            msg.code,
            msg.nickname,
            msg.avatarId
          );
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          detachClientFromCurrentParty(ws, meta, true);
          meta.partyCode = result.data.credentials.partyCode;
          meta.playerId = result.data.credentials.playerId;
          addSocketToRoom(meta.partyCode, ws);
          sendJson(ws, { type: 'session:issued', credentials: result.data.credentials });
          sendJson(ws, {
            type: 'round:my_answers',
            roundNumber: result.data.broadcast.party.currentRound,
            answers: [],
          });
          broadcastToParty(meta.partyCode, result.data.broadcast);
          return;
        }

        case 'party:rejoin': {
          if (
            typeof msg.code !== 'string' ||
            typeof msg.playerId !== 'string' ||
            typeof msg.sessionToken !== 'string'
          ) {
            sendJson(ws, { type: 'error', code: 'INVALID_SESSION', message: 'Missing reconnect details.' });
            return;
          }
          const result = store.rejoinParty(msg.code, msg.playerId, msg.sessionToken);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          const { partyCode, playerId } = result.data.credentials;
          evictPreviousPlayerSocket(partyCode, playerId, ws);
          meta.partyCode = partyCode;
          meta.playerId = playerId;
          addSocketToRoom(partyCode, ws);
          sendJson(ws, { type: 'session:issued', credentials: result.data.credentials });
          const savedAnswers = store.getPlayerRoundAnswers(partyCode, playerId);
          sendJson(ws, {
            type: 'round:my_answers',
            roundNumber: savedAnswers.roundNumber,
            answers: savedAnswers.answers,
          });
          broadcastToParty(partyCode, result.data.broadcast);
          return;
        }

        case 'party:leave': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'party:left', reason: 'You are not in a party.' });
            return;
          }
          detachClientFromCurrentParty(ws, meta, true);
          return;
        }

        case 'lobby:set_ready': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.setReady(meta.partyCode, meta.playerId, Boolean(msg.isReady));
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'lobby:create_teams': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.createTeams(meta.partyCode, meta.playerId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'lobby:disband_teams': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.disbandTeams(meta.partyCode, meta.playerId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'lobby:assign_team': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          if (typeof msg.targetPlayerId !== 'string' || typeof msg.teamId !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Player and team are required.' });
            return;
          }
          const result = store.assignTeam(meta.partyCode, meta.playerId, msg.targetPlayerId, msg.teamId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'team:request_rename': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          if (typeof msg.teamId !== 'string' || typeof msg.name !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Team and name are required.' });
            return;
          }
          const result = store.requestTeamRename(meta.partyCode, meta.playerId, msg.teamId, msg.name);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'team:respond_rename': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          if (typeof msg.teamId !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Team is required.' });
            return;
          }
          const result = store.respondTeamRename(meta.partyCode, meta.playerId, msg.teamId, Boolean(msg.approved));
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'lobby:update_settings': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          if (!isPlainObject(msg.settings)) {
            sendJson(ws, { type: 'error', code: 'INVALID_SETTINGS', message: 'Invalid settings payload.' });
            return;
          }
          const result = store.updateSettings(meta.partyCode, meta.playerId, msg.settings);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'lobby:start_game': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.startGame(meta.partyCode, meta.playerId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'round:submit_answer': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          if (typeof msg.text !== 'string') {
            sendJson(ws, { type: 'error', code: 'INVALID_INPUT', message: 'Answer must be text.' });
            return;
          }
          const result = store.submitAnswer(
            meta.partyCode,
            meta.playerId,
            msg.text,
            typeof msg.confirmAnswerId === 'string' ? msg.confirmAnswerId : undefined
          );
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          sendJson(ws, { type: 'round:feedback', feedback: result.data.feedback });
          sendJson(ws, {
            type: 'round:my_answers',
            roundNumber: result.data.roundNumber,
            answers: result.data.myAnswers,
          });
          broadcastToParty(meta.partyCode, { party: result.data.party });
          return;
        }

        case 'round:set_done': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.setDone(meta.partyCode, meta.playerId, Boolean(msg.isDone));
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'reveal:next_round': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.nextRound(meta.partyCode, meta.playerId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        case 'game:rematch': {
          if (!meta.partyCode || !meta.playerId) {
            sendJson(ws, { type: 'error', code: 'NOT_IN_PARTY', message: 'Join a party first.' });
            return;
          }
          const result = store.rematch(meta.partyCode, meta.playerId);
          if (!result.ok) {
            sendJson(ws, { type: 'error', code: result.code, message: result.message });
            return;
          }
          broadcastToParty(meta.partyCode, result.data);
          return;
        }

        default: {
          recordViolation(ws, meta, 'UNKNOWN_MESSAGE', 'Unsupported action.');
        }
      }
    });

    ws.on('close', () => {
      detachClientFromCurrentParty(ws, meta, false);
      clients.delete(ws);
      const count = connectionsByIp.get(meta.ip) ?? 1;
      if (count <= 1) {
        connectionsByIp.delete(meta.ip);
      } else {
        connectionsByIp.set(meta.ip, count - 1);
      }
    });
  });

  const heartbeat = setInterval(() => {
    for (const [ws, meta] of clients.entries()) {
      if (!meta.isAlive) {
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      meta.violations = Math.max(0, meta.violations - 1);
      ws.ping();
    }
    store.pruneExpired();
    connLimiter.prune();
    actionLimiter.prune();
    ipActionLimiter.prune();
    joinLimiter.prune();
  }, 30_000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return wss;
}
