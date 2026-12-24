import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyStore } from './partyStore';
import { STARTER_CATEGORIES } from './seedCategories';
import { STARTER_QUESTIONS } from './questionBank';
import { AUTO_REVEAL_DURATION_SEC } from '../src/types/game';

test('PartyStore creates party, allows join up to 12, rejects 13th, short/long, and duplicate names', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  assert.equal(store.createParty('Sam', 'cobalt-bolt', 1).ok, false);
  assert.equal(store.createParty('TwelveLetter', 'cobalt-bolt', 1).ok, false);

  const created = store.createParty('HostOne', 'cobalt-bolt', 1);
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const code = created.data.credentials.partyCode;
  assert.equal(code.length, 6);
  assert.equal(created.data.broadcast.party.settings.teamsEnabled, false);
  assert.equal(created.data.broadcast.party.players[0].teamId, null);

  assert.equal(store.joinParty(code, 'hostone', 'teal-compass', 2).ok, false);
  assert.equal(store.joinParty(code, '  HóstOne! ', 'teal-compass', 2).ok, false);

  for (let i = 2; i <= 12; i++) {
    const joined = store.joinParty(code, `Player${i}`, 'teal-compass', i);
    assert.equal(joined.ok, true);
    if (joined.ok) {
      assert.equal(
        joined.data.broadcast.party.players.find((p) => p.nickname === `Player${i}`)?.teamId,
        null
      );
    }
  }

  const full = store.joinParty(code, 'Player13', 'amber-crown', 13);
  assert.equal(full.ok, false);
  if (!full.ok) assert.equal(full.code, 'PARTY_FULL');
});

test('PartyStore Quick Play runs solo immediately with 15s reveal timer and exactly 1 sample answer without tier', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  const solo = store.createQuickPlay('SoloAce', 'cobalt-bolt', {
    categoryIds: ['world-geography'],
    totalRounds: 3,
    timePerRoundSec: 30,
    difficulty: 'easy',
  });
  assert.equal(solo.ok, true);
  if (!solo.ok) return;

  const { partyCode, playerId } = solo.data.credentials;
  assert.equal(solo.data.broadcast.party.mode, 'solo');
  assert.equal(solo.data.broadcast.party.phase, 'countdown');
  assert.ok(solo.data.broadcast.party.countdown);
  assert.equal(solo.data.broadcast.party.countdown?.roundNumber, 1);

  const started = store.expireCountdownForTest(partyCode);
  assert.ok(started);
  assert.equal(started.party.phase, 'playing');
  assert.ok(started.party.activeRound?.hint);

  assert.equal(store.joinParty(partyCode, 'Intruder', 'teal-compass').ok, false);

  const done1 = store.setDone(partyCode, playerId, true);
  assert.equal(done1.ok, true);
  if (done1.ok) {
    assert.equal(done1.data.party.phase, 'reveal');
    const reveal = done1.data.party.lastReveal;
    assert.ok(reveal);
    assert.equal(reveal.revealDurationSec, AUTO_REVEAL_DURATION_SEC);
    assert.ok(reveal.revealEndsAt > Date.now());
    assert.equal(reveal.sampleAnswers.length, 1);
    assert.equal('tier' in reveal.sampleAnswers[0], false);
  }

  // Round 2 starts directly without repeating the Round 1 countdown
  const round2 = store.nextRound(partyCode, playerId);
  assert.equal(round2.ok, true);
  if (round2.ok) {
    assert.equal(round2.data.party.phase, 'playing');
    assert.equal(round2.data.party.currentRound, 2);
  }

  const rematch = store.rematch(partyCode, playerId);
  assert.equal(rematch.ok, true);
  if (rematch.ok) assert.equal(rematch.data.party.phase, 'countdown');
});

test('PartyStore enforces host-only 2 teams (1-4), blocks all-in-one-team start, supports disband and team rename approval', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  const host = store.createParty('Maya', 'cobalt-bolt', 1);
  assert.equal(host.ok, true);
  if (!host.ok) return;
  const { partyCode: code, playerId: hostId } = host.data.credentials;

  const g1 = store.joinParty(code, 'Omar', 'teal-compass', 2);
  const g2 = store.joinParty(code, 'Sami', 'amber-crown', 3);
  const g3 = store.joinParty(code, 'Lina', 'crimson-star', 4);
  const g4 = store.joinParty(code, 'Tariq', 'indigo-owl', 5);
  assert.ok(g1.ok && g2.ok && g3.ok && g4.ok);
  if (!g1.ok || !g2.ok || !g3.ok || !g4.ok) return;
  const g1Id = g1.data.credentials.playerId;
  const g2Id = g2.data.credentials.playerId;
  const g3Id = g3.data.credentials.playerId;
  const g4Id = g4.data.credentials.playerId;

  // Non-host cannot create teams
  assert.equal(store.createTeams(code, g1Id, 6).ok, false);

  // Host creates 2 teams
  const createdTeams = store.createTeams(code, hostId, 7);
  assert.equal(createdTeams.ok, true);
  if (!createdTeams.ok) return;
  assert.equal(createdTeams.data.party.settings.teamsEnabled, true);
  assert.equal(createdTeams.data.party.teamScores.length, 2);

  // Non-host cannot assign players
  assert.equal(store.assignTeam(code, g1Id, g2Id, 'team-blue', 8).ok, false);

  // Host puts 4 players on team-blue, tries putting 5th -> TEAM_FULL
  // createTeams auto-balances 5 players as 3 blue (host, g2, g4) and 2 gold (g1, g3)
  assert.equal(store.assignTeam(code, hostId, g4Id, 'team-gold', 9).ok, true);
  assert.equal(store.assignTeam(code, hostId, hostId, 'team-blue', 10).ok, true);
  assert.equal(store.assignTeam(code, hostId, g1Id, 'team-blue', 11).ok, true);
  assert.equal(store.assignTeam(code, hostId, g2Id, 'team-blue', 12).ok, true);
  assert.equal(store.assignTeam(code, hostId, g3Id, 'team-blue', 13).ok, true);
  const fifth = store.assignTeam(code, hostId, g4Id, 'team-blue', 14);
  assert.equal(fifth.ok, false);
  if (!fifth.ok) assert.equal(fifth.code, 'TEAM_FULL');

  // If 4 players exist and all 4 are in team-blue (team-gold empty), start is blocked
  assert.equal(store.leaveParty(code, g4Id, 15).ok, true);
  store.setReady(code, hostId, true, 16);
  store.setReady(code, g1Id, true, 17);
  store.setReady(code, g2Id, true, 18);
  store.setReady(code, g3Id, true, 19);
  const badStart = store.startGame(code, hostId, 20);
  assert.equal(badStart.ok, false);

  // Move g2 and g3 to team-gold so teams are balanced (2 vs 2)
  assert.equal(store.assignTeam(code, hostId, g2Id, 'team-gold', 21).ok, true);
  assert.equal(store.assignTeam(code, hostId, g3Id, 'team-gold', 22).ok, true);

  // Non-member (g2 on gold) cannot rename team-blue
  assert.equal(store.requestTeamRename(code, g2Id, 'team-blue', 'Sneaky', 23).ok, false);

  // First member (hostId) sets team-blue name immediately
  const rename1 = store.requestTeamRename(code, hostId, 'team-blue', 'Falcons', 24);
  assert.equal(rename1.ok, true);
  if (rename1.ok) {
    const blue = rename1.data.party.teamScores.find((t) => t.teamId === 'team-blue')!;
    assert.equal(blue.name, 'Falcons');
    assert.equal(blue.nameSetById, hostId);
    assert.equal(blue.pendingNameRequest, null);
  }

  // Second member (g1Id on blue) tries to rename -> creates pending request for hostId
  const req2 = store.requestTeamRename(code, g1Id, 'team-blue', 'Eagles', 25);
  assert.equal(req2.ok, true);
  if (req2.ok) {
    const blue = req2.data.party.teamScores.find((t) => t.teamId === 'team-blue')!;
    assert.equal(blue.name, 'Falcons');
    assert.equal(blue.pendingNameRequest?.requesterId, g1Id);
    assert.equal(blue.pendingNameRequest?.requestedName, 'Eagles');
  }

  // Non-owner cannot approve/decline
  assert.equal(store.respondTeamRename(code, g1Id, 'team-blue', true, 26).ok, false);

  // Owner declines -> name stays Falcons
  const declined = store.respondTeamRename(code, hostId, 'team-blue', false, 27);
  assert.equal(declined.ok, true);
  if (declined.ok) {
    const blue = declined.data.party.teamScores.find((t) => t.teamId === 'team-blue')!;
    assert.equal(blue.name, 'Falcons');
    assert.equal(blue.pendingNameRequest, null);
  }

  // Second member requests again, owner approves -> name becomes Eagles & owner transfers
  assert.equal(store.requestTeamRename(code, g1Id, 'team-blue', 'Eagles', 28).ok, true);
  const approved = store.respondTeamRename(code, hostId, 'team-blue', true, 29);
  assert.equal(approved.ok, true);
  if (approved.ok) {
    const blue = approved.data.party.teamScores.find((t) => t.teamId === 'team-blue')!;
    assert.equal(blue.name, 'Eagles');
    assert.equal(blue.nameSetById, g1Id);
    assert.equal(blue.pendingNameRequest, null);
  }

  // Start game and verify teammates never reduce each others points
  assert.equal(
    store.updateSettings(code, hostId, { categoryIds: ['world-geography'], totalRounds: 3, timePerRoundSec: 30 }, 30).ok,
    true
  );
  const started = store.startGame(code, hostId, 31);
  assert.equal(started.ok, true);
  if (!started.ok) return;
  assert.equal(started.data.party.phase, 'countdown');
  const live = store.expireCountdownForTest(code, 31);
  assert.ok(live);
  assert.equal(live.party.phase, 'playing');

  const activePrompt = live.party.activeRound!.prompt;
  const matchingQ = STARTER_QUESTIONS.find((q) => q.prompt === activePrompt)!;
  const sharedAnswer = matchingQ.answers[0];

  const sub1 = store.submitAnswer(code, hostId, sharedAnswer.canonical, undefined, 32);
  const sub2 = store.submitAnswer(code, g1Id, sharedAnswer.canonical, undefined, 32);
  assert.equal(sub1.ok && sub1.data.feedback.status, 'accepted');
  assert.equal(sub2.ok && sub2.data.feedback.status, 'accepted');

  store.setDone(code, hostId, true, 32);
  store.setDone(code, g1Id, true, 33);
  store.setDone(code, g2Id, true, 34);
  const ended = store.setDone(code, g3Id, true, 35);
  assert.equal(ended.ok, true);
  if (ended.ok && ended.data.party.lastReveal) {
    const row = ended.data.party.lastReveal.rows.find((r) => r.answerId === sharedAnswer.id);
    assert.ok(row);
    assert.equal(row.sameTeamProtected, true);
    assert.equal(row.isShared, false);
    assert.equal(row.awardedPoints, row.basePoints);
    const blueTeam = ended.data.party.lastReveal.teamLeaderboard.find((t) => t.teamId === 'team-blue');
    assert.equal(blueTeam?.name, 'Eagles');
    assert.equal(blueTeam?.score, row.basePoints);
    assert.equal(ended.data.party.lastReveal.sampleAnswers.length, 1);
  }
});

test('PartyStore disbandTeams resets all players to individual play', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  const host = store.createParty('Maya', 'cobalt-bolt', 1);
  assert.ok(host.ok);
  if (!host.ok) return;
  const { partyCode: code, playerId: hostId } = host.data.credentials;
  const p2 = store.joinParty(code, 'Omar', 'teal-compass', 2);
  assert.ok(p2.ok);
  if (!p2.ok) return;

  assert.equal(store.createTeams(code, hostId, 3).ok, true);
  assert.equal(store.disbandTeams(code, p2.data.credentials.playerId, 4).ok, false);
  const disbanded = store.disbandTeams(code, hostId, 5);
  assert.equal(disbanded.ok, true);
  if (disbanded.ok) {
    assert.equal(disbanded.data.party.settings.teamsEnabled, false);
    assert.equal(disbanded.data.party.players.every((p) => p.teamId === null), true);
  }
});

test('PartyStore allows joining mid-game during playing phase and blocks duplicate names', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  const host = store.createParty('Maya', 'cobalt-bolt', 10);
  assert.equal(host.ok, true);
  if (!host.ok) return;
  const { partyCode: code, playerId: hostId } = host.data.credentials;

  const guest1 = store.joinParty(code, 'Omar', 'teal-compass', 20);
  assert.equal(guest1.ok, true);
  if (!guest1.ok) return;
  const guest1Id = guest1.data.credentials.playerId;

  assert.equal(store.setReady(code, hostId, true, 30).ok, true);
  assert.equal(store.setReady(code, guest1Id, true, 31).ok, true);
  const started = store.startGame(code, hostId, 32);
  assert.equal(started.ok, true);
  if (!started.ok) return;
  assert.equal(started.data.party.phase, 'countdown');
  const live = store.expireCountdownForTest(code, 32);
  assert.ok(live);
  assert.equal(live.party.phase, 'playing');

  const dup = store.joinParty(code, 'MAYA', 'amber-crown', 33);
  assert.equal(dup.ok, false);
  if (!dup.ok) assert.equal(dup.code, 'NICKNAME_TAKEN');

  const late = store.joinParty(code, 'Sami', 'amber-crown', 34);
  assert.equal(late.ok, true);
  if (!late.ok) return;
  const lateId = late.data.credentials.playerId;
  assert.equal(late.data.broadcast.party.phase, 'playing');
  assert.equal(late.data.broadcast.party.players.length, 3);
  assert.equal(late.data.broadcast.party.players.find((p) => p.id === lateId)?.joinedMidGame, true);
  assert.equal(late.data.broadcast.party.activeRound?.roundNumber, 1);

  assert.equal(store.setDone(code, hostId, true, 35).ok, true);
  const stillPlaying = store.setDone(code, guest1Id, true, 36);
  assert.equal(stillPlaying.ok, true);
  if (stillPlaying.ok) assert.equal(stillPlaying.data.party.phase, 'playing');

  const ended = store.setDone(code, lateId, true, 37);
  assert.equal(ended.ok, true);
  if (ended.ok) assert.equal(ended.data.party.phase, 'reveal');
});

test('PartyStore transfers host on leave and preserves score on disconnect + rejoin', () => {
  const store = new PartyStore(STARTER_CATEGORIES);
  const host = store.createParty('Elena', 'cobalt-bolt', 1);
  assert.equal(host.ok, true);
  if (!host.ok) return;
  const code = host.data.credentials.partyCode;
  const hostId = host.data.credentials.playerId;

  const p2 = store.joinParty(code, 'Tariq', 'amber-crown', 2);
  assert.equal(p2.ok, true);
  if (!p2.ok) return;
  const p2Id = p2.data.credentials.playerId;
  const p2Token = p2.data.credentials.sessionToken;

  store.setPlayerScoreForTest(code, p2Id, 5000);
  const disc = store.markDisconnected(code, p2Id, 3);
  assert.ok(disc);
  assert.equal(disc.party.players.find((p) => p.id === p2Id)?.isConnected, false);

  assert.equal(store.rejoinParty(code, p2Id, 'wrong-token', 4).ok, false);

  const rejoined = store.rejoinParty(code, p2Id, p2Token, 5);
  assert.equal(rejoined.ok, true);
  if (rejoined.ok) {
    const p = rejoined.data.broadcast.party.players.find((x) => x.id === p2Id);
    assert.equal(p?.isConnected, true);
    assert.equal(p?.score, 5000);
  }

  const left = store.leaveParty(code, hostId, 6);
  assert.equal(left.ok, true);
  if (left.ok) {
    assert.equal(left.data.partyClosed, false);
    assert.equal(left.data.broadcast?.party.hostId, p2Id);
  }
});
