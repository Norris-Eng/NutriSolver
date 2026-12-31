import { FOODS } from '../data/foods.js';
import { USDA } from '../data/usda.generated.js';
import { EMISSIONS } from '../data/emissions.js';

const NUTRIENTS = ['kcal', 'p', 'f', 'c', 'fib', 'co2'];

export const zero = () => ({ kcal: 0, p: 0, f: 0, c: 0, fib: 0, co2: 0 });

export function add(total, part, times = 1) {
  for (const k of NUTRIENTS) total[k] += (part[k] ?? 0) * times;
  return total;
}

const clash = (food, avoid) => food.a.some((x) => avoid.includes(x));

/** The food really used once allergens are considered: oats become gluten-free oats. */
export function resolve(id, avoid = []) {
  const food = FOODS[id];
  if (!food.alt || !clash(food, avoid)) return id;
  return clash(FOODS[food.alt], avoid) ? id : food.alt;
}

/** Every allergen in a food, looking inside sauces. */
export function allergensOf(id, avoid = []) {
  const food = FOODS[resolve(id, avoid)];
  if (!food.parts) return food.a;
  return [...new Set(food.parts.flatMap(([part]) => FOODS[resolve(part, avoid)].a))];
}

export const isAllowed = (id, avoid = []) => !allergensOf(id, avoid).some((x) => avoid.includes(x));

function commodity(shares, kg) {
  return Object.entries(shares ?? {}).reduce((sum, [name, x]) => sum + EMISSIONS[name] * x * kg, 0);
}

const cache = new Map();

/** Nutrition in one kitchen unit (a cup, a block, a tablespoon). Missing USDA values count as zero. */
export function perUnit(id, avoid = []) {
  const real = resolve(id, avoid);
  const key = `${real}|${FOODS[real].parts ? avoid.join() : ''}`;
  if (cache.has(key)) return cache.get(key);

  const food = FOODS[real];
  const total = zero();
  if (food.parts) {
    for (const [part, n] of food.parts) add(total, perUnit(part, avoid), n / food.per);
  } else {
    for (const [fdc, grams] of food.mix ?? [[food.fdc, food.g]]) add(total, USDA[fdc], grams / 100);
    if (food.fiber) {
      const other = USDA[food.fiber];
      total.fib = (other.fib / other.c) * total.c;
    }
    total.co2 = commodity(food.co2, food.g / 1000);
  }
  cache.set(key, total);
  return total;
}

/** Grams in one unit. Water stirred into a sauce isn't counted. */
export function gramsPerUnit(id, avoid = []) {
  const food = FOODS[resolve(id, avoid)];
  if (!food.parts) return food.g;
  return food.parts.reduce((g, [part, n]) => g + (gramsPerUnit(part, avoid) * n) / food.per, 0);
}

/** Totals for one of the everyday meals people start from. */
export function usualTotals(usual) {
  const total = zero();
  let known = true;
  for (const [fdc, grams, shares] of usual.items) {
    add(total, USDA[fdc], grams / 100);
    if (shares) total.co2 += commodity(shares, grams / 1000);
    else known = false;
  }
  if (!known) total.co2 = null; // no figure in the source for this one (tuna, protein bars)
  return total;
}

/** What has to be on the shelf to use a food. Salt, dried spices, oil, vinegar and stock are assumed. */
export function shelfItems(id) {
  const food = FOODS[id];
  if (food.parts) return [...new Set(food.parts.flatMap(([part]) => shelfItems(part)))];
  if (food.from) return [].concat(food.from);
  return food.k ? [id] : [];
}
