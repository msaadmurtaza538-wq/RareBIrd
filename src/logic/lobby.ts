import {
  AVATAR_OPTIONS,
  MAX_PLAYERS,
  MAX_TEAM_SIZE,
  MIN_PLAYERS,
  MIN_TEAM_SIZE,
  ROUND_OPTIONS,
  TEAM_OPTIONS,
  TIME_OPTIONS_SEC,
  type Difficulty,
  type PartySettings,
  type PlayerPublic,
} from '../types/game';
import { containsProfanity } from './profanity';

// Ambiguity-free alphabet (no 0/O/1/I) for crisp verbal sharing
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PARTY_CODE_LENGTH = 6;
// Strictly more than 3 characters and less than 12 characters (4..11)
export const NICKNAME_MIN_LEN = 4;
export const NICKNAME_MAX_LEN = 11;
export const TEAM_NAME_MIN_LEN = 2;
export const TEAM_NAME_MAX_LEN = 18;

const VALID_AVATAR_IDS = new Set(AVATAR_OPTIONS.map((a) => a.id));
const VALID_TEAM_IDS = new Set(TEAM_OPTIONS.map((t) => t.id));
const VALID_TIMES = new Set<number>(TIME_OPTIONS_SEC);
const VALID_ROUNDS = new Set<number>(ROUND_OPTIONS);
const VALID_DIFFICULTIES = new Set<Difficulty>(['easy', 'hard', 'difficult']);

export function normalizePartyCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, PARTY_CODE_LENGTH);
}

export function isValidPartyCode(raw: string): boolean {
  const code = normalizePartyCode(raw);
  if (code.length !== PARTY_CODE_LENGTH) return false;
  return /^[A-Z0-9]{6}$/.test(code);
}

export function generatePartyCode(
  existingCodes: Set<string>,
  randomFn: () => number = Math.random
): string {
  for (let attempt = 0; attempt < 200; attempt++) {
    let code = '';
    for (let i = 0; i < PARTY_CODE_LENGTH; i++) {
      const idx = Math.floor(randomFn() * CODE_ALPHABET.length);
      code += CODE_ALPHABET[idx % CODE_ALPHABET.length];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  throw new Error('Could not generate a unique party code.');
}

export function sanitizeNickname(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateNickname(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = sanitizeNickname(raw);
  if (cleaned.length < NICKNAME_MIN_LEN || cleaned.length > NICKNAME_MAX_LEN) {
    return {
      ok: false,
      error: `Name must be more than 3 and less than 12 characters (${NICKNAME_MIN_LEN}–${NICKNAME_MAX_LEN}).`,
    };
  }
  if (containsProfanity(cleaned)) {
    return { ok: false, error: 'Please choose a family-friendly nickname.' };
  }
  return { ok: true, value: cleaned };
}

export function validateAvatarId(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!VALID_AVATAR_IDS.has(value)) {
    return { ok: false, error: 'Please pick one of the available avatars.' };
  }
  return { ok: true, value };
}

export function validateTeamId(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string' || !VALID_TEAM_IDS.has(raw.trim())) {
    return { ok: false, error: 'Please select a valid team.' };
  }
  return { ok: true, value: raw.trim() };
}

export function validateTeamName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Enter a valid team name.' };
  }
  const cleaned = sanitizeNickname(raw);
  if (cleaned.length < TEAM_NAME_MIN_LEN || cleaned.length > TEAM_NAME_MAX_LEN) {
    return {
      ok: false,
      error: `Team name must be ${TEAM_NAME_MIN_LEN}–${TEAM_NAME_MAX_LEN} characters.`,
    };
  }
  if (containsProfanity(cleaned)) {
    return { ok: false, error: 'Please choose a family-friendly team name.' };
  }
  return { ok: true, value: cleaned };
}

export function normalizeNicknameKey(raw: string): string {
  return sanitizeNickname(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function isNicknameTaken(
  players: Pick<PlayerPublic, 'nickname' | 'isConnected'>[],
  candidate: string
): boolean {
  const norm = normalizeNicknameKey(candidate);
  if (!norm) return false;
  return players.some((p) => normalizeNicknameKey(p.nickname) === norm);
}

export function validatePartySettingsPatch(
  current: PartySettings,
  patch: Partial<PartySettings>,
  validCategoryIds: Set<string>
): { ok: true; value: PartySettings } | { ok: false; error: string } {
  let categoryIds = current.categoryIds;
  if (patch.categoryIds !== undefined) {
    if (!Array.isArray(patch.categoryIds)) {
      return { ok: false, error: 'Categories must be a list.' };
    }
    const deduped = Array.from(
      new Set(
        patch.categoryIds.filter(
          (id): id is string => typeof id === 'string' && validCategoryIds.has(id)
        )
      )
    );
    if (deduped.length === 0) {
      return { ok: false, error: 'Select at least one category.' };
    }
    if (deduped.length > 100) {
      return { ok: false, error: 'Select up to 100 categories.' };
    }
    categoryIds = deduped;
  }

  let timePerRoundSec = current.timePerRoundSec;
  if (patch.timePerRoundSec !== undefined) {
    if (typeof patch.timePerRoundSec !== 'number' || !VALID_TIMES.has(patch.timePerRoundSec)) {
      return { ok: false, error: 'Invalid round timer selected.' };
    }
    timePerRoundSec = patch.timePerRoundSec;
  }

  let totalRounds = current.totalRounds;
  if (patch.totalRounds !== undefined) {
    if (typeof patch.totalRounds !== 'number' || !VALID_ROUNDS.has(patch.totalRounds)) {
      return { ok: false, error: 'Invalid number of rounds selected.' };
    }
    totalRounds = patch.totalRounds;
  }

  let difficulty = current.difficulty;
  if (patch.difficulty !== undefined) {
    if (!VALID_DIFFICULTIES.has(patch.difficulty)) {
      return { ok: false, error: 'Invalid difficulty selected.' };
    }
    difficulty = patch.difficulty;
  }

  let teamsEnabled = current.teamsEnabled;
  if (patch.teamsEnabled !== undefined) {
    teamsEnabled = Boolean(patch.teamsEnabled);
  }

  return {
    ok: true,
    value: { categoryIds, timePerRoundSec, totalRounds, difficulty, teamsEnabled },
  };
}

export function selectNextHostId(
  players: Pick<PlayerPublic, 'id' | 'isConnected' | 'joinedAt'>[],
  leavingHostId: string
): string | null {
  const candidates = players
    .filter((p) => p.id !== leavingHostId)
    .sort((a, b) => {
      if (a.isConnected !== b.isConnected) {
        return a.isConnected ? -1 : 1;
      }
      return a.joinedAt - b.joinedAt;
    });
  return candidates[0]?.id ?? null;
}

export function evaluateLobbyStart(
  players: Pick<PlayerPublic, 'isConnected' | 'isReady' | 'teamId'>[],
  settings: PartySettings
): { canStart: boolean; reason: string | null } {
  const connectedPlayers = players.filter((p) => p.isConnected);
  if (connectedPlayers.length < MIN_PLAYERS) {
    return {
      canStart: false,
      reason: `Need at least ${MIN_PLAYERS} connected players to start.`,
    };
  }
  if (players.length > MAX_PLAYERS) {
    return {
      canStart: false,
      reason: `Party cannot exceed ${MAX_PLAYERS} players.`,
    };
  }
  if (settings.categoryIds.length === 0) {
    return {
      canStart: false,
      reason: 'Pick at least one category before starting.',
    };
  }
  if (settings.teamsEnabled) {
    const unassigned = connectedPlayers.some((p) => !p.teamId || !VALID_TEAM_IDS.has(p.teamId));
    if (unassigned) {
      return {
        canStart: false,
        reason: 'Assign every player to a team before starting.',
      };
    }
    for (const team of TEAM_OPTIONS) {
      const count = connectedPlayers.filter((p) => p.teamId === team.id).length;
      if (count < MIN_TEAM_SIZE) {
        return {
          canStart: false,
          reason: `Both teams need at least ${MIN_TEAM_SIZE} player before starting.`,
        };
      }
      if (count > MAX_TEAM_SIZE) {
        return {
          canStart: false,
          reason: `Each team can have at most ${MAX_TEAM_SIZE} players.`,
        };
      }
    }
  }
  const notReadyCount = connectedPlayers.filter((p) => !p.isReady).length;
  if (notReadyCount > 0) {
    return {
      canStart: false,
      reason:
        notReadyCount === 1
          ? 'Waiting for 1 player to get ready.'
          : `Waiting for ${notReadyCount} players to get ready.`,
    };
  }
  return { canStart: true, reason: null };
}

export function buildInviteUrl(origin: string, code: string): string {
  const normalized = normalizePartyCode(code);
  const url = new URL(origin);
  url.searchParams.set('code', normalized);
  return url.toString();
}
