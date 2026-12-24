import type { Difficulty } from '../types/game';

export type RarityTier = 'common' | 'rare' | 'very_rare' | 'ultra_rare';

export interface AcceptedAnswer {
  id: string;
  canonical: string;
  aliases: string[];
  tier: RarityTier;
}

export interface QuestionRecord {
  id: string;
  categoryId: string;
  difficulty: Difficulty;
  prompt: string;
  hint: string;
  answerKind?: string;
  constraintHint?: string;
  source: string;
  asOfDate: string;
  answers: AcceptedAnswer[];
}

export type MatchResult =
  | { status: 'exact'; answer: AcceptedAnswer; confidence: number }
  | { status: 'alias'; answer: AcceptedAnswer; confidence: number }
  | { status: 'fuzzy'; answer: AcceptedAnswer; confidence: number }
  | { status: 'did_you_mean'; suggestion: AcceptedAnswer; confidence: number }
  | { status: 'rejected' };

export function normalizeAnswerText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function similarityScore(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLen;
}

interface FuzzyThresholds {
  acceptMin: number;
  suggestMin: number;
  marginMin: number;
  maxEditShort: number;
}

const THRESHOLDS_BY_DIFFICULTY: Record<Difficulty, FuzzyThresholds> = {
  easy: { acceptMin: 0.8, suggestMin: 0.68, marginMin: 0.14, maxEditShort: 1 },
  hard: { acceptMin: 0.84, suggestMin: 0.72, marginMin: 0.15, maxEditShort: 0 },
  difficult: { acceptMin: 0.9, suggestMin: 0.78, marginMin: 0.18, maxEditShort: 0 },
};

/**
 * Matches a player's submitted answer against a question's accepted answers.
 * Guards against ambiguous prefix/near-collisions such as "Niger" vs "Nigeria".
 */
export function matchPlayerAnswer(
  rawInput: string,
  answers: AcceptedAnswer[],
  difficulty: Difficulty
): MatchResult {
  const normInput = normalizeAnswerText(rawInput);
  if (!normInput) return { status: 'rejected' };

  // 1. Exact canonical match
  for (const ans of answers) {
    if (normalizeAnswerText(ans.canonical) === normInput) {
      return { status: 'exact', answer: ans, confidence: 1 };
    }
  }

  // 2. Exact alias match
  for (const ans of answers) {
    for (const alias of ans.aliases) {
      if (normalizeAnswerText(alias) === normInput) {
        return { status: 'alias', answer: ans, confidence: 1 };
      }
    }
  }

  // 3. Fuzzy match with confidence + margin guard
  const t = THRESHOLDS_BY_DIFFICULTY[difficulty];
  const scored = answers.map((ans) => {
    const candidates = [ans.canonical, ...ans.aliases].map(normalizeAnswerText).filter(Boolean);
    let bestScore = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    let bestLen = 0;

    for (const cand of candidates) {
      const dist = levenshteinDistance(normInput, cand);
      const sim = similarityScore(normInput, cand);
      if (sim > bestScore) {
        bestScore = sim;
        bestDist = dist;
        bestLen = Math.min(normInput.length, cand.length);
      }
    }
    return { ans, score: bestScore, dist: bestDist, minLen: bestLen };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const second = scored[1];

  if (!top) return { status: 'rejected' };

  // Guard short words strictly so "Niger" (5 letters) never auto-matches "Nigeria" (7 letters)
  const isLengthRisky = top.minLen <= 5 && top.dist >= 2;
  const margin = second ? top.score - second.score : 1;

  if (
    !isLengthRisky &&
    top.score >= t.acceptMin &&
    margin >= t.marginMin &&
    (top.minLen > 5 || top.dist <= t.maxEditShort)
  ) {
    return { status: 'fuzzy', answer: top.ans, confidence: top.score };
  }

  if (top.score >= t.suggestMin && top.dist <= Math.max(2, Math.floor(normInput.length * 0.35))) {
    return { status: 'did_you_mean', suggestion: top.ans, confidence: top.score };
  }

  return { status: 'rejected' };
}
