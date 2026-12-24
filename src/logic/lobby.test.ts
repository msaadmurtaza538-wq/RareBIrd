import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInviteUrl,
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
} from './lobby';
import { containsProfanity } from './profanity';
import { SlidingWindowRateLimiter } from './rateLimiter';
import { DEFAULT_PARTY_SETTINGS, TIER_LABELS, TIME_OPTIONS_SEC } from '../types/game';

test('normalizePartyCode strips symbols, uppercases, and limits to 6 chars', () => {
  assert.equal(normalizePartyCode('ab-12 cd99'), 'AB12CD');
  assert.equal(isValidPartyCode('ab-12 cd'), true);
  assert.equal(isValidPartyCode('ABC'), false);
});

test('generatePartyCode avoids collisions and produces 6-character codes', () => {
  const existing = new Set(['AAAAAA']);
  let calls = 0;
  const code = generatePartyCode(existing, () => {
    calls += 1;
    return calls <= 6 ? 0 : 0.05;
  });
  assert.equal(code.length, 6);
  assert.notEqual(code, 'AAAAAA');
  assert.equal(isValidPartyCode(code), true);
});

test('validateNickname enforces strictly 4-11 characters and blocks profanity', () => {
  assert.equal(validateNickname('A').ok, false);
  assert.equal(validateNickname('Sam').ok, false); // 3 chars rejected (> 3)
  assert.equal(validateNickname('Sami').ok, true); // 4 chars accepted
  assert.equal(validateNickname('x'.repeat(11)).ok, true); // 11 chars accepted (< 12)
  assert.equal(validateNickname('x'.repeat(12)).ok, false); // 12 chars rejected
  const ok = validateNickname('  Maya   Lin  ');
  assert.equal(ok.ok, true);
  assert.equal(ok.ok && ok.value, 'Maya Lin');
  assert.equal(validateNickname('f*ck').ok, false);
  assert.equal(containsProfanity('sh1t'), true);
  assert.equal(containsProfanity('Cassie'), false);
});

test('validateAvatarId and validateTeamId validate against known options', () => {
  assert.equal(validateAvatarId('cobalt-bolt').ok, true);
  assert.equal(validateAvatarId('unknown-avatar').ok, false);
  const blue = validateTeamId('team-blue');
  assert.equal(blue.ok && blue.value, 'team-blue');
  const gold = validateTeamId('team-gold');
  assert.equal(gold.ok && gold.value, 'team-gold');
  assert.equal(validateTeamId('bogus-team').ok, false);
  const cleared = validateTeamId(null);
  assert.equal(cleared.ok && cleared.value, null);
  assert.equal(validateTeamName('A').ok, false);
  assert.equal(validateTeamName('Falcons').ok, true);
  assert.equal(validateTeamName('x'.repeat(19)).ok, false);
  assert.equal(validateTeamName('f*ck').ok, false);
  assert.deepEqual(TIER_LABELS, {
    common: 'Classic',
    rare: 'Epic',
    very_rare: 'Legendary',
    ultra_rare: 'Mythic',
  });
});

test('isNicknameTaken is case-, accent-, and punctuation-insensitive', () => {
  const players = [{ nickname: 'Maya', isConnected: true }];
  assert.equal(isNicknameTaken(players, 'maya'), true);
  assert.equal(isNicknameTaken(players, '  MÁYA!  '), true);
  assert.equal(isNicknameTaken(players, 'Sami'), false);
});

test('TIME_OPTIONS_SEC matches [10, 20, 30, 40, 60] and validatePartySettingsPatch handles teamsEnabled', () => {
  assert.deepEqual([...TIME_OPTIONS_SEC], [10, 20, 30, 40, 60]);
  const validCats = new Set(['world-geography', 'science-nature']);
  const ok = validatePartySettingsPatch(
    DEFAULT_PARTY_SETTINGS,
    {
      categoryIds: ['science-nature', 'bogus'],
      timePerRoundSec: 40,
      totalRounds: 7,
      difficulty: 'difficult',
      teamsEnabled: true,
    },
    validCats
  );
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.value.categoryIds, ['science-nature']);
    assert.equal(ok.value.timePerRoundSec, 40);
    assert.equal(ok.value.totalRounds, 7);
    assert.equal(ok.value.difficulty, 'difficult');
    assert.equal(ok.value.teamsEnabled, true);
  }

  assert.equal(validatePartySettingsPatch(DEFAULT_PARTY_SETTINGS, { categoryIds: [] }, validCats).ok, false);
  assert.equal(validatePartySettingsPatch(DEFAULT_PARTY_SETTINGS, { timePerRoundSec: 45 }, validCats).ok, false);
  assert.equal(validatePartySettingsPatch(DEFAULT_PARTY_SETTINGS, { totalRounds: 99 }, validCats).ok, false);

  const fiftyOne = Array.from({ length: 51 }, (_, i) => `cat-${i}`);
  const allValid = new Set(fiftyOne);
  const fiftyOneRes = validatePartySettingsPatch(DEFAULT_PARTY_SETTINGS, { categoryIds: fiftyOne }, allValid);
  assert.equal(fiftyOneRes.ok, true);
  if (fiftyOneRes.ok) assert.equal(fiftyOneRes.value.categoryIds.length, 51);
});

test('selectNextHostId prefers oldest connected player', () => {
  const next = selectNextHostId(
    [
      { id: 'host', isConnected: true, joinedAt: 1 },
      { id: 'away', isConnected: false, joinedAt: 2 },
      { id: 'p2', isConnected: true, joinedAt: 3 },
      { id: 'p3', isConnected: true, joinedAt: 4 },
    ],
    'host'
  );
  assert.equal(next, 'p2');
});

test('evaluateLobbyStart requires >=2 connected players, all ready, and balanced 2 teams (1-4 each)', () => {
  assert.equal(
    evaluateLobbyStart([{ isConnected: true, isReady: true, teamId: null }], DEFAULT_PARTY_SETTINGS).canStart,
    false
  );
  assert.equal(
    evaluateLobbyStart(
      [
        { isConnected: true, isReady: true, teamId: null },
        { isConnected: true, isReady: false, teamId: null },
      ],
      DEFAULT_PARTY_SETTINGS
    ).canStart,
    false
  );
  assert.equal(
    evaluateLobbyStart(
      [
        { isConnected: true, isReady: true, teamId: null },
        { isConnected: true, isReady: true, teamId: null },
        { isConnected: false, isReady: false, teamId: null },
      ],
      DEFAULT_PARTY_SETTINGS
    ).canStart,
    true
  );

  const teamSettings = { ...DEFAULT_PARTY_SETTINGS, teamsEnabled: true };
  // All 4 in one team (other team empty) must be blocked
  const allOneTeam = evaluateLobbyStart(
    [
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
    ],
    teamSettings
  );
  assert.equal(allOneTeam.canStart, false);

  // 5 in one team exceeds MAX_TEAM_SIZE (4)
  const overCap = evaluateLobbyStart(
    [
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-gold' },
    ],
    teamSettings
  );
  assert.equal(overCap.canStart, false);

  // Unassigned connected player must be blocked
  const unassigned = evaluateLobbyStart(
    [
      { isConnected: true, isReady: true, teamId: 'team-blue' },
      { isConnected: true, isReady: true, teamId: 'team-gold' },
      { isConnected: true, isReady: true, teamId: null },
    ],
    teamSettings
  );
  assert.equal(unassigned.canStart, false);

  // 1 + 1 and 4 + 4 are allowed
  assert.equal(
    evaluateLobbyStart(
      [
        { isConnected: true, isReady: true, teamId: 'team-blue' },
        { isConnected: true, isReady: true, teamId: 'team-gold' },
      ],
      teamSettings
    ).canStart,
    true
  );
  assert.equal(
    evaluateLobbyStart(
      [
        { isConnected: true, isReady: true, teamId: 'team-blue' },
        { isConnected: true, isReady: true, teamId: 'team-blue' },
        { isConnected: true, isReady: true, teamId: 'team-blue' },
        { isConnected: true, isReady: true, teamId: 'team-blue' },
        { isConnected: true, isReady: true, teamId: 'team-gold' },
        { isConnected: true, isReady: true, teamId: 'team-gold' },
        { isConnected: true, isReady: true, teamId: 'team-gold' },
        { isConnected: true, isReady: true, teamId: 'team-gold' },
      ],
      teamSettings
    ).canStart,
    true
  );
});

test('buildInviteUrl encodes party code in query string', () => {
  assert.equal(
    buildInviteUrl('https://example.com/', 'ab23cd'),
    'https://example.com/?code=AB23CD'
  );
});

test('SlidingWindowRateLimiter enforces max events per window', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000);
  assert.equal(limiter.allow('ip1', 100), true);
  assert.equal(limiter.allow('ip1', 200), true);
  assert.equal(limiter.allow('ip1', 300), false);
  assert.equal(limiter.allow('ip1', 1200), true);
});
