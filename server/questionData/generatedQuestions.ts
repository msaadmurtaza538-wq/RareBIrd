import type { Difficulty } from '../../src/types/game';
import type { QuestionRecord } from '../../src/logic/matching';
import {
  ALL_ENTITY_POOLS,
  toAccepted,
  type EntityKind,
  type TaggedEntity,
} from './entityCatalog';
import { buildGeneralQuestions } from './generalQuestions';

export const TARGET_QUESTIONS_PER_CATEGORY = 100;

function makeQ(
  id: string,
  categoryId: string,
  difficulty: Difficulty,
  prompt: string,
  hint: string,
  answerKind: EntityKind,
  entities: TaggedEntity[],
  constraintHint?: string,
  source = 'Verified Reference Catalog'
): QuestionRecord {
  return {
    id,
    categoryId,
    difficulty,
    prompt,
    hint,
    answerKind,
    constraintHint,
    source,
    asOfDate: '2026-01',
    answers: entities.map(toAccepted),
  };
}

function cleanLetters(name: string): string {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function isVowel(ch: string | undefined): boolean {
  return ch !== undefined && VOWELS.has(ch.toLowerCase());
}

function countVowels(name: string): number {
  let n = 0;
  for (const ch of cleanLetters(name)) {
    if (VOWELS.has(ch)) n += 1;
  }
  return n;
}

function hasDoubleLetter(name: string): boolean {
  const s = cleanLetters(name);
  for (let i = 1; i < s.length; i++) {
    if (s[i] === s[i - 1]) return true;
  }
  return false;
}

function firstLetter(name: string): string {
  return cleanLetters(name)[0] ?? '';
}

function lastLetter(name: string): string {
  const s = cleanLetters(name);
  return s[s.length - 1] ?? '';
}

function startsWith(list: TaggedEntity[], letters: string[]): TaggedEntity[] {
  const lower = new Set(letters.map((l) => l.toLowerCase()));
  return list.filter((e) => lower.has(firstLetter(e.canonical)));
}

function startsInRange(list: TaggedEntity[], from: string, to: string): TaggedEntity[] {
  const f = from.toLowerCase().charCodeAt(0);
  const t = to.toLowerCase().charCodeAt(0);
  return list.filter((e) => {
    const ch = firstLetter(e.canonical);
    if (!ch) return false;
    const c = ch.charCodeAt(0);
    return c >= f && c <= t;
  });
}

function endsWith(list: TaggedEntity[], letters: string[]): TaggedEntity[] {
  const lower = new Set(letters.map((l) => l.toLowerCase()));
  return list.filter((e) => lower.has(lastLetter(e.canonical)));
}

function hasTag(list: TaggedEntity[], tag: string): TaggedEntity[] {
  return list.filter((e) => e.tags?.includes(tag));
}

function exactLen(list: TaggedEntity[], len: number): TaggedEntity[] {
  return list.filter((e) => cleanLetters(e.canonical).length === len);
}

function minLen(list: TaggedEntity[], len: number): TaggedEntity[] {
  return list.filter((e) => cleanLetters(e.canonical).length >= len);
}

function maxLen(list: TaggedEntity[], len: number): TaggedEntity[] {
  return list.filter((e) => cleanLetters(e.canonical).length <= len);
}

function containsLetter(list: TaggedEntity[], letter: string): TaggedEntity[] {
  const l = letter.toLowerCase();
  return list.filter((e) => cleanLetters(e.canonical).includes(l));
}

function excludesLetter(list: TaggedEntity[], letter: string): TaggedEntity[] {
  const l = letter.toLowerCase();
  return list.filter((e) => !cleanLetters(e.canonical).includes(l));
}

function containsBoth(list: TaggedEntity[], a: string, b: string): TaggedEntity[] {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  return list.filter((e) => {
    const s = cleanLetters(e.canonical);
    return s.includes(la) && s.includes(lb);
  });
}

function containsPair(list: TaggedEntity[], pair: string): TaggedEntity[] {
  const p = pair.toLowerCase();
  return list.filter((e) => cleanLetters(e.canonical).includes(p));
}

function twoWords(list: TaggedEntity[]): TaggedEntity[] {
  return list.filter((e) => e.canonical.trim().includes(' '));
}

function singleWord(list: TaggedEntity[]): TaggedEntity[] {
  return list.filter((e) => !e.canonical.trim().includes(' '));
}

interface ExtraSpec {
  id: string;
  diff: Difficulty;
  prompt: string;
  hint: string;
  filter: (list: TaggedEntity[]) => TaggedEntity[];
  constraintHint?: string;
}

interface SecondaryPoolSpec {
  kind: EntityKind;
  nounPlural: string;
  nounSingle: string;
  easyHint: string;
}

interface CatTemplateSpec {
  categoryId: string;
  kind: EntityKind;
  nounPlural: string;
  nounSingle: string;
  easyHint: string;
  source: string;
  extras?: ExtraSpec[];
  secondary?: SecondaryPoolSpec;
}

const SPECS: CatTemplateSpec[] = [
  {
    categoryId: 'world-geography',
    kind: 'country',
    nounPlural: 'countries',
    nounSingle: 'country',
    easyHint: 'Type the name of any sovereign nation — not a city or continent.',
    source: 'ISO 3166-1 Country List',
    extras: [
      { id: 'wg-eu', diff: 'easy', prompt: 'Name a country in Europe', hint: 'Think of nations located in Europe, from large neighbors to tiny microstates.', filter: (l) => hasTag(l, 'eu'), constraintHint: 'it must be located in Europe' },
      { id: 'wg-as', diff: 'easy', prompt: 'Name a country in Asia', hint: 'Any nation in East, South, Southeast, Central, or West Asia counts.', filter: (l) => hasTag(l, 'as'), constraintHint: 'it must be located in Asia' },
      { id: 'wg-af', diff: 'hard', prompt: 'Name a country in Africa', hint: 'Pick any sovereign nation on the African continent or nearby islands like Madagascar.', filter: (l) => hasTag(l, 'af'), constraintHint: 'it must be located in Africa' },
      { id: 'wg-sa', diff: 'hard', prompt: 'Name a country in South America', hint: 'Think of nations south of Panama, including Spanish, Portuguese, and English speakers.', filter: (l) => hasTag(l, 'sa'), constraintHint: 'it must be in South America' },
      { id: 'wg-na', diff: 'easy', prompt: 'Name a country in North or Central America', hint: 'Includes Canada, the US, Mexico, Central America, and Caribbean nations.', filter: (l) => hasTag(l, 'na'), constraintHint: 'it must be in North or Central America' },
      { id: 'wg-landlocked', diff: 'difficult', prompt: 'Name a landlocked country (no ocean coastline)', hint: 'A country completely surrounded by land with no direct coast on an open ocean.', filter: (l) => hasTag(l, 'landlocked'), constraintHint: 'it must have no ocean coastline' },
      { id: 'wg-island', diff: 'hard', prompt: 'Name an island country', hint: 'A country whose territory consists of one or more islands surrounded by water.', filter: (l) => hasTag(l, 'island'), constraintHint: 'it must be an island nation' },
      { id: 'wg-med', diff: 'difficult', prompt: 'Name a country bordering the Mediterranean Sea', hint: 'Nations in Southern Europe, North Africa, or the Levant that touch the Mediterranean.', filter: (l) => hasTag(l, 'med'), constraintHint: 'it must border the Mediterranean Sea' },
      { id: 'wg-es', diff: 'hard', prompt: 'Name a Spanish-speaking country', hint: 'Countries where Spanish is an official or primary national language.', filter: (l) => hasTag(l, 'es'), constraintHint: 'Spanish must be a main language there' },
      { id: 'wg-ar', diff: 'difficult', prompt: 'Name an Arabic-speaking country', hint: 'Countries in the Middle East and North Africa where Arabic is official.', filter: (l) => hasTag(l, 'ar'), constraintHint: 'Arabic must be an official language there' },
      { id: 'wg-en', diff: 'easy', prompt: 'Name a country where English is widely spoken', hint: 'Think of nations across Europe, the Americas, Africa, Asia, or Oceania with English.', filter: (l) => hasTag(l, 'en'), constraintHint: 'English must be widely spoken or official' },
    ],
  },
  {
    categoryId: 'capitals-cities',
    kind: 'city',
    nounPlural: 'major world cities',
    nounSingle: 'city',
    easyHint: 'Type the name of a real city — not a country like USA or Japan.',
    source: 'UN World Urbanization Prospects',
    extras: [
      { id: 'cc-cap', diff: 'easy', prompt: 'Name a national capital city', hint: 'Any city that serves as the seat of government for a country.', filter: (l) => hasTag(l, 'capital'), constraintHint: 'it must be a national capital' },
      { id: 'cc-eu', diff: 'easy', prompt: 'Name a major city in Europe', hint: 'Famous European capitals or cultural hubs.', filter: (l) => hasTag(l, 'eu'), constraintHint: 'it must be in Europe' },
      { id: 'cc-as', diff: 'hard', prompt: 'Name a major city in Asia', hint: 'Think of populous cities from the Middle East to East Asia.', filter: (l) => hasTag(l, 'as'), constraintHint: 'it must be in Asia' },
      { id: 'cc-na', diff: 'easy', prompt: 'Name a major city in North America', hint: 'Cities in the United States, Canada, Mexico, or Cuba.', filter: (l) => hasTag(l, 'na'), constraintHint: 'it must be in North America' },
      { id: 'cc-af', diff: 'difficult', prompt: 'Name a major city in Africa', hint: 'Capitals or largest cities on the African continent.', filter: (l) => hasTag(l, 'af'), constraintHint: 'it must be in Africa' },
      { id: 'cc-sa', diff: 'hard', prompt: 'Name a major city in South America', hint: 'Famous cities in Brazil, Argentina, Peru, Colombia, or Chile.', filter: (l) => hasTag(l, 'sa'), constraintHint: 'it must be in South America' },
    ],
  },
  {
    categoryId: 'science-nature',
    kind: 'element',
    nounPlural: 'chemical elements',
    nounSingle: 'chemical element',
    easyHint: 'Pick an element from the periodic table (not a compound like water or salt).',
    source: 'IUPAC Periodic Table',
    extras: [
      { id: 'sn-gas', diff: 'easy', prompt: 'Name a chemical element that is a gas at room temperature', hint: 'Elements you breathe or fill balloons with — like noble gases or oxygen.', filter: (l) => hasTag(l, 'gas'), constraintHint: 'it must be a gas at room temperature' },
      { id: 'sn-metal', diff: 'easy', prompt: 'Name a metallic chemical element', hint: 'Shiny, conductive elements found on the left and center of the periodic table.', filter: (l) => hasTag(l, 'metal'), constraintHint: 'it must be a metal' },
      { id: 'sn-noble', diff: 'difficult', prompt: 'Name a noble gas element', hint: 'The colorless, odorless gases in the far right column (Group 18) of the periodic table.', filter: (l) => hasTag(l, 'noble'), constraintHint: 'it must be a noble gas' },
    ],
  },
  {
    categoryId: 'chemistry',
    kind: 'element',
    nounPlural: 'periodic table elements',
    nounSingle: 'chemical element',
    easyHint: 'Enter a single element from the periodic table (full name or symbol).',
    source: 'IUPAC Periodic Table of Elements',
    extras: [
      { id: 'ch-non', diff: 'hard', prompt: 'Name a nonmetal chemical element', hint: 'Elements that are not metals, usually on the upper right of the periodic table.', filter: (l) => hasTag(l, 'nonmetal'), constraintHint: 'it must be a nonmetal' },
      { id: 'ch-rad', diff: 'difficult', prompt: 'Name a radioactive element', hint: 'Heavy unstable elements that emit radiation.', filter: (l) => hasTag(l, 'radioactive'), constraintHint: 'it must be radioactive' },
    ],
  },
  {
    categoryId: 'physics',
    kind: 'unit',
    nounPlural: 'measurement units',
    nounSingle: 'measurement unit',
    easyHint: 'Think of units used to measure length, force, energy, power, or electricity.',
    source: 'SI Units Reference (BIPM)',
  },
  {
    categoryId: 'space-astronomy',
    kind: 'planet',
    nounPlural: 'planets or dwarf planets',
    nounSingle: 'planet',
    easyHint: 'Name a planet orbiting the Sun (including recognized dwarf planets). Not a star or moon!',
    source: 'IAU Solar System Classification',
    secondary: {
      kind: 'moon',
      nounPlural: 'natural moons in our solar system',
      nounSingle: 'solar system moon',
      easyHint: 'Moons orbiting Earth, Mars, Jupiter, Saturn, Uranus, Neptune, or Pluto.',
    },
    extras: [
      { id: 'sp-moon', diff: 'hard', prompt: 'Name a natural moon in our solar system', hint: 'Moons orbiting Earth, Mars, Jupiter, Saturn, Uranus, Neptune, or Pluto.', filter: () => ALL_ENTITY_POOLS.moon, constraintHint: 'it must be a moon' },
      { id: 'sp-rocky', diff: 'easy', prompt: 'Name a rocky (terrestrial) planet', hint: 'The four small solid planets closest to the Sun.', filter: (l) => hasTag(l, 'rocky'), constraintHint: 'it must be a rocky planet' },
      { id: 'sp-dwarf', diff: 'difficult', prompt: 'Name a dwarf planet in our solar system', hint: 'Small icy/rocky worlds classified by the IAU alongside Pluto.', filter: (l) => hasTag(l, 'dwarf'), constraintHint: 'it must be a dwarf planet' },
      { id: 'sp-ring', diff: 'hard', prompt: 'Name a planet with a ring system', hint: 'The four giant outer planets all have rings.', filter: (l) => hasTag(l, 'ringed'), constraintHint: 'it must have rings' },
    ],
  },
  {
    categoryId: 'animals-wildlife',
    kind: 'animal',
    nounPlural: 'land animals & mammals',
    nounSingle: 'animal',
    easyHint: 'Any real mammal or land animal — rarer species earn much bigger points.',
    source: 'IUCN Red List / Mammal Species of the World',
    extras: [
      { id: 'an-cat', diff: 'easy', prompt: 'Name a wild cat species', hint: 'Members of the cat family (big cats and small wild cats).', filter: (l) => hasTag(l, 'cat'), constraintHint: 'it must be a wild cat' },
      { id: 'an-af', diff: 'easy', prompt: 'Name an animal native to Africa', hint: 'Wildlife found on African savannas, forests, or deserts.', filter: (l) => hasTag(l, 'af'), constraintHint: 'it must be native to Africa' },
      { id: 'an-au', diff: 'hard', prompt: 'Name an animal native to Australia', hint: 'Think of marsupials and unique Australian wildlife.', filter: (l) => hasTag(l, 'au'), constraintHint: 'it must be native to Australia' },
      { id: 'an-herb', diff: 'easy', prompt: 'Name a plant-eating (herbivore) mammal', hint: 'Animals that mainly eat grass, leaves, bamboo, or fruit.', filter: (l) => hasTag(l, 'herb'), constraintHint: 'it must be an herbivore' },
      { id: 'an-primate', diff: 'difficult', prompt: 'Name a primate species', hint: 'Apes, monkeys, or prosimians related to humans.', filter: (l) => hasTag(l, 'primate'), constraintHint: 'it must be a primate' },
    ],
  },
  {
    categoryId: 'birds-insects',
    kind: 'bird',
    nounPlural: 'birds',
    nounSingle: 'bird',
    easyHint: 'Name any bird species — flying, swimming, or flightless.',
    source: 'IOC World Bird List',
    secondary: {
      kind: 'insect',
      nounPlural: 'insects',
      nounSingle: 'insect',
      easyHint: 'Bugs with six legs — not spiders (which have 8).',
    },
    extras: [
      { id: 'bi-flightless', diff: 'hard', prompt: 'Name a flightless bird', hint: 'Birds that cannot fly and walk, run, or swim instead.', filter: (l) => hasTag(l, 'flightless'), constraintHint: 'it must be flightless' },
      { id: 'bi-raptor', diff: 'hard', prompt: 'Name a bird of prey (raptor)', hint: 'Hunting birds with sharp talons and hooked beaks.', filter: (l) => hasTag(l, 'raptor'), constraintHint: 'it must be a bird of prey' },
      { id: 'bi-water', diff: 'easy', prompt: 'Name a waterbird or seabird', hint: 'Birds that swim, wade, or live near oceans and lakes.', filter: (l) => hasTag(l, 'water'), constraintHint: 'it must be a waterbird or seabird' },
      { id: 'bi-insect', diff: 'easy', prompt: 'Name an insect (6 legs)', hint: 'Bugs with six legs — not spiders (which have 8).', filter: () => ALL_ENTITY_POOLS.insect, constraintHint: 'it must be an insect' },
    ],
  },
  {
    categoryId: 'oceans-seas',
    kind: 'marine',
    nounPlural: 'ocean creatures',
    nounSingle: 'sea creature',
    easyHint: 'Any fish, marine mammal, crustacean, or sea animal.',
    source: 'NOAA Ocean Catalog',
    secondary: {
      kind: 'ocean_sea',
      nounPlural: 'oceans or seas',
      nounSingle: 'ocean or sea',
      easyHint: 'Major saltwater bodies covering the Earth.',
    },
    extras: [
      { id: 'oc-sea', diff: 'easy', prompt: 'Name an ocean or sea', hint: 'Major saltwater bodies covering the Earth.', filter: () => ALL_ENTITY_POOLS.ocean_sea, constraintHint: 'it must be an ocean or sea' },
      { id: 'oc-fish', diff: 'hard', prompt: 'Name a saltwater fish', hint: 'Only fish — not whales or dolphins (those are mammals).', filter: (l) => hasTag(l, 'fish'), constraintHint: 'it must be a fish' },
      { id: 'oc-mammal', diff: 'hard', prompt: 'Name a marine mammal', hint: 'Warm-blooded sea creatures that breathe air.', filter: (l) => hasTag(l, 'mammal'), constraintHint: 'it must be a marine mammal' },
    ],
  },
  {
    categoryId: 'plants-trees',
    kind: 'plant',
    nounPlural: 'trees or flowers',
    nounSingle: 'plant or tree',
    easyHint: 'Type any common or rare tree or flowering plant.',
    source: 'Royal Botanic Gardens Kew',
    extras: [
      { id: 'pl-tree', diff: 'easy', prompt: 'Name a species of tree', hint: 'Woody plants that grow tall trunks.', filter: (l) => hasTag(l, 'tree'), constraintHint: 'it must be a tree' },
      { id: 'pl-flower', diff: 'easy', prompt: 'Name a type of flower', hint: 'Flowering plants often grown in gardens or bouquets.', filter: (l) => hasTag(l, 'flower'), constraintHint: 'it must be a flower' },
    ],
  },
  {
    categoryId: 'dinosaurs-fossils',
    kind: 'dinosaur',
    nounPlural: 'dinosaurs',
    nounSingle: 'dinosaur',
    easyHint: 'Prehistoric dinosaurs from the Triassic, Jurassic, or Cretaceous periods.',
    source: 'Natural History Museum Dino Directory',
    extras: [
      { id: 'di-carn', diff: 'hard', prompt: 'Name a meat-eating (carnivore) dinosaur', hint: 'Predatory dinosaurs that hunted other creatures.', filter: (l) => hasTag(l, 'carnivore'), constraintHint: 'it must be a meat-eater' },
      { id: 'di-herb', diff: 'hard', prompt: 'Name a plant-eating (herbivore) dinosaur', hint: 'Long-necked, horned, or armored dinosaurs that ate plants.', filter: (l) => hasTag(l, 'herbivore'), constraintHint: 'it must be a plant-eater' },
    ],
  },
  {
    categoryId: 'medicine-body',
    kind: 'body_part',
    nounPlural: 'bones, organs, or muscles',
    nounSingle: 'body part or bone',
    easyHint: 'Name an internal organ, human bone, or major muscle.',
    source: 'Terminologia Anatomica',
    extras: [
      { id: 'mb-bone', diff: 'hard', prompt: 'Name a bone in the human body', hint: 'Scientific or common names like collarbone or kneecap both work.', filter: (l) => hasTag(l, 'bone'), constraintHint: 'it must be a bone' },
      { id: 'mb-organ', diff: 'easy', prompt: 'Name an internal human organ', hint: 'Major organs inside your body that keep you alive.', filter: (l) => hasTag(l, 'organ'), constraintHint: 'it must be an organ' },
    ],
  },
  {
    categoryId: 'weather-climate',
    kind: 'weather',
    nounPlural: 'weather events or cloud types',
    nounSingle: 'weather phenomenon',
    easyHint: 'Storms, precipitation, wind events, or cloud formations.',
    source: 'WMO Cloud & Weather Atlas',
    extras: [
      { id: 'wx-cloud', diff: 'difficult', prompt: 'Name a type of cloud', hint: 'Meteorological cloud names often ending in -us.', filter: (l) => hasTag(l, 'cloud'), constraintHint: 'it must be a cloud type' },
    ],
  },
  {
    categoryId: 'rivers-lakes',
    kind: 'river',
    nounPlural: 'major world rivers',
    nounSingle: 'river',
    easyHint: 'Famous rivers flowing through any continent.',
    source: 'National Geographic Waterways',
    extras: [
      { id: 'rl-as', diff: 'hard', prompt: 'Name a major river in Asia', hint: 'Great rivers flowing across China, India, Pakistan, or Southeast Asia.', filter: (l) => hasTag(l, 'as'), constraintHint: 'it must be in Asia' },
      { id: 'rl-eu', diff: 'hard', prompt: 'Name a major river in Europe', hint: 'Rivers passing through London, Paris, Vienna, or central Europe.', filter: (l) => hasTag(l, 'eu'), constraintHint: 'it must be in Europe' },
    ],
  },
  {
    categoryId: 'mountains-landmarks',
    kind: 'landmark',
    nounPlural: 'world landmarks',
    nounSingle: 'landmark',
    easyHint: 'Famous man-made monuments, towers, ruins, or historic sites.',
    source: 'UNESCO World Heritage List',
    secondary: {
      kind: 'mountain',
      nounPlural: 'famous mountain peaks',
      nounSingle: 'mountain peak',
      easyHint: 'Highest peaks, iconic Alpine summits, or famous climbs.',
    },
    extras: [
      { id: 'ml-mtn', diff: 'hard', prompt: 'Name a famous mountain peak', hint: 'Highest peaks, iconic Alpine summits, or famous climbs.', filter: () => ALL_ENTITY_POOLS.mountain, constraintHint: 'it must be a mountain' },
      { id: 'ml-volc', diff: 'difficult', prompt: 'Name a famous volcano', hint: 'Active or historic volcanoes around the world.', filter: () => hasTag(ALL_ENTITY_POOLS.mountain, 'volcano'), constraintHint: 'it must be a volcano' },
    ],
  },
  {
    categoryId: 'history-culture',
    kind: 'empire',
    nounPlural: 'historic empires or civilizations',
    nounSingle: 'empire or civilization',
    easyHint: 'Major empires, dynasties, or ancient civilizations from world history.',
    source: 'Encyclopaedia Britannica World History',
  },
  {
    categoryId: 'inventors-discoveries',
    kind: 'tech_brand',
    nounPlural: 'major tech & consumer brands',
    nounSingle: 'brand or company',
    easyHint: 'Well-known companies whose products changed daily life.',
    source: 'Global Brand Directory',
  },
  {
    categoryId: 'technology',
    kind: 'programming_language',
    nounPlural: 'programming languages',
    nounSingle: 'programming language',
    easyHint: 'Languages used to write software, websites, apps, or scripts.',
    source: 'TIOBE & Stack Overflow Survey',
    extras: [
      { id: 'te-web', diff: 'easy', prompt: 'Name a web development language', hint: 'Languages used to build web pages, styling, or web apps.', filter: (l) => hasTag(l, 'web'), constraintHint: 'it must be used for web development' },
      { id: 'te-sys', diff: 'difficult', prompt: 'Name a systems programming language', hint: 'Low-level or high-performance compiled languages.', filter: (l) => hasTag(l, 'systems'), constraintHint: 'it must be a systems language' },
    ],
  },
  {
    categoryId: 'math-logic',
    kind: 'shape',
    nounPlural: 'geometric shapes',
    nounSingle: 'geometric shape',
    easyHint: 'Flat 2D shapes (polygons, circles) or solid 3D shapes (polyhedra, spheres).',
    source: 'Euclidean Geometry Reference',
    extras: [
      { id: 'ma-2d', diff: 'easy', prompt: 'Name a 2D flat geometric shape', hint: 'Shapes drawn flat on paper with length and width.', filter: (l) => hasTag(l, '2d'), constraintHint: 'it must be a 2D shape' },
      { id: 'ma-3d', diff: 'hard', prompt: 'Name a 3D solid geometric shape', hint: 'Solid shapes with volume, like balls, boxes, or pyramids.', filter: (l) => hasTag(l, '3d'), constraintHint: 'it must be a 3D shape' },
    ],
  },
  {
    categoryId: 'languages',
    kind: 'language',
    nounPlural: 'human languages',
    nounSingle: 'language',
    easyHint: 'Any spoken language used by communities around the world.',
    source: 'Ethnologue World Languages',
    extras: [
      { id: 'la-latin', diff: 'hard', prompt: 'Name a language written in the Latin (A–Z) alphabet', hint: 'Languages using standard Roman letters (with or without accents).', filter: (l) => hasTag(l, 'latin'), constraintHint: 'it must use the Latin alphabet' },
    ],
  },
  {
    categoryId: 'currencies-economy',
    kind: 'currency',
    nounPlural: 'world currencies',
    nounSingle: 'currency',
    easyHint: 'Official paper/digital money used by countries (e.g., Dollar, Yen, Euro).',
    source: 'ISO 4217 Currency Codes',
  },
  {
    categoryId: 'literature',
    kind: 'book',
    nounPlural: 'famous books or novels',
    nounSingle: 'book',
    easyHint: 'Classic novels, fantasy series, plays, or famous literary works.',
    source: 'Oxford Companion to Literature',
    secondary: {
      kind: 'author',
      nounPlural: 'famous authors',
      nounSingle: 'author',
      easyHint: 'Novelists, playwrights, or poets across any era (last name accepted).',
    },
    extras: [
      { id: 'li-author', diff: 'hard', prompt: 'Name a famous author (last name accepted)', hint: 'Novelists, playwrights, or poets across any era.', filter: () => ALL_ENTITY_POOLS.author, constraintHint: 'it must be an author' },
      { id: 'li-classic', diff: 'hard', prompt: 'Name a classic literary novel or play', hint: 'Widely studied stories from centuries past.', filter: (l) => hasTag(l, 'classic'), constraintHint: 'it must be a classic work' },
    ],
  },
  {
    categoryId: 'mythology',
    kind: 'deity',
    nounPlural: 'mythological gods or figures',
    nounSingle: 'mythological figure',
    easyHint: 'Gods and goddesses from Greek, Norse, or Egyptian mythology.',
    source: 'Encyclopedia of World Mythology',
    extras: [
      { id: 'my-greek', diff: 'easy', prompt: 'Name a Greek god or goddess', hint: 'Olympians and ancient deities from Greek myths.', filter: (l) => hasTag(l, 'greek'), constraintHint: 'it must be from Greek mythology' },
      { id: 'my-norse', diff: 'hard', prompt: 'Name a Norse god or goddess', hint: 'Deities from Viking/Nordic mythology like Asgardians.', filter: (l) => hasTag(l, 'norse'), constraintHint: 'it must be from Norse mythology' },
      { id: 'my-egypt', diff: 'difficult', prompt: 'Name an Egyptian god or goddess', hint: 'Ancient deities linked with the sun, Nile, and afterlife.', filter: (l) => hasTag(l, 'egypt'), constraintHint: 'it must be from Egyptian mythology' },
    ],
  },
  {
    categoryId: 'art-architecture',
    kind: 'artist',
    nounPlural: 'famous painters or artists',
    nounSingle: 'visual artist',
    easyHint: 'Painters, sculptors, or street artists (last name accepted).',
    source: 'Grove Art Online',
  },
  {
    categoryId: 'philosophy-ideas',
    kind: 'color',
    nounPlural: 'colors & hues',
    nounSingle: 'color',
    easyHint: 'Standard rainbow colors or rarer named shades of paint.',
    source: 'Standard Color Index',
  },
  {
    categoryId: 'film-music',
    kind: 'movie',
    nounPlural: 'famous movies',
    nounSingle: 'movie',
    easyHint: 'Iconic films, blockbusters, animated hits, or Oscar winners.',
    source: 'AMPAS & AFI Film Catalog',
    extras: [
      { id: 'fm-oscar', diff: 'difficult', prompt: 'Name an Academy Award Best Picture winner', hint: 'Movies that won the top Oscar trophy for Best Picture.', filter: (l) => hasTag(l, 'oscar'), constraintHint: 'it must have won Best Picture' },
      { id: 'fm-scifi', diff: 'easy', prompt: 'Name a famous sci-fi movie', hint: 'Movies about space, AI, dreams, dinosaurs, or futuristic worlds.', filter: (l) => hasTag(l, 'scifi'), constraintHint: 'it must be science fiction' },
    ],
  },
  {
    categoryId: 'tv-shows',
    kind: 'tv_show',
    nounPlural: 'famous TV series',
    nounSingle: 'TV show',
    easyHint: 'Popular sitcoms, dramas, or streaming shows.',
    source: 'Emmy Awards Archive',
    extras: [
      { id: 'tv-com', diff: 'easy', prompt: 'Name a famous TV comedy or sitcom', hint: 'Shows built around laughs and comedic characters.', filter: (l) => hasTag(l, 'comedy'), constraintHint: 'it must be a comedy' },
      { id: 'tv-dra', diff: 'hard', prompt: 'Name a famous TV drama series', hint: 'Serious, suspenseful, or acclaimed dramatic series.', filter: (l) => hasTag(l, 'drama'), constraintHint: 'it must be a drama' },
    ],
  },
  {
    categoryId: 'music-pop',
    kind: 'music_genre',
    nounPlural: 'music genres',
    nounSingle: 'music genre',
    easyHint: 'Any style of music played on radio, concerts, or streaming.',
    source: 'AllMusic Genre Catalog',
  },
  {
    categoryId: 'classical-music',
    kind: 'composer',
    nounPlural: 'classical composers',
    nounSingle: 'composer',
    easyHint: 'Famous composers of symphonies, concertos, or operas (last name works!).',
    source: 'Oxford Dictionary of Music',
  },
  {
    categoryId: 'instruments',
    kind: 'instrument',
    nounPlural: 'musical instruments',
    nounSingle: 'musical instrument',
    easyHint: 'Strings, brass, woodwinds, keyboards, or percussion.',
    source: 'Hornbostel-Sachs Classification',
    extras: [
      { id: 'in-str', diff: 'easy', prompt: 'Name a stringed musical instrument', hint: 'Instruments played by plucking or bowing strings.', filter: (l) => hasTag(l, 'string'), constraintHint: 'it must have strings' },
      { id: 'in-perc', diff: 'hard', prompt: 'Name a percussion instrument', hint: 'Instruments played by hitting, shaking, or tapping.', filter: (l) => hasTag(l, 'percussion'), constraintHint: 'it must be percussion' },
      { id: 'in-wind', diff: 'hard', prompt: 'Name a wind or brass instrument', hint: 'Instruments you blow air into to make sound.', filter: (l) => l.filter((x) => x.tags?.includes('wind') || x.tags?.includes('brass')), constraintHint: 'it must be a wind or brass instrument' },
    ],
  },
  {
    categoryId: 'sports-games',
    kind: 'sport',
    nounPlural: 'sports',
    nounSingle: 'sport',
    easyHint: 'Any competitive physical sport played worldwide.',
    source: 'IOC & Global Sports Index',
    extras: [
      { id: 'sg-ball', diff: 'easy', prompt: 'Name a sport played with a ball', hint: 'Team or solo sports using any kind of ball.', filter: (l) => hasTag(l, 'ball'), constraintHint: 'it must use a ball' },
      { id: 'sg-team', diff: 'easy', prompt: 'Name a team sport', hint: 'Sports played by squads competing against another team.', filter: (l) => hasTag(l, 'team'), constraintHint: 'it must be a team sport' },
    ],
  },
  {
    categoryId: 'olympics',
    kind: 'sport',
    nounPlural: 'Olympic sports',
    nounSingle: 'sport',
    easyHint: 'Official Summer or Winter Olympic disciplines.',
    source: 'International Olympic Committee',
    extras: [
      { id: 'ol-sum', diff: 'easy', prompt: 'Name a Summer Olympic sport', hint: 'Sports featured in the Summer Games.', filter: (l) => hasTag(l, 'summer'), constraintHint: 'it must be a Summer Olympic sport' },
      { id: 'ol-win', diff: 'difficult', prompt: 'Name a Winter Olympic sport', hint: 'Ice and snow events held in the Winter Games.', filter: (l) => hasTag(l, 'winter'), constraintHint: 'it must be a Winter Olympic sport' },
    ],
  },
  {
    categoryId: 'soccer-football',
    kind: 'soccer_club',
    nounPlural: 'famous soccer clubs',
    nounSingle: 'soccer club',
    easyHint: 'Major European football / soccer clubs (short nicknames like Barca or PSG work).',
    source: 'UEFA Club Registry',
    extras: [
      { id: 'sc-ucl', diff: 'hard', prompt: 'Name a club that has won the UEFA Champions League / European Cup', hint: 'Historic European champions from Spain, England, Italy, Germany, Portugal, or the Netherlands.', filter: (l) => hasTag(l, 'ucl'), constraintHint: 'it must have won the Champions League' },
    ],
  },
  {
    categoryId: 'basketball',
    kind: 'nba_team',
    nounPlural: 'NBA basketball teams',
    nounSingle: 'NBA team',
    easyHint: 'Type the city + name or just the mascot (e.g., Lakers, Celtics, Bulls).',
    source: 'NBA Team Directory',
  },
  {
    categoryId: 'cricket',
    kind: 'cricket_nation',
    nounPlural: 'international Test cricket teams',
    nounSingle: 'cricket team',
    easyHint: 'Full-member nations that play official Test cricket.',
    source: 'ICC Full Members List',
  },
  {
    categoryId: 'tennis-golf',
    kind: 'sport',
    nounPlural: 'racket or ball sports',
    nounSingle: 'sport',
    easyHint: 'Sports played with rackets, bats, clubs, or balls.',
    source: 'Global Sports Federation',
  },
  {
    categoryId: 'chess-strategy',
    kind: 'chess_term',
    nounPlural: 'chess pieces, moves, or openings',
    nounSingle: 'chess piece or term',
    easyHint: 'Type any chess piece, tactic, or named opening.',
    source: 'FIDE Laws of Chess',
    extras: [
      { id: 'cs-piece', diff: 'easy', prompt: 'Name a chess piece', hint: 'The six distinct pieces on a chessboard.', filter: (l) => hasTag(l, 'piece'), constraintHint: 'it must be a chess piece' },
      { id: 'cs-open', diff: 'difficult', prompt: 'Name a famous chess opening', hint: 'Named starting sequences like gambits or defenses.', filter: (l) => hasTag(l, 'opening'), constraintHint: 'it must be a chess opening' },
    ],
  },
  {
    categoryId: 'board-card-games',
    kind: 'board_game',
    nounPlural: 'board, card, or party games',
    nounSingle: 'board or card game',
    easyHint: 'Classic tabletop games, card games, or modern strategy hits.',
    source: 'BoardGameGeek Classics',
    extras: [
      { id: 'bg-strat', diff: 'difficult', prompt: 'Name a strategy board game', hint: 'Games focused on planning, territory, or resource management.', filter: (l) => hasTag(l, 'strategy'), constraintHint: 'it must be a strategy game' },
    ],
  },
  {
    categoryId: 'video-games',
    kind: 'video_game',
    nounPlural: 'famous video games',
    nounSingle: 'video game',
    easyHint: 'Console, PC, or mobile video game franchises.',
    source: 'Video Game Sales & Classics Archive',
  },
  {
    categoryId: 'food-drink',
    kind: 'food',
    nounPlural: 'famous dishes or foods',
    nounSingle: 'food or dish',
    easyHint: 'Popular meals, breads, street foods, or desserts from around the world.',
    source: 'World Cuisine Index',
    extras: [
      { id: 'fd-it', diff: 'easy', prompt: 'Name an Italian dish or dessert', hint: 'Foods originating in Italy.', filter: (l) => hasTag(l, 'italian'), constraintHint: 'it must be Italian' },
      { id: 'fd-des', diff: 'easy', prompt: 'Name a famous dessert', hint: 'Sweet treats eaten after a meal.', filter: (l) => hasTag(l, 'dessert'), constraintHint: 'it must be a dessert' },
      { id: 'fd-bread', diff: 'hard', prompt: 'Name a type of bread or flatbread', hint: 'Baked breads from around the world.', filter: (l) => hasTag(l, 'bread'), constraintHint: 'it must be a bread' },
    ],
  },
  {
    categoryId: 'fruits-veggies',
    kind: 'fruit',
    nounPlural: 'fruits',
    nounSingle: 'fruit',
    easyHint: 'Type any edible fruit — common or tropical.',
    source: 'Botanical & Culinary Fruit List',
    secondary: {
      kind: 'vegetable',
      nounPlural: 'vegetables',
      nounSingle: 'vegetable',
      easyHint: 'Roots, leafy greens, stalks, or savory veggies — not sweet fruits!',
    },
    extras: [
      { id: 'fv-veg', diff: 'easy', prompt: 'Name a vegetable', hint: 'Roots, leafy greens, stalks, or savory veggies — not sweet fruits!', filter: () => ALL_ENTITY_POOLS.vegetable, constraintHint: 'it must be a vegetable' },
      { id: 'fv-trop', diff: 'hard', prompt: 'Name a tropical fruit', hint: 'Fruits that grow in warm equatorial climates.', filter: (l) => hasTag(l, 'tropical'), constraintHint: 'it must be a tropical fruit' },
      { id: 'fv-citrus', diff: 'easy', prompt: 'Name a citrus fruit', hint: 'Tangy fruits in the orange/lemon family.', filter: (l) => hasTag(l, 'citrus'), constraintHint: 'it must be a citrus fruit' },
    ],
  },
  {
    categoryId: 'drinks-beverages',
    kind: 'drink',
    nounPlural: 'drinks or beverages',
    nounSingle: 'drink',
    easyHint: 'Any hot or cold non-alcoholic beverage.',
    source: 'World Beverage Guide',
    secondary: {
      kind: 'spice',
      nounPlural: 'cooking herbs or spices',
      nounSingle: 'herb or spice',
      easyHint: 'Seasonings used to flavor food.',
    },
    extras: [
      { id: 'dr-spice', diff: 'hard', prompt: 'Name a cooking herb or spice', hint: 'Seasonings used to flavor food.', filter: () => ALL_ENTITY_POOLS.spice, constraintHint: 'it must be an herb or spice' },
      { id: 'dr-tea', diff: 'difficult', prompt: 'Name a variety of tea', hint: 'Types of tea or herbal infusions.', filter: (l) => hasTag(l, 'tea'), constraintHint: 'it must be a type of tea' },
    ],
  },
  {
    categoryId: 'cars-transport',
    kind: 'car_brand',
    nounPlural: 'car brands (automakers)',
    nounSingle: 'car brand',
    easyHint: 'Any major car manufacturer from Japan, Europe, the US, or elsewhere.',
    source: 'OICA Global Automakers',
    extras: [
      { id: 'ca-lux', diff: 'hard', prompt: 'Name a luxury or supercar brand', hint: 'High-end premium or exotic sports car makers.', filter: (l) => hasTag(l, 'luxury'), constraintHint: 'it must be a luxury/supercar brand' },
      { id: 'ca-jp', diff: 'easy', prompt: 'Name a Japanese car brand', hint: 'Automakers headquartered in Japan.', filter: (l) => hasTag(l, 'jp'), constraintHint: 'it must be a Japanese automaker' },
      { id: 'ca-de', diff: 'easy', prompt: 'Name a German car brand', hint: 'Automakers founded in Germany.', filter: (l) => hasTag(l, 'de'), constraintHint: 'it must be a German automaker' },
    ],
  },
  {
    categoryId: 'business-brands',
    kind: 'tech_brand',
    nounPlural: 'global companies & brands',
    nounSingle: 'brand or company',
    easyHint: 'Well-known tech, retail, apparel, food, or finance brands.',
    source: 'Fortune Global 500',
    extras: [
      { id: 'bb-tech', diff: 'easy', prompt: 'Name a major technology company', hint: 'Companies building phones, software, chips, or cloud services.', filter: (l) => hasTag(l, 'tech'), constraintHint: 'it must be a tech company' },
    ],
  },
  {
    categoryId: 'fashion-style',
    kind: 'clothing',
    nounPlural: 'items of clothing',
    nounSingle: 'piece of clothing',
    easyHint: 'Garments worn on the body across casual, formal, or traditional styles.',
    source: 'Apparel & Textile Glossary',
    secondary: {
      kind: 'fabric',
      nounPlural: 'fabrics or textile materials',
      nounSingle: 'fabric or textile',
      easyHint: 'Natural or synthetic cloths used to make garments.',
    },
    extras: [
      { id: 'fs-fab', diff: 'hard', prompt: 'Name a fabric or textile material', hint: 'Natural or synthetic cloths used to make garments.', filter: () => ALL_ENTITY_POOLS.fabric, constraintHint: 'it must be a fabric or textile' },
    ],
  },
  {
    categoryId: 'comics-superheroes',
    kind: 'superhero',
    nounPlural: 'superheroes',
    nounSingle: 'superhero',
    easyHint: 'Famous heroes from comic books and superhero movies.',
    source: 'Comic Book Character Index',
    extras: [
      { id: 'co-marvel', diff: 'easy', prompt: 'Name a Marvel superhero', hint: 'Avengers, X-Men, or street-level Marvel heroes.', filter: (l) => hasTag(l, 'marvel'), constraintHint: 'they must be a Marvel hero' },
      { id: 'co-dc', diff: 'easy', prompt: 'Name a DC superhero', hint: 'Justice League members and DC Comics heroes.', filter: (l) => hasTag(l, 'dc'), constraintHint: 'they must be a DC hero' },
    ],
  },
  {
    categoryId: 'anime-manga',
    kind: 'anime',
    nounPlural: 'anime series',
    nounSingle: 'anime or animated series',
    easyHint: 'Popular Japanese animated series across shonen, drama, or classics.',
    source: 'MyAnimeList Popularity Index',
  },
  {
    categoryId: 'holidays-traditions',
    kind: 'holiday',
    nounPlural: 'holidays or festivals',
    nounSingle: 'holiday or festival',
    easyHint: 'Major cultural, religious, or seasonal celebrations worldwide.',
    source: 'Global Holiday Calendar',
  },
  {
    categoryId: 'travel-exploration',
    kind: 'country',
    nounPlural: 'countries to travel to',
    nounSingle: 'country',
    easyHint: 'Any real country around the globe.',
    source: 'UNWTO World Tourism List',
  },
  {
    categoryId: 'environment-energy',
    kind: 'gemstone',
    nounPlural: 'gemstones, minerals, or rocks',
    nounSingle: 'mineral or gemstone',
    easyHint: 'Precious gems, semi-precious stones, or natural Earth rocks.',
    source: 'International Mineralogical Association',
  },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const EASY_STARTS = new Set(['A', 'B', 'C', 'M', 'P', 'S', 'T']);
const DIFFICULT_STARTS = new Set(['J', 'K', 'N', 'O', 'Q', 'U', 'V', 'W', 'X', 'Y', 'Z']);

const START_RANGES: [string, string, Difficulty][] = [
  ['A', 'C', 'easy'],
  ['D', 'G', 'easy'],
  ['H', 'L', 'easy'],
  ['M', 'P', 'easy'],
  ['Q', 'S', 'hard'],
  ['T', 'Z', 'hard'],
  ['A', 'M', 'easy'],
  ['N', 'Z', 'easy'],
  ['A', 'E', 'easy'],
  ['F', 'J', 'hard'],
  ['K', 'O', 'hard'],
  ['P', 'T', 'hard'],
  ['U', 'Z', 'difficult'],
];

const LETTER_COMBOS: [string, string][] = [
  ['A', 'E'],
  ['A', 'I'],
  ['A', 'N'],
  ['A', 'O'],
  ['A', 'R'],
  ['A', 'S'],
  ['A', 'T'],
  ['A', 'L'],
  ['E', 'I'],
  ['E', 'N'],
  ['E', 'O'],
  ['E', 'R'],
  ['E', 'S'],
  ['E', 'T'],
  ['E', 'L'],
  ['I', 'N'],
  ['I', 'O'],
  ['I', 'R'],
  ['I', 'S'],
  ['I', 'T'],
  ['I', 'L'],
  ['O', 'N'],
  ['O', 'R'],
  ['O', 'S'],
  ['R', 'S'],
  ['R', 'T'],
  ['N', 'S'],
  ['L', 'E'],
  ['C', 'A'],
  ['C', 'E'],
  ['D', 'A'],
  ['G', 'A'],
  ['H', 'A'],
  ['M', 'A'],
  ['P', 'A'],
  ['T', 'H'],
  ['S', 'H'],
  ['C', 'H'],
  ['B', 'A'],
  ['B', 'E'],
  ['U', 'R'],
  ['U', 'S'],
  ['U', 'N'],
  ['L', 'A'],
  ['L', 'O'],
];

const BIGRAMS: string[] = [
  'AN', 'AR', 'EN', 'ER', 'ES', 'IN', 'IA', 'ON', 'OR', 'AL',
  'EL', 'RA', 'RE', 'LA', 'LE', 'LI', 'MA', 'NA', 'NE', 'ND',
  'NT', 'SE', 'ST', 'TE', 'TI', 'TO', 'CH', 'SH', 'TH', 'CO',
  'CA', 'DE', 'EA', 'EC', 'ED', 'EE', 'ET', 'IC', 'IL', 'IO',
  'IS', 'IT', 'LO', 'ME', 'NG', 'NI', 'NO', 'OL', 'OP', 'OU',
  'RI', 'RO', 'SA', 'SI', 'SO', 'TA', 'TR', 'UN', 'UR', 'US',
  'VE', 'WA', 'AI', 'AS', 'AT', 'BA', 'BE', 'BL', 'CE', 'CR',
  'DA', 'DI', 'EM', 'EX', 'FA', 'GA', 'GE', 'GR', 'HA', 'HE',
  'HI', 'HO', 'KE', 'KI', 'LU', 'MI', 'MO', 'NU', 'OM', 'PA',
  'PE', 'PL', 'PR', 'QU', 'RU', 'SL', 'SP', 'SU', 'TU', 'UL',
];

function appendVariantsForPool(
  categoryId: string,
  idPrefix: string,
  kind: EntityKind,
  nounSingle: string,
  easyHint: string,
  source: string,
  pool: TaggedEntity[],
  pushUnique: (q: QuestionRecord) => boolean
): void {
  // Starting letters A-Z
  for (const letter of ALPHABET) {
    const subset = startsWith(pool, [letter]);
    if (subset.length >= 2) {
      const diff: Difficulty = EASY_STARTS.has(letter)
        ? 'easy'
        : DIFFICULT_STARTS.has(letter)
          ? 'difficult'
          : 'hard';
      pushUnique(
        makeQ(
          `${idPrefix}-start-${letter.toLowerCase()}`,
          categoryId,
          diff,
          `Name a ${nounSingle} starting with "${letter}"`,
          `${easyHint} Its English name must begin with the letter ${letter}.`,
          kind,
          subset,
          `it must start with the letter ${letter}`,
          source
        )
      );
    }
  }

  // Starting letter ranges
  for (const [from, to, diff] of START_RANGES) {
    const subset = startsInRange(pool, from, to);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-range-${from.toLowerCase()}-${to.toLowerCase()}`,
          categoryId,
          diff,
          `Name a ${nounSingle} starting with a letter from ${from} to ${to}`,
          `${easyHint} Pick an answer whose first letter falls between ${from} and ${to}.`,
          kind,
          subset,
          `its first letter must be between ${from} and ${to}`,
          source
        )
      );
    }
  }

  // Ending letters A-Z
  for (const letter of ALPHABET) {
    const subset = endsWith(pool, [letter]);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-end-${letter.toLowerCase()}`,
          categoryId,
          'difficult',
          `Name a ${nounSingle} ending with "${letter}"`,
          `${easyHint} The last letter of its name must be ${letter}.`,
          kind,
          subset,
          `it must end with the letter ${letter}`,
          source
        )
      );
    }
  }

  // Length ranges & exact lengths
  for (const max of [4, 5, 6, 7]) {
    const subset = maxLen(pool, max);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-max-${max}`,
          categoryId,
          max <= 5 ? 'hard' : 'easy',
          `Name a ${nounSingle} with ${max} or fewer letters`,
          `${easyHint} Keep it short — ${max} letters or less (spaces ignored).`,
          kind,
          subset,
          `it must have ${max} or fewer letters`,
          source
        )
      );
    }
  }

  for (const min of [6, 7, 8, 9, 10, 11, 12]) {
    const subset = minLen(pool, min);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-min-${min}`,
          categoryId,
          min >= 9 ? 'difficult' : 'hard',
          `Name a ${nounSingle} with ${min} or more letters`,
          `${easyHint} Think of longer names with at least ${min} letters (spaces ignored).`,
          kind,
          subset,
          `it must have ${min} or more letters`,
          source
        )
      );
    }
  }

  for (let len = 3; len <= 14; len++) {
    const subset = exactLen(pool, len);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-exact-${len}`,
          categoryId,
          'difficult',
          `Name a ${nounSingle} with exactly ${len} letters`,
          `${easyHint} Count only letters (ignore spaces and punctuation) — it must have ${len}.`,
          kind,
          subset,
          `it must have exactly ${len} letters`,
          source
        )
      );
    }
  }

  // Word structure
  const multi = twoWords(pool);
  if (multi.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-multiword`,
        categoryId,
        'difficult',
        `Name a ${nounSingle} with two or more words`,
        `${easyHint} Pick an answer whose name has a space in it.`,
        kind,
        multi,
        'its name must have two or more words',
        source
      )
    );
  }
  const single = singleWord(pool);
  if (single.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-oneword`,
        categoryId,
        'easy',
        `Name a ${nounSingle} with a single word`,
        `${easyHint} Pick an answer with no spaces in its name.`,
        kind,
        single,
        'its name must be a single word',
        source
      )
    );
  }

  // Vowel / consonant patterns
  const startVowel = pool.filter((e) => isVowel(firstLetter(e.canonical)));
  if (startVowel.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-start-vowel`,
        categoryId,
        'easy',
        `Name a ${nounSingle} starting with a vowel (A, E, I, O, U)`,
        `${easyHint} Its first letter must be A, E, I, O, or U.`,
        kind,
        startVowel,
        'it must start with a vowel',
        source
      )
    );
  }
  const startConsonant = pool.filter((e) => !isVowel(firstLetter(e.canonical)));
  if (startConsonant.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-start-consonant`,
        categoryId,
        'easy',
        `Name a ${nounSingle} starting with a consonant`,
        `${easyHint} Its first letter cannot be A, E, I, O, or U.`,
        kind,
        startConsonant,
        'it must start with a consonant',
        source
      )
    );
  }
  const endVowel = pool.filter((e) => isVowel(lastLetter(e.canonical)));
  if (endVowel.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-end-vowel`,
        categoryId,
        'hard',
        `Name a ${nounSingle} ending with a vowel (A, E, I, O, U)`,
        `${easyHint} Its final letter must be A, E, I, O, or U.`,
        kind,
        endVowel,
        'it must end with a vowel',
        source
      )
    );
  }
  const endConsonant = pool.filter((e) => !isVowel(lastLetter(e.canonical)));
  if (endConsonant.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-end-consonant`,
        categoryId,
        'easy',
        `Name a ${nounSingle} ending with a consonant`,
        `${easyHint} Its final letter cannot be A, E, I, O, or U.`,
        kind,
        endConsonant,
        'it must end with a consonant',
        source
      )
    );
  }
  const doubles = pool.filter((e) => hasDoubleLetter(e.canonical));
  if (doubles.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-double-letter`,
        categoryId,
        'difficult',
        `Name a ${nounSingle} with double letters in a row`,
        `${easyHint} Look for two identical letters right next to each other (like LL, EE, SS, or TT).`,
        kind,
        doubles,
        'it must contain two identical consecutive letters',
        source
      )
    );
  }
  const startAndEndVowel = pool.filter(
    (e) => isVowel(firstLetter(e.canonical)) && isVowel(lastLetter(e.canonical))
  );
  if (startAndEndVowel.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-sv-ev`,
        categoryId,
        'difficult',
        `Name a ${nounSingle} that starts AND ends with a vowel`,
        `${easyHint} Both the first and last letters must be A, E, I, O, or U.`,
        kind,
        startAndEndVowel,
        'it must start and end with a vowel',
        source
      )
    );
  }
  const svEc = pool.filter(
    (e) => isVowel(firstLetter(e.canonical)) && !isVowel(lastLetter(e.canonical))
  );
  if (svEc.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-sv-ec`,
        categoryId,
        'hard',
        `Name a ${nounSingle} starting with a vowel and ending with a consonant`,
        `${easyHint} Begins with A/E/I/O/U and finishes with a consonant.`,
        kind,
        svEc,
        'it must start with a vowel and end with a consonant',
        source
      )
    );
  }
  const scEv = pool.filter(
    (e) => !isVowel(firstLetter(e.canonical)) && isVowel(lastLetter(e.canonical))
  );
  if (scEv.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-sc-ev`,
        categoryId,
        'hard',
        `Name a ${nounSingle} starting with a consonant and ending with a vowel`,
        `${easyHint} Begins with a consonant and finishes with A/E/I/O/U.`,
        kind,
        scEv,
        'it must start with a consonant and end with a vowel',
        source
      )
    );
  }
  const scEc = pool.filter(
    (e) => !isVowel(firstLetter(e.canonical)) && !isVowel(lastLetter(e.canonical))
  );
  if (scEc.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-sc-ec`,
        categoryId,
        'easy',
        `Name a ${nounSingle} that starts AND ends with a consonant`,
        `${easyHint} Neither the first nor last letter can be A, E, I, O, or U.`,
        kind,
        scEc,
        'it must start and end with a consonant',
        source
      )
    );
  }

  // Vowel counts
  for (const vc of [1, 2, 3]) {
    const subset = pool.filter((e) => countVowels(e.canonical) === vc);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-vowels-${vc}`,
          categoryId,
          vc === 1 ? 'difficult' : 'hard',
          `Name a ${nounSingle} with exactly ${vc} vowel${vc === 1 ? '' : 's'} (A, E, I, O, U)`,
          `${easyHint} Count only A, E, I, O, and U — it needs exactly ${vc}.`,
          kind,
          subset,
          `it must contain exactly ${vc} vowel${vc === 1 ? '' : 's'}`,
          source
        )
      );
    }
  }
  for (const minV of [3, 4, 5]) {
    const subset = pool.filter((e) => countVowels(e.canonical) >= minV);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-vowels-min-${minV}`,
          categoryId,
          minV >= 4 ? 'difficult' : 'hard',
          `Name a ${nounSingle} with ${minV} or more vowels (A, E, I, O, U)`,
          `${easyHint} Pick a vowel-rich name with at least ${minV} of A, E, I, O, or U.`,
          kind,
          subset,
          `it must contain at least ${minV} vowels`,
          source
        )
      );
    }
  }

  // Contains a specific letter A-Z
  for (const letter of ALPHABET) {
    const subset = containsLetter(pool, letter);
    if (subset.length >= 2) {
      const diff: Difficulty = ['A', 'E', 'I', 'O', 'R', 'S', 'N'].includes(letter)
        ? 'easy'
        : ['Q', 'X', 'Z', 'J', 'K', 'V', 'W'].includes(letter)
          ? 'difficult'
          : 'hard';
      pushUnique(
        makeQ(
          `${idPrefix}-has-${letter.toLowerCase()}`,
          categoryId,
          diff,
          `Name a ${nounSingle} containing the letter "${letter}"`,
          `${easyHint} The letter ${letter} must appear anywhere in its name.`,
          kind,
          subset,
          `its name must contain the letter ${letter}`,
          source
        )
      );
    }
  }

  // Does NOT contain a specific letter
  for (const letter of ['A', 'E', 'I', 'O', 'U', 'R', 'S', 'N', 'T', 'L', 'C', 'D', 'M', 'P']) {
    const subset = excludesLetter(pool, letter);
    if (subset.length >= 2 && subset.length < pool.length) {
      pushUnique(
        makeQ(
          `${idPrefix}-no-${letter.toLowerCase()}`,
          categoryId,
          'hard',
          `Name a ${nounSingle} that does NOT contain the letter "${letter}"`,
          `${easyHint} Make sure the letter ${letter} does not appear anywhere in your answer.`,
          kind,
          subset,
          `its name must NOT contain the letter ${letter}`,
          source
        )
      );
    }
  }

  // Contains BOTH letters
  for (const [a, b] of LETTER_COMBOS) {
    const subset = containsBoth(pool, a, b);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-both-${a.toLowerCase()}-${b.toLowerCase()}`,
          categoryId,
          'hard',
          `Name a ${nounSingle} containing both "${a}" and "${b}"`,
          `${easyHint} Both ${a} and ${b} must appear somewhere in its name (in any order).`,
          kind,
          subset,
          `its name must contain both ${a} and ${b}`,
          source
        )
      );
    }
  }

  // Contains a common 2-letter sequence (bigram)
  for (const pair of BIGRAMS) {
    const subset = containsPair(pool, pair);
    if (subset.length >= 2) {
      pushUnique(
        makeQ(
          `${idPrefix}-pair-${pair.toLowerCase()}`,
          categoryId,
          'difficult',
          `Name a ${nounSingle} containing the letters "${pair}" together`,
          `${easyHint} Look for "${pair}" appearing side by side inside its name.`,
          kind,
          subset,
          `its name must contain "${pair}"`,
          source
        )
      );
    }
  }

  // Even / odd letter count (clean final fallback for very small pools)
  const evenLen = pool.filter((e) => cleanLetters(e.canonical).length % 2 === 0);
  if (evenLen.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-len-even`,
        categoryId,
        'hard',
        `Name a ${nounSingle} with an even number of letters`,
        `${easyHint} Count only letters (ignore spaces) — 4, 6, 8, 10, etc.`,
        kind,
        evenLen,
        'it must have an even number of letters',
        source
      )
    );
  }
  const oddLen = pool.filter((e) => cleanLetters(e.canonical).length % 2 === 1);
  if (oddLen.length >= 2) {
    pushUnique(
      makeQ(
        `${idPrefix}-len-odd`,
        categoryId,
        'hard',
        `Name a ${nounSingle} with an odd number of letters`,
        `${easyHint} Count only letters (ignore spaces) — 3, 5, 7, 9, etc.`,
        kind,
        oddLen,
        'it must have an odd number of letters',
        source
      )
    );
  }
}

export function buildGeneratedQuestions(): QuestionRecord[] {
  const result: QuestionRecord[] = [];
  const seenIds = new Set<string>();

  for (const spec of SPECS) {
    const pool = ALL_ENTITY_POOLS[spec.kind];
    if (!pool || pool.length === 0) continue;

    const catQuestions: QuestionRecord[] = [];
    const seenPrompts = new Set<string>();

    const pushUnique = (q: QuestionRecord): boolean => {
      if (catQuestions.length >= TARGET_QUESTIONS_PER_CATEGORY) return false;
      const promptKey = q.prompt.trim().toLowerCase();
      if (seenIds.has(q.id) || seenPrompts.has(promptKey) || q.answers.length < 2) {
        return false;
      }
      seenIds.add(q.id);
      seenPrompts.add(promptKey);
      catQuestions.push(q);
      return true;
    };

    // 1. Broad base question for the category
    pushUnique(
      makeQ(
        `${spec.categoryId}-any`,
        spec.categoryId,
        'easy',
        `Name one of the ${spec.nounPlural}`,
        spec.easyHint,
        spec.kind,
        pool,
        undefined,
        spec.source
      )
    );

    // 2. Category-specific curated questions
    if (spec.extras) {
      for (const extra of spec.extras) {
        const filtered = extra.filter(pool);
        pushUnique(
          makeQ(
            extra.id,
            spec.categoryId,
            extra.diff,
            extra.prompt,
            extra.hint,
            spec.kind,
            filtered,
            extra.constraintHint,
            spec.source
          )
        );
      }
    }

    // 3. Rich verified constraint questions on primary pool
    appendVariantsForPool(
      spec.categoryId,
      spec.categoryId,
      spec.kind,
      spec.nounSingle,
      spec.easyHint,
      spec.source,
      pool,
      pushUnique
    );

    // 4. Secondary related pool (only if category still needs questions to hit exactly 100)
    if (catQuestions.length < TARGET_QUESTIONS_PER_CATEGORY && spec.secondary) {
      const secPool = ALL_ENTITY_POOLS[spec.secondary.kind];
      if (secPool && secPool.length >= 2) {
        pushUnique(
          makeQ(
            `${spec.categoryId}-sec-any`,
            spec.categoryId,
            'easy',
            `Name one of the ${spec.secondary.nounPlural}`,
            spec.secondary.easyHint,
            spec.secondary.kind,
            secPool,
            undefined,
            spec.source
          )
        );
        appendVariantsForPool(
          spec.categoryId,
          `${spec.categoryId}-sec`,
          spec.secondary.kind,
          spec.secondary.nounSingle,
          spec.secondary.easyHint,
          spec.source,
          secPool,
          pushUnique
        );
      }
    }

    result.push(...catQuestions);
  }

  // Append the dedicated General category (exactly 200 unique general-knowledge questions)
  const existingPrompts = new Set(result.map((q) => q.prompt.trim().toLowerCase()));
  const generalQuestions = buildGeneralQuestions(existingPrompts);
  result.push(...generalQuestions);

  return result;
}
