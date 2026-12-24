import crypto from 'node:crypto';
import {
  AUTO_REVEAL_DURATION_SEC,
  COUNTDOWN_DURATION_MS,
  DEFAULT_PARTY_SETTINGS,
  MAX_PLAYERS,
  MAX_TEAM_SIZE,
  TEAM_OPTIONS,
  type ActiveRoundPublic,
  type AnswerFeedback,
  type CategorySummary,
  type CountdownPublic,
  type MyAnswerEntry,
  type PartyEventNotice,
  type PartyMode,
  type PartyPhase,
  type PartySettings,
  type PartySnapshot,
  type PlayerPublic,
  type RoundRevealPublic,
  type SessionCredentials,
  type TeamNameRequestPublic,
  type TeamScorePublic,
} from '../src/types/game';
import {
  evaluateLobbyStart,
  generatePartyCode,
  isNicknameTaken,
  isValidPartyCode,
  normalizePartyCode,
  selectNextHostId,
  validateAvatarId,
  validateNickname,
  validatePartySettingsPatch,
  validateTeamId,
  validateTeamName,
} from '../src/logic/lobby';
import {
  matchPlayerAnswer,
  type AcceptedAnswer,
  type QuestionRecord,
  type RarityTier,
} from '../src/logic/matching';
import {
  computeMatchAwards,
  scoreRound,
  tierToPoints,
  type AwardSummary,
} from '../src/logic/scoring';
import { containsProfanity } from '../src/logic/profanity';
import { pickQuestionForRound, pickSampleAnswers } from './questionBank';
import { explainWrongAnswer, type EntityKind } from './questionData/entityCatalog';

interface StoredPlayer extends PlayerPublic {
  sessionTokenHash: string;
  disconnectedAt: number | null;
  currentRoundAnswers: Map<string, MyAnswerEntry>;
  totalAccepted: number;
  totalShared: number;
  rarestAnswer: { canonical: string; tier: RarityTier; points: number } | null;
}

interface StoredTeamState {
  name: string;
  nameSetById: string | null;
  pendingNameRequest: TeamNameRequestPublic | null;
}

interface StoredParty {
  code: string;
  mode: PartyMode;
  phase: PartyPhase;
  hostId: string;
  settings: PartySettings;
  players: Map<string, StoredPlayer>;
  teamStates: Map<string, StoredTeamState>;
  teamCumulativeScores: Map<string, number>;
  usedQuestionIds: Set<string>;
  currentRound: number;
  activeQuestion: QuestionRecord | null;
  countdownEndsAt: number | null;
  roundEndsAt: number | null;
  revealEndsAt: number | null;
  lastReveal: RoundRevealPublic | null;
  awards: AwardSummary[];
  createdAt: number;
  updatedAt: number;
}

export type StoreResult<T> = { ok: true; data: T } | { ok: false; code: string; message: string };

export interface PartyUpdateBroadcast {
  party: PartySnapshot;
  event?: PartyEventNotice;
  clearAnswers?: boolean;
}

export type TimerExpireHandler = (code: string, broadcast: PartyUpdateBroadcast) => void;

const DISCONNECT_RETENTION_MS = 30 * 60 * 1000;
const MAX_ACTIVE_PARTIES = 500;
const TEAM_META = new Map(TEAM_OPTIONS.map((t) => [t.id, t]));

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function makeEvent(kind: PartyEventNotice['kind'], message: string, now: number): PartyEventNotice {
  return {
    id: crypto.randomBytes(6).toString('hex'),
    kind,
    message,
    timestamp: now,
  };
}

export class PartyStore {
  private readonly parties = new Map<string, StoredParty>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly categoryMap: Map<string, CategorySummary>;
  private readonly validCategoryIds: Set<string>;
  private onTimerExpire: TimerExpireHandler | null = null;

  constructor(private readonly categories: CategorySummary[]) {
    this.categoryMap = new Map(categories.map((c) => [c.id, c]));
    this.validCategoryIds = new Set(categories.map((c) => c.id));
  }

  setTimerExpireHandler(handler: TimerExpireHandler): void {
    this.onTimerExpire = handler;
  }

  getCategories(): CategorySummary[] {
    return this.categories;
  }

  getPartyCount(): number {
    return this.parties.size;
  }

  getPartySnapshot(code: string): PartySnapshot | null {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) return null;
    return this.toSnapshot(party);
  }

  getPlayerRoundAnswers(
    code: string,
    playerId: string
  ): { roundNumber: number; answers: MyAnswerEntry[] } {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) return { roundNumber: 0, answers: [] };
    const player = party.players.get(playerId);
    if (!player) return { roundNumber: party.currentRound, answers: [] };
    return {
      roundNumber: party.currentRound,
      answers: Array.from(player.currentRoundAnswers.values()),
    };
  }

  private clearPartyTimer(code: string): void {
    const t = this.timers.get(code);
    if (t) {
      clearTimeout(t);
      this.timers.delete(code);
    }
  }

  private scheduleCountdownTimer(party: StoredParty): void {
    this.clearPartyTimer(party.code);
    const code = party.code;
    const expectedRound = party.currentRound;
    const timer = setTimeout(() => {
      this.timers.delete(code);
      const current = this.parties.get(code);
      if (!current || current.phase !== 'countdown' || current.currentRound !== expectedRound) {
        return;
      }
      const broadcast = this.activateRoundFromCountdown(current, Date.now());
      this.onTimerExpire?.(code, broadcast);
    }, COUNTDOWN_DURATION_MS);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    this.timers.set(code, timer);
  }

  private scheduleRoundTimer(party: StoredParty, durationSec: number): void {
    this.clearPartyTimer(party.code);
    const delayMs = Math.max(500, durationSec * 1000);
    const code = party.code;
    const expectedRound = party.currentRound;
    const timer = setTimeout(() => {
      this.timers.delete(code);
      const current = this.parties.get(code);
      if (!current || current.phase !== 'playing' || current.currentRound !== expectedRound) {
        return;
      }
      const broadcast = this.finishCurrentRound(current, Date.now(), "Time's up! Round finished.");
      this.onTimerExpire?.(code, broadcast);
    }, delayMs);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    this.timers.set(code, timer);
  }

  private scheduleRevealTimer(party: StoredParty): void {
    this.clearPartyTimer(party.code);
    const delayMs = AUTO_REVEAL_DURATION_SEC * 1000;
    const code = party.code;
    const expectedRound = party.currentRound;
    const timer = setTimeout(() => {
      this.timers.delete(code);
      const current = this.parties.get(code);
      if (!current || current.phase !== 'reveal' || current.currentRound !== expectedRound) {
        return;
      }
      const broadcast = this.advanceFromReveal(current, Date.now());
      this.onTimerExpire?.(code, broadcast);
    }, delayMs);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    this.timers.set(code, timer);
  }

  private createDefaultTeamStates(): Map<string, StoredTeamState> {
    const map = new Map<string, StoredTeamState>();
    for (const t of TEAM_OPTIONS) {
      map.set(t.id, {
        name: t.name,
        nameSetById: null,
        pendingNameRequest: null,
      });
    }
    return map;
  }

  private getTeamDisplayName(party: StoredParty, teamId: string): string {
    return party.teamStates.get(teamId)?.name ?? TEAM_META.get(teamId)?.name ?? teamId;
  }

  private reconcileTeamOwnership(party: StoredParty, teamId: string): void {
    const state = party.teamStates.get(teamId);
    if (!state) return;
    if (state.nameSetById) {
      const owner = party.players.get(state.nameSetById);
      if (!owner || owner.teamId !== teamId || !owner.isConnected) {
        const replacement = Array.from(party.players.values())
          .filter((p) => p.teamId === teamId && p.isConnected)
          .sort((a, b) => a.joinedAt - b.joinedAt)[0];
        state.nameSetById = replacement?.id ?? null;
        if (!replacement) {
          state.pendingNameRequest = null;
        }
      }
    }
    if (state.pendingNameRequest) {
      const reqPlayer = party.players.get(state.pendingNameRequest.requesterId);
      if (!reqPlayer || reqPlayer.teamId !== teamId) {
        state.pendingNameRequest = null;
      }
    }
  }

  private buildTeamScores(party: StoredParty): TeamScorePublic[] {
    if (!party.settings.teamsEnabled) return [];
    const memberCounts = new Map<string, number>();
    for (const p of party.players.values()) {
      if (p.teamId) {
        memberCounts.set(p.teamId, (memberCounts.get(p.teamId) ?? 0) + 1);
      }
    }
    return TEAM_OPTIONS.map((t) => {
      const state = party.teamStates.get(t.id);
      const owner = state?.nameSetById ? party.players.get(state.nameSetById) : undefined;
      return {
        teamId: t.id,
        name: state?.name ?? t.name,
        color: t.color,
        softBg: t.softBg,
        score: party.teamCumulativeScores.get(t.id) ?? 0,
        memberCount: memberCounts.get(t.id) ?? 0,
        nameSetById: state?.nameSetById ?? null,
        nameSetByName: owner?.nickname ?? null,
        pendingNameRequest: state?.pendingNameRequest ?? null,
      };
    });
  }

  private pickOpenTeamForLateJoiner(party: StoredParty): string | null {
    if (!party.settings.teamsEnabled) return null;
    const counts = TEAM_OPTIONS.map((t) => ({
      teamId: t.id,
      count: Array.from(party.players.values()).filter((p) => p.teamId === t.id).length,
    })).sort((a, b) => a.count - b.count);
    const smallest = counts[0];
    if (!smallest || smallest.count >= MAX_TEAM_SIZE) return null;
    return smallest.teamId;
  }

  private toPublicPlayers(party: StoredParty): PlayerPublic[] {
    return Array.from(party.players.values())
      .sort((a, b) => a.joinedAt - b.joinedAt)
      .map((p) => ({
        id: p.id,
        nickname: p.nickname,
        avatarId: p.avatarId,
        teamId: p.teamId,
        isHost: p.id === party.hostId,
        isReady: p.isReady,
        isConnected: p.isConnected,
        isDone: p.isDone,
        joinedMidGame: p.joinedMidGame,
        score: p.score,
        acceptedCountThisRound: p.currentRoundAnswers.size,
        joinedAt: p.joinedAt,
      }));
  }

  private toSnapshot(party: StoredParty, now: number = Date.now()): PartySnapshot {
    const players = this.toPublicPlayers(party);
    const startCheck =
      party.mode === 'solo'
        ? { canStart: players.length >= 1, reason: null }
        : evaluateLobbyStart(players, party.settings);

    const countdown: CountdownPublic | null =
      party.phase === 'countdown' && party.activeQuestion && party.countdownEndsAt !== null
        ? {
            roundNumber: party.currentRound,
            totalRounds: party.settings.totalRounds,
            categoryName:
              this.categoryMap.get(party.activeQuestion.categoryId)?.name ??
              party.activeQuestion.categoryId,
            difficulty: party.activeQuestion.difficulty,
            countdownEndsAt: party.countdownEndsAt,
            durationMs: COUNTDOWN_DURATION_MS,
          }
        : null;

    const activeRound: ActiveRoundPublic | null =
      party.phase === 'playing' && party.activeQuestion && party.roundEndsAt !== null
        ? {
            roundNumber: party.currentRound,
            totalRounds: party.settings.totalRounds,
            categoryId: party.activeQuestion.categoryId,
            categoryName:
              this.categoryMap.get(party.activeQuestion.categoryId)?.name ??
              party.activeQuestion.categoryId,
            difficulty: party.activeQuestion.difficulty,
            prompt: party.activeQuestion.prompt,
            hint: party.activeQuestion.hint,
            roundEndsAt: party.roundEndsAt,
            durationSec: party.settings.timePerRoundSec,
          }
        : null;

    return {
      code: party.code,
      mode: party.mode,
      phase: party.phase,
      hostId: party.hostId,
      settings: { ...party.settings, categoryIds: [...party.settings.categoryIds] },
      players,
      teamScores: this.buildTeamScores(party),
      categories: this.categories,
      currentRound: party.currentRound,
      countdown,
      activeRound,
      lastReveal: party.lastReveal,
      awards: party.awards,
      serverTime: now,
      createdAt: party.createdAt,
      updatedAt: party.updatedAt,
      startBlockedReason: startCheck.reason,
      canStart: startCheck.canStart,
    };
  }

  private createPlayer(
    playerId: string,
    nickname: string,
    avatarId: string,
    teamId: string | null,
    sessionToken: string,
    isHost: boolean,
    joinedMidGame: boolean,
    now: number
  ): StoredPlayer {
    return {
      id: playerId,
      nickname,
      avatarId,
      teamId,
      isHost,
      isReady: joinedMidGame,
      isConnected: true,
      isDone: false,
      joinedMidGame,
      score: 0,
      acceptedCountThisRound: 0,
      joinedAt: now,
      sessionTokenHash: hashToken(sessionToken),
      disconnectedAt: null,
      currentRoundAnswers: new Map(),
      totalAccepted: 0,
      totalShared: 0,
      rarestAnswer: null,
    };
  }

  private beginCountdown(party: StoredParty, now: number): void {
    party.currentRound += 1;
    party.phase = 'countdown';
    party.lastReveal = null;
    party.revealEndsAt = null;
    party.roundEndsAt = null;
    const question = pickQuestionForRound(
      party.settings.categoryIds,
      party.settings.difficulty,
      party.usedQuestionIds
    );
    party.usedQuestionIds.add(question.id);
    party.activeQuestion = question;
    party.countdownEndsAt = now + COUNTDOWN_DURATION_MS;
    party.updatedAt = now;

    for (const p of party.players.values()) {
      p.isDone = false;
      p.currentRoundAnswers.clear();
    }

    this.scheduleCountdownTimer(party);
  }

  private activateRoundFromCountdown(party: StoredParty, now: number): PartyUpdateBroadcast {
    this.clearPartyTimer(party.code);
    party.phase = 'playing';
    party.countdownEndsAt = null;
    party.roundEndsAt = now + party.settings.timePerRoundSec * 1000;
    party.updatedAt = now;

    this.scheduleRoundTimer(party, party.settings.timePerRoundSec);

    return {
      party: this.toSnapshot(party, now),
      event: makeEvent(
        'info',
        `Round ${party.currentRound} of ${party.settings.totalRounds} — GO!`,
        now
      ),
      clearAnswers: true,
    };
  }

  private finishCurrentRound(
    party: StoredParty,
    now: number,
    reasonText: string
  ): PartyUpdateBroadcast {
    this.clearPartyTimer(party.code);

    const question = party.activeQuestion;
    const submissions = Array.from(party.players.values()).map((p) => {
      const acceptedAnswers: AcceptedAnswer[] = [];
      for (const entry of p.currentRoundAnswers.values()) {
        const found = question?.answers.find((a) => a.id === entry.id);
        if (found) {
          acceptedAnswers.push(found);
        }
      }
      return {
        playerId: p.id,
        nickname: p.nickname,
        avatarId: p.avatarId,
        teamId: p.teamId,
        acceptedAnswers,
      };
    });

    const scored = scoreRound(submissions, party.settings.teamsEnabled);

    for (const p of party.players.values()) {
      const pts = scored.pointsByPlayer[p.id] ?? 0;
      p.score += pts;
      p.totalAccepted += scored.uniqueCountByPlayer[p.id] ?? 0;
      p.totalShared += scored.sharedCountByPlayer[p.id] ?? 0;
      const rr = scored.rarestByPlayer[p.id];
      if (rr && (!p.rarestAnswer || rr.points > p.rarestAnswer.points)) {
        p.rarestAnswer = rr;
      }
    }

    if (party.settings.teamsEnabled) {
      for (const [teamId, pts] of Object.entries(scored.teamPointsByTeam)) {
        party.teamCumulativeScores.set(
          teamId,
          (party.teamCumulativeScores.get(teamId) ?? 0) + pts
        );
      }
    }

    const leaderboard = this.toPublicPlayers(party).sort(
      (a, b) => b.score - a.score || a.joinedAt - b.joinedAt
    );
    const teamLeaderboard = this.buildTeamScores(party).sort((a, b) => b.score - a.score);
    const revealEndsAt = now + AUTO_REVEAL_DURATION_SEC * 1000;
    const sampleAnswers = question
      ? pickSampleAnswers(question, 1).map((ans) => ({
          canonical: ans.canonical,
        }))
      : [];

    party.lastReveal = {
      roundNumber: party.currentRound,
      totalRounds: party.settings.totalRounds,
      prompt: question?.prompt ?? '',
      hint: question?.hint ?? '',
      rows: scored.rows,
      sampleAnswers,
      roundPointsByPlayer: scored.pointsByPlayer,
      teamRoundPoints: scored.teamPointsByTeam,
      leaderboard,
      teamLeaderboard,
      revealEndsAt,
      revealDurationSec: AUTO_REVEAL_DURATION_SEC,
    };

    party.phase = 'reveal';
    party.roundEndsAt = null;
    party.revealEndsAt = revealEndsAt;
    party.updatedAt = now;

    this.scheduleRevealTimer(party);

    return {
      party: this.toSnapshot(party, now),
      event: makeEvent('info', reasonText, now),
    };
  }

  private advanceFromReveal(party: StoredParty, now: number): PartyUpdateBroadcast {
    this.clearPartyTimer(party.code);
    party.revealEndsAt = null;

    if (party.currentRound >= party.settings.totalRounds) {
      party.phase = 'finished';
      party.awards = computeMatchAwards(Array.from(party.players.values()));
      party.updatedAt = now;
      return {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', 'Game finished! Check out the final standings.', now),
      };
    }

    for (const p of party.players.values()) {
      p.joinedMidGame = false;
      p.isDone = false;
      p.currentRoundAnswers.clear();
    }
    party.currentRound += 1;
    const question = pickQuestionForRound(
      party.settings.categoryIds,
      party.settings.difficulty,
      party.usedQuestionIds
    );
    party.usedQuestionIds.add(question.id);
    party.activeQuestion = question;
    party.lastReveal = null;
    party.countdownEndsAt = null;
    party.phase = 'playing';
    party.roundEndsAt = now + party.settings.timePerRoundSec * 1000;
    party.updatedAt = now;

    this.scheduleRoundTimer(party, party.settings.timePerRoundSec);

    return {
      party: this.toSnapshot(party, now),
      event: makeEvent(
        'info',
        `Round ${party.currentRound} of ${party.settings.totalRounds} started!`,
        now
      ),
      clearAnswers: true,
    };
  }

  createParty(
    rawNickname: string,
    rawAvatarId: string,
    now: number = Date.now()
  ): StoreResult<{ credentials: SessionCredentials; broadcast: PartyUpdateBroadcast }> {
    if (this.parties.size >= MAX_ACTIVE_PARTIES) {
      return {
        ok: false,
        code: 'SERVER_BUSY',
        message: 'Too many active parties right now. Please try again shortly.',
      };
    }
    const nickResult = validateNickname(rawNickname);
    if (!nickResult.ok) {
      return { ok: false, code: 'INVALID_NICKNAME', message: nickResult.error };
    }
    const avatarResult = validateAvatarId(rawAvatarId);
    if (!avatarResult.ok) {
      return { ok: false, code: 'INVALID_AVATAR', message: avatarResult.error };
    }

    const code = generatePartyCode(new Set(this.parties.keys()));
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(24).toString('base64url');
    const player = this.createPlayer(
      playerId,
      nickResult.value,
      avatarResult.value,
      null,
      sessionToken,
      true,
      false,
      now
    );

    const party: StoredParty = {
      code,
      mode: 'multiplayer',
      phase: 'lobby',
      hostId: playerId,
      settings: {
        ...DEFAULT_PARTY_SETTINGS,
        teamsEnabled: false,
        categoryIds: DEFAULT_PARTY_SETTINGS.categoryIds.filter((id) =>
          this.validCategoryIds.has(id)
        ),
      },
      players: new Map([[playerId, player]]),
      teamStates: this.createDefaultTeamStates(),
      teamCumulativeScores: new Map(),
      usedQuestionIds: new Set(),
      currentRound: 0,
      activeQuestion: null,
      countdownEndsAt: null,
      roundEndsAt: null,
      revealEndsAt: null,
      lastReveal: null,
      awards: [],
      createdAt: now,
      updatedAt: now,
    };

    if (party.settings.categoryIds.length === 0 && this.categories[0]) {
      party.settings.categoryIds = [this.categories[0].id];
    }

    this.parties.set(code, party);

    return {
      ok: true,
      data: {
        credentials: { partyCode: code, playerId, sessionToken },
        broadcast: {
          party: this.toSnapshot(party, now),
          event: makeEvent('join', `${player.nickname} opened party ${code}.`, now),
        },
      },
    };
  }

  createQuickPlay(
    rawNickname: string,
    rawAvatarId: string,
    settingsPatch?: Partial<PartySettings>,
    now: number = Date.now()
  ): StoreResult<{ credentials: SessionCredentials; broadcast: PartyUpdateBroadcast }> {
    if (this.parties.size >= MAX_ACTIVE_PARTIES) {
      return {
        ok: false,
        code: 'SERVER_BUSY',
        message: 'Too many active games right now. Please try again shortly.',
      };
    }
    const nickResult = validateNickname(rawNickname);
    if (!nickResult.ok) {
      return { ok: false, code: 'INVALID_NICKNAME', message: nickResult.error };
    }
    const avatarResult = validateAvatarId(rawAvatarId);
    if (!avatarResult.ok) {
      return { ok: false, code: 'INVALID_AVATAR', message: avatarResult.error };
    }

    let settings: PartySettings = {
      ...DEFAULT_PARTY_SETTINGS,
      categoryIds: DEFAULT_PARTY_SETTINGS.categoryIds.filter((id) =>
        this.validCategoryIds.has(id)
      ),
    };
    if (settings.categoryIds.length === 0 && this.categories[0]) {
      settings.categoryIds = [this.categories[0].id];
    }

    if (settingsPatch) {
      const validated = validatePartySettingsPatch(settings, settingsPatch, this.validCategoryIds);
      if (!validated.ok) {
        return { ok: false, code: 'INVALID_SETTINGS', message: validated.error };
      }
      settings = { ...validated.value, teamsEnabled: false };
    }

    const code = generatePartyCode(new Set(this.parties.keys()));
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(24).toString('base64url');
    const player = this.createPlayer(
      playerId,
      nickResult.value,
      avatarResult.value,
      null,
      sessionToken,
      true,
      false,
      now
    );
    player.isReady = true;

    const party: StoredParty = {
      code,
      mode: 'solo',
      phase: 'lobby',
      hostId: playerId,
      settings,
      players: new Map([[playerId, player]]),
      teamStates: this.createDefaultTeamStates(),
      teamCumulativeScores: new Map(),
      usedQuestionIds: new Set(),
      currentRound: 0,
      activeQuestion: null,
      countdownEndsAt: null,
      roundEndsAt: null,
      revealEndsAt: null,
      lastReveal: null,
      awards: [],
      createdAt: now,
      updatedAt: now,
    };

    this.parties.set(code, party);
    this.beginCountdown(party, now);

    return {
      ok: true,
      data: {
        credentials: { partyCode: code, playerId, sessionToken },
        broadcast: {
          party: this.toSnapshot(party, now),
          event: makeEvent('info', 'Get ready — Quick Play starting!', now),
        },
      },
    };
  }

  joinParty(
    rawCode: string,
    rawNickname: string,
    rawAvatarId: string,
    now: number = Date.now()
  ): StoreResult<{ credentials: SessionCredentials; broadcast: PartyUpdateBroadcast }> {
    const code = normalizePartyCode(rawCode);
    if (!isValidPartyCode(code)) {
      return { ok: false, code: 'INVALID_CODE', message: 'Enter a valid 6-character party code.' };
    }

    const party = this.parties.get(code);
    if (!party || party.mode === 'solo') {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: `Party ${code} was not found.` };
    }

    const nickResult = validateNickname(rawNickname);
    if (!nickResult.ok) {
      return { ok: false, code: 'INVALID_NICKNAME', message: nickResult.error };
    }
    const avatarResult = validateAvatarId(rawAvatarId);
    if (!avatarResult.ok) {
      return { ok: false, code: 'INVALID_AVATAR', message: avatarResult.error };
    }

    if (party.players.size >= MAX_PLAYERS) {
      return {
        ok: false,
        code: 'PARTY_FULL',
        message: `This party is full (${MAX_PLAYERS} players max).`,
      };
    }

    if (isNicknameTaken(Array.from(party.players.values()), nickResult.value)) {
      return {
        ok: false,
        code: 'NICKNAME_TAKEN',
        message: `The name "${nickResult.value}" is already taken in this party. Pick a different name.`,
      };
    }

    // No teaming on join — players always start individual in lobby.
    // During an active team game, auto-place into an open team slot if one has < 4 players.
    const assignedTeamId = party.phase !== 'lobby' ? this.pickOpenTeamForLateJoiner(party) : null;
    const joinedMidGame = party.phase !== 'lobby';
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(24).toString('base64url');
    const player = this.createPlayer(
      playerId,
      nickResult.value,
      avatarResult.value,
      assignedTeamId,
      sessionToken,
      false,
      joinedMidGame,
      now
    );

    party.players.set(playerId, player);
    party.updatedAt = now;

    const eventText =
      party.phase === 'playing'
        ? `${player.nickname} joined mid-round!`
        : party.phase === 'countdown'
          ? `${player.nickname} joined just before the round!`
          : party.phase === 'reveal'
            ? `${player.nickname} joined for the next round.`
            : `${player.nickname} joined the party.`;

    return {
      ok: true,
      data: {
        credentials: { partyCode: code, playerId, sessionToken },
        broadcast: {
          party: this.toSnapshot(party, now),
          event: makeEvent('join', eventText, now),
        },
      },
    };
  }

  rejoinParty(
    rawCode: string,
    playerId: string,
    sessionToken: string,
    now: number = Date.now()
  ): StoreResult<{ credentials: SessionCredentials; broadcast: PartyUpdateBroadcast }> {
    const code = normalizePartyCode(rawCode);
    const party = this.parties.get(code);
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'That party no longer exists.' };
    }
    const player = party.players.get(playerId);
    if (!player) {
      return { ok: false, code: 'SESSION_EXPIRED', message: 'Your seat in this party has expired.' };
    }

    const suppliedHash = hashToken(sessionToken);
    const a = Buffer.from(player.sessionTokenHash, 'hex');
    const b = Buffer.from(suppliedHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, code: 'INVALID_SESSION', message: 'Could not verify your session token.' };
    }

    const wasDisconnected = !player.isConnected;
    player.isConnected = true;
    player.disconnectedAt = null;
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        credentials: { partyCode: code, playerId, sessionToken },
        broadcast: {
          party: this.toSnapshot(party, now),
          event: wasDisconnected
            ? makeEvent('join', `${player.nickname} reconnected.`, now)
            : undefined,
        },
      },
    };
  }

  setReady(
    code: string,
    playerId: string,
    isReady: boolean,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    const player = party.players.get(playerId);
    if (!player) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found in party.' };
    }
    if (party.phase !== 'lobby') {
      return {
        ok: false,
        code: 'WRONG_PHASE',
        message: 'Ready status can only be changed in the lobby.',
      };
    }

    player.isReady = Boolean(isReady);
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent(
          'ready',
          `${player.nickname} is ${player.isReady ? 'ready' : 'not ready'}.`,
          now
        ),
      },
    };
  }

  createTeams(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can create teams.' };
    }
    if (party.phase !== 'lobby') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Teams can only be created in the lobby.' };
    }
    if (party.mode === 'solo') {
      return { ok: false, code: 'FORBIDDEN', message: 'Teams are only available in multiplayer parties.' };
    }

    party.settings = { ...party.settings, teamsEnabled: true };
    party.teamStates = this.createDefaultTeamStates();
    party.teamCumulativeScores.clear();

    const ordered = Array.from(party.players.values()).sort((a, b) => a.joinedAt - b.joinedAt);
    let blueCount = 0;
    let goldCount = 0;
    for (const p of ordered) {
      if (blueCount <= goldCount && blueCount < MAX_TEAM_SIZE) {
        p.teamId = TEAM_OPTIONS[0].id;
        blueCount += 1;
      } else if (goldCount < MAX_TEAM_SIZE) {
        p.teamId = TEAM_OPTIONS[1].id;
        goldCount += 1;
      } else {
        p.teamId = null;
      }
    }
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', 'Host created 2 teams. Assign players (1–4 per team).', now),
      },
    };
  }

  disbandTeams(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can disband teams.' };
    }
    if (party.phase !== 'lobby') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Teams can only be disbanded in the lobby.' };
    }

    party.settings = { ...party.settings, teamsEnabled: false };
    party.teamStates = this.createDefaultTeamStates();
    party.teamCumulativeScores.clear();
    for (const p of party.players.values()) {
      p.teamId = null;
    }
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', 'Teams disbanded. Everyone is back to individual play.', now),
      },
    };
  }

  assignTeam(
    code: string,
    hostPlayerId: string,
    targetPlayerId: string,
    rawTeamId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== hostPlayerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can move players between teams.' };
    }
    if (party.phase !== 'lobby' && party.phase !== 'reveal') {
      return {
        ok: false,
        code: 'WRONG_PHASE',
        message: 'Teams can only be changed in the lobby or between rounds.',
      };
    }
    if (!party.settings.teamsEnabled) {
      return { ok: false, code: 'TEAMS_DISABLED', message: 'Create teams first.' };
    }
    const target = party.players.get(targetPlayerId);
    if (!target) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found in party.' };
    }
    const teamResult = validateTeamId(rawTeamId);
    if (!teamResult.ok || !teamResult.value) {
      return { ok: false, code: 'INVALID_TEAM', message: 'Pick one of the two teams.' };
    }
    const destTeamId = teamResult.value;
    if (target.teamId === destTeamId) {
      return { ok: true, data: { party: this.toSnapshot(party, now) } };
    }

    const currentCount = Array.from(party.players.values()).filter(
      (p) => p.teamId === destTeamId && p.id !== targetPlayerId
    ).length;
    if (currentCount >= MAX_TEAM_SIZE) {
      const destName = this.getTeamDisplayName(party, destTeamId);
      return {
        ok: false,
        code: 'TEAM_FULL',
        message: `${destName} is full (max ${MAX_TEAM_SIZE} players per team).`,
      };
    }

    const oldTeamId = target.teamId;
    target.teamId = destTeamId;
    if (oldTeamId) {
      this.reconcileTeamOwnership(party, oldTeamId);
    }
    party.updatedAt = now;

    const destName = this.getTeamDisplayName(party, destTeamId);
    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', `${target.nickname} moved to ${destName}.`, now),
      },
    };
  }

  requestTeamRename(
    code: string,
    playerId: string,
    rawTeamId: string,
    rawName: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (!party.settings.teamsEnabled) {
      return { ok: false, code: 'TEAMS_DISABLED', message: 'Teams are not enabled.' };
    }
    const player = party.players.get(playerId);
    if (!player) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found in party.' };
    }
    const teamResult = validateTeamId(rawTeamId);
    if (!teamResult.ok || !teamResult.value) {
      return { ok: false, code: 'INVALID_TEAM', message: 'Invalid team.' };
    }
    const teamId = teamResult.value;
    if (player.teamId !== teamId) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Only a member of this team can name or rename it.',
      };
    }
    const nameResult = validateTeamName(rawName);
    if (!nameResult.ok) {
      return { ok: false, code: 'INVALID_TEAM_NAME', message: nameResult.error };
    }

    let state = party.teamStates.get(teamId);
    if (!state) {
      state = { name: this.getTeamDisplayName(party, teamId), nameSetById: null, pendingNameRequest: null };
      party.teamStates.set(teamId, state);
    }

    this.reconcileTeamOwnership(party, teamId);

    if (state.name.toLowerCase() === nameResult.value.toLowerCase()) {
      return {
        ok: false,
        code: 'SAME_TEAM_NAME',
        message: 'Enter a different name from the current team name.',
      };
    }

    // First member to name the team (or current owner) updates it immediately
    if (!state.nameSetById || state.nameSetById === playerId) {
      state.name = nameResult.value;
      state.nameSetById = playerId;
      state.pendingNameRequest = null;
      party.updatedAt = now;
      return {
        ok: true,
        data: {
          party: this.toSnapshot(party, now),
          event: makeEvent('info', `${player.nickname} named their team "${nameResult.value}".`, now),
        },
      };
    }

    // Another teammate already set the name — send an approval request popup to them
    const owner = party.players.get(state.nameSetById);
    state.pendingNameRequest = {
      teamId,
      requesterId: playerId,
      requesterName: player.nickname,
      requestedName: nameResult.value,
      createdAt: now,
    };
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent(
          'info',
          `${player.nickname} asked ${owner?.nickname ?? 'their teammate'} to rename the team.`,
          now
        ),
      },
    };
  }

  respondTeamRename(
    code: string,
    playerId: string,
    rawTeamId: string,
    approved: boolean,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    const responder = party.players.get(playerId);
    if (!responder) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found.' };
    }
    const teamResult = validateTeamId(rawTeamId);
    if (!teamResult.ok || !teamResult.value) {
      return { ok: false, code: 'INVALID_TEAM', message: 'Invalid team.' };
    }
    const teamId = teamResult.value;
    const state = party.teamStates.get(teamId);
    if (!state || !state.pendingNameRequest) {
      return { ok: false, code: 'NO_PENDING_REQUEST', message: 'There is no pending rename request.' };
    }
    if (state.nameSetById !== playerId) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'Only the player who named this team can approve or decline.',
      };
    }

    const req = state.pendingNameRequest;
    state.pendingNameRequest = null;

    if (approved) {
      state.name = req.requestedName;
      state.nameSetById = req.requesterId;
      party.updatedAt = now;
      return {
        ok: true,
        data: {
          party: this.toSnapshot(party, now),
          event: makeEvent(
            'info',
            `${responder.nickname} approved — team renamed to "${req.requestedName}"!`,
            now
          ),
        },
      };
    }

    party.updatedAt = now;
    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent(
          'info',
          `${responder.nickname} declined ${req.requesterName}'s rename request.`,
          now
        ),
      },
    };
  }

  updateSettings(
    code: string,
    playerId: string,
    patch: Partial<PartySettings>,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can change party settings.' };
    }
    if (party.phase !== 'lobby') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Settings can only be changed in the lobby.' };
    }

    // Ignore teamsEnabled toggles here — host uses dedicated createTeams / disbandTeams actions
    const { teamsEnabled: _ignoredTeamsToggle, ...safePatch } = patch;
    void _ignoredTeamsToggle;
    const validated = validatePartySettingsPatch(party.settings, safePatch, this.validCategoryIds);
    if (!validated.ok) {
      return { ok: false, code: 'INVALID_SETTINGS', message: validated.error };
    }

    party.settings = validated.value;
    party.updatedAt = now;

    return {
      ok: true,
      data: { party: this.toSnapshot(party, now) },
    };
  }

  startGame(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can start the game.' };
    }
    if (party.phase !== 'lobby') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Game is already running.' };
    }

    if (party.mode !== 'solo') {
      const check = evaluateLobbyStart(Array.from(party.players.values()), party.settings);
      if (!check.canStart) {
        return {
          ok: false,
          code: 'CANNOT_START',
          message: check.reason ?? 'Not ready to start yet.',
        };
      }
    }

    party.currentRound = 0;
    party.awards = [];
    party.teamCumulativeScores.clear();
    for (const p of party.players.values()) {
      p.score = 0;
      p.totalAccepted = 0;
      p.totalShared = 0;
      p.rarestAnswer = null;
      p.joinedMidGame = false;
    }

    this.beginCountdown(party, now);

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', `Get ready for Round 1 of ${party.settings.totalRounds}!`, now),
        clearAnswers: true,
      },
    };
  }

  submitAnswer(
    code: string,
    playerId: string,
    rawText: string,
    confirmAnswerId?: string,
    now: number = Date.now()
  ): StoreResult<{
    feedback: AnswerFeedback;
    myAnswers: MyAnswerEntry[];
    roundNumber: number;
    party: PartySnapshot;
  }> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    const player = party.players.get(playerId);
    if (!player) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found.' };
    }
    if (party.phase !== 'playing' || !party.activeQuestion) {
      return {
        ok: false,
        code: 'NOT_PLAYING',
        message: 'This round is no longer accepting answers.',
      };
    }
    if (party.roundEndsAt !== null && now >= party.roundEndsAt) {
      return { ok: false, code: 'ROUND_ENDED', message: "Time's up for this round." };
    }

    const trimmed = rawText.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!trimmed) {
      return { ok: false, code: 'EMPTY_ANSWER', message: 'Type an answer first.' };
    }
    if (containsProfanity(trimmed)) {
      return {
        ok: true,
        data: {
          feedback: {
            status: 'rejected',
            submittedText: trimmed,
            message: 'Please keep answers family-friendly.',
          },
          myAnswers: Array.from(player.currentRoundAnswers.values()),
          roundNumber: party.currentRound,
          party: this.toSnapshot(party, now),
        },
      };
    }

    let matchedAnswer: AcceptedAnswer | null = null;
    let matchType: 'exact' | 'alias' | 'fuzzy' = 'exact';

    if (confirmAnswerId) {
      const confirmed = party.activeQuestion.answers.find((a) => a.id === confirmAnswerId);
      if (confirmed) {
        matchedAnswer = confirmed;
        matchType = 'fuzzy';
      }
    }

    if (!matchedAnswer) {
      const result = matchPlayerAnswer(
        trimmed,
        party.activeQuestion.answers,
        party.settings.difficulty
      );
      if (result.status === 'exact' || result.status === 'alias' || result.status === 'fuzzy') {
        matchedAnswer = result.answer;
        matchType = result.status;
      } else if (result.status === 'did_you_mean') {
        return {
          ok: true,
          data: {
            feedback: {
              status: 'did_you_mean',
              submittedText: trimmed,
              suggestionId: result.suggestion.id,
              suggestionLabel: result.suggestion.canonical,
              message: `Did you mean "${result.suggestion.canonical}"?`,
            },
            myAnswers: Array.from(player.currentRoundAnswers.values()),
            roundNumber: party.currentRound,
            party: this.toSnapshot(party, now),
          },
        };
      } else {
        const explanation = explainWrongAnswer(
          trimmed,
          party.activeQuestion.answerKind as EntityKind | undefined,
          party.activeQuestion.constraintHint
        );
        return {
          ok: true,
          data: {
            feedback: {
              status: 'rejected',
              submittedText: trimmed,
              message: explanation,
            },
            myAnswers: Array.from(player.currentRoundAnswers.values()),
            roundNumber: party.currentRound,
            party: this.toSnapshot(party, now),
          },
        };
      }
    }

    if (player.currentRoundAnswers.has(matchedAnswer.id)) {
      return {
        ok: true,
        data: {
          feedback: {
            status: 'duplicate',
            canonical: matchedAnswer.canonical,
            message: `You already entered ${matchedAnswer.canonical}.`,
          },
          myAnswers: Array.from(player.currentRoundAnswers.values()),
          roundNumber: party.currentRound,
          party: this.toSnapshot(party, now),
        },
      };
    }

    const entry: MyAnswerEntry = {
      id: matchedAnswer.id,
      canonical: matchedAnswer.canonical,
      tier: matchedAnswer.tier,
      basePoints: tierToPoints(matchedAnswer.tier),
      submittedText: trimmed,
    };
    player.currentRoundAnswers.set(matchedAnswer.id, entry);
    party.updatedAt = now;

    return {
      ok: true,
      data: {
        feedback: {
          status: 'accepted',
          answer: entry,
          matchType,
          message: `Accepted: ${entry.canonical} (${entry.basePoints} pts base)`,
        },
        myAnswers: Array.from(player.currentRoundAnswers.values()),
        roundNumber: party.currentRound,
        party: this.toSnapshot(party, now),
      },
    };
  }

  setDone(
    code: string,
    playerId: string,
    isDone: boolean,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    const player = party.players.get(playerId);
    if (!player) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found.' };
    }
    if (party.phase !== 'playing') {
      return { ok: false, code: 'NOT_PLAYING', message: 'Round is not active.' };
    }

    player.isDone = Boolean(isDone);
    party.updatedAt = now;

    const connected = Array.from(party.players.values()).filter((p) => p.isConnected);
    const allDone = connected.length > 0 && connected.every((p) => p.isDone);

    if (allDone) {
      return {
        ok: true,
        data: this.finishCurrentRound(party, now, 'All players finished — revealing answers!'),
      };
    }

    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent(
          'ready',
          `${player.nickname} is ${player.isDone ? 'done' : 'still guessing'}.`,
          now
        ),
      },
    };
  }

  nextRound(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can advance the round.' };
    }
    if (party.phase !== 'reveal') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Not currently showing round reveal.' };
    }

    return {
      ok: true,
      data: this.advanceFromReveal(party, now),
    };
  }

  rematch(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<PartyUpdateBroadcast> {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    if (party.hostId !== playerId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Only the host can start a rematch.' };
    }

    this.clearPartyTimer(party.code);
    // Keep usedQuestionIds across rematches so players don't see repeats!
    party.currentRound = 0;
    party.activeQuestion = null;
    party.countdownEndsAt = null;
    party.lastReveal = null;
    party.revealEndsAt = null;
    party.awards = [];
    party.teamCumulativeScores.clear();

    for (const p of party.players.values()) {
      p.score = 0;
      p.totalAccepted = 0;
      p.totalShared = 0;
      p.rarestAnswer = null;
      p.isDone = false;
      p.joinedMidGame = false;
      p.currentRoundAnswers.clear();
      p.isReady = party.mode === 'solo';
    }

    if (party.mode === 'solo') {
      this.beginCountdown(party, now);
      return {
        ok: true,
        data: {
          party: this.toSnapshot(party, now),
          event: makeEvent('info', 'Get ready — new solo game!', now),
          clearAnswers: true,
        },
      };
    }

    party.phase = 'lobby';
    party.updatedAt = now;
    return {
      ok: true,
      data: {
        party: this.toSnapshot(party, now),
        event: makeEvent('info', 'Back in the lobby for a rematch!', now),
        clearAnswers: true,
      },
    };
  }

  leaveParty(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): StoreResult<{ partyClosed: boolean; broadcast?: PartyUpdateBroadcast }> {
    const normalized = normalizePartyCode(code);
    const party = this.parties.get(normalized);
    if (!party) {
      return { ok: false, code: 'PARTY_NOT_FOUND', message: 'Party not found.' };
    }
    const leaving = party.players.get(playerId);
    if (!leaving) {
      return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found.' };
    }

    const wasHost = party.hostId === playerId;
    const oldTeamId = leaving.teamId;
    party.players.delete(playerId);

    if (party.players.size === 0) {
      this.clearPartyTimer(normalized);
      this.parties.delete(normalized);
      return { ok: true, data: { partyClosed: true } };
    }

    if (oldTeamId) {
      this.reconcileTeamOwnership(party, oldTeamId);
    }

    let eventMessage = `${leaving.nickname} left the party.`;
    let eventKind: PartyEventNotice['kind'] = 'leave';

    if (wasHost) {
      const nextHostId = selectNextHostId(Array.from(party.players.values()), playerId);
      if (nextHostId) {
        party.hostId = nextHostId;
        const nextHost = party.players.get(nextHostId);
        if (nextHost) {
          nextHost.isHost = true;
          eventMessage = `${leaving.nickname} left. ${nextHost.nickname} is now the host.`;
          eventKind = 'host_changed';
        }
      }
    }

    party.updatedAt = now;

    if (party.phase === 'playing') {
      const connected = Array.from(party.players.values()).filter((p) => p.isConnected);
      if (connected.length > 0 && connected.every((p) => p.isDone)) {
        return {
          ok: true,
          data: {
            partyClosed: false,
            broadcast: this.finishCurrentRound(party, now, `${eventMessage} Revealing answers!`),
          },
        };
      }
    }

    return {
      ok: true,
      data: {
        partyClosed: false,
        broadcast: {
          party: this.toSnapshot(party, now),
          event: makeEvent(eventKind, eventMessage, now),
        },
      },
    };
  }

  markDisconnected(
    code: string,
    playerId: string,
    now: number = Date.now()
  ): PartyUpdateBroadcast | null {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party) return null;
    const player = party.players.get(playerId);
    if (!player) return null;

    if (!player.isConnected) return null;
    player.isConnected = false;
    player.disconnectedAt = now;
    if (player.teamId) {
      this.reconcileTeamOwnership(party, player.teamId);
    }
    party.updatedAt = now;

    let message = `${player.nickname} disconnected. They can rejoin to keep their score.`;
    let kind: PartyEventNotice['kind'] = 'leave';

    if (party.hostId === playerId) {
      const connectedReplacement = Array.from(party.players.values())
        .filter((p) => p.id !== playerId && p.isConnected)
        .sort((a, b) => a.joinedAt - b.joinedAt)[0];
      if (connectedReplacement) {
        player.isHost = false;
        party.hostId = connectedReplacement.id;
        connectedReplacement.isHost = true;
        message = `${player.nickname} disconnected. ${connectedReplacement.nickname} is now the host.`;
        kind = 'host_changed';
      }
    }

    return {
      party: this.toSnapshot(party, now),
      event: makeEvent(kind, message, now),
    };
  }

  setPlayerScoreForTest(code: string, playerId: string, score: number): void {
    const party = this.parties.get(normalizePartyCode(code));
    const player = party?.players.get(playerId);
    if (player) player.score = score;
  }

  expireCountdownForTest(code: string, now: number = Date.now()): PartyUpdateBroadcast | null {
    const party = this.parties.get(normalizePartyCode(code));
    if (!party || party.phase !== 'countdown') return null;
    return this.activateRoundFromCountdown(party, now);
  }

  pruneExpired(now: number = Date.now()): void {
    for (const [code, party] of this.parties.entries()) {
      for (const [playerId, player] of party.players.entries()) {
        if (
          !player.isConnected &&
          player.disconnectedAt !== null &&
          now - player.disconnectedAt > DISCONNECT_RETENTION_MS
        ) {
          this.leaveParty(code, playerId, now);
        }
      }
      if (party.players.size === 0) {
        this.clearPartyTimer(code);
        this.parties.delete(code);
      }
    }
  }
}
