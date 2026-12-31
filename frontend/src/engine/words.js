import { FOODS } from '../data/foods.js';
import { DISH, SLOT_LABELS } from '../data/dishes.js';
import { gramsPerUnit, resolve } from './nutrition.js';

const FRACTIONS = [[0, ''], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];
const PLURAL = { cup: 'cups', block: 'blocks', slice: 'slices', scoop: 'scoops', piece: 'pieces', link: 'links', handful: 'handfuls' };

export const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Lower-cases a name for use mid-sentence, leaving BBQ and Brussels alone. */
export const lower = (t) => (/^(BBQ|Brussels)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

/** 1.5 -> "1½", using only fractions found on measuring cups. */
export function frac(n) {
  let whole = Math.floor(n + 1e-6);
  const rest = n - whole;
  const [value, glyph] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
  if (value === 1) whole += 1;
  return `${whole || ''}${glyph}` || '0';
}

const measure = (n, unit) => (unit ? `${frac(n)} ${n > 1 ? PLURAL[unit] ?? unit : unit}` : frac(n));

/** Teaspoons and tablespoons the way a recipe writes them: 3 tsp -> "1 tbsp", 8 tbsp -> "½ cup", 8 tsp -> "2 tbsp + 2 tsp". */
export function spoons(n, unit) {
  if (unit === 'tsp' && n >= 3 && Math.abs((n / 1.5) % 1) < 1e-6) return spoons(n / 3, 'tbsp');
  if (unit === 'tsp' && n > 4) return `${measure(Math.floor(n / 3), 'tbsp')} + ${measure(n % 3, 'tsp')}`;
  if (unit === 'tbsp' && n >= 4 && Math.abs((n / 4) % 1) < 1e-6) return measure(n / 16, 'cup');
  return measure(n, unit);
}

/** Calories to the nearest ten, which is as close as real food gets. */
export const kcal = (n) => Math.round(n / 10) * 10;

/** What a plate comes to, as far as someone wants to know: ["45 g protein", "610 calories"]. */
export function totals({ p, c, f, kcal: k }, numbers = 'main') {
  if (numbers === 'none') return [];
  const each = numbers === 'all' ? [[p, 'protein'], [c, 'carbs'], [f, 'fat']] : [[p, 'protein']];
  return [...each.map(([n, name]) => `${Math.round(n)} g ${name}`), `${kcal(k)} calories`];
}

export const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** Options for a slot, with the dish's overrides laid over the food. */
export function optionsFor(dish, slot) {
  return (dish.slots[slot] ?? []).map((o) => (Array.isArray(o) ? { id: o[0], ...o[1] } : { id: o }));
}

/** Everything needed to talk about one part of a plate. */
export function part(dish, slot, id, avoid = []) {
  if (!id) return null;
  const real = resolve(id, avoid);
  const own = optionsFor(dish, slot).find((o) => o.id === id) ?? {};
  const food = FOODS[real];
  const swapped = real === id ? {} : { n: food.n };
  const merged = { ...food, ...own, ...swapped, id, real, slot };
  merged.w = own.w ?? own.s ?? food.w ?? lower(food.n);
  merged.how = own.how ?? dish.how?.[slot] ?? merged.how ?? '';
  return merged;
}

export const label = (dish, slot) => dish.labels?.[slot] ?? SLOT_LABELS[slot];

/** "½ block", "3", "1 medium" */
export const amount = (p, n) => measure(n, p.u);

/** The name beside the amount, plural when there is more than one of a thing you count. */
export const title = (p, n) => (n > 1 && p.pl ? p.pl : p.n);

/** "½ block super-firm tofu", "2 medium potatoes" */
export const phrase = (p, n) => `${amount(p, n)} ${lower(title(p, n))}`;

export const grams = (p, n, avoid) => Math.round(gramsPerUnit(p.id, avoid) * n);

export function dryAmount(p, n) {
  if (p.dryCups) return measure(n * p.dryCups, 'cup');
  if (p.dryOz) return measure(n * p.dryOz, 'oz');
  return amount(p, n);
}

/** Named parts of a plate, for the dish's own naming function. */
export function partsOf(plate, avoid = []) {
  const dish = DISH[plate.dish];
  return Object.fromEntries(Object.keys(dish.slots).map((slot) => [slot, part(dish, slot, plate.pick[slot], avoid)]));
}

export function plateName(plate, avoid = []) {
  return DISH[plate.dish].name(partsOf(plate, avoid));
}

/** "with broccoli and peanut-lime sauce", or "plus ..." when the name already says "with" */
export function plateLine(plate, avoid = []) {
  const dish = DISH[plate.dish];
  const parts = partsOf(plate, avoid);
  const rest = typeof dish.rest === 'function' ? dish.rest(parts) : dish.rest;
  // "peppers and onions" becomes two items, so the list never reads "peppers and onions and rice"
  const named = rest.flatMap((slot) => parts[slot]?.w.split(' and ') ?? []);
  if (!named.length) return '';
  return `${dish.name(parts).includes(' with ') ? 'plus' : 'with'} ${list(named)}`;
}
