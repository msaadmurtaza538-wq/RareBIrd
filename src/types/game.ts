import type { AwardSummary, ScoredAnswerRow } from '../logic/scoring';
import type { RarityTier } from '../logic/matching';

export type Difficulty = 'easy' | 'hard' | 'difficult';
export type PartyMode = 'multiplayer' | 'solo';
export type PartyPhase = 'lobby' | 'countdown' | 'playing' | 'reveal' | 'finished';

export interface CategorySummary {
  id: string;
  name: string;
  description: string;
  questionCount: number;
}

export interface AvatarOption {
  id: string;
  label: string;
  color: string;
  glyph: string;
}

export interface TeamOption {
  id: string;
  name: string;
  color: string;
  softBg: string;
}

export interface TeamNameRequestPublic {
  teamId: string;
  requesterId: string;
  requesterName: string;
  requestedName: string;
  createdAt: number;
}

export interface TeamScorePublic {
  teamId: string;
  name: string;
  color: string;
  softBg: string;
  score: number;
  memberCount: number;
  nameSetById: string | null;
  nameSetByName: string | null;
  pendingNameRequest: TeamNameRequestPublic | null;
}

export interface PartySettings {
  categoryIds: string[];
  timePerRoundSec: number;
  totalRounds: number;
  difficulty: Difficulty;
  teamsEnabled: boolean;
}

export interface PlayerPublic {
  id: string;
  nickname: string;
  avatarId: string;
  teamId: string | null;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  isDone: boolean;
  joinedMidGame: boolean;
  score: number;
  acceptedCountThisRound: number;
  joinedAt: number;
}

export interface ActiveRoundPublic {
  roundNumber: number;
  totalRounds: number;
  categoryId: string;
  categoryName: string;
  difficulty: Difficulty;
  prompt: string;
  hint: string;
  roundEndsAt: number;
  durationSec: number;
}

export interface CountdownPublic {
  roundNumber: number;
  totalRounds: number;
  categoryName: string;
  difficulty: Difficulty;
  countdownEndsAt: number;
  durationMs: number;
}

export interface SampleAnswerPublic {
  canonical: string;
}

export interface RoundRevealPublic {
  roundNumber: number;
  totalRounds: number;
  prompt: string;
  hint: string;
  rows: ScoredAnswerRow[];
  sampleAnswers: SampleAnswerPublic[];
  roundPointsByPlayer: Record<string, number>;
  teamRoundPoints: Record<string, number>;
  leaderboard: PlayerPublic[];
  teamLeaderboard: TeamScorePublic[];
  revealEndsAt: number;
  revealDurationSec: number;
}

export interface PartySnapshot {
  code: string;
  mode: PartyMode;
  phase: PartyPhase;
  hostId: string;
  settings: PartySettings;
  players: PlayerPublic[];
  teamScores: TeamScorePublic[];
  categories: CategorySummary[];
  currentRound: number;
  countdown: CountdownPublic | null;
  activeRound: ActiveRoundPublic | null;
  lastReveal: RoundRevealPublic | null;
  awards: AwardSummary[];
  serverTime: number;
  createdAt: number;
  updatedAt: number;
  startBlockedReason: string | null;
  canStart: boolean;
}

export interface MyAnswerEntry {
  id: string;
  canonical: string;
  tier: RarityTier;
  basePoints: number;
  submittedText: string;
}

export type AnswerFeedback =
  | {
      status: 'accepted';
      answer: MyAnswerEntry;
      matchType: 'exact' | 'alias' | 'fuzzy';
      message: string;
    }
  | {
      status: 'duplicate';
      canonical: string;
      message: string;
    }
  | {
      status: 'did_you_mean';
      submittedText: string;
      suggestionId: string;
      suggestionLabel: string;
      message: string;
    }
  | {
      status: 'rejected';
      submittedText: string;
      message: string;
    };

export interface SessionCredentials {
  partyCode: string;
  playerId: string;
  sessionToken: string;
}

export type ClientMessage =
  | { type: 'party:create'; nickname: string; avatarId: string }
  | { type: 'party:quick_play'; nickname: string; avatarId: string; settings?: Partial<PartySettings> }
  | { type: 'party:join'; code: string; nickname: string; avatarId: string }
  | { type: 'party:rejoin'; code: string; playerId: string; sessionToken: string }
  | { type: 'party:leave' }
  | { type: 'lobby:set_ready'; isReady: boolean }
  | { type: 'lobby:create_teams' }
  | { type: 'lobby:disband_teams' }
  | { type: 'lobby:assign_team'; targetPlayerId: string; teamId: string }
  | { type: 'team:request_rename'; teamId: string; name: string }
  | { type: 'team:respond_rename'; teamId: string; approved: boolean }
  | { type: 'lobby:update_settings'; settings: Partial<PartySettings> }
  | { type: 'lobby:start_game' }
  | { type: 'round:submit_answer'; text: string; confirmAnswerId?: string }
  | { type: 'round:set_done'; isDone: boolean }
  | { type: 'reveal:next_round' }
  | { type: 'game:rematch' }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'connected'; categories: CategorySummary[] }
  | { type: 'session:issued'; credentials: SessionCredentials }
  | { type: 'party:state'; party: PartySnapshot }
  | { type: 'round:my_answers'; roundNumber: number; answers: MyAnswerEntry[] }
  | { type: 'round:feedback'; feedback: AnswerFeedback }
  | { type: 'party:event'; event: PartyEventNotice }
  | { type: 'party:left'; reason: string }
  | { type: 'error'; code: string; message: string }
  | { type: 'pong'; serverTime: number };

export interface PartyEventNotice {
  id: string;
  kind: 'info' | 'join' | 'leave' | 'host_changed' | 'ready' | 'error';
  message: string;
  timestamp: number;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'cobalt-bolt', label: 'Peak', color: '#1d4ed8', glyph: '▲' },
  { id: 'teal-compass', label: 'Compass', color: '#0f766e', glyph: '◈' },
  { id: 'amber-crown', label: 'Crown', color: '#b45309', glyph: '♛' },
  { id: 'crimson-star', label: 'Star', color: '#be123c', glyph: '✦' },
  { id: 'indigo-owl', label: 'Prism', color: '#4338ca', glyph: '◇' },
  { id: 'emerald-leaf', label: 'Clover', color: '#047857', glyph: '♣' },
  { id: 'slate-anchor', label: 'Hex', color: '#334155', glyph: '⬡' },
  { id: 'orange-sun', label: 'Burst', color: '#c2410c', glyph: '✹' },
];

export const TEAM_OPTIONS: TeamOption[] = [
  { id: 'team-blue', name: 'Team Blue', color: '#1d4ed8', softBg: '#eff6ff' },
  { id: 'team-gold', name: 'Team Gold', color: '#b45309', softBg: '#fffbeb' },
];

export const MIN_TEAM_SIZE = 1;
export const MAX_TEAM_SIZE = 4;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const COUNTDOWN_DURATION_MS = 3800;
export const AUTO_REVEAL_DURATION_SEC = 15;
export const TIME_OPTIONS_SEC = [10, 20, 30, 40, 60] as const;
export const ROUND_OPTIONS = [3, 5, 7, 10] as const;
export const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; hint: string }[] = [
  { value: 'easy', label: 'Easy', hint: 'Broad questions · generous typo tolerance' },
  { value: 'hard', label: 'Hard', hint: 'Narrower questions · normal tolerance' },
  { value: 'difficult', label: 'Difficult', hint: 'Niche questions · strict tolerance' },
];

export const DEFAULT_PARTY_SETTINGS: PartySettings = {
  categoryIds: ['general'],
  timePerRoundSec: 30,
  totalRounds: 5,
  difficulty: 'easy',
  teamsEnabled: false,
};

export const SCORE_TIERS = {
  common: 1000,
  rare: 3000,
  very_rare: 5000,
  ultra_rare: 8000,
} as const;

// Gaming-style prestige labels for internal rarity tiers
export const TIER_LABELS: Record<RarityTier, string> = {
  common: 'Classic',
  rare: 'Epic',
  very_rare: 'Legendary',
  ultra_rare: 'Mythic',
};
