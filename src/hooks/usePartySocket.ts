import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AnswerFeedback,
  CategorySummary,
  ClientMessage,
  MyAnswerEntry,
  PartyEventNotice,
  PartySettings,
  PartySnapshot,
  ServerMessage,
  SessionCredentials,
} from '../types/game';

const SESSION_KEY = 'rarebird_tab_session_v1';

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'offline';

function readStoredSession(): SessionCredentials | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionCredentials>;
    if (
      typeof parsed.partyCode === 'string' &&
      typeof parsed.playerId === 'string' &&
      typeof parsed.sessionToken === 'string'
    ) {
      return {
        partyCode: parsed.partyCode,
        playerId: parsed.playerId,
        sessionToken: parsed.sessionToken,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(creds: SessionCredentials | null): void {
  try {
    if (!creds) {
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(creds));
    }
  } catch {
    // ignore storage errors
  }
}

function getWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export interface UsePartySocketResult {
  connectionState: ConnectionState;
  categories: CategorySummary[];
  party: PartySnapshot | null;
  credentials: SessionCredentials | null;
  myAnswers: MyAnswerEntry[];
  answerFeedback: AnswerFeedback | null;
  serverClockOffsetMs: number;
  lastError: { code: string; message: string; nonce: number } | null;
  lastEvent: PartyEventNotice | null;
  clearError: () => void;
  clearFeedback: () => void;
  createParty: (nickname: string, avatarId: string) => void;
  startQuickPlay: (nickname: string, avatarId: string, settings?: Partial<PartySettings>) => void;
  joinParty: (code: string, nickname: string, avatarId: string) => void;
  leaveParty: () => void;
  setReady: (isReady: boolean) => void;
  createTeams: () => void;
  disbandTeams: () => void;
  assignTeam: (targetPlayerId: string, teamId: string) => void;
  requestTeamRename: (teamId: string, name: string) => void;
  respondTeamRename: (teamId: string, approved: boolean) => void;
  updateSettings: (settings: Partial<PartySettings>) => void;
  startGame: () => void;
  submitAnswer: (text: string, confirmAnswerId?: string) => void;
  setDone: (isDone: boolean) => void;
  nextRound: () => void;
  rematch: () => void;
}

export function usePartySocket(
  onNotice?: (event: PartyEventNotice) => void,
  onFeedback?: (feedback: AnswerFeedback) => void
): UsePartySocketResult {
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [party, setParty] = useState<PartySnapshot | null>(null);
  const [credentials, setCredentials] = useState<SessionCredentials | null>(() => readStoredSession());
  const [myAnswers, setMyAnswers] = useState<MyAnswerEntry[]>([]);
  const [answerFeedback, setAnswerFeedback] = useState<AnswerFeedback | null>(null);
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0);
  const [lastError, setLastError] = useState<{ code: string; message: string; nonce: number } | null>(null);
  const [lastEvent, setLastEvent] = useState<PartyEventNotice | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const credsRef = useRef<SessionCredentials | null>(credentials);
  const onNoticeRef = useRef(onNotice);
  const onFeedbackRef = useRef(onFeedback);
  const reconnectTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const attemptsRef = useRef(0);

  onNoticeRef.current = onNotice;
  onFeedbackRef.current = onFeedback;
  credsRef.current = credentials;

  const sendMessage = useCallback((msg: ClientMessage): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setLastError({
        code: 'OFFLINE',
        message: 'Connection lost. Reconnecting to the game server...',
        nonce: Date.now(),
      });
      return false;
    }
    ws.send(JSON.stringify(msg));
    return true;
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const connect = () => {
      if (!mountedRef.current) return;
      setConnectionState(attemptsRef.current > 0 ? 'reconnecting' : 'connecting');

      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        attemptsRef.current = 0;
        setConnectionState('connected');

        const saved = credsRef.current ?? readStoredSession();
        if (saved) {
          ws.send(
            JSON.stringify({
              type: 'party:rejoin',
              code: saved.partyCode,
              playerId: saved.playerId,
              sessionToken: saved.sessionToken,
            } satisfies ClientMessage)
          );
        }
      };

      ws.onmessage = (evt) => {
        if (!mountedRef.current) return;
        let data: ServerMessage;
        try {
          data = JSON.parse(String(evt.data)) as ServerMessage;
        } catch {
          return;
        }

        switch (data.type) {
          case 'connected':
            setCategories(data.categories);
            break;
          case 'session:issued':
            credsRef.current = data.credentials;
            setCredentials(data.credentials);
            saveStoredSession(data.credentials);
            setLastError(null);
            break;
          case 'party:state':
            setServerClockOffsetMs(data.party.serverTime - Date.now());
            setParty((prev) => {
              if (!prev || prev.currentRound !== data.party.currentRound || prev.phase !== data.party.phase) {
                if (data.party.phase === 'playing' && (!prev || prev.currentRound !== data.party.currentRound)) {
                  setAnswerFeedback(null);
                }
              }
              return data.party;
            });
            break;
          case 'round:my_answers':
            setMyAnswers(data.answers);
            break;
          case 'round:feedback':
            setAnswerFeedback(data.feedback);
            onFeedbackRef.current?.(data.feedback);
            break;
          case 'party:event':
            setLastEvent(data.event);
            onNoticeRef.current?.(data.event);
            break;
          case 'party:left':
            credsRef.current = null;
            setCredentials(null);
            saveStoredSession(null);
            setParty(null);
            setMyAnswers([]);
            setAnswerFeedback(null);
            break;
          case 'error':
            if (
              data.code === 'SESSION_EXPIRED' ||
              data.code === 'INVALID_SESSION' ||
              (data.code === 'PARTY_NOT_FOUND' && credsRef.current && !party)
            ) {
              credsRef.current = null;
              setCredentials(null);
              saveStoredSession(null);
              setParty(null);
              setMyAnswers([]);
              setAnswerFeedback(null);
            }
            setLastError({ code: data.code, message: data.message, nonce: Date.now() });
            break;
          case 'pong':
            setServerClockOffsetMs(data.serverTime - Date.now());
            break;
        }
      };

      ws.onclose = () => {
        if (!mountedRef.current) return;
        setConnectionState('reconnecting');
        attemptsRef.current += 1;
        const delay = Math.min(1000 * Math.pow(1.6, attemptsRef.current - 1), 5000);
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {};
    };

    connect();

    return () => {
      mountedRef.current = false;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearError = useCallback(() => setLastError(null), []);
  const clearFeedback = useCallback(() => setAnswerFeedback(null), []);

  const createParty = useCallback(
    (nickname: string, avatarId: string) => {
      setLastError(null);
      sendMessage({ type: 'party:create', nickname, avatarId });
    },
    [sendMessage]
  );

  const startQuickPlay = useCallback(
    (nickname: string, avatarId: string, settings?: Partial<PartySettings>) => {
      setLastError(null);
      sendMessage({ type: 'party:quick_play', nickname, avatarId, settings });
    },
    [sendMessage]
  );

  const joinParty = useCallback(
    (code: string, nickname: string, avatarId: string) => {
      setLastError(null);
      sendMessage({ type: 'party:join', code, nickname, avatarId });
    },
    [sendMessage]
  );

  const leaveParty = useCallback(() => {
    setLastError(null);
    sendMessage({ type: 'party:leave' });
  }, [sendMessage]);

  const setReady = useCallback(
    (isReady: boolean) => {
      sendMessage({ type: 'lobby:set_ready', isReady });
    },
    [sendMessage]
  );

  const createTeams = useCallback(() => {
    sendMessage({ type: 'lobby:create_teams' });
  }, [sendMessage]);

  const disbandTeams = useCallback(() => {
    sendMessage({ type: 'lobby:disband_teams' });
  }, [sendMessage]);

  const assignTeam = useCallback(
    (targetPlayerId: string, teamId: string) => {
      sendMessage({ type: 'lobby:assign_team', targetPlayerId, teamId });
    },
    [sendMessage]
  );

  const requestTeamRename = useCallback(
    (teamId: string, name: string) => {
      sendMessage({ type: 'team:request_rename', teamId, name });
    },
    [sendMessage]
  );

  const respondTeamRename = useCallback(
    (teamId: string, approved: boolean) => {
      sendMessage({ type: 'team:respond_rename', teamId, approved });
    },
    [sendMessage]
  );

  const updateSettings = useCallback(
    (settings: Partial<PartySettings>) => {
      sendMessage({ type: 'lobby:update_settings', settings });
    },
    [sendMessage]
  );

  const startGame = useCallback(() => {
    sendMessage({ type: 'lobby:start_game' });
  }, [sendMessage]);

  const submitAnswer = useCallback(
    (text: string, confirmAnswerId?: string) => {
      sendMessage({ type: 'round:submit_answer', text, confirmAnswerId });
    },
    [sendMessage]
  );

  const setDone = useCallback(
    (isDone: boolean) => {
      sendMessage({ type: 'round:set_done', isDone });
    },
    [sendMessage]
  );

  const nextRound = useCallback(() => {
    sendMessage({ type: 'reveal:next_round' });
  }, [sendMessage]);

  const rematch = useCallback(() => {
    sendMessage({ type: 'game:rematch' });
  }, [sendMessage]);

  return {
    connectionState,
    categories,
    party,
    credentials,
    myAnswers,
    answerFeedback,
    serverClockOffsetMs,
    lastError,
    lastEvent,
    clearError,
    clearFeedback,
    createParty,
    startQuickPlay,
    joinParty,
    leaveParty,
    setReady,
    createTeams,
    disbandTeams,
    assignTeam,
    requestTeamRename,
    respondTeamRename,
    updateSettings,
    startGame,
    submitAnswer,
    setDone,
    nextRound,
    rematch,
  };
}
