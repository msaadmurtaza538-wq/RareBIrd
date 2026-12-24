import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_CATEGORIES } from './seedCategories';
import { STARTER_QUESTIONS, pickQuestionForRound, pickSampleAnswers } from './questionBank';

test('question bank has 51 distinct categories: General (200) and 50 categories (100 each) = 5200 total', () => {
  assert.equal(STARTER_CATEGORIES.length, 51);
  const catIds = new Set(STARTER_CATEGORIES.map((c) => c.id));
  assert.equal(catIds.size, 51);
  assert.ok(catIds.has('general'), 'Expected a "general" category');
  const generalCat = STARTER_CATEGORIES.find((c) => c.id === 'general');
  assert.equal(generalCat?.name, 'General');

  assert.equal(STARTER_QUESTIONS.length, 5200, `Expected exactly 5200 questions, got ${STARTER_QUESTIONS.length}`);
  const qIds = new Set(STARTER_QUESTIONS.map((q) => q.id));
  assert.equal(qIds.size, 5200, 'Expected all 5200 question IDs to be unique');

  for (const cat of STARTER_CATEGORIES) {
    const expected = cat.id === 'general' ? 200 : 100;
    assert.equal(
      cat.questionCount,
      expected,
      `Category ${cat.id} must have exactly ${expected} questions, got ${cat.questionCount}`
    );
    const catQs = STARTER_QUESTIONS.filter((q) => q.categoryId === cat.id);
    assert.equal(catQs.length, expected, `Filtered count for ${cat.id} must be ${expected}`);
    const promptSet = new Set(catQs.map((q) => q.prompt.trim().toLowerCase()));
    assert.equal(promptSet.size, expected, `Category ${cat.id} has duplicate prompts`);
  }

  for (const q of STARTER_QUESTIONS) {
    assert.ok(q.hint && q.hint.trim().length >= 8, `Question ${q.id} is missing a clear hint`);
    assert.ok(q.answers.length >= 2, `Question ${q.id} has fewer than 2 answers`);
  }
});

test('pickSampleAnswers returns up to 5 distinct accepted answers', () => {
  const sampleQ = STARTER_QUESTIONS[0];
  const samples = pickSampleAnswers(sampleQ, 5);
  assert.ok(samples.length >= 1 && samples.length <= 5);
  const ids = new Set(samples.map((s) => s.id));
  assert.equal(ids.size, samples.length);
});

test('pickQuestionForRound selects randomly without repeating used ids across 100 and 200 questions', () => {
  const used = new Set<string>();
  const picks: string[] = [];
  for (let i = 0; i < 100; i++) {
    const q = pickQuestionForRound(['world-geography'], 'easy', used);
    assert.equal(used.has(q.id), false, `Repeated question ${q.id}`);
    used.add(q.id);
    picks.push(q.id);
  }
  assert.equal(new Set(picks).size, 100);

  const usedGeneral = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const q = pickQuestionForRound(['general'], 'easy', usedGeneral);
    assert.equal(usedGeneral.has(q.id), false, `Repeated general question ${q.id}`);
    usedGeneral.add(q.id);
  }
  assert.equal(usedGeneral.size, 200);
});
