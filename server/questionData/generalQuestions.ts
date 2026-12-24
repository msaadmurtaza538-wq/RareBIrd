import type { Difficulty } from '../../src/types/game';
import type { QuestionRecord } from '../../src/logic/matching';
import {
  ALL_ENTITY_POOLS,
  toAccepted,
  type EntityKind,
  type TaggedEntity,
} from './entityCatalog';

export const TARGET_GENERAL_QUESTIONS = 200;

function makeGQ(
  id: string,
  difficulty: Difficulty,
  prompt: string,
  hint: string,
  answerKind: EntityKind,
  entities: TaggedEntity[],
  constraintHint?: string,
  source = 'Verified General Knowledge Catalog'
): QuestionRecord {
  return {
    id: `general-${id}`,
    categoryId: 'general',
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

function hasTag(kind: EntityKind, tag: string): TaggedEntity[] {
  return (ALL_ENTITY_POOLS[kind] ?? []).filter((e) => e.tags?.includes(tag));
}

function cleanLetters(name: string): string {
  return name.toLowerCase().replace(/[^a-z]/g, '');
}

function hasDoubleLetter(name: string): boolean {
  const s = cleanLetters(name);
  for (let i = 1; i < s.length; i++) {
    if (s[i] === s[i - 1]) return true;
  }
  return false;
}

interface GeneralPromptDef {
  id: string;
  diff: Difficulty;
  kind: EntityKind;
  prompt: string;
  hint: string;
  tag?: string;
  constraintHint?: string;
}

const BROAD_PROMPTS: GeneralPromptDef[] = [
  { id: 'any-country', diff: 'easy', kind: 'country', prompt: 'Name any country in the world', hint: 'Any recognized sovereign nation on Earth.' },
  { id: 'any-city', diff: 'easy', kind: 'city', prompt: 'Name a major city or world capital', hint: 'Well-known cities from any continent.' },
  { id: 'any-element', diff: 'easy', kind: 'element', prompt: 'Name a chemical element on the periodic table', hint: 'Examples include gases, metals, and nonmetals.' },
  { id: 'any-planet', diff: 'easy', kind: 'planet', prompt: 'Name a planet or dwarf planet orbiting the Sun', hint: 'Think of the eight planets plus recognized dwarf planets.' },
  { id: 'any-moon', diff: 'hard', kind: 'moon', prompt: 'Name a natural moon orbiting a planet', hint: 'Think of moons around Earth, Mars, Jupiter, or Saturn.' },
  { id: 'any-animal', diff: 'easy', kind: 'animal', prompt: 'Name a wild or domestic mammal', hint: 'Warm-blooded animals with fur or hair.' },
  { id: 'any-bird', diff: 'easy', kind: 'bird', prompt: 'Name any species of bird', hint: 'Flying or flightless feathered creatures.' },
  { id: 'any-marine', diff: 'easy', kind: 'marine', prompt: 'Name a creature that lives in the ocean', hint: 'Fish, whales, sharks, octopuses, and more.' },
  { id: 'any-insect', diff: 'easy', kind: 'insect', prompt: 'Name a common insect or bug', hint: 'Six-legged creatures from bees to beetles.' },
  { id: 'any-dinosaur', diff: 'hard', kind: 'dinosaur', prompt: 'Name a prehistoric dinosaur', hint: 'Ancient reptiles from the Jurassic or Cretaceous period.' },
  { id: 'any-plant', diff: 'easy', kind: 'plant', prompt: 'Name a tree, flower, or garden plant', hint: 'Any familiar plant species.' },
  { id: 'any-body-part', diff: 'easy', kind: 'body_part', prompt: 'Name a bone, organ, or muscle in the human body', hint: 'Common or anatomical names both count.' },
  { id: 'any-fruit', diff: 'easy', kind: 'fruit', prompt: 'Name any edible fruit', hint: 'Sweet orchard fruits, berries, citrus, or tropical picks.' },
  { id: 'any-vegetable', diff: 'easy', kind: 'vegetable', prompt: 'Name any common vegetable', hint: 'Roots, leafy greens, pods, or garden staples.' },
  { id: 'any-food', diff: 'easy', kind: 'food', prompt: 'Name a popular dish or cuisine staple', hint: 'Iconic foods from around the world.' },
  { id: 'any-drink', diff: 'easy', kind: 'drink', prompt: 'Name a popular beverage or drink', hint: 'Hot or cold drinks enjoyed worldwide.' },
  { id: 'any-spice', diff: 'hard', kind: 'spice', prompt: 'Name a cooking spice or herb', hint: 'Seasonings used to flavor sweet or savory dishes.' },
  { id: 'any-sport', diff: 'easy', kind: 'sport', prompt: 'Name a sport played around the world', hint: 'Individual or team sports from any season.' },
  { id: 'any-instrument', diff: 'easy', kind: 'instrument', prompt: 'Name a musical instrument', hint: 'Strings, wind, brass, keyboard, or percussion.' },
  { id: 'any-language', diff: 'easy', kind: 'language', prompt: 'Name a language spoken around the world', hint: 'Modern living languages from any region.' },
  { id: 'any-currency', diff: 'hard', kind: 'currency', prompt: 'Name a world currency', hint: 'Official money used in countries today.' },
  { id: 'any-river', diff: 'hard', kind: 'river', prompt: 'Name a famous river anywhere on Earth', hint: 'Major waterways flowing through continents.' },
  { id: 'any-mountain', diff: 'hard', kind: 'mountain', prompt: 'Name a well-known mountain or peak', hint: 'Famous peaks and volcanoes worldwide.' },
  { id: 'any-ocean-sea', diff: 'easy', kind: 'ocean_sea', prompt: 'Name an ocean or major sea', hint: 'Large saltwater bodies separating continents and lands.' },
  { id: 'any-landmark', diff: 'easy', kind: 'landmark', prompt: 'Name a world-famous landmark or monument', hint: 'Iconic structures and historical wonders.' },
  { id: 'any-car-brand', diff: 'easy', kind: 'car_brand', prompt: 'Name an automobile manufacturer or car brand', hint: 'Everyday, luxury, or electric car makers.' },
  { id: 'any-tech-brand', diff: 'easy', kind: 'tech_brand', prompt: 'Name a major global company or brand', hint: 'Well-known technology, retail, finance, or apparel brands.' },
  { id: 'any-prog-lang', diff: 'difficult', kind: 'programming_language', prompt: 'Name a computer programming language', hint: 'Languages used to write websites, apps, or software.' },
  { id: 'any-movie', diff: 'easy', kind: 'movie', prompt: 'Name a famous feature film or movie', hint: 'Classic hits, sci-fi epics, animations, or award winners.' },
  { id: 'any-tv-show', diff: 'easy', kind: 'tv_show', prompt: 'Name a popular television series or show', hint: 'Well-known comedies, dramas, or sci-fi series.' },
  { id: 'any-book', diff: 'hard', kind: 'book', prompt: 'Name a famous novel or classic book', hint: 'Literary classics, fantasy sagas, or sci-fi books.' },
  { id: 'any-author', diff: 'hard', kind: 'author', prompt: 'Name a famous writer or author', hint: 'Novelists, poets, or playwrights known globally.' },
  { id: 'any-composer', diff: 'difficult', kind: 'composer', prompt: 'Name a classical music composer', hint: 'Baroque, Classical, or Romantic era composers.' },
  { id: 'any-music-genre', diff: 'easy', kind: 'music_genre', prompt: 'Name a style or genre of music', hint: 'Popular, traditional, or electronic music categories.' },
  { id: 'any-artist', diff: 'hard', kind: 'artist', prompt: 'Name a renowned visual artist or painter', hint: 'Painters, sculptors, or masters from art history.' },
  { id: 'any-board-game', diff: 'easy', kind: 'board_game', prompt: 'Name a popular tabletop, card, or board game', hint: 'Games played around a table with family or friends.' },
  { id: 'any-video-game', diff: 'easy', kind: 'video_game', prompt: 'Name an iconic video game franchise or title', hint: 'Classic arcade, console, or PC hits.' },
  { id: 'any-superhero', diff: 'easy', kind: 'superhero', prompt: 'Name a comic-book superhero', hint: 'Well-known heroes from Marvel or DC comics.' },
  { id: 'any-holiday', diff: 'easy', kind: 'holiday', prompt: 'Name a holiday or cultural festival', hint: 'Annual celebrations observed around the globe.' },
  { id: 'any-clothing', diff: 'easy', kind: 'clothing', prompt: 'Name an item of clothing or apparel', hint: 'Things people wear every day or for formal events.' },
  { id: 'any-fabric', diff: 'hard', kind: 'fabric', prompt: 'Name a textile, cloth, or fabric material', hint: 'Natural or synthetic materials used to make clothes.' },
  { id: 'any-gemstone', diff: 'hard', kind: 'gemstone', prompt: 'Name a precious or semi-precious gemstone', hint: 'Stones and crystals used in jewelry.' },
  { id: 'any-weather', diff: 'easy', kind: 'weather', prompt: 'Name a weather phenomenon or storm type', hint: 'Conditions in the sky, wind, rain, or storms.' },
  { id: 'any-empire', diff: 'hard', kind: 'empire', prompt: 'Name a historic empire or ancient civilization', hint: 'Major empires that shaped world history.' },
  { id: 'any-deity', diff: 'hard', kind: 'deity', prompt: 'Name a god or goddess from ancient mythology', hint: 'Figures from Greek, Norse, or Egyptian myths.' },
  { id: 'any-color', diff: 'easy', kind: 'color', prompt: 'Name a shade or color', hint: 'Basic or named colors on the spectrum.' },
  { id: 'any-profession', diff: 'easy', kind: 'profession', prompt: 'Name a common career or profession', hint: 'Jobs that require training, licensing, or skill.' },
  { id: 'any-shape', diff: 'easy', kind: 'shape', prompt: 'Name a flat or solid geometric shape', hint: '2D polygons, curves, or 3D solids.' },
  { id: 'any-unit', diff: 'hard', kind: 'unit', prompt: 'Name a scientific unit of measurement', hint: 'Units used for mass, length, time, force, or energy.' },
  { id: 'any-nba-team', diff: 'hard', kind: 'nba_team', prompt: 'Name an NBA basketball team', hint: 'Franchise names or cities with pro basketball teams.' },
  { id: 'any-soccer-club', diff: 'hard', kind: 'soccer_club', prompt: 'Name a famous European soccer club', hint: 'Top clubs from England, Spain, Italy, Germany, or France.' },
  { id: 'any-cricket-nation', diff: 'hard', kind: 'cricket_nation', prompt: 'Name a Test-playing cricket nation', hint: 'Countries that play international Test cricket.' },
  { id: 'any-chess-term', diff: 'difficult', kind: 'chess_term', prompt: 'Name a chess piece, rule, or opening', hint: 'Terms from the classic 64-square strategy game.' },
  { id: 'any-anime', diff: 'hard', kind: 'anime', prompt: 'Name a widely known anime series or film', hint: 'Famous Japanese animated shows or movies.' },
];

const THEMATIC_PROMPTS: GeneralPromptDef[] = [
  // Geography
  { id: 'geo-g7', diff: 'hard', kind: 'country', tag: 'g7', prompt: 'Name a member country of the G7 group', hint: 'Seven major advanced economies.', constraintHint: 'it must be a G7 country' },
  { id: 'geo-nordic', diff: 'hard', kind: 'country', tag: 'nordic', prompt: 'Name a Nordic country in northern Europe', hint: 'Five northern European nations with close ties.', constraintHint: 'it must be a Nordic country' },
  { id: 'geo-landlocked', diff: 'difficult', kind: 'country', tag: 'landlocked', prompt: 'Name a landlocked country with no ocean coastline', hint: 'Completely surrounded by other countries on land.', constraintHint: 'it must be landlocked' },
  { id: 'geo-island', diff: 'easy', kind: 'country', tag: 'island', prompt: 'Name an island nation surrounded by water', hint: 'A country whose territory sits on one or more islands.', constraintHint: 'it must be an island nation' },
  { id: 'geo-med', diff: 'hard', kind: 'country', tag: 'med', prompt: 'Name a country bordering the Mediterranean Sea', hint: 'Located in southern Europe, North Africa, or the Levant.', constraintHint: 'it must border the Mediterranean Sea' },
  { id: 'geo-eu', diff: 'easy', kind: 'country', tag: 'eu', prompt: 'Name a European country', hint: 'Any country located in Europe.', constraintHint: 'it must be in Europe' },
  { id: 'geo-as', diff: 'easy', kind: 'country', tag: 'as', prompt: 'Name a country located in Asia', hint: 'From the Middle East across to East and Southeast Asia.', constraintHint: 'it must be in Asia' },
  { id: 'geo-af', diff: 'easy', kind: 'country', tag: 'af', prompt: 'Name a country located in Africa', hint: 'Any nation on the African continent.', constraintHint: 'it must be in Africa' },
  { id: 'geo-sa', diff: 'easy', kind: 'country', tag: 'sa', prompt: 'Name a country in South America', hint: 'Nations south of Panama on the South American continent.', constraintHint: 'it must be in South America' },
  { id: 'geo-na', diff: 'easy', kind: 'country', tag: 'na', prompt: 'Name a country in North America', hint: 'Includes Canada, US, Mexico, Central America, and Caribbean.', constraintHint: 'it must be in North America' },
  { id: 'geo-oc', diff: 'hard', kind: 'country', tag: 'oc', prompt: 'Name a country in Oceania', hint: 'Pacific nations including Australia and its island neighbors.', constraintHint: 'it must be in Oceania' },
  { id: 'geo-en', diff: 'easy', kind: 'country', tag: 'en', prompt: 'Name a country where English is an official language', hint: 'Commonwealth and English-speaking nations worldwide.', constraintHint: 'English must be an official language there' },
  { id: 'geo-es', diff: 'easy', kind: 'country', tag: 'es', prompt: 'Name a Spanish-speaking country', hint: 'Spain and most countries in Latin America.', constraintHint: 'Spanish must be widely spoken or official there' },
  { id: 'geo-ar', diff: 'hard', kind: 'country', tag: 'ar', prompt: 'Name an Arabic-speaking country', hint: 'Nations across North Africa and the Middle East.', constraintHint: 'Arabic must be official there' },
  { id: 'geo-pt', diff: 'difficult', kind: 'country', tag: 'pt', prompt: 'Name a country where Portuguese is official', hint: 'Think of Iberia, South America, and Lusophone Africa.', constraintHint: 'Portuguese must be official there' },

  // Cities
  { id: 'city-capital', diff: 'easy', kind: 'city', tag: 'capital', prompt: 'Name a national capital city', hint: 'The seat of government of a country.', constraintHint: 'it must be a capital city' },
  { id: 'city-eu', diff: 'easy', kind: 'city', tag: 'eu', prompt: 'Name a well-known city in Europe', hint: 'Major capitals or cultural hubs in Europe.', constraintHint: 'it must be in Europe' },
  { id: 'city-as', diff: 'easy', kind: 'city', tag: 'as', prompt: 'Name a well-known city in Asia', hint: 'Major urban centers across Asia.', constraintHint: 'it must be in Asia' },
  { id: 'city-af', diff: 'hard', kind: 'city', tag: 'af', prompt: 'Name a major city in Africa', hint: 'Capitals or largest cities on the African continent.', constraintHint: 'it must be in Africa' },
  { id: 'city-na', diff: 'easy', kind: 'city', tag: 'na', prompt: 'Name a major city in North America', hint: 'Cities in the US, Canada, Mexico, or Cuba.', constraintHint: 'it must be in North America' },
  { id: 'city-sa', diff: 'hard', kind: 'city', tag: 'sa', prompt: 'Name a major city in South America', hint: 'Large cities south of the Panama Canal.', constraintHint: 'it must be in South America' },
  { id: 'city-oc', diff: 'hard', kind: 'city', tag: 'oc', prompt: 'Name a major city in Australia or New Zealand', hint: 'Large cities across Oceania.', constraintHint: 'it must be in Oceania' },

  // Chemistry & Space
  { id: 'chem-gas', diff: 'easy', kind: 'element', tag: 'gas', prompt: 'Name a periodic element that is a gas at room temperature', hint: 'Air components and noble gases count.', constraintHint: 'it must be a gas at room temperature' },
  { id: 'chem-metal', diff: 'easy', kind: 'element', tag: 'metal', prompt: 'Name a metallic element from the periodic table', hint: 'Shiny, conductive elements like copper or gold.', constraintHint: 'it must be a metal' },
  { id: 'chem-noble', diff: 'difficult', kind: 'element', tag: 'noble', prompt: 'Name a Group 18 noble gas element', hint: 'Unreactive colorless gases such as helium.', constraintHint: 'it must be a noble gas' },
  { id: 'chem-nonmetal', diff: 'hard', kind: 'element', tag: 'nonmetal', prompt: 'Name a nonmetal periodic element', hint: 'Elements found on the upper right side of the table.', constraintHint: 'it must be a nonmetal' },
  { id: 'chem-halogen', diff: 'difficult', kind: 'element', tag: 'halogen', prompt: 'Name a halogen element', hint: 'Group 17 reactive salt-forming elements.', constraintHint: 'it must be a halogen' },
  { id: 'chem-radioactive', diff: 'difficult', kind: 'element', tag: 'radioactive', prompt: 'Name a radioactive element', hint: 'Unstable heavy elements that decay over time.', constraintHint: 'it must be radioactive' },
  { id: 'space-rocky', diff: 'easy', kind: 'planet', tag: 'rocky', prompt: 'Name one of the four rocky inner planets', hint: 'Small solid planets closest to the Sun.', constraintHint: 'it must be a rocky planet' },
  { id: 'space-ringed', diff: 'hard', kind: 'planet', tag: 'ringed', prompt: 'Name a giant planet with rings', hint: 'The outer giant planets in our solar system.', constraintHint: 'it must be a ringed planet' },
  { id: 'space-dwarf', diff: 'difficult', kind: 'planet', tag: 'dwarf', prompt: 'Name a recognized dwarf planet', hint: 'Small icy worlds such as Pluto or Ceres.', constraintHint: 'it must be a dwarf planet' },
  { id: 'space-jupiter-moon', diff: 'difficult', kind: 'moon', tag: 'jupiter', prompt: 'Name one of Jupiter’s major moons', hint: 'Known as the four Galilean moons.', constraintHint: 'it must orbit Jupiter' },
  { id: 'space-saturn-moon', diff: 'difficult', kind: 'moon', tag: 'saturn', prompt: 'Name a moon orbiting Saturn', hint: 'Saturn has Titan and several icy companions.', constraintHint: 'it must orbit Saturn' },

  // Animals, Birds, Marine, Dinosaurs
  { id: 'ani-cat', diff: 'easy', kind: 'animal', tag: 'cat', prompt: 'Name a species of wild cat', hint: 'Big cats and small wild felines.', constraintHint: 'it must be a wild cat' },
  { id: 'ani-af', diff: 'easy', kind: 'animal', tag: 'af', prompt: 'Name a mammal native to Africa', hint: 'Savanna, jungle, or desert mammals of Africa.', constraintHint: 'it must be native to Africa' },
  { id: 'ani-as', diff: 'hard', kind: 'animal', tag: 'as', prompt: 'Name a mammal native to Asia', hint: 'Animals living in Asian forests, mountains, or plains.', constraintHint: 'it must be native to Asia' },
  { id: 'ani-au', diff: 'hard', kind: 'animal', tag: 'au', prompt: 'Name a mammal native to Australia', hint: 'Think of unique Australian marsupials and mammals.', constraintHint: 'it must be native to Australia' },
  { id: 'ani-sa', diff: 'hard', kind: 'animal', tag: 'sa', prompt: 'Name a mammal native to South America', hint: 'Wildlife from the Andes or Amazon rainforest.', constraintHint: 'it must be native to South America' },
  { id: 'ani-na', diff: 'hard', kind: 'animal', tag: 'na', prompt: 'Name a mammal native to North America', hint: 'Wild mammals found in Canada, the US, or Mexico.', constraintHint: 'it must be native to North America' },
  { id: 'ani-arctic', diff: 'difficult', kind: 'animal', tag: 'arctic', prompt: 'Name a mammal adapted to Arctic cold', hint: 'Lives in snowy, icy polar habitats.', constraintHint: 'it must live in the Arctic' },
  { id: 'ani-herb', diff: 'easy', kind: 'animal', tag: 'herb', prompt: 'Name a plant-eating mammal', hint: 'Mammals that mainly graze on plants or leaves.', constraintHint: 'it must be an herbivore' },
  { id: 'ani-marsupial', diff: 'difficult', kind: 'animal', tag: 'marsupial', prompt: 'Name a pouched marsupial mammal', hint: 'Mammals that carry young in a pouch.', constraintHint: 'it must be a marsupial' },
  { id: 'ani-primate', diff: 'hard', kind: 'animal', tag: 'primate', prompt: 'Name a primate species', hint: 'Apes, monkeys, or lemurs.', constraintHint: 'it must be a primate' },
  { id: 'ani-pet', diff: 'easy', kind: 'animal', tag: 'pet', prompt: 'Name a common household mammal pet', hint: 'Furry animals often kept at home.', constraintHint: 'it must be a common pet' },
  { id: 'bird-raptor', diff: 'hard', kind: 'bird', tag: 'raptor', prompt: 'Name a bird of prey with sharp talons', hint: 'Hunting birds like eagles, hawks, or owls.', constraintHint: 'it must be a bird of prey' },
  { id: 'bird-flightless', diff: 'hard', kind: 'bird', tag: 'flightless', prompt: 'Name a bird species that cannot fly', hint: 'Runs or swims instead of flying.', constraintHint: 'it must be flightless' },
  { id: 'bird-water', diff: 'easy', kind: 'bird', tag: 'water', prompt: 'Name a seabird or waterbird', hint: 'Birds found swimming or wading near water.', constraintHint: 'it must be a waterbird' },
  { id: 'bird-tropical', diff: 'hard', kind: 'bird', tag: 'tropical', prompt: 'Name a colorful tropical bird', hint: 'Often lives in warm rainforests.', constraintHint: 'it must be a tropical bird' },
  { id: 'sea-fish', diff: 'easy', kind: 'marine', tag: 'fish', prompt: 'Name a species of ocean fish', hint: 'Fish only — whales and dolphins are mammals.', constraintHint: 'it must be a fish' },
  { id: 'sea-mammal', diff: 'hard', kind: 'marine', tag: 'mammal', prompt: 'Name an ocean-dwelling mammal', hint: 'Warm-blooded sea creatures that breathe air.', constraintHint: 'it must be a marine mammal' },
  { id: 'sea-deep', diff: 'difficult', kind: 'marine', tag: 'deep', prompt: 'Name a deep-sea creature', hint: 'Lives in very deep, dark ocean waters.', constraintHint: 'it must be a deep-sea creature' },
  { id: 'dino-carn', diff: 'hard', kind: 'dinosaur', tag: 'carnivore', prompt: 'Name a meat-eating dinosaur', hint: 'Predators that hunted other dinosaurs.', constraintHint: 'it must be a carnivore dinosaur' },
  { id: 'dino-herb', diff: 'hard', kind: 'dinosaur', tag: 'herbivore', prompt: 'Name a plant-eating dinosaur', hint: 'Armored, horned, or long-necked grazers.', constraintHint: 'it must be an herbivore dinosaur' },

  // Plants & Human Body
  { id: 'plant-tree', diff: 'easy', kind: 'plant', tag: 'tree', prompt: 'Name a type of tree', hint: 'Woody plants with a tall trunk.', constraintHint: 'it must be a tree' },
  { id: 'plant-flower', diff: 'easy', kind: 'plant', tag: 'flower', prompt: 'Name a common garden or wild flower', hint: 'Blooming plants often used in bouquets.', constraintHint: 'it must be a flower' },
  { id: 'body-organ', diff: 'easy', kind: 'body_part', tag: 'organ', prompt: 'Name an internal organ of the human body', hint: 'Vital organs inside your chest or abdomen.', constraintHint: 'it must be an organ' },
  { id: 'body-bone', diff: 'hard', kind: 'body_part', tag: 'bone', prompt: 'Name a bone in the human skeleton', hint: 'Scientific or everyday bone names work.', constraintHint: 'it must be a bone' },
  { id: 'body-muscle', diff: 'difficult', kind: 'body_part', tag: 'muscle', prompt: 'Name a muscle in the human body', hint: 'Major arm, leg, chest, or core muscles.', constraintHint: 'it must be a muscle' },

  // Food & Drink
  { id: 'fruit-red', diff: 'easy', kind: 'fruit', tag: 'red', prompt: 'Name a fruit that is commonly red', hint: 'Red orchard fruits, berries, or melons.', constraintHint: 'it must be a red fruit' },
  { id: 'fruit-yellow', diff: 'easy', kind: 'fruit', tag: 'yellow', prompt: 'Name a yellow-colored fruit', hint: 'Tropical or citrus fruits with yellow skin.', constraintHint: 'it must be a yellow fruit' },
  { id: 'fruit-tropical', diff: 'easy', kind: 'fruit', tag: 'tropical', prompt: 'Name a tropical fruit grown in warm climates', hint: 'Exotic or warm-weather fruits.', constraintHint: 'it must be a tropical fruit' },
  { id: 'fruit-citrus', diff: 'easy', kind: 'fruit', tag: 'citrus', prompt: 'Name a tangy citrus fruit', hint: 'Juicy fruits rich in vitamin C.', constraintHint: 'it must be a citrus fruit' },
  { id: 'fruit-green', diff: 'easy', kind: 'fruit', tag: 'green', prompt: 'Name a green fruit', hint: 'Green skin or green flesh.', constraintHint: 'it must be a green fruit' },
  { id: 'fruit-berry', diff: 'hard', kind: 'fruit', tag: 'berry', prompt: 'Name a small berry fruit', hint: 'Common berries eaten fresh or in desserts.', constraintHint: 'it must be a berry' },
  { id: 'fruit-stone', diff: 'difficult', kind: 'fruit', tag: 'stone', prompt: 'Name a stone fruit with a large hard pit', hint: 'Soft flesh surrounding a single hard pit.', constraintHint: 'it must be a stone fruit' },
  { id: 'veg-root', diff: 'easy', kind: 'vegetable', tag: 'root', prompt: 'Name a root vegetable grown underground', hint: 'Edible roots or tubers.', constraintHint: 'it must be a root vegetable' },
  { id: 'veg-green', diff: 'easy', kind: 'vegetable', tag: 'green', prompt: 'Name a green vegetable', hint: 'Fresh green produce from the garden.', constraintHint: 'it must be a green vegetable' },
  { id: 'veg-leaf', diff: 'hard', kind: 'vegetable', tag: 'leaf', prompt: 'Name a leafy green vegetable', hint: 'Vegetables eaten mainly for their leaves.', constraintHint: 'it must be a leafy vegetable' },
  { id: 'food-italian', diff: 'easy', kind: 'food', tag: 'italian', prompt: 'Name a classic Italian dish', hint: 'Pasta, pizza, and Italian comfort foods.', constraintHint: 'it must be Italian cuisine' },
  { id: 'food-dessert', diff: 'easy', kind: 'food', tag: 'dessert', prompt: 'Name a sweet dessert', hint: 'Treats served after a meal.', constraintHint: 'it must be a dessert' },
  { id: 'food-japanese', diff: 'hard', kind: 'food', tag: 'japanese', prompt: 'Name a traditional Japanese dish', hint: 'Popular foods from Japan.', constraintHint: 'it must be Japanese cuisine' },
  { id: 'food-south-asian', diff: 'hard', kind: 'food', tag: 'south_asian', prompt: 'Name a South Asian dish or food', hint: 'Popular dishes from India, Pakistan, and neighbors.', constraintHint: 'it must be South Asian cuisine' },
  { id: 'food-bread', diff: 'easy', kind: 'food', tag: 'bread', prompt: 'Name a type of bread or flatbread', hint: 'Baked loaves, rolls, or flatbreads worldwide.', constraintHint: 'it must be a type of bread' },
  { id: 'food-mexican', diff: 'easy', kind: 'food', tag: 'mexican', prompt: 'Name a popular Mexican dish', hint: 'Classic Tex-Mex and traditional Mexican favorites.', constraintHint: 'it must be Mexican cuisine' },
  { id: 'food-french', diff: 'hard', kind: 'food', tag: 'french', prompt: 'Name a classic French food or pastry', hint: 'Iconic foods from France.', constraintHint: 'it must be French cuisine' },
  { id: 'food-middle-east', diff: 'hard', kind: 'food', tag: 'middle_east', prompt: 'Name a Middle Eastern food or dish', hint: 'Dishes popular across the Levant and Middle East.', constraintHint: 'it must be Middle Eastern cuisine' },
  { id: 'food-breakfast', diff: 'easy', kind: 'food', tag: 'breakfast', prompt: 'Name a popular breakfast food', hint: 'Common foods eaten in the morning.', constraintHint: 'it must be a breakfast food' },
  { id: 'drink-hot', diff: 'easy', kind: 'drink', tag: 'hot', prompt: 'Name a beverage normally served hot', hint: 'Warm comforting drinks.', constraintHint: 'it must be a hot drink' },
  { id: 'drink-tea', diff: 'hard', kind: 'drink', tag: 'tea', prompt: 'Name a variety or style of tea', hint: 'Classic caffeinated or herbal teas.', constraintHint: 'it must be a tea' },
  { id: 'drink-cold', diff: 'easy', kind: 'drink', tag: 'cold', prompt: 'Name a refreshing cold beverage', hint: 'Drinks typically enjoyed chilled.', constraintHint: 'it must be a cold drink' },

  // Sports & Games
  { id: 'sport-ball', diff: 'easy', kind: 'sport', tag: 'ball', prompt: 'Name a sport played with a ball', hint: 'Uses a ball of any shape or size.', constraintHint: 'it must be played with a ball' },
  { id: 'sport-team', diff: 'easy', kind: 'sport', tag: 'team', prompt: 'Name a competitive team sport', hint: 'Two squads compete against each other.', constraintHint: 'it must be a team sport' },
  { id: 'sport-summer', diff: 'easy', kind: 'sport', tag: 'summer', prompt: 'Name a Summer Olympic sport', hint: 'Events featured in the Summer Games.', constraintHint: 'it must be a Summer Olympic sport' },
  { id: 'sport-racket', diff: 'easy', kind: 'sport', tag: 'racket', prompt: 'Name a sport played with a racket or paddle', hint: 'Hit a ball or shuttlecock over a net.', constraintHint: 'it must use a racket or paddle' },
  { id: 'sport-winter', diff: 'hard', kind: 'sport', tag: 'winter', prompt: 'Name a Winter Olympic sport', hint: 'Played on snow or ice.', constraintHint: 'it must be a Winter Olympic sport' },
  { id: 'sport-water', diff: 'easy', kind: 'sport', tag: 'water', prompt: 'Name a water-based sport', hint: 'Takes place in a pool, river, or ocean.', constraintHint: 'it must be a water sport' },
  { id: 'sport-combat', diff: 'hard', kind: 'sport', tag: 'combat', prompt: 'Name a combat or martial-arts sport', hint: 'One-on-one fighting or grappling sports.', constraintHint: 'it must be a combat sport' },
  { id: 'soccer-ucl', diff: 'hard', kind: 'soccer_club', tag: 'ucl', prompt: 'Name a soccer club that has won the Champions League', hint: 'Historic European champions.', constraintHint: 'it must have won the Champions League' },
  { id: 'soccer-epl', diff: 'hard', kind: 'soccer_club', tag: 'epl', prompt: 'Name a famous English Premier League club', hint: 'Top football clubs based in England.', constraintHint: 'it must be an English club' },
  { id: 'cricket-wc', diff: 'hard', kind: 'cricket_nation', tag: 'wc', prompt: 'Name a country that has won the Cricket World Cup', hint: 'Winners of the 50-over men’s World Cup.', constraintHint: 'it must have won the Cricket World Cup' },
  { id: 'chess-piece', diff: 'easy', kind: 'chess_term', tag: 'piece', prompt: 'Name one of the six chess pieces', hint: 'The playing pieces on a chessboard.', constraintHint: 'it must be a chess piece' },
  { id: 'chess-term', diff: 'hard', kind: 'chess_term', tag: 'term', prompt: 'Name a chess rule, tactic, or game state', hint: 'Words like checkmate or castling.', constraintHint: 'it must be a chess rule or tactic' },
  { id: 'chess-opening', diff: 'difficult', kind: 'chess_term', tag: 'opening', prompt: 'Name a classic chess opening', hint: 'Famous first-move sequences.', constraintHint: 'it must be a chess opening' },

  // Music & Instruments
  { id: 'inst-string', diff: 'easy', kind: 'instrument', tag: 'string', prompt: 'Name a stringed musical instrument', hint: 'Played by plucking, strumming, or bowing strings.', constraintHint: 'it must be a string instrument' },
  { id: 'inst-keyboard', diff: 'easy', kind: 'instrument', tag: 'keyboard', prompt: 'Name a keyboard musical instrument', hint: 'Played using rows of keys.', constraintHint: 'it must be a keyboard instrument' },
  { id: 'inst-percussion', diff: 'easy', kind: 'instrument', tag: 'percussion', prompt: 'Name a percussion instrument', hint: 'Struck, shaken, or scraped to keep rhythm.', constraintHint: 'it must be a percussion instrument' },
  { id: 'inst-wind', diff: 'hard', kind: 'instrument', tag: 'wind', prompt: 'Name a woodwind or wind instrument', hint: 'Sound is produced by blowing air.', constraintHint: 'it must be a wind instrument' },
  { id: 'inst-brass', diff: 'hard', kind: 'instrument', tag: 'brass', prompt: 'Name a brass band instrument', hint: 'Metallic horns played by buzzing the lips.', constraintHint: 'it must be a brass instrument' },
  { id: 'lang-latin', diff: 'easy', kind: 'language', tag: 'latin', prompt: 'Name a language written in the Latin alphabet', hint: 'Uses A–Z letters (possibly with accents).', constraintHint: 'it must use the Latin alphabet' },

  // Rivers, Mountains, Landmarks
  { id: 'river-af', diff: 'hard', kind: 'river', tag: 'af', prompt: 'Name a major river flowing in Africa', hint: 'Great African waterways.', constraintHint: 'it must be in Africa' },
  { id: 'river-sa', diff: 'hard', kind: 'river', tag: 'sa', prompt: 'Name a major river in South America', hint: 'Waterways draining the rainforest and pampas.', constraintHint: 'it must be in South America' },
  { id: 'river-as', diff: 'hard', kind: 'river', tag: 'as', prompt: 'Name a major river in Asia', hint: 'Historic rivers of China, India, or Southeast Asia.', constraintHint: 'it must be in Asia' },
  { id: 'river-na', diff: 'hard', kind: 'river', tag: 'na', prompt: 'Name a major river in North America', hint: 'Famous rivers across the US and Canada.', constraintHint: 'it must be in North America' },
  { id: 'river-eu', diff: 'hard', kind: 'river', tag: 'eu', prompt: 'Name a major river in Europe', hint: 'Waterways running through famous European cities.', constraintHint: 'it must be in Europe' },
  { id: 'mtn-as', diff: 'hard', kind: 'mountain', tag: 'as', prompt: 'Name a high mountain peak in Asia', hint: 'Includes Himalayan giants and Mount Fuji.', constraintHint: 'it must be in Asia' },
  { id: 'mtn-volcano', diff: 'hard', kind: 'mountain', tag: 'volcano', prompt: 'Name a famous volcano around the world', hint: 'Active, dormant, or historic volcanic peaks.', constraintHint: 'it must be a volcano' },
  { id: 'mtn-eu', diff: 'hard', kind: 'mountain', tag: 'eu', prompt: 'Name a well-known mountain in Europe', hint: 'Peaks in the Alps, Caucasus, or Italy.', constraintHint: 'it must be in Europe' },
  { id: 'mtn-na', diff: 'difficult', kind: 'mountain', tag: 'na', prompt: 'Name a well-known mountain in North America', hint: 'Peaks across Alaska, the Rockies, or Cascades.', constraintHint: 'it must be in North America' },
  { id: 'land-eu', diff: 'easy', kind: 'landmark', tag: 'eu', prompt: 'Name a famous landmark in Europe', hint: 'Iconic towers, ruins, palaces, or cathedrals.', constraintHint: 'it must be in Europe' },
  { id: 'land-na', diff: 'easy', kind: 'landmark', tag: 'na', prompt: 'Name a famous landmark in North America', hint: 'Statues, bridges, or monuments in the US/Canada.', constraintHint: 'it must be in North America' },
  { id: 'land-as', diff: 'easy', kind: 'landmark', tag: 'as', prompt: 'Name a famous landmark in Asia', hint: 'Temples, walls, towers, or tombs across Asia.', constraintHint: 'it must be in Asia' },
  { id: 'land-sa', diff: 'hard', kind: 'landmark', tag: 'sa', prompt: 'Name a famous landmark in South America', hint: 'Ancient citadels, statues, or natural wonders.', constraintHint: 'it must be in South America' },

  // Brands, Tech, Entertainment, Culture
  { id: 'car-jp', diff: 'easy', kind: 'car_brand', tag: 'jp', prompt: 'Name a Japanese car brand', hint: 'Automakers headquartered in Japan.', constraintHint: 'it must be a Japanese car brand' },
  { id: 'car-luxury', diff: 'easy', kind: 'car_brand', tag: 'luxury', prompt: 'Name a luxury or exotic car brand', hint: 'High-end prestige or supercar manufacturers.', constraintHint: 'it must be a luxury car brand' },
  { id: 'car-us', diff: 'easy', kind: 'car_brand', tag: 'us', prompt: 'Name an American car manufacturer', hint: 'Automakers founded in the United States.', constraintHint: 'it must be an American car brand' },
  { id: 'car-de', diff: 'easy', kind: 'car_brand', tag: 'de', prompt: 'Name a German car brand', hint: 'Automakers from Germany.', constraintHint: 'it must be a German car brand' },
  { id: 'car-it', diff: 'hard', kind: 'car_brand', tag: 'it', prompt: 'Name an Italian car brand', hint: 'Famous for sports cars and design.', constraintHint: 'it must be an Italian car brand' },
  { id: 'car-uk', diff: 'hard', kind: 'car_brand', tag: 'uk', prompt: 'Name a British car brand', hint: 'Automakers with roots in the United Kingdom.', constraintHint: 'it must be a British car brand' },
  { id: 'car-fr', diff: 'difficult', kind: 'car_brand', tag: 'fr', prompt: 'Name a French car brand', hint: 'Automakers originating in France.', constraintHint: 'it must be a French car brand' },
  { id: 'car-ev', diff: 'hard', kind: 'car_brand', tag: 'ev', prompt: 'Name an electric-focused car brand', hint: 'Known primarily for battery-electric vehicles.', constraintHint: 'it must be an EV-focused brand' },
  { id: 'brand-tech', diff: 'easy', kind: 'tech_brand', tag: 'tech', prompt: 'Name a major technology company', hint: 'Hardware, software, chip, or internet giants.', constraintHint: 'it must be a tech company' },
  { id: 'brand-apparel', diff: 'easy', kind: 'tech_brand', tag: 'apparel', prompt: 'Name a global sportswear or fashion brand', hint: 'Major clothing or sneaker companies.', constraintHint: 'it must be an apparel brand' },
  { id: 'brand-food', diff: 'easy', kind: 'tech_brand', tag: 'food', prompt: 'Name a famous global food or drink company', hint: 'Fast-food or packaged beverage giants.', constraintHint: 'it must be a food or drink brand' },
  { id: 'brand-finance', diff: 'hard', kind: 'tech_brand', tag: 'finance', prompt: 'Name a major global payment or finance brand', hint: 'Credit cards and banking giants.', constraintHint: 'it must be a finance brand' },
  { id: 'code-web', diff: 'easy', kind: 'programming_language', tag: 'web', prompt: 'Name a language used to build websites', hint: 'Web scripting, styling, or markup languages.', constraintHint: 'it must be used for web development' },
  { id: 'code-sys', diff: 'difficult', kind: 'programming_language', tag: 'systems', prompt: 'Name a systems programming language', hint: 'Fast, low-level compiled languages.', constraintHint: 'it must be a systems language' },
  { id: 'code-script', diff: 'hard', kind: 'programming_language', tag: 'scripting', prompt: 'Name a scripting programming language', hint: 'Often run via an interpreter for automation.', constraintHint: 'it must be a scripting language' },
  { id: 'code-mobile', diff: 'difficult', kind: 'programming_language', tag: 'mobile', prompt: 'Name a language commonly used for mobile apps', hint: 'iOS, Android, or cross-platform app languages.', constraintHint: 'it must be a mobile language' },
  { id: 'mov-oscar', diff: 'hard', kind: 'movie', tag: 'oscar', prompt: 'Name an Oscar-winning movie', hint: 'Famous Academy Award winners.', constraintHint: 'it must be an Oscar winner' },
  { id: 'mov-90s', diff: 'hard', kind: 'movie', tag: '90s', prompt: 'Name a hit movie released in the 1990s', hint: 'Blockbusters from 1990 through 1999.', constraintHint: 'it must be a 1990s movie' },
  { id: 'mov-scifi', diff: 'easy', kind: 'movie', tag: 'scifi', prompt: 'Name a science-fiction movie', hint: 'Space, future tech, or time-travel films.', constraintHint: 'it must be a sci-fi movie' },
  { id: 'mov-animated', diff: 'easy', kind: 'movie', tag: 'animated', prompt: 'Name a famous animated feature film', hint: 'Classic hand-drawn or CGI animated movies.', constraintHint: 'it must be an animated movie' },
  { id: 'tv-comedy', diff: 'easy', kind: 'tv_show', tag: 'comedy', prompt: 'Name a hit comedy TV show or sitcom', hint: 'Popular funny television series.', constraintHint: 'it must be a comedy show' },
  { id: 'tv-drama', diff: 'easy', kind: 'tv_show', tag: 'drama', prompt: 'Name a critically acclaimed TV drama', hint: 'Serial storytelling and dramatic hits.', constraintHint: 'it must be a TV drama' },
  { id: 'tv-scifi', diff: 'hard', kind: 'tv_show', tag: 'scifi', prompt: 'Name a science-fiction TV series', hint: 'Shows about space, mysteries, or future worlds.', constraintHint: 'it must be a sci-fi TV show' },
  { id: 'book-fantasy', diff: 'easy', kind: 'book', tag: 'fantasy', prompt: 'Name a famous fantasy novel or book series', hint: 'Magic, quests, and imaginary kingdoms.', constraintHint: 'it must be a fantasy book' },
  { id: 'book-scifi', diff: 'hard', kind: 'book', tag: 'scifi', prompt: 'Name a classic science-fiction book', hint: 'Dystopian futures, robots, or distant planets.', constraintHint: 'it must be a sci-fi book' },
  { id: 'book-classic', diff: 'hard', kind: 'book', tag: 'classic', prompt: 'Name a classic work of world literature', hint: 'Timeless novels studied around the globe.', constraintHint: 'it must be a classic novel' },
  { id: 'game-strategy', diff: 'hard', kind: 'board_game', tag: 'strategy', prompt: 'Name a strategy board game', hint: 'Games that reward planning and tactics.', constraintHint: 'it must be a strategy game' },
  { id: 'game-card', diff: 'easy', kind: 'board_game', tag: 'card', prompt: 'Name a popular card game', hint: 'Played with a standard or specialty deck.', constraintHint: 'it must be a card game' },
  { id: 'game-party', diff: 'easy', kind: 'board_game', tag: 'party', prompt: 'Name a fun group party game', hint: 'Great for large gatherings and laughs.', constraintHint: 'it must be a party game' },
  { id: 'hero-dc', diff: 'easy', kind: 'superhero', tag: 'dc', prompt: 'Name a DC Comics superhero', hint: 'Members of the Justice League and friends.', constraintHint: 'they must be a DC hero' },
  { id: 'hero-marvel', diff: 'easy', kind: 'superhero', tag: 'marvel', prompt: 'Name a Marvel Comics superhero', hint: 'Avengers, X-Men, and classic Marvel heroes.', constraintHint: 'they must be a Marvel hero' },
  { id: 'wx-cloud', diff: 'difficult', kind: 'weather', tag: 'cloud', prompt: 'Name a recognized type of cloud', hint: 'Meteorological cloud names often ending in -us.', constraintHint: 'it must be a cloud type' },
  { id: 'myth-greek', diff: 'hard', kind: 'deity', tag: 'greek', prompt: 'Name a god or goddess from Greek mythology', hint: 'Olympians and classical Greek deities.', constraintHint: 'they must be a Greek deity' },
  { id: 'myth-norse', diff: 'difficult', kind: 'deity', tag: 'norse', prompt: 'Name a deity from Norse mythology', hint: 'Gods from Asgard and Viking legends.', constraintHint: 'they must be a Norse deity' },
  { id: 'myth-egypt', diff: 'difficult', kind: 'deity', tag: 'egypt', prompt: 'Name a deity from ancient Egyptian mythology', hint: 'Sun, sky, and afterlife gods of Egypt.', constraintHint: 'they must be an Egyptian deity' },
  { id: 'shape-2d', diff: 'easy', kind: 'shape', tag: '2d', prompt: 'Name a flat 2D geometric shape', hint: 'Shapes drawn flat on paper.', constraintHint: 'it must be a 2D shape' },
  { id: 'shape-3d', diff: 'hard', kind: 'shape', tag: '3d', prompt: 'Name a solid 3D geometric shape', hint: 'Shapes that have length, width, and height.', constraintHint: 'it must be a 3D shape' },
];

const EXTRA_WORDPLAY_DEFS: {
  id: string;
  diff: Difficulty;
  kind: EntityKind;
  prompt: string;
  hint: string;
  constraintHint: string;
  filter: (pool: TaggedEntity[]) => TaggedEntity[];
}[] = [
  { id: 'wp-country-5', diff: 'easy', kind: 'country', prompt: 'Name a country with exactly 5 letters', hint: 'Count letters only (no spaces), like Spain or India.', constraintHint: 'it must have exactly 5 letters', filter: (p) => p.filter((e) => cleanLetters(e.canonical).length === 5) },
  { id: 'wp-country-a', diff: 'easy', kind: 'country', prompt: 'Name a country starting with the letter "A"', hint: 'Think of nations across Europe, Asia, Africa, or South America.', constraintHint: 'it must start with A', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('a')) },
  { id: 'wp-country-s', diff: 'easy', kind: 'country', prompt: 'Name a country starting with the letter "S"', hint: 'Several European, Asian, and African nations begin with S.', constraintHint: 'it must start with S', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('s')) },
  { id: 'wp-city-l', diff: 'easy', kind: 'city', prompt: 'Name a major city starting with "L"', hint: 'World capitals or big cities beginning with L.', constraintHint: 'it must start with L', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('l')) },
  { id: 'wp-city-m', diff: 'easy', kind: 'city', prompt: 'Name a major city starting with "M"', hint: 'Major cities across Europe, Asia, or the Americas.', constraintHint: 'it must start with M', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('m')) },
  { id: 'wp-animal-double', diff: 'hard', kind: 'animal', prompt: 'Name a mammal whose name has double letters', hint: 'Two identical letters side by side, like "oo" or "ll".', constraintHint: 'its name must contain double letters', filter: (p) => p.filter((e) => hasDoubleLetter(e.canonical)) },
  { id: 'wp-animal-c', diff: 'easy', kind: 'animal', prompt: 'Name a mammal starting with the letter "C"', hint: 'Wild cats, farm animals, or rodents.', constraintHint: 'it must start with C', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('c')) },
  { id: 'wp-fruit-p', diff: 'easy', kind: 'fruit', prompt: 'Name a fruit starting with the letter "P"', hint: 'Orchard fruits or tropical favorites starting with P.', constraintHint: 'it must start with P', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('p')) },
  { id: 'wp-food-p', diff: 'easy', kind: 'food', prompt: 'Name a popular dish starting with "P"', hint: 'Global comfort foods starting with P.', constraintHint: 'it must start with P', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('p')) },
  { id: 'wp-element-c', diff: 'hard', kind: 'element', prompt: 'Name a chemical element starting with "C"', hint: 'Think of gases, metals, or building blocks of life.', constraintHint: 'it must start with C', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('c')) },
  { id: 'wp-sport-b', diff: 'easy', kind: 'sport', prompt: 'Name a sport starting with the letter "B"', hint: 'Ball, racket, or combat sports starting with B.', constraintHint: 'it must start with B', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('b')) },
  { id: 'wp-instrument-t', diff: 'hard', kind: 'instrument', prompt: 'Name a musical instrument starting with "T"', hint: 'Brass, string, or percussion instruments.', constraintHint: 'it must start with T', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('t')) },
  { id: 'wp-car-f', diff: 'easy', kind: 'car_brand', prompt: 'Name a car brand starting with "F"', hint: 'Everyday or Italian sports car makers.', constraintHint: 'it must start with F', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('f')) },
  { id: 'wp-color-b', diff: 'easy', kind: 'color', prompt: 'Name a color starting with the letter "B"', hint: 'Common shades beginning with B.', constraintHint: 'it must start with B', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('b')) },
  { id: 'wp-river-n', diff: 'hard', kind: 'river', prompt: 'Name a river starting with "M" or "N"', hint: 'Great waterways across Africa, North America, or Asia.', constraintHint: 'it must start with M or N', filter: (p) => p.filter((e) => ['m', 'n'].includes(cleanLetters(e.canonical)[0] ?? '')) },
  { id: 'wp-language-s', diff: 'easy', kind: 'language', prompt: 'Name a world language starting with "S"', hint: 'Spoken across Europe, Africa, or Asia.', constraintHint: 'it must start with S', filter: (p) => p.filter((e) => cleanLetters(e.canonical).startsWith('s')) },
];

export function buildGeneralQuestions(existingPrompts: Set<string>): QuestionRecord[] {
  const result: QuestionRecord[] = [];
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();

  const pushUnique = (q: QuestionRecord, allowGlobalOverlap = false): boolean => {
    if (result.length >= TARGET_GENERAL_QUESTIONS) return false;
    const promptKey = q.prompt.trim().toLowerCase();
    if (seenIds.has(q.id) || seenPrompts.has(promptKey) || q.answers.length < 2) {
      return false;
    }
    if (!allowGlobalOverlap && existingPrompts.has(promptKey)) {
      return false;
    }
    seenIds.add(q.id);
    seenPrompts.add(promptKey);
    result.push(q);
    return true;
  };

  // 1. One broad general question across every single verified entity pool (54 pools)
  for (const def of BROAD_PROMPTS) {
    const pool = ALL_ENTITY_POOLS[def.kind];
    if (!pool || pool.length < 2) continue;
    pushUnique(makeGQ(def.id, def.diff, def.prompt, def.hint, def.kind, pool, def.constraintHint));
  }

  // 2. Curated thematic general-knowledge questions across all major topics
  for (const def of THEMATIC_PROMPTS) {
    if (!def.tag) continue;
    const filtered = hasTag(def.kind, def.tag);
    if (filtered.length < 2) continue;
    pushUnique(makeGQ(def.id, def.diff, def.prompt, def.hint, def.kind, filtered, def.constraintHint));
  }

  // 3. Hand-crafted general wordplay questions
  for (const def of EXTRA_WORDPLAY_DEFS) {
    const pool = ALL_ENTITY_POOLS[def.kind];
    if (!pool) continue;
    const filtered = def.filter(pool);
    if (filtered.length < 2) continue;
    pushUnique(makeGQ(def.id, def.diff, def.prompt, def.hint, def.kind, filtered, def.constraintHint));
  }

  // 4. Fill any remaining slots cleanly round-robin across diverse pools to hit EXACTLY 200
  const fillLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V', 'W'];
  const fillKinds: { kind: EntityKind; noun: string }[] = [
    { kind: 'country', noun: 'country' },
    { kind: 'city', noun: 'major city' },
    { kind: 'animal', noun: 'mammal' },
    { kind: 'bird', noun: 'bird' },
    { kind: 'fruit', noun: 'fruit' },
    { kind: 'vegetable', noun: 'vegetable' },
    { kind: 'food', noun: 'dish or food' },
    { kind: 'sport', noun: 'sport' },
    { kind: 'instrument', noun: 'musical instrument' },
    { kind: 'element', noun: 'chemical element' },
    { kind: 'language', noun: 'language' },
    { kind: 'car_brand', noun: 'car brand' },
    { kind: 'tech_brand', noun: 'global brand' },
    { kind: 'marine', noun: 'sea creature' },
    { kind: 'plant', noun: 'plant or tree' },
    { kind: 'body_part', noun: 'body part' },
    { kind: 'currency', noun: 'currency' },
    { kind: 'river', noun: 'river' },
    { kind: 'landmark', noun: 'landmark' },
    { kind: 'gemstone', noun: 'gemstone' },
  ];

  // 4a. Distinct "General trivia:" start-letter rounds across varied pools
  outer: for (const letter of fillLetters) {
    for (const item of fillKinds) {
      if (result.length >= TARGET_GENERAL_QUESTIONS) break outer;
      const pool = ALL_ENTITY_POOLS[item.kind];
      const subset = pool.filter((e) => cleanLetters(e.canonical).startsWith(letter.toLowerCase()));
      if (subset.length < 3) continue;
      pushUnique(
        makeGQ(
          `mix-${item.kind}-start-${letter.toLowerCase()}`,
          subset.length >= 8 ? 'easy' : 'hard',
          `General mix: name a ${item.noun} beginning with "${letter}"`,
          `Pick any ${item.noun} whose name starts with the letter ${letter}.`,
          item.kind,
          subset,
          `it must start with the letter ${letter}`
        ),
        true
      );
    }
  }

  // 4b. Fallback "General mix: ending with" if still under 200
  if (result.length < TARGET_GENERAL_QUESTIONS) {
    const endLetters = ['A', 'E', 'I', 'N', 'O', 'R', 'S', 'T', 'Y'];
    outer2: for (const letter of endLetters) {
      for (const item of fillKinds) {
        if (result.length >= TARGET_GENERAL_QUESTIONS) break outer2;
        const pool = ALL_ENTITY_POOLS[item.kind];
        const subset = pool.filter((e) => {
          const s = cleanLetters(e.canonical);
          return s.endsWith(letter.toLowerCase());
        });
        if (subset.length < 3) continue;
        pushUnique(
          makeGQ(
            `mix-${item.kind}-end-${letter.toLowerCase()}`,
            'hard',
            `General mix: name a ${item.noun} ending with "${letter}"`,
            `Pick any ${item.noun} whose name ends with the letter ${letter}.`,
            item.kind,
            subset,
            `it must end with the letter ${letter}`
          ),
          true
        );
      }
    }
  }

  return result;
}
