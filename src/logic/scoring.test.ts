import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMatchAwards, scoreRound } from './scoring';

test('scoreRound deduplicates per player and splits shared answers in half without teams', () => {
  const result = scoreRound([
    {
      playerId: 'p1',
      nickname: 'Maya',
      avatarId: 'cobalt-bolt',
      acceptedAnswers: [
        { id: 'fr', canonical: 'France', aliases: [], tier: 'common' },
        { id: 'fr', canonical: 'France', aliases: [], tier: 'common' },
        { id: 'ad', canonical: 'Andorra', aliases: [], tier: 'ultra_rare' },
      ],
    },
    {
      playerId: 'p2',
      nickname: 'Omar',
      avatarId: 'teal-compass',
      acceptedAnswers: [
        { id: 'fr', canonical: 'France', aliases: [], tier: 'common' },
        { id: 'ee', canonical: 'Estonia', aliases: [], tier: 'very_rare' },
      ],
    },
  ]);

  assert.equal(result.pointsByPlayer.p1, 500 + 8000);
  assert.equal(result.pointsByPlayer.p2, 500 + 5000);
  assert.equal(result.uniqueCountByPlayer.p1, 2);
  assert.equal(result.sharedCountByPlayer.p1, 1);
  assert.equal(result.sharedCountByPlayer.p2, 1);

  const awards = computeMatchAwards([
    { id: 'p1', nickname: 'Maya', totalAccepted: 2, totalShared: 1, rarestAnswer: result.rarestByPlayer.p1 },
    { id: 'p2', nickname: 'Omar', totalAccepted: 2, totalShared: 1, rarestAnswer: result.rarestByPlayer.p2 },
  ]);
  assert.equal(awards.find((a) => a.id === 'rarest')?.playerName, 'Maya');
  assert.equal(awards.find((a) => a.id === 'great_minds')?.playerName, 'Maya');
});

test('scoreRound protects teammates from reducing each others points and only halves across opposing teams', () => {
  const result = scoreRound(
    [
      {
        playerId: 'b1',
        nickname: 'Maya',
        avatarId: 'cobalt-bolt',
        teamId: 'team-blue',
        acceptedAnswers: [
          { id: 'td', canonical: 'Chad', aliases: [], tier: 'rare' }, // shared only with teammate Omar -> FULL 3000
          { id: 'fr', canonical: 'France', aliases: [], tier: 'common' }, // shared with opposing Team Gold -> HALF 500
        ],
      },
      {
        playerId: 'b2',
        nickname: 'Omar',
        avatarId: 'teal-compass',
        teamId: 'team-blue',
        acceptedAnswers: [
          { id: 'td', canonical: 'Chad', aliases: [], tier: 'rare' }, // same team -> protected, FULL 3000
        ],
      },
      {
        playerId: 'g1',
        nickname: 'Sami',
        avatarId: 'amber-crown',
        teamId: 'team-gold',
        acceptedAnswers: [
          { id: 'fr', canonical: 'France', aliases: [], tier: 'common' }, // opposing team -> HALF 500
        ],
      },
    ],
    true
  );

  const chadRow = result.rows.find((r) => r.answerId === 'td');
  const franceRow = result.rows.find((r) => r.answerId === 'fr');
  assert.ok(chadRow);
  assert.ok(franceRow);

  assert.equal(chadRow.isShared, false);
  assert.equal(chadRow.sameTeamProtected, true);
  assert.equal(chadRow.awardedPoints, 3000);

  assert.equal(franceRow.isShared, true);
  assert.equal(franceRow.awardedPoints, 500);

  assert.equal(result.pointsByPlayer.b1, 3000 + 500);
  assert.equal(result.pointsByPlayer.b2, 3000);
  assert.equal(result.pointsByPlayer.g1, 500);

  // Team Blue gets Chad counted ONCE (3000) + France (500) = 3500
  assert.equal(result.teamPointsByTeam['team-blue'], 3500);
  assert.equal(result.teamPointsByTeam['team-gold'], 500);
});
