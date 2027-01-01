/**
 * Everything a plate can be made of. All of it is plant-based: the omnivore meals people
 * start from live in usuals.js and are only ever used as something to match.
 *
 * n      name on the row                       s, w  how it reads in a dish name, and after "with"
 * k      kitchen shelf (null = never listed)   buy   what to look for in the store
 * u, g   kitchen unit ('' when you count the food itself), and grams in one of it
 * pl     plural name, for things you count      from  shelf item(s) it is bought as, if not itself
 * q, t   amounts a person would measure, and the ordinary one
 * fdc    USDA FoodData Central id its nutrition comes from
 * fiber  a second id to borrow fiber from, where the first record leaves it blank
 * mix    [[fdc, grams], ...] per unit, for foods that are two things
 * a      allergens: soy, gluten, peanut, treenut, sesame. Flagged cautiously, because brands differ
 * alt    what to use instead when an allergen is being avoided
 * co2    commodity in emissions.js -> kg of it per kg served
 * m      minutes to get ready
 * leg    soy, pea or bean protein: carries the lysine that wheat gluten and grains are short of
 * check  a label warning worth reading out, usually hidden egg, milk or fish. How common those are comes
 *        from counting the U.S. labels in USDA's file of branded foods, October 2026
 * pan    needs its own turn in the pan       cold  goes on as it is     cut  prep, when listed cold
 * how    one line of cooking. {x} becomes "1 cup broccoli" or "2 medium potatoes", {d} the dry amount
 * also   what that line calls for besides the food itself, for the shopping list
 */

/**
 * What people mean together when they say they don't like something: [name, foods]. Any other food
 * stands for itself. Peas and carrots come in one bag, so ruling out either rules out the bag.
 */
export const KINDS = {
  tofu: ['Tofu', ['tofu-sf', 'tofu-xf', 'tofu-silken', 'tofu-baked']],
  meats: ['Plant-based meats', ['chickn', 'ground', 'patty', 'sausage']],
  beans: ['Beans', ['black-beans', 'pinto-beans', 'kidney-beans', 'white-beans', 'bean-patty']],
  peas: ['Green peas', ['peas', 'peas-carrots']],
  carrots: ['Carrots', ['carrots', 'peas-carrots']],
  pancakes: ['Oat pancakes', ['oat-pancakes', 'oat-pancakes-pea']],
  // Single foods that go by a plainer name than the one on the shopping list.
  lentils: ['Lentils', ['lentils']], tvp: ['Soy crumbles', ['tvp']], oats: ['Oats', ['oats']], pita: ['Pita', ['pita']], 'tortilla-flour': ['Flour tortillas', ['tortilla-flour']],
  tomatoes: ['Tomatoes', ['tomatoes']], lettuce: ['Lettuce', ['lettuce']], cabbage: ['Cabbage', ['cabbage']],
  teriyaki: ['Teriyaki sauce', ['teriyaki']], 'coconut-milk': ['Coconut milk', ['coconut-milk']], 'crushed-tomatoes': ['Canned tomatoes', ['crushed-tomatoes']],
};

const CUP = { u: 'cup' };
const BEANS = { ...CUP, k: 'protein', g: 180, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1, a: [], co2: { pulses: 0.45 }, m: 4, leg: 1 };
const VEG = { ...CUP, k: 'veg', a: [], co2: { veg: 1 } };

export const FOODS = {
  /* ---------- protein ---------- */
  'tofu-sf': {
    n: 'Super-firm tofu', s: 'tofu', k: 'protein', u: 'block', g: 454, q: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4], t: 1 / 2,
    fdc: 1863643, a: ['soy'], co2: { tofu: 1 }, m: 12, leg: 1, buy: 'Super-firm or high-protein tofu, 16 oz',
    how: 'Cube {x} and brown it in the oil, 8 to 10 minutes. No pressing needed.', pan: 1,
  },
  'tofu-xf': {
    n: 'Extra-firm tofu', s: 'tofu', k: 'protein', u: 'block', g: 396, q: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1], t: 1 / 2,
    fdc: 173762, a: ['soy'], co2: { tofu: 1 }, m: 14, leg: 1, buy: 'Extra-firm tofu, 14 oz',
    how: 'Pat {x} dry, cube it, and brown it in the oil, about 10 minutes.', pan: 1,
  },
  'tofu-silken': {
    n: 'Silken tofu', s: 'silken tofu', k: 'protein', ...CUP, g: 248, q: [0.5, 0.75, 1], t: 0.5,
    fdc: 172461, a: ['soy'], co2: { tofu: 1 }, m: 1, leg: 1, buy: 'Silken tofu',
    how: 'Add {x}.',
  },
  'tofu-baked': {
    n: 'Baked tofu', s: 'baked tofu', k: 'protein', u: 'piece', g: 57, q: [1, 1.5, 2, 3], t: 2,
    fdc: 2064809, a: ['soy', 'gluten'], co2: { tofu: 1 }, m: 1, leg: 1, buy: 'Baked tofu, any flavor (ready to eat)', cold: 1, cut: 'sliced',
  },
  tempeh: {
    n: 'Tempeh', s: 'tempeh', k: 'protein', u: 'block', g: 227, q: [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1], t: 1 / 2,
    fdc: 174272, fiber: 2381586, a: ['soy'], co2: { tofu: 1.3 }, m: 10, leg: 1, buy: 'Tempeh, 8 oz', check: 'Some tempeh has barley or wheat in it. Plain soy is gluten-free.',
    how: 'Slice {x} thin and fry it in the oil, 3 to 4 minutes a side.', pan: 1,
  },
  seitan: {
    n: 'Seitan', s: 'seitan', k: 'protein', u: 'oz', g: 28.35, q: [2, 3, 4, 5, 6], t: 4,
    fdc: 2026764, a: ['gluten', 'soy'], co2: { tofu: 1.55 }, m: 6, buy: 'Seitan, 8 oz',
    how: 'Brown {x} in the oil, 4 to 5 minutes.', pan: 1,
  },
  tvp: {
    n: 'Dry soy crumbles', s: 'soy crumbles', k: 'protein', ...CUP, g: 92, q: [1 / 4, 1 / 3, 1 / 2, 2 / 3], t: 1 / 2,
    fdc: 2671857, a: ['soy'], co2: { tofu: 3.3 }, m: 10, leg: 1, buy: 'Textured vegetable protein (TVP), dry',
    how: 'Cover {x} with the same amount of hot broth for 5 minutes, then brown it in the oil.', also: ['broth'], pan: 1,
    check: 'If you soak them in bouillon, check the cube: some contain wheat, milk or chicken fat.',
  },
  chickn: {
    n: 'Chick’n strips', s: 'chick’n', k: 'protein', u: 'oz', g: 28.35, q: [2, 3, 4, 5, 6], t: 4,
    fdc: 2422259, a: ['soy', 'gluten'], co2: { tofu: 1.05 }, m: 9, leg: 1, pricey: 1, buy: 'Plant-based chick’n strips, frozen', check: 'Some use egg or milk, so look for “vegan”.',
    how: 'Pan-fry {x} in the oil until browned, about 8 minutes from frozen.', pan: 1,
  },
  ground: {
    n: 'Plant-based ground', s: 'plant-based ground', k: 'protein', u: 'oz', g: 28.35, q: [2, 3, 4, 5, 6], t: 4,
    fdc: 2663629, a: [], co2: { tofu: 1.1 }, m: 8, leg: 1, pricey: 1, buy: 'Plant-based ground (Beyond or similar)', check: 'Some use egg or milk, so look for “vegan”. Some are soy- or wheat-based.',
    how: 'Break up {x} in a hot pan and brown it, 6 to 8 minutes.', pan: 1,
  },
  patty: {
    n: 'Plant-based burger patty', s: 'plant-based burger', k: 'protein', u: '', pl: 'Plant-based burger patties', g: 113, q: [1, 2], t: 1,
    fdc: 2367272, a: [], co2: { tofu: 1.1 }, m: 9, leg: 1, pricey: 1, buy: 'Plant-based burger patties (Beyond or similar)', check: 'Some use egg or milk, so look for “vegan”. Some are soy- or wheat-based.',
    how: 'Fry {x}, 4 minutes a side.',
  },
  'bean-patty': {
    n: 'Black bean patty', s: 'black bean burger', k: 'protein', u: '', pl: 'Black bean patties', g: 113, q: [1, 2], t: 1,
    fdc: 2640363, a: ['soy', 'gluten'], co2: { pulses: 1 }, m: 10, leg: 1, buy: 'Black bean burger patties, frozen', check: 'Some use egg or milk, so look for “vegan”.',
    how: 'Fry {x} from frozen, 4 to 5 minutes a side.',
  },
  sausage: {
    n: 'Plant-based sausage', s: 'plant-based sausage', k: 'protein', u: 'link', g: 76, q: [1, 1.5, 2], t: 1,
    fdc: 2369355, a: [], co2: { tofu: 1.35 }, m: 10, leg: 1, pricey: 1, buy: 'Plant-based sausages (Beyond or similar)', check: 'Some use egg or milk, so look for “vegan”. Many are wheat- or soy-based.',
    how: 'Brown {x}, turning, about 8 minutes, then slice.', pan: 1,
  },
  'pea-protein': {
    n: 'Pea protein powder', s: 'pea protein', w: 'pea protein', k: 'protein', u: 'scoop', g: 27, q: [0.5, 1, 1.5, 2], t: 1,
    fdc: 2477360, a: [], co2: { tofu: 4.9 }, m: 1, leg: 1, buy: 'Pea protein powder, plain or vanilla',
    how: 'Stir in {x}.',
  },
  'soy-yogurt': {
    n: 'Soy yogurt', s: 'soy yogurt', k: 'protein', ...CUP, g: 245, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1,
    fdc: 2707444, a: ['soy'], co2: { soymilk: 1.3 }, m: 1, leg: 1, buy: 'Plain soy yogurt', check: 'Some plant yogurts are cashew-, almond- or coconut-based.', cold: 1,
  },
  'black-beans': { ...BEANS, n: 'Black beans', s: 'black bean', fdc: 2644285, fiber: 2707363, buy: 'Canned black beans', check: 'Buy plain ones. Some seasoned ones have bacon or chicken fat.', how: 'Rinse {x} and warm them with cumin and salt.', cut: 'rinsed' },
  'pinto-beans': { ...BEANS, n: 'Pinto beans', s: 'pinto bean', fdc: 2644292, fiber: 2707375, buy: 'Canned pinto beans', check: 'Buy plain ones. Some seasoned ones have bacon or beef fat.', how: 'Rinse {x} and warm them with cumin and salt.', cut: 'rinsed' },
  'kidney-beans': { ...BEANS, n: 'Kidney beans', s: 'kidney bean', fdc: 2644289, fiber: 2707383, buy: 'Canned kidney beans', cold: 1, cut: 'rinsed' },
  'white-beans': { ...BEANS, n: 'White beans', s: 'white bean', fdc: 2644286, fiber: 2707357, buy: 'Canned white beans', cold: 1, cut: 'rinsed' },
  chickpeas: { ...BEANS, n: 'Chickpeas', s: 'chickpea', fdc: 2644288, fiber: 2707418, buy: 'Canned chickpeas', cold: 1, cut: 'rinsed' },
  lentils: { ...BEANS, n: 'Cooked lentils', s: 'lentil', w: 'lentils', g: 198, fdc: 172421, buy: 'Lentils, canned or in a pouch', check: 'Buy plain ones. Many Indian-style pouches have cream or butter.', cold: 1 },
  edamame: {
    ...CUP, n: 'Edamame', s: 'edamame', k: 'protein', g: 155, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1,
    fdc: 168411, a: ['soy'], co2: { pulses: 0.6 }, m: 3, leg: 1, buy: 'Shelled edamame, frozen',
    how: 'Microwave {x}, 2 to 3 minutes from frozen.',
  },

  /* ---------- the filling part ---------- */
  'white-rice': { ...CUP, n: 'White rice', s: 'rice', w: 'rice', k: 'base', g: 158, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1, fdc: 168878, a: [], co2: { rice: 0.37 }, m: 18, buy: 'White rice, dry or a microwave pouch', dryCups: 1 / 3, how: 'Cook {d} dry rice, or heat a pouch. You want {a} cooked.' },
  'brown-rice': { ...CUP, n: 'Brown rice', s: 'brown rice', k: 'base', g: 202, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1, fdc: 169704, a: [], co2: { rice: 0.4 }, m: 30, buy: 'Brown rice, dry or a microwave pouch', dryCups: 1 / 3, how: 'Cook {d} dry brown rice, or heat a pouch. You want {a} cooked.' },
  quinoa: { ...CUP, n: 'Quinoa', s: 'quinoa', k: 'base', g: 185, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1, fdc: 168917, a: [], co2: { wheat: 0.4 }, m: 16, buy: 'Quinoa, dry or a microwave pouch', dryCups: 1 / 3, how: 'Cook {d} dry quinoa, or heat a pouch. You want {a} cooked.' },
  couscous: { ...CUP, n: 'Couscous', s: 'couscous', k: 'base', g: 157, q: [0.5, 0.75, 1, 1.25, 1.5], t: 1, fdc: 169700, a: ['gluten'], co2: { wheat: 0.4 }, m: 6, buy: 'Couscous', check: 'Buy it plain. Some flavored boxes have cheese or chicken fat.', dryCups: 0.4, how: 'Cover {d} dry couscous with boiling water, lid on, 5 minutes. You want {a} fluffed up.' },
  'rice-noodles': { ...CUP, n: 'Rice noodles', s: 'rice noodles', k: 'base', g: 176, q: [0.75, 1, 1.25, 1.5], t: 1, fdc: 168914, a: [], co2: { rice: 0.4 }, m: 8, buy: 'Rice noodles', dryOz: 2, how: 'Soak or boil {d} dry rice noodles as the pack says.' },
  soba: { ...CUP, n: 'Soba noodles', s: 'soba noodles', k: 'base', g: 114, q: [1, 1.5, 2], t: 1.5, fdc: 168907, a: ['gluten'], co2: { wheat: 0.45 }, m: 8, buy: 'Soba noodles', dryOz: 1.5, how: 'Boil {d} dry soba noodles, 4 to 6 minutes, then rinse them.' },
  'ramen-noodles': { ...CUP, n: 'Ramen noodles', s: 'ramen noodles', k: 'base', g: 176, q: [0.75, 1, 1.25, 1.5], t: 1, fdc: 168909, a: ['gluten'], co2: { wheat: 0.4 }, m: 6, buy: 'Dried ramen or udon noodles', check: 'Dried is usually egg-free and fresh often isn’t. Skip the flavor packet: most have meat or milk in them.', dryOz: 2, how: 'Boil {d} dry ramen noodles as the pack says, then drain.' },
  pasta: { ...CUP, n: 'Pasta', s: 'pasta', k: 'base', g: 140, q: [1, 1.5, 2, 2.5], t: 1.5, fdc: 2708357, a: ['gluten'], co2: { wheat: 0.45 }, m: 12, buy: 'Dried pasta', check: 'Dried pasta is nearly always egg-free. Fresh pasta often isn’t.', dryOz: 2, how: 'Boil {d} dry pasta. You want {a} cooked.' },
  'ww-pasta': { ...CUP, n: 'Whole-wheat pasta', s: 'whole-wheat pasta', k: 'base', g: 140, q: [1, 1.5, 2, 2.5], t: 1.5, fdc: 2708358, a: ['gluten'], co2: { wheat: 0.45 }, m: 13, buy: 'Whole-wheat pasta', dryOz: 2, how: 'Boil {d} dry whole-wheat pasta. You want {a} cooked.' },
  'lentil-pasta': { n: 'Red lentil pasta', s: 'lentil pasta', k: 'base', u: 'oz', g: 28.35, q: [2, 2.5, 3, 3.5], t: 3, fdc: 2598839, a: [], co2: { pulses: 1 }, m: 11, leg: 1, buy: 'Red lentil pasta', how: 'Boil {x}. Taste it early: it goes soft fast.' },
  'chickpea-pasta': { n: 'Chickpea pasta', s: 'chickpea pasta', k: 'base', u: 'oz', g: 28.35, q: [2, 2.5, 3, 3.5], t: 3, fdc: 2607355, a: [], co2: { pulses: 1 }, m: 11, leg: 1, buy: 'Chickpea pasta (Banza or similar)', how: 'Boil {x}. Skim the foam and rinse it after.' },
  potato: { n: 'Potato', pl: 'Potatoes', s: 'potatoes', k: 'base', u: 'medium', g: 173, q: [0.5, 1, 1.5, 2], t: 1, fdc: 170093, a: [], co2: { potato: 1.1 }, m: 30, buy: 'Potatoes', how: 'Cube {x}, toss with the oil and salt, and roast at 425°F for 25 to 30 minutes.' },
  'sweet-potato': { n: 'Sweet potato', pl: 'Sweet potatoes', s: 'sweet potato', k: 'base', u: 'large', g: 180, q: [0.5, 1, 1.5], t: 1, fdc: 168483, a: [], co2: { root: 1.2 }, m: 30, buy: 'Sweet potatoes', how: 'Cube {x}, toss with the oil and salt, and roast at 425°F for 25 to 30 minutes.' },
  'hash-browns': { ...CUP, n: 'Hash browns', s: 'hash browns', k: 'base', g: 210, q: [0.5, 1, 1.5], t: 1, fdc: 170043, a: [], co2: { potato: 1.2 }, m: 12, buy: 'Frozen hash browns', how: 'Fry {x} from frozen until crisp, 10 to 12 minutes.' },
  bread: { n: 'Whole-wheat bread', s: 'toast', w: 'toast', k: 'base', u: 'slice', g: 36, q: [1, 2, 3], t: 2, fdc: 2707709, a: ['gluten', 'soy'], co2: { wheat: 1 }, m: 3, buy: 'Whole-wheat bread', check: 'About half have honey or milk. Pick one without.', how: 'Toast {x}.' },
  bagel: { n: 'Bagel', pl: 'Bagels', s: 'bagel', k: 'base', u: '', g: 105, q: [0.5, 1], t: 1, fdc: 174899, a: ['gluten', 'soy'], co2: { wheat: 1 }, m: 3, buy: 'Plain bagels', check: 'Egg bagels aren’t vegan, and some others have honey or milk.', how: 'Split and toast {x}.' },
  'tortilla-corn': { n: 'Corn tortillas', s: 'corn tortillas', k: 'base', u: '', g: 24, q: [2, 3, 4], t: 3, fdc: 175036, a: [], co2: { maize: 0.7 }, m: 3, buy: 'Corn tortillas', how: 'Warm {x} in a dry pan, 30 seconds a side.' },
  'tortilla-flour': { n: 'Large flour tortilla', pl: 'Large flour tortillas', s: 'wrap', k: 'base', u: '', g: 72, q: [1, 2], t: 1, fdc: 175037, a: ['gluten'], co2: { wheat: 1 }, m: 1, buy: 'Flour tortillas, 10 inch', check: 'A few brands have lard or milk.', how: 'Warm {x} until it bends easily.' },
  pita: { n: 'Whole-wheat pita', pl: 'Whole-wheat pitas', s: 'pita', w: 'pita', k: 'base', u: '', g: 64, q: [0.5, 1, 1.5, 2], t: 1, fdc: 174916, a: ['gluten'], co2: { wheat: 1 }, m: 2, buy: 'Whole-wheat pita', how: 'Warm {x}.' },
  bun: { n: 'Burger bun', pl: 'Burger buns', s: 'bun', k: 'base', u: '', g: 52, q: [1], t: 1, fdc: 2707657, a: ['gluten', 'soy', 'sesame'], co2: { wheat: 1 }, m: 2, buy: 'Burger buns', check: 'Brioche has egg and butter. Some plain ones have egg, milk or honey.', how: 'Toast the bun, cut side down.' },
  roll: { n: 'Sub roll', pl: 'Sub rolls', s: 'roll', k: 'base', u: '', g: 73, q: [1], t: 1, fdc: 2707663, a: ['gluten', 'soy', 'sesame'], co2: { wheat: 1 }, m: 2, buy: 'Sub or hoagie rolls', check: 'Some have milk, honey or an egg wash.', how: 'Split and toast the roll.' },
  oats: { ...CUP, n: 'Rolled oats', s: 'oats', w: 'oats', k: 'base', g: 81, q: [0.5, 0.75, 1], t: 0.5, fdc: 173904, a: ['gluten'], alt: 'oats-gf', co2: { oats: 1 }, m: 4, buy: 'Rolled oats', how: 'Microwave {x} with the milk, 2 minutes. Stir and rest it a minute.' },
  'oats-gf': { ...CUP, n: 'Gluten-free oats', s: 'oats', w: 'oats', k: null, g: 81, q: [0.5, 0.75, 1], t: 0.5, fdc: 173904, a: [], co2: { oats: 1 }, m: 4, buy: 'Oats labelled gluten-free', check: 'Buy oats labelled gluten-free. Ordinary oats usually pick up wheat.', how: 'Microwave {x} with the milk, 2 minutes. Stir and rest it a minute.' },
  'oat-pancakes': {
    n: 'Oat pancakes, soy milk', s: 'oat pancakes', w: 'small pancakes', pl: 'Oat pancakes, soy milk', k: null, u: '', per: 4, q: [4, 6, 8], t: 4, m: 14,
    parts: [['oats', 0.5], ['banana', 0.5], ['soy-milk', 0.5], ['baking-powder', 1]],
  },
  'oat-pancakes-pea': {
    n: 'Oat pancakes, pea milk', s: 'oat pancakes', w: 'small pancakes', pl: 'Oat pancakes, pea milk', k: null, u: '', per: 4, q: [4, 6, 8], t: 4, m: 14,
    parts: [['oats', 0.5], ['banana', 0.5], ['pea-milk', 0.5], ['baking-powder', 1]],
  },
  granola: { ...CUP, n: 'Granola', s: 'granola', k: 'base', g: 122, q: [1 / 4, 1 / 3, 1 / 2], t: 1 / 3, fdc: 171646, a: ['gluten', 'treenut', 'peanut', 'soy', 'sesame'], co2: { oats: 1 }, m: 1, buy: 'Granola', check: 'About half have honey or milk. Pick one without.', cold: 1 },

  /* ---------- veg ---------- */
  broccoli: { ...VEG, n: 'Broccoli', s: 'broccoli', g: 156, q: [0.5, 1, 1.5, 2], t: 1, fdc: 169967, co2: { brassica: 1 }, m: 4, buy: 'Broccoli, fresh or frozen', how: 'Microwave {x} with a splash of water, 3 minutes.' },
  cauliflower: { ...VEG, n: 'Cauliflower', s: 'cauliflower', g: 124, q: [0.5, 1, 1.5, 2], t: 1, fdc: 170397, co2: { brassica: 1 }, m: 8, buy: 'Cauliflower, fresh or frozen', how: 'Cook {x} until just soft, 6 to 8 minutes.' },
  'brussels-sprouts': { ...VEG, n: 'Brussels sprouts', s: 'Brussels sprouts', g: 156, q: [0.5, 1, 1.5], t: 1, fdc: 169971, co2: { brassica: 1 }, m: 22, buy: 'Brussels sprouts', how: 'Halve {x} and roast them cut side down, about 20 minutes.' },
  cabbage: { ...VEG, n: 'Shredded cabbage', s: 'cabbage', w: 'cabbage', g: 70, q: [1, 1.5, 2], t: 1, fdc: 169975, co2: { brassica: 1 }, m: 2, buy: 'Cabbage or a bag of slaw mix', cold: 1 },
  kale: { ...VEG, n: 'Kale', s: 'kale', g: 118, q: [0.5, 1, 1.5], t: 1, fdc: 169238, co2: { brassica: 1 }, m: 5, buy: 'Kale', how: 'Stir in {x} until soft. It starts as two big handfuls raw.' },
  spinach: { ...VEG, n: 'Spinach', s: 'spinach', g: 30, q: [1, 2, 3], t: 2, fdc: 168462, m: 2, buy: 'Baby spinach, fresh or frozen', how: 'Stir in {x} until it wilts, a minute or so.' },
  peppers: { ...VEG, n: 'Peppers and onions', s: 'peppers and onions', g: 107, q: [0.5, 1, 1.5, 2], t: 1, mix: [[170108, 62], [170000, 45]], m: 7, buy: 'Peppers and onions, fresh or a frozen mix', how: 'Slice and fry {x} until soft, 5 to 7 minutes.' },
  mushrooms: { ...VEG, n: 'Mushrooms', s: 'mushrooms', g: 70, q: [1, 1.5, 2], t: 1, fdc: 169251, m: 6, buy: 'Mushrooms', how: 'Slice and fry {x} until browned, about 5 minutes.' },
  'snap-peas': { ...VEG, n: 'Snap peas', s: 'snap peas', g: 160, q: [0.5, 1, 1.5], t: 1, fdc: 170011, m: 3, buy: 'Snap peas or snow peas', how: 'Toss {x} into the hot pan for 2 minutes.' },
  'green-beans': { ...VEG, n: 'Green beans', s: 'green beans', g: 125, q: [0.5, 1, 1.5], t: 1, fdc: 169141, m: 6, buy: 'Green beans, fresh or frozen', how: 'Cook {x} until bright and just tender, 5 minutes.' },
  asparagus: { ...VEG, n: 'Asparagus', s: 'asparagus', g: 180, q: [0.5, 1], t: 0.5, fdc: 168390, m: 8, buy: 'Asparagus', how: 'Cut up {x} and cook until just tender, about 6 minutes.' },
  carrots: { ...VEG, n: 'Carrots', s: 'carrots', g: 156, q: [0.5, 1], t: 0.5, fdc: 170394, co2: { root: 1 }, m: 8, buy: 'Carrots', how: 'Slice and simmer {x} until soft, about 8 minutes.' },
  'raw-carrots': { ...VEG, n: 'Carrot sticks', s: 'carrot sticks', k: null, from: 'carrots', g: 122, q: [0.5, 1], t: 0.5, fdc: 170393, co2: { root: 1 }, m: 2, buy: 'Carrots', cold: 1 },
  zucchini: { ...VEG, n: 'Zucchini', s: 'zucchini', g: 180, q: [0.5, 1, 1.5], t: 1, fdc: 169292, m: 7, buy: 'Zucchini', how: 'Slice and fry {x} until golden, about 6 minutes.' },
  tomatoes: { ...VEG, n: 'Cherry tomatoes', s: 'tomatoes', w: 'tomatoes', g: 152, q: [0.5, 1], t: 0.5, fdc: 321360, co2: { tomato: 1 }, m: 1, buy: 'Cherry tomatoes', cold: 1, cut: 'halved' },
  cucumber: { ...VEG, n: 'Cucumber', s: 'cucumber', g: 104, q: [0.5, 1], t: 0.5, fdc: 168409, m: 1, buy: 'Cucumber', cold: 1, cut: 'sliced' },
  salad: { n: 'Lettuce and tomato', s: 'lettuce and tomato', k: null, from: ['lettuce', 'tomatoes'], u: 'handful', g: 80, q: [1], t: 1, mix: [[169249, 20], [170457, 60]], a: [], co2: { veg: 0.25, tomato: 0.75 }, m: 2, buy: 'Lettuce and a tomato', cold: 1 },
  lettuce: { ...VEG, n: 'Romaine', s: 'romaine', g: 47, q: [2, 3, 4], t: 3, fdc: 169247, m: 2, buy: 'Romaine or any lettuce', cold: 1, cut: 'chopped' },
  corn: { ...VEG, n: 'Corn', s: 'corn', g: 165, q: [1 / 4, 1 / 2, 3 / 4, 1], t: 1 / 2, fdc: 168399, co2: { maize: 1 }, m: 3, buy: 'Corn, frozen or canned', how: 'Warm {x}.' },
  peas: { ...VEG, n: 'Green peas', s: 'peas', w: 'peas', g: 160, q: [0.5, 1], t: 0.5, fdc: 170017, co2: { peas: 1 }, m: 3, leg: 1, buy: 'Frozen peas', how: 'Stir in {x}, 2 minutes from frozen.' },
  'peas-carrots': { ...VEG, n: 'Peas and carrots', s: 'peas and carrots', g: 158, q: [0.5, 1, 1.5], t: 1, mix: [[170017, 80], [170394, 78]], co2: { peas: 0.5, root: 0.5 }, m: 4, buy: 'Frozen peas and carrots', how: 'Fry {x} from frozen, 3 minutes.' },

  /* ---------- fruit ---------- */
  banana: { n: 'Banana', pl: 'Bananas', s: 'banana', k: 'fruit', u: 'medium', g: 118, q: [0.5, 1], t: 1, fdc: 173944, a: [], co2: { banana: 1.5 }, m: 1, buy: 'Bananas', cold: 1, cut: 'sliced' },
  blueberries: { ...CUP, n: 'Blueberries', s: 'blueberry', k: 'fruit', g: 148, q: [0.5, 0.75, 1], t: 0.5, fdc: 171711, a: [], co2: { berries: 1 }, m: 1, buy: 'Blueberries, fresh or frozen', cold: 1 },
  strawberries: { ...CUP, n: 'Strawberries', s: 'strawberry', k: 'fruit', g: 149, q: [0.5, 1], t: 0.5, fdc: 168173, a: [], co2: { berries: 1 }, m: 1, buy: 'Strawberries, fresh or frozen', cold: 1 },
  mango: { ...CUP, n: 'Mango', s: 'mango', k: 'fruit', g: 165, q: [0.5, 1], t: 0.5, fdc: 169910, a: [], co2: { fruit: 1.4 }, m: 1, buy: 'Mango, fresh or frozen', cold: 1 },
  apple: { n: 'Apple', pl: 'Apples', s: 'apple', k: 'fruit', u: 'medium', g: 182, q: [0.5, 1], t: 1, fdc: 171688, a: [], co2: { apple: 1 }, m: 2, buy: 'Apples', cold: 1, cut: 'chopped' },

  /* ---------- milks ---------- */
  'soy-milk': { ...CUP, n: 'Soy milk', s: 'soy milk', k: 'staple', g: 243, q: [1, 1.25, 1.5], t: 1, fdc: 1999630, a: ['soy'], co2: { soymilk: 1 }, m: 1, leg: 1, buy: 'Unsweetened soy milk', cold: 1 },
  'pea-milk': { ...CUP, n: 'Pea milk', s: 'pea milk', k: 'staple', g: 240, q: [1, 1.25, 1.5], t: 1, fdc: 1945193, a: [], co2: { soymilk: 1 }, m: 1, leg: 1, buy: 'Unsweetened pea milk (Ripple or similar)', cold: 1 },

  /* ---------- small, protein-dense things ---------- */
  pb: { n: 'Peanut butter', s: 'peanut butter', k: 'staple', u: 'tbsp', g: 16, q: [1, 1.5, 2], t: 1, fdc: 172470, a: ['peanut'], co2: { nuts: 1 }, m: 1, leg: 1, buy: 'Peanut butter', cold: 1 },
  'almond-butter': { n: 'Almond butter', s: 'almond butter', k: 'staple', u: 'tbsp', g: 16, q: [1, 1.5, 2], t: 1, fdc: 168588, a: ['treenut'], co2: { nuts: 1 }, m: 1, buy: 'Almond butter', cold: 1 },
  hemp: { n: 'Hemp hearts', s: 'hemp hearts', k: 'staple', u: 'tbsp', g: 10, q: [1, 2, 3], t: 2, fdc: 170148, a: [], co2: { nuts: 1 }, m: 1, buy: 'Hemp hearts', cold: 1 },
  'pumpkin-seeds': { n: 'Pumpkin seeds', s: 'pumpkin seeds', k: 'staple', u: 'tbsp', g: 8, q: [1, 2, 3], t: 2, fdc: 170556, a: [], co2: { nuts: 1 }, m: 1, buy: 'Pumpkin seeds (pepitas)', cold: 1 },
  walnuts: { n: 'Walnuts', s: 'walnuts', k: 'staple', u: 'tbsp', g: 7.3, q: [1, 2, 3], t: 2, fdc: 170187, a: ['treenut'], co2: { nuts: 1 }, m: 1, buy: 'Walnuts', cold: 1, cut: 'chopped' },
  peanuts: { n: 'Peanuts', s: 'peanuts', k: 'staple', u: 'tbsp', g: 9, q: [1, 2, 3], t: 2, fdc: 173806, a: ['peanut'], co2: { nuts: 1 }, m: 1, leg: 1, buy: 'Roasted peanuts', check: 'Some dry-roasted brands have gelatin.', cold: 1, cut: 'chopped' },
  chia: { n: 'Chia seeds', s: 'chia', k: 'staple', u: 'tbsp', g: 12, q: [1, 2], t: 1, fdc: 170554, a: [], co2: { nuts: 1 }, m: 1, buy: 'Chia seeds', cold: 1 },
  flax: { n: 'Ground flax', s: 'flax', k: 'staple', u: 'tbsp', g: 7, q: [1, 2], t: 1, fdc: 169414, a: [], co2: { nuts: 1 }, m: 1, buy: 'Ground flaxseed', cold: 1 },
  nooch: { n: 'Nutritional yeast', s: 'nutritional yeast', k: 'staple', u: 'tbsp', g: 5, q: [1, 2, 3], t: 2, fdc: 2486564, a: [], co2: { oats: 1 }, m: 1, buy: 'Fortified nutritional yeast', cold: 1 },

  /* ---------- the sauce shelf: bought ready-made ---------- */
  hummus: { ...CUP, n: 'Hummus', s: 'hummus', k: 'staple', g: 246, q: [1 / 4, 1 / 3, 1 / 2], t: 1 / 4, fdc: 174289, a: ['sesame'], co2: { pulses: 0.7 }, m: 1, leg: 1, buy: 'Hummus', cold: 1 },
  avocado: { n: 'Avocado', pl: 'Avocados', s: 'avocado', k: 'fruit', u: '', g: 136, q: [1 / 4, 1 / 2], t: 1 / 4, fdc: 171706, a: [], co2: { fruit: 1.4 }, m: 1, buy: 'Avocados', cold: 1, cut: 'sliced' },
  salsa: { ...CUP, n: 'Salsa', s: 'salsa', k: 'staple', g: 259, q: [1 / 4, 1 / 2], t: 1 / 4, fdc: 174524, a: [], co2: { tomato: 1.1 }, m: 1, buy: 'Salsa', cold: 1 },
  marinara: { ...CUP, n: 'Marinara', s: 'marinara', k: 'staple', g: 264, q: [1 / 2, 3 / 4, 1], t: 1 / 2, fdc: 171192, a: [], co2: { tomato: 1.3 }, m: 5, buy: 'Jarred marinara', check: 'Some jars have parmesan in them.', how: 'Warm {x}.' },
  teriyaki: { n: 'Less-sodium teriyaki sauce', s: 'teriyaki', w: 'teriyaki sauce', k: 'staple', u: 'tbsp', g: 18, q: [1, 2, 3], t: 2, fdc: 172890, a: ['soy', 'gluten'], co2: { pulses: 1 }, m: 1, buy: 'Less-sodium teriyaki sauce', check: 'Look for one without honey. Regular has about twice the salt.', cold: 1 },
  bbq: { n: 'BBQ sauce', s: 'BBQ sauce', k: 'staple', u: 'tbsp', g: 17, q: [1, 2, 3], t: 2, fdc: 2709750, a: [], co2: { tomato: 1.3 }, m: 1, buy: 'BBQ sauce', check: 'Some have honey, or anchovy in the Worcestershire.', cold: 1 },
  'vegan-cheese': { ...CUP, n: 'Plant-based cheese', s: 'plant-based cheese', k: 'staple', g: 112, q: [1 / 4, 1 / 3, 1 / 2], t: 1 / 4, fdc: 2675293, a: ['treenut'], co2: { nuts: 1 }, m: 1, pricey: 1, buy: 'Plant-based cheese shreds', check: '“Lactose-free” cheese is still dairy. Look for “vegan”. Some brands use soy or cashews.', cold: 1 },
  'vegan-mayo': { n: 'Vegan mayo', s: 'vegan mayo', k: 'staple', u: 'tbsp', g: 14, q: [1, 2], t: 1, fdc: 1923627, a: ['soy'], co2: { pulses: 1 }, m: 1, buy: 'Vegan mayo', cold: 1 },

  /* ---------- used inside sauces ---------- */
  'soy-sauce': { n: 'soy sauce', k: 'staple', u: 'tsp', g: 5.3, fdc: 174277, a: ['soy', 'gluten'], alt: 'tamari', co2: { pulses: 1 }, buy: 'Soy sauce', list: 'Soy sauce' },
  tamari: { n: 'gluten-free tamari', k: null, u: 'tsp', g: 6, fdc: 174278, a: ['soy'], co2: { pulses: 1 }, buy: 'Gluten-free tamari' },
  maple: { n: 'maple syrup', k: 'staple', u: 'tsp', g: 6.7, fdc: 169661, a: [], co2: { sugar: 1 }, buy: 'Maple syrup', list: 'Maple syrup' },
  lime: { n: 'lemon or lime juice', k: 'staple', u: 'tsp', g: 5, fdc: 168156, a: [], co2: { fruit: 1 }, buy: 'Limes or lemons', list: 'Lemons or limes' },
  vinegar: { n: 'vinegar', k: null, u: 'tsp', g: 5, fdc: 173469, a: [], co2: {}, buy: 'Vinegar' },
  balsamic: { n: 'balsamic vinegar', k: 'staple', u: 'tsp', g: 5.3, fdc: 172241, a: [], co2: { fruit: 1 }, buy: 'Balsamic vinegar', list: 'Balsamic vinegar' },
  oil: { n: 'olive oil', k: null, u: 'tsp', g: 4.5, fdc: 171413, a: [], co2: {}, buy: 'Olive oil' },
  'sesame-oil': { n: 'toasted sesame oil', k: 'staple', u: 'tsp', g: 4.5, fdc: 171016, a: ['sesame'], alt: 'oil', co2: {}, buy: 'Toasted sesame oil', list: 'Toasted sesame oil' },
  tahini: { n: 'tahini', k: 'staple', u: 'tsp', g: 5, fdc: 170189, a: ['sesame'], co2: { nuts: 1 }, buy: 'Tahini', list: 'Tahini' },
  mustard: { n: 'mustard', k: 'staple', u: 'tsp', g: 5, fdc: 172234, a: [], co2: {}, buy: 'Mustard', list: 'Mustard' },
  ketchup: { n: 'ketchup', k: 'staple', u: 'tsp', g: 5.7, fdc: 168556, a: [], co2: { tomato: 1.3 }, buy: 'Ketchup', list: 'Ketchup' },
  hoisin: { n: 'hoisin sauce', k: 'staple', u: 'tsp', g: 5.3, fdc: 172886, a: ['soy', 'gluten', 'sesame'], co2: { pulses: 1 }, buy: 'Hoisin sauce', list: 'Hoisin sauce' },
  'coconut-milk': { n: 'canned coconut milk', k: 'staple', u: 'tbsp', g: 14.1, fdc: 170173, a: ['treenut'], co2: { fruit: 1 }, buy: 'Canned coconut milk', list: 'Coconut milk, canned' },
  'crushed-tomatoes': { n: 'crushed tomatoes', k: 'staple', u: 'tbsp', g: 15.1, fdc: 170501, a: [], co2: { tomato: 1.2 }, buy: 'Canned crushed tomatoes', list: 'Crushed tomatoes, canned' },
  'hot-sauce': { n: 'hot sauce', k: 'staple', u: 'tsp', g: 5.3, fdc: 2710093, a: [], co2: {}, buy: 'Hot sauce', list: 'Hot sauce' },
  miso: { n: 'miso paste', k: 'staple', u: 'tbsp', g: 17, fdc: 172442, a: ['soy'], co2: { tofu: 1 }, buy: 'White or yellow miso', check: 'Skip any made with dashi, which is fish stock. Some miso has barley in it.', list: 'Miso' },
  'orange-juice': { n: 'orange juice', k: 'staple', u: 'tbsp', g: 15.5, fdc: 2709186, a: [], co2: { fruit: 1 }, buy: 'Orange juice', list: 'Orange juice' },
  'baking-powder': { n: 'baking powder', k: 'staple', u: 'tsp', g: 4.6, fdc: 172804, a: [], co2: {}, buy: 'Baking powder', list: 'Baking powder' },
  cornstarch: { n: 'cornstarch', k: 'staple', u: 'tsp', g: 2.7, fdc: 169698, a: [], co2: { maize: 1 }, buy: 'Cornstarch', list: 'Cornstarch' },
  'maple-top': { n: 'Maple syrup', s: 'maple', w: 'maple syrup', k: null, from: 'maple', u: 'tbsp', g: 20, q: [1, 2], t: 1, fdc: 169661, a: [], co2: { sugar: 1 }, m: 1, buy: 'Maple syrup', cold: 1 },
  'curry-powder': { n: 'curry powder', k: 'staple', u: 'tsp', g: 2, fdc: 170924, a: [], co2: {}, buy: 'Curry powder', check: 'Curry powder is fine. Jarred Thai curry paste often has shrimp or fish sauce.', list: 'Curry powder' },
  'chili-powder': { n: 'chili powder', k: null, u: 'tsp', g: 2.7, fdc: 171319, a: [], co2: {}, buy: 'Chili powder' },
  broth: { n: 'low-sodium vegetable broth', k: null, u: 'cup', g: 240, fdc: 2695224, a: [], co2: {}, buy: 'Low-sodium vegetable broth', check: 'Regular broth has about five times the salt. Some bouillon cubes contain wheat or milk, and “chicken flavor” usually isn’t vegan.' },
  'white-beans-sauce': { n: 'white beans', k: null, from: 'white-beans', u: 'tbsp', g: 11.25, fdc: 2644286, fiber: 2707357, a: [], co2: { pulses: 0.45 }, buy: 'Canned white beans' },
  'silken-sauce': { n: 'silken tofu', k: null, from: 'tofu-silken', u: 'tbsp', g: 15.5, fdc: 172461, a: ['soy'], co2: { tofu: 1 }, buy: 'Silken tofu' },
  'yogurt-sauce': { n: 'soy yogurt', k: null, from: 'soy-yogurt', u: 'tbsp', g: 15.3, fdc: 2707444, a: ['soy'], co2: { soymilk: 1.3 }, buy: 'Plain soy yogurt' },
  'hummus-sauce': { n: 'hummus', k: null, from: 'hummus', u: 'tbsp', g: 15, fdc: 174289, a: ['sesame'], co2: { pulses: 0.7 }, buy: 'Hummus' },
  'mayo-sauce': { n: 'vegan mayo', k: null, from: 'vegan-mayo', u: 'tbsp', g: 14, fdc: 1923627, a: ['soy'], co2: { pulses: 1 }, buy: 'Vegan mayo' },
  'pb-sauce': { n: 'peanut butter', k: null, from: 'pb', u: 'tbsp', g: 16, fdc: 172470, a: ['peanut'], co2: { nuts: 1 }, buy: 'Peanut butter' },
  'nooch-sauce': { n: 'nutritional yeast', k: null, from: 'nooch', u: 'tbsp', g: 5, fdc: 2486564, a: [], co2: { oats: 1 }, buy: 'Fortified nutritional yeast' },

  /* ---------- sauces you stir together. parts are for one serving; g is worked out from them ---------- */
  'peanut-lime': {
    n: 'Peanut-lime sauce', s: 'peanut-lime sauce', k: null, u: 'tbsp', per: 3, q: [3, 4.5, 6], t: 3, m: 2,
    parts: [['pb-sauce', 1], ['soy-sauce', 2], ['lime', 1], ['maple', 1]], tail: 'and a splash of warm water',
  },
  'soy-ginger': {
    n: 'Soy-ginger sauce', s: 'soy-ginger sauce', k: null, u: 'tbsp', per: 2, q: [2, 3, 4], t: 2, m: 2,
    parts: [['soy-sauce', 3], ['sesame-oil', 1], ['maple', 1], ['vinegar', 1]], tail: 'and a pinch each of ginger and garlic powder',
  },
  'soy-garlic': {
    n: 'Soy-garlic sauce', s: 'soy-garlic sauce', k: null, u: 'tbsp', per: 1, q: [1, 2], t: 1, m: 1,
    parts: [['soy-sauce', 3]], tail: 'with garlic powder, a splash of vinegar and a pinch of sugar', also: ['vinegar', 'sugar'],
  },
  'hoisin-lime': {
    n: 'Hoisin-lime sauce', s: 'hoisin-lime sauce', k: null, u: 'tbsp', per: 2, q: [2, 3, 4], t: 2, m: 2,
    parts: [['hoisin', 4], ['lime', 2]], tail: 'and chili flakes if you like heat',
  },
  'sticky-orange': {
    n: 'Sticky orange sauce', s: 'sticky orange sauce', k: null, u: 'tbsp', per: 3, q: [3, 4.5, 6], t: 3, m: 6,
    parts: [['orange-juice', 3], ['soy-sauce', 2], ['maple', 2], ['vinegar', 1]], tail: 'with garlic and ginger powder', cook: 'Simmer {parts} until it turns sticky, about 5 minutes.',
  },
  'spicy-mayo': {
    n: 'Spicy mayo', s: 'spicy mayo', k: null, u: 'tbsp', per: 1.5, q: [1.5, 3], t: 1.5, m: 1,
    parts: [['mayo-sauce', 1], ['hot-sauce', 1.5]], tail: 'and a squeeze of lime', also: ['lime'],
  },
  buffalo: {
    n: 'Buffalo sauce', s: 'Buffalo sauce', w: 'Buffalo sauce', k: null, u: 'tbsp', per: 2, q: [2, 3], t: 2, m: 1,
    parts: [['hot-sauce', 4.5], ['oil', 1.5]], tail: 'with a pinch of garlic powder',
  },
  'tahini-lemon': {
    n: 'Tahini-lemon sauce', s: 'tahini-lemon sauce', k: null, u: 'tbsp', per: 3, q: [3, 4.5, 6], t: 3, m: 2,
    parts: [['tahini', 3], ['lime', 2], ['maple', 0.5]], tail: 'with a splash of water, garlic powder and salt',
  },
  'coconut-curry': {
    n: 'Coconut curry sauce', s: 'coconut curry', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75, 1], t: 0.5, m: 10,
    parts: [['coconut-milk', 4], ['crushed-tomatoes', 4], ['curry-powder', 2]], tail: 'with salt', cook: 'Simmer {parts} for 10 minutes.',
  },
  'tomato-curry': {
    n: 'Tomato curry sauce', s: 'tomato curry', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75, 1], t: 0.5, m: 10,
    parts: [['crushed-tomatoes', 8], ['curry-powder', 2], ['oil', 1]], tail: 'with salt and a pinch of sugar', also: ['sugar'], cook: 'Simmer {parts} for 10 minutes.',
  },
  'chili-tomato': {
    n: 'Chili-spiced tomatoes', s: 'chili-spiced tomatoes', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75, 1], t: 0.75, m: 15,
    parts: [['crushed-tomatoes', 8], ['chili-powder', 2]], tail: 'with cumin, garlic powder and salt', cook: 'Add {all}, and simmer for 15 minutes.',
  },
  'creamy-tofu': {
    n: 'Creamy tofu sauce', s: 'creamy tofu sauce', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75, 1], t: 0.5, m: 5,
    parts: [['silken-sauce', 8], ['nooch-sauce', 2], ['oil', 1], ['lime', 1]], tail: 'with garlic powder and salt', cook: 'Blend {parts}, then warm it gently.',
  },
  'creamy-bean': {
    n: 'Creamy white bean sauce', s: 'creamy white bean sauce', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75, 1], t: 0.5, m: 5,
    parts: [['white-beans-sauce', 8], ['nooch-sauce', 2], ['oil', 1], ['lime', 1]], tail: 'with garlic powder, salt and a splash of pasta water', cook: 'Blend {parts}, then warm it gently.',
  },
  'lime-crema': {
    n: 'Lime crema', s: 'lime crema', k: null, u: 'tbsp', per: 1.5, q: [1.5, 3], t: 1.5, m: 1,
    parts: [['mayo-sauce', 1], ['lime', 1.5]], tail: 'and a pinch of chili powder',
  },
  'ketchup-mustard': {
    n: 'Ketchup and mustard', s: 'ketchup and mustard', k: null, u: 'tbsp', per: 1.5, q: [1.5], t: 1.5, m: 1,
    parts: [['ketchup', 3], ['mustard', 1.5]], loose: 1,
  },
  'maple-mustard': {
    n: 'Maple-mustard glaze', s: 'maple-mustard glaze', k: null, u: 'tbsp', per: 1.5, q: [1.5, 3], t: 1.5, m: 2,
    parts: [['mustard', 2], ['maple', 1.5], ['oil', 1]],
  },
  'caesar-dressing': {
    n: 'Hummus Caesar dressing', s: 'Caesar dressing', w: 'Caesar dressing', k: null, u: 'tbsp', per: 3.5, q: [3.5, 7], t: 3.5, m: 2,
    parts: [['hummus-sauce', 2], ['nooch-sauce', 1], ['lime', 2], ['mustard', 1]], tail: 'with garlic powder and enough water to pour',
  },
  'balsamic-dressing': {
    n: 'Balsamic dressing', s: 'balsamic dressing', k: null, u: 'tbsp', per: 2, q: [2, 3], t: 2, m: 1,
    parts: [['oil', 2], ['balsamic', 3], ['mustard', 1]],
  },
  'garlic-yogurt': {
    n: 'Garlic yogurt sauce', s: 'garlic yogurt sauce', k: null, u: 'tbsp', per: 3, q: [3, 4.5, 6], t: 3, m: 1,
    parts: [['yogurt-sauce', 3], ['lime', 1]], tail: 'with garlic powder and salt',
  },
  'brothy': {
    n: 'Vegetable broth', s: 'broth', w: 'a garlicky broth', k: null, u: 'cup', per: 2, q: [2], t: 2, m: 10,
    parts: [['broth', 2]], cook: 'Simmer {pot} in {parts} with garlic powder, pepper and a bay leaf, 10 minutes. Salt it to taste.',
  },
  'lemon-garlic': {
    n: 'Lemon-garlic sauce', s: 'lemon-garlic sauce', k: null, u: 'tbsp', per: 6, q: [6, 9], t: 6, m: 4,
    parts: [['broth', 0.25], ['lime', 3], ['oil', 2]], tail: 'with garlic powder, salt and chili flakes', cook: 'Simmer {parts}, about 2 minutes.',
  },
  gravy: {
    n: 'Gravy', s: 'gravy', w: 'gravy', k: null, u: 'cup', per: 0.5, q: [0.5, 0.75], t: 0.5, m: 5,
    parts: [['broth', 0.5], ['soy-sauce', 2], ['cornstarch', 2], ['nooch-sauce', 1], ['oil', 1]], tail: 'with black pepper', cook: 'Whisk {parts} in a cold pan, then simmer until it thickens, about 3 minutes.',
  },
  'miso-broth': {
    n: 'Miso broth', s: 'miso broth', k: null, u: 'cup', per: 2, q: [2], t: 2, m: 7,
    parts: [['broth', 2], ['soy-sauce', 1], ['sesame-oil', 1], ['miso', 1.5]], late: 1, tail: 'with garlic and ginger powder', cook: 'Simmer {pot} in {parts}, about 5 minutes. Take it off the heat and stir in {late}.',
  },
  'ginger-broth': {
    n: 'Ginger-lime broth', s: 'ginger-lime broth', k: null, u: 'cup', per: 2, q: [2], t: 2, m: 8,
    parts: [['broth', 2], ['soy-sauce', 2], ['lime', 2]], tail: 'with ginger powder, garlic powder and star anise', cook: 'Simmer {pot} in {parts}, about 6 minutes.',
  },
  'peanut-broth': {
    n: 'Spicy peanut broth', s: 'spicy peanut broth', k: null, u: 'cup', per: 2, q: [2], t: 2, m: 7,
    parts: [['broth', 2], ['pb-sauce', 1.5], ['soy-sauce', 2], ['lime', 1]], tail: 'with garlic powder and chili flakes', cook: 'Whisk {parts} in a pan until smooth, then simmer {pot} in it, about 5 minutes.',
  },
  'tomato-brothy': {
    n: 'Tomato broth', s: 'tomato broth', k: null, u: 'cup', per: 2, q: [2], t: 2, m: 12,
    parts: [['broth', 1.5], ['crushed-tomatoes', 8]], cook: 'Simmer {pot} in {parts} with garlic powder and oregano, 12 minutes. Salt it to taste.',
  },
};

/** Shelves in the kitchen list, in the order people think about them. */
export const SHELVES = [
  ['protein', 'Protein'],
  ['base', 'Grains, bread and potatoes'],
  ['veg', 'Vegetables'],
  ['fruit', 'Fruit and avocado'],
  ['staple', 'Sauces and staples'],
];

/** Allergen keys and how they read in settings. */
export const ALLERGENS = [
  ['soy', 'Soy'],
  ['gluten', 'Wheat and gluten'],
  ['peanut', 'Peanuts'],
  ['treenut', 'Tree nuts and coconut'],
  ['sesame', 'Sesame'],
];

/**
 * A first shop: cheap, mostly long-lasting things that overlap across dishes.
 * test/engine.test.js checks how many different meals it really makes.
 */
export const STARTER = [
  'tofu-sf', 'black-beans', 'chickpeas', 'edamame', 'soy-yogurt',
  'white-rice', 'ww-pasta', 'bread', 'tortilla-flour', 'oats', 'potato',
  'peppers', 'spinach', 'banana',
  'soy-milk', 'pb', 'salsa', 'marinara', 'soy-sauce', 'maple', 'lime',
];
