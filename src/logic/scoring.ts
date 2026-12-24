import { SCORE_TIERS } from '../types/game';
import type { AcceptedAnswer, RarityTier } from './matching';

export interface PlayerRoundSubmission {
  playerId: string;
  nickname: string;
  avatarId: string;
  teamId?: string | null;
  acceptedAnswers: AcceptedAnswer[];
}

export interface ScoredAnswerRow {
  answerId: string;
  canonical: string;
  tier: RarityTier;
  basePoints: number;
  awardedPoints: number;
  isShared: boolean;
  sameTeamProtected: boolean;
  playerIds: string[];
  playerNames: string[];
}

export interface RoundScoreResult {
  rows: ScoredAnswerRow[];
  pointsByPlayer: Record<string, number>;
  teamPointsByTeam: Record<string, number>;
  uniqueCountByPlayer: Record<string, number>;
  sharedCountByPlayer: Record<string, number>;
  rarestByPlayer: Record<string, { canonical: string; tier: RarityTier; points: number } | null>;
}

export function tierToPoints(tier: RarityTier): number {
  return SCORE_TIERS[tier];
}

/**
 * Scores a round with strict teammate protection:
 * - Without teams: 2+ players submitting the same answer split points in half.
 * - With teams: teammates on the SAME team NEVER reduce each other's points!
 *   Points are halved only when 2+ DIFFERENT opposing teams (or unassigned opponents)
 *   submit the same answer. Team scores count each unique answer once per team.
 */
export function scoreRound(
  submissions: PlayerRoundSubmission[],
  teamsEnabled = false
): RoundScoreResult {
  const answerMap = new Map<
    string,
    {
      answer: AcceptedAnswer;
      playerIds: string[];
      playerNames: string[];
      ownerKeys: Set<string>;
      teamCounts: Map<string, number>;
    }
  >();
  const pointsByPlayer: Record<string, number> = {};
  const teamPointsByTeam: Record<string, number> = {};
  const uniqueCountByPlayer: Record<string, number> = {};
  const sharedCountByPlayer: Record<string, number> = {};
  const rarestByPlayer: Record<string, { canonical: string; tier: RarityTier; points: number } | null> = {};

  for (const sub of submissions) {
    pointsByPlayer[sub.playerId] = 0;
    uniqueCountByPlayer[sub.playerId] = 0;
    sharedCountByPlayer[sub.playerId] = 0;
    rarestByPlayer[sub.playerId] = null;

    const ownerKey = teamsEnabled && sub.teamId ? `team:${sub.teamId}` : `player:${sub.playerId}`;
    if (teamsEnabled && sub.teamId) {
      teamPointsByTeam[sub.teamId] = teamPointsByTeam[sub.teamId] ?? 0;
    }

    // Deduplicate same answer from the same player
    const seen = new Set<string>();
    for (const ans of sub.acceptedAnswers) {
      if (seen.has(ans.id)) continue;
      seen.add(ans.id);

      let bucket = answerMap.get(ans.id);
      if (!bucket) {
        bucket = {
          answer: ans,
          playerIds: [],
          playerNames: [],
          ownerKeys: new Set(),
          teamCounts: new Map(),
        };
        answerMap.set(ans.id, bucket);
      }
      bucket.playerIds.push(sub.playerId);
      bucket.playerNames.push(sub.nickname);
      bucket.ownerKeys.add(ownerKey);
      if (teamsEnabled && sub.teamId) {
        bucket.teamCounts.set(sub.teamId, (bucket.teamCounts.get(sub.teamId) ?? 0) + 1);
      }
    }
  }

  const rows: ScoredAnswerRow[] = [];

  for (const bucket of answerMap.values()) {
    const basePoints = tierToPoints(bucket.answer.tier);
    // Shared penalty ONLY applies across DIFFERENT opposing owners (different teams or solo players)
    const isShared = bucket.ownerKeys.size >= 2;
    const sameTeamProtected =
      teamsEnabled && Array.from(bucket.teamCounts.values()).some((count) => count >= 2);
    const awardedPoints = isShared ? Math.round(basePoints / 2) : basePoints;

    // Award each team ONCE per unique answer (no double-counting, no teammate penalty)
    if (teamsEnabled) {
      for (const teamId of bucket.teamCounts.keys()) {
        teamPointsByTeam[teamId] = (teamPointsByTeam[teamId] ?? 0) + awardedPoints;
      }
    }

    // Award each submitting player full owner credit (teammates never halve each other)
    for (const pid of bucket.playerIds) {
      pointsByPlayer[pid] = (pointsByPlayer[pid] ?? 0) + awardedPoints;
      uniqueCountByPlayer[pid] = (uniqueCountByPlayer[pid] ?? 0) + 1;
      if (isShared) {
        sharedCountByPlayer[pid] = (sharedCountByPlayer[pid] ?? 0) + 1;
      }
      const prevRarest = rarestByPlayer[pid];
      if (!prevRarest || basePoints > prevRarest.points) {
        rarestByPlayer[pid] = {
          canonical: bucket.answer.canonical,
          tier: bucket.answer.tier,
          points: basePoints,
        };
      }
    }

    rows.push({
      answerId: bucket.answer.id,
      canonical: bucket.answer.canonical,
      tier: bucket.answer.tier,
      basePoints,
      awardedPoints,
      isShared,
      sameTeamProtected,
      playerIds: bucket.playerIds,
      playerNames: bucket.playerNames,
    });
  }

  // Sort rarest first, then canonical alpha
  rows.sort((a, b) => {
    if (b.basePoints !== a.basePoints) return b.basePoints - a.basePoints;
    return a.canonical.localeCompare(b.canonical);
  });

  return {
    rows,
    pointsByPlayer,
    teamPointsByTeam,
    uniqueCountByPlayer,
    sharedCountByPlayer,
    rarestByPlayer,
  };
}

export interface AwardSummary {
  id: 'rarest' | 'most_answers' | 'great_minds';
  title: string;
  playerId: string;
  playerName: string;
  detail: string;
}

export function computeMatchAwards(
  players: {
    id: string;
    nickname: string;
    totalAccepted: number;
    totalShared: number;
    rarestAnswer: { canonical: string; tier: RarityTier; points: number } | null;
  }[]
): AwardSummary[] {
  const awards: AwardSummary[] = [];

  const withRarest = players.filter((p) => p.rarestAnswer !== null);
  if (withRarest.length > 0) {
    withRarest.sort((a, b) => b.rarestAnswer!.points - a.rarestAnswer!.points);
    const winner = withRarest[0];
    awards.push({
      id: 'rarest',
      title: 'Crown Pick',
      playerId: winner.id,
      playerName: winner.nickname,
      detail: `${winner.rarestAnswer!.canonical} (${winner.rarestAnswer!.points} pts)`,
    });
  }

  const withAnswers = players.filter((p) => p.totalAccepted > 0);
  if (withAnswers.length > 0) {
    withAnswers.sort((a, b) => b.totalAccepted - a.totalAccepted);
    const winner = withAnswers[0];
    awards.push({
      id: 'most_answers',
      title: 'Most Answers',
      playerId: winner.id,
      playerName: winner.nickname,
      detail: `${winner.totalAccepted} accepted`,
    });
  }

  const withShared = players.filter((p) => p.totalShared > 0);
  if (withShared.length > 0) {
    withShared.sort((a, b) => b.totalShared - a.totalShared);
    const winner = withShared[0];
    awards.push({
      id: 'great_minds',
      title: 'Great Minds',
      playerId: winner.id,
      playerName: winner.nickname,
      detail: `${winner.totalShared} shared`,
    });
  }

  return awards;
}
