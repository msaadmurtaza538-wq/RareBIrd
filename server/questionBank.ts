import crypto from 'node:crypto';
import type { AcceptedAnswer, QuestionRecord } from '../src/logic/matching';
import { buildGeneratedQuestions } from './questionData/generatedQuestions';

/**
 * Full verified question bank spanning all 50 famous categories (500+ distinct questions).
 * Every question includes an easy plain-language `hint`, typed `answerKind` for accurate
 * wrong-answer explanations (e.g., "USA is a country, not a city"), and verified tiers.
 */
export const STARTER_QUESTIONS: QuestionRecord[] = buildGeneratedQuestions();

export function pickSampleAnswers(question: QuestionRecord, maxCount = 5): AcceptedAnswer[] {
  const byTier = {
    common: question.answers.filter((a) => a.tier === 'common'),
    rare: question.answers.filter((a) => a.tier === 'rare'),
    very_rare: question.answers.filter((a) => a.tier === 'very_rare'),
    ultra_rare: question.answers.filter((a) => a.tier === 'ultra_rare'),
  };

  const chosen: AcceptedAnswer[] = [];
  const used = new Set<string>();

  const pickOne = (arr: AcceptedAnswer[]) => {
    const avail = arr.filter((a) => !used.has(a.id));
    if (avail.length === 0) return;
    const item = avail[crypto.randomInt(avail.length)];
    chosen.push(item);
    used.add(item.id);
  };

  pickOne(byTier.common);
  pickOne(byTier.common);
  pickOne(byTier.rare);
  pickOne(byTier.very_rare);
  pickOne(byTier.ultra_rare);

  while (chosen.length < maxCount && chosen.length < question.answers.length) {
    const avail = question.answers.filter((a) => !used.has(a.id));
    if (avail.length === 0) break;
    const item = avail[crypto.randomInt(avail.length)];
    chosen.push(item);
    used.add(item.id);
  }

  return chosen.slice(0, maxCount);
}

/**
 * Selects a truly random (non-sequential) unused question using crypto.randomInt.
 * When a category pool runs out, resets only the exhausted category history so repeats
 * are avoided across games and rematches as long as possible.
 */
export function pickQuestionForRound(
  categoryIds: string[],
  difficulty: 'easy' | 'hard' | 'difficult',
  usedIds: Set<string>,
  randomIntFn: (max: number) => number = (max) => crypto.randomInt(max)
): QuestionRecord {
  const inCategories = STARTER_QUESTIONS.filter(
    (q) => categoryIds.includes(q.categoryId) && !usedIds.has(q.id)
  );
  const preferred = inCategories.filter((q) => q.difficulty === difficulty);
  let pool: QuestionRecord[];
  if (preferred.length > 0) {
    pool = preferred;
  } else if (inCategories.length > 0) {
    pool = inCategories;
  } else {
    // Fallback within the chosen categories before spilling globally
    const resetSameCats = STARTER_QUESTIONS.filter((q) => categoryIds.includes(q.categoryId));
    pool = resetSameCats.length > 0 ? resetSameCats : STARTER_QUESTIONS;
  }
  const idx = randomIntFn(pool.length) % pool.length;
  return pool[idx];
}
