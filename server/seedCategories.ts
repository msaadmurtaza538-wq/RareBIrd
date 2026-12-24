import type { CategorySummary } from '../src/types/game';
import { CATEGORIES_50 } from './questionData/categories50';
import { STARTER_QUESTIONS } from './questionBank';

function countByCategory(categoryId: string): number {
  return STARTER_QUESTIONS.filter((q) => q.categoryId === categoryId).length;
}

/**
 * 50 distinct popular trivia categories populated with verified question counts.
 */
export const STARTER_CATEGORIES: CategorySummary[] = CATEGORIES_50.map((cat) => ({
  id: cat.id,
  name: cat.name,
  description: cat.description,
  questionCount: countByCategory(cat.id),
}));

export const STARTER_CATEGORY_IDS = new Set(STARTER_CATEGORIES.map((c) => c.id));
