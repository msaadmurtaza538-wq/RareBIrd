import test from 'node:test';
import assert from 'node:assert/strict';
import { matchPlayerAnswer, normalizeAnswerText, type AcceptedAnswer } from './matching';
import { explainWrongAnswer } from '../../server/questionData/entityCatalog';

const SAMPLE: AcceptedAnswer[] = [
  { id: 'ne', canonical: 'Niger', aliases: [], tier: 'very_rare' },
  { id: 'ng', canonical: 'Nigeria', aliases: [], tier: 'common' },
  { id: 'de', canonical: 'Germany', aliases: ['Deutschland'], tier: 'common' },
  { id: 'cz', canonical: 'Czechia', aliases: ['Czech Republic'], tier: 'rare' },
  { id: 'ci', canonical: 'Cote dIvoire', aliases: ['Ivory Coast', "Cote d'Ivoire"], tier: 'very_rare' },
  { id: 'li', canonical: 'Liechtenstein', aliases: [], tier: 'ultra_rare' },
];

test('normalizeAnswerText strips case, accents, punctuation, and leading the', () => {
  assert.equal(normalizeAnswerText("  The Côte d'Ivoire!  "), 'cote divoire');
  assert.equal(normalizeAnswerText('R&B'), 'r and b');
});

test('matchPlayerAnswer handles exact and alias matches', () => {
  const exact = matchPlayerAnswer('Germany', SAMPLE, 'difficult');
  assert.equal(exact.status, 'exact');
  const alias = matchPlayerAnswer('Deutschland', SAMPLE, 'difficult');
  assert.equal(alias.status, 'alias');
  if (alias.status === 'alias') assert.equal(alias.answer.id, 'de');
  const cz = matchPlayerAnswer('czech republic', SAMPLE, 'hard');
  assert.equal(cz.status, 'alias');
});

test('Niger NEVER fuzzy-matches Nigeria', () => {
  const ne = matchPlayerAnswer('Niger', SAMPLE, 'easy');
  assert.equal(ne.status, 'exact');
  if (ne.status === 'exact') assert.equal(ne.answer.id, 'ne');

  const withoutNiger = SAMPLE.filter((a) => a.id !== 'ne');
  const strict = matchPlayerAnswer('Niger', withoutNiger, 'easy');
  assert.notEqual(strict.status, 'fuzzy');
  assert.notEqual(strict.status, 'exact');
});

test('difficulty scales fuzzy tolerance cleanly', () => {
  const typoEasy = matchPlayerAnswer('Lichtenstein', SAMPLE, 'easy');
  assert.equal(typoEasy.status, 'fuzzy');
  const typoStrict = matchPlayerAnswer('Liechtinstien', SAMPLE, 'difficult');
  assert.notEqual(typoStrict.status, 'fuzzy');
});

test('explainWrongAnswer explains type and constraint mismatches clearly', () => {
  const usaForCity = explainWrongAnswer('USA', 'city');
  assert.match(usaForCity, /country/i);
  assert.match(usaForCity, /not a city/i);

  const parisForCountry = explainWrongAnswer('Paris', 'country');
  assert.match(parisForCountry, /city/i);
  assert.match(parisForCountry, /not a country/i);

  const franceConstraint = explainWrongAnswer('France', 'country', 'it must start with the letter C');
  assert.match(franceConstraint, /country/i);
  assert.match(franceConstraint, /start with the letter C/i);

  const sunForPlanet = explainWrongAnswer('Sun', 'planet');
  assert.match(sunForPlanet, /star/i);
  assert.match(sunForPlanet, /not a planet/i);
});
