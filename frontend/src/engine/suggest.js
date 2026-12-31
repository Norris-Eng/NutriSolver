import { DISH, DISHES } from '../data/dishes.js';
import { FOODS } from '../data/foods.js';
import { USUALS } from '../data/usuals.js';
import { isAllowed, onlyAllergens, shelfItems, usualTotals } from './nutrition.js';
import { lacksLysine, solve } from './solver.js';
import { optionsFor, part, plateName } from './words.js';

export const USUAL = Object.fromEntries(USUALS.map((u) => [u.id, u]));
const TOTALS = Object.fromEntries(USUALS.map((u) => [u.id, usualTotals(u)]));
export const totalsFor = (usualId) => TOTALS[usualId];

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const SIZES = { light: 450, regular: 600, big: 800 };

/**
 * What a plate should aim for. By default it matches the meal it replaces, with a floor under the
 * low-protein ones (cereal, soup) and a ceiling where matching would mean silly portions.
 */
export function targetFor(usualId, settings = {}) {
  const usual = USUAL[usualId];
  const own = TOTALS[usualId];
  if (usual.meals[0] === 'snack') return { p: clamp(Math.round(own.p), 12, 25), kcal: clamp(own.kcal, 200, 350) };
  const p = Number(settings.protein) || clamp(Math.round(own.p), 20, 50);
  return { p, kcal: SIZES[settings.size] ?? clamp(own.kcal, 380, 700) };
}

/** Small seeded generator, so a given seed always gives the same plates. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shelf items a plate needs that aren't in the kitchen list. */
export function missingFrom(pick, have) {
  const need = new Set(Object.values(pick).filter(Boolean).flatMap(shelfItems));
  return [...need].filter((id) => !have.includes(id));
}

const usable = (dish, slot, avoid) => optionsFor(dish, slot).filter((o) => isAllowed(o.id, avoid));
const onHand = (id, have) => shelfItems(id).every((x) => have.includes(x));

/** A dish works if every part except the optional one still has something to offer. */
export function isPossible(dish, avoid = []) {
  return Object.keys(dish.slots).every((slot) => slot === 'boost' || usable(dish, slot, avoid).length > 0);
}

/** How appealing one option is before the numbers come in. 1 is neutral. */
function appeal(id, index, { taste = {}, have = [], recent = [] }) {
  let w = 1 / (1 + 0.28 * index);
  w *= Math.exp(0.45 * clamp(taste[id] ?? 0, -4, 4));
  if (FOODS[id].pricey) w *= 0.6;
  if (have.length) w *= onHand(id, have) ? 1.6 : 0.6;
  if (recent.some((plate) => plate.pick.protein === id)) w *= 0.3;
  return w;
}

const FAMILY = {
  'tofu-sf': 'tofu', 'tofu-xf': 'tofu', 'tofu-baked': 'tofu', tvp: 'crumble', ground: 'crumble',
  'white-rice': 'rice', 'brown-rice': 'rice', pasta: 'pasta', 'ww-pasta': 'pasta', 'lentil-pasta': 'pasta', 'chickpea-pasta': 'pasta',
};
export const family = (id) => FAMILY[id] ?? id;

/**
 * A big jump in fiber is the classic reason a first week of beans goes badly. Until someone has
 * made a few plates, lean away from the very high-fiber ones. It fades out by the tenth.
 */
const EASY_FIBER = 16;
function fiberCost(fiber, made = 0) {
  const over = Math.max(0, fiber - EASY_FIBER);
  return 0.018 * over * over * Math.max(0, 1 - made / 10);
}

/** A gentle lean away from plates with close to half a day's sodium. They stay possible: some people want the ramen. */
const saltCost = (sodium) => 0.9 * (Math.max(0, sodium - 1000) / 500) ** 2;

/**
 * What to fall back on when nothing fits everything someone leaves out: allergens still count, and
 * each food they don't like counts against a plate instead of ruling it out.
 */
const lenient = (ctx) => {
  const avoid = ctx.settings?.avoid ?? [];
  return { ...ctx, disliked: avoid, settings: { ...ctx.settings, avoid: onlyAllergens(avoid) } };
};
const fits = (pick, avoid) => Object.values(pick).every((id) => !id || isAllowed(id, avoid));

/** Cost of everything that isn't protein, calories or portions. */
function softCost(dishId, pick, ctx) {
  const dish = DISH[dishId];
  let cost = 0;
  for (const [slot, id] of Object.entries(pick)) {
    if (!id) continue;
    const index = optionsFor(dish, slot).findIndex((o) => o.id === id);
    cost -= 0.8 * Math.log(appeal(id, index, ctx));
  }
  if (pick.boost) cost += 0.9;
  if (lacksLysine(pick)) cost += 2.5;
  if (ctx.disliked) cost += 9 * Object.values(pick).filter((id) => id && !isAllowed(id, ctx.disliked)).length;
  if (ctx.settings?.kitchenOnly) cost += 9 * missingFrom(pick, ctx.have ?? []).length;
  return cost;
}

/**
 * Solves a pick, letting the optional part come, go or change if that brings the protein closer,
 * unless the person chose that part themselves.
 */
export function fit(dishId, pick, ctx, { hold = false } = {}) {
  const dish = DISH[dishId];
  const avoid = ctx.settings?.avoid ?? [];
  const target = targetFor(ctx.usual, ctx.settings);
  const taken = new Set(Object.entries(pick).filter(([slot, id]) => id && slot !== 'boost').map(([, id]) => id));
  // The same beans can't be both the main thing and the extra.
  const start = taken.has(pick.boost) ? { ...pick, boost: null } : pick;
  const picks = [start];
  if (dish.slots.boost && !hold) {
    for (const id of [null, ...usable(dish, 'boost', avoid).map((o) => o.id)]) {
      if (id !== (start.boost ?? null)) picks.push({ ...start, boost: id });
    }
  }
  let best = null;
  for (const p of picks) {
    if (taken.has(p.boost)) continue;
    const plate = solve(dishId, p, target, avoid);
    // A small pull towards leaving the plate as it was, so a swap doesn't reshuffle the rest.
    plate.score = plate.cost + softCost(dishId, p, ctx) + fiberCost(plate.total.fib, ctx.made) + saltCost(plate.total.na) + (p === start ? 0 : 0.6);
    if (!best || plate.score < best.score) best = plate;
  }
  return { ...best, target };
}

function weighted(items, weights, random) {
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items.at(-1);
}

function randomPick(dish, ctx, random) {
  const avoid = ctx.settings?.avoid ?? [];
  const pick = {};
  for (const slot of Object.keys(dish.slots)) {
    if (slot === 'boost') continue;
    const taken = Object.values(pick);
    let options = usable(dish, slot, avoid).filter((o) => !taken.includes(o.id));
    if (!options.length) return null;
    if (ctx.settings?.kitchenOnly) {
      const here = options.filter((o) => onHand(o.id, ctx.have ?? []));
      if (here.length) options = here;
    }
    const all = optionsFor(dish, slot);
    pick[slot] = weighted(options, options.map((o) => appeal(o.id, all.findIndex((x) => x.id === o.id), ctx)), random).id;
  }
  if (dish.slots.boost) pick.boost = null;
  return pick;
}

/** The hand-picked plate for a usual meal, with the optional part left out unless it names one. */
function openerOf(usual) {
  const { dish, ...pick } = usual.first;
  return { dish, pick: DISH[dish].slots.boost ? { boost: null, ...pick } : pick, hold: Boolean(pick.boost) };
}

/** Dishes to draw from and how likely each is: the usual's own list, then others for the same meal. */
function menuFor(usual, { settings = {}, have = [], recent = [] }) {
  const avoid = settings.avoid ?? [];
  const mates = USUALS.filter((u) => u.meals.some((m) => usual.meals.includes(m))).flatMap((u) => u.like);
  const dishes = [...new Set([...usual.like, ...mates])].map((id) => DISH[id]).filter((d) => isPossible(d, avoid));

  // Parts of a dish that nothing in the kitchen can fill.
  const gaps = (d) => Object.keys(d.slots).filter((slot) => slot !== 'boost' && !usable(d, slot, avoid).some((o) => onHand(o.id, have))).length;
  const fewest = settings.kitchenOnly ? Math.min(...dishes.map(gaps)) : 0;

  const reach = dishes.map((d) => {
    const i = usual.like.indexOf(d.id);
    let w = i < 0 ? 0.05 : 1 / (1 + 0.45 * i);
    if (recent.slice(-2).some((r) => r.dish === d.id)) w *= 0.25;
    if (settings.kitchenOnly && gaps(d) > fewest) w *= 0.02;
    return w;
  });
  return { dishes, reach };
}

/**
 * Finds the next plate for the meal someone would usually have.
 *
 * ctx: usual, settings {protein, size, avoid, kitchenOnly}, have [shelf ids], taste {id: score},
 *      recent [plates already shown], made (plates cooked so far), seed
 *
 * settings.avoid can hold foods and kinds of food as well as allergens (see isAllowed).
 */
export const suggest = (ctx) => search(ctx) ?? search(lenient(ctx));
/** Whether this meal has any plate at all without what someone leaves out. */
export const anythingFits = (ctx) => Boolean(search(ctx));

function search(ctx) {
  const usual = USUAL[ctx.usual];
  const avoid = ctx.settings?.avoid ?? [];
  const recent = ctx.recent ?? [];
  const random = rng(ctx.seed ?? 1);

  // The hand-picked opener comes first, unless it was just shown, something rules it out, or it
  // can't reach the protein.
  const opener = openerOf(usual);
  const welcome = fits(opener.pick, avoid) && Object.values(opener.pick).every((id) => (ctx.taste?.[id] ?? 0) > -2)
    && !(ctx.settings?.kitchenOnly && missingFrom(opener.pick, ctx.have ?? []).length)
    && !recent.some((r) => plateName(r, avoid) === plateName(opener, avoid));
  if (welcome) {
    const plate = fit(opener.dish, opener.pick, ctx, { hold: opener.hold });
    if (plate.total.p >= plate.target.p - 4) return plate;
  }

  const { dishes, reach } = menuFor(usual, ctx);

  let best = null;
  for (let i = 0; i < 28 && dishes.length; i++) {
    const dish = weighted(dishes, reach, random);
    const pick = randomPick(dish, ctx, random);
    if (!pick) continue;
    const plate = fit(dish.id, pick, ctx);
    const name = plateName(plate, avoid);
    if (recent.some((r) => plateName(r, avoid) === name)) plate.score += 6;
    if (recent.at(-1)?.dish === dish.id) plate.score += 2.5;
    plate.score += 1.8 * recent.slice(-3).filter((r) => family(r.pick.protein) === family(plate.pick.protein)).length;
    plate.score += random() * 2; // keeps two people, or two evenings, from getting the same list
    if (!best || plate.score < best.score) best = plate;
  }
  return best;
}

/**
 * A spread of plates for one usual meal, for the week's planner to choose from: the hand-picked one,
 * any it already has in mind, and some random ones. Those in ctx.recent are left out.
 */
export function candidates(ctx, count, extra = []) {
  const found = spread(ctx, count, extra);
  return found.length ? found : spread(lenient(ctx), count, extra);
}

function spread(ctx, count, extra) {
  const usual = USUAL[ctx.usual];
  const avoid = ctx.settings?.avoid ?? [];
  const random = rng(ctx.seed ?? 1);
  const known = new Set((ctx.recent ?? []).map((r) => plateName(r, avoid)));
  const { dishes, reach } = menuFor(usual, { ...ctx, recent: [] });
  const opener = openerOf(usual);
  const picks = [{ ...opener, hold: true }, ...extra.map((p) => ({ dish: p.dish, pick: p.pick, hold: true }))].filter((x) => fits(x.pick, avoid));
  for (let i = 0; i < count && dishes.length; i++) {
    const dish = weighted(dishes, reach, random);
    const pick = randomPick(dish, ctx, random);
    if (pick) picks.push({ dish: dish.id, pick, hold: false });
  }
  const plates = picks.map((x) => fit(x.dish, x.pick, ctx, { hold: x.hold }));
  const fresh = plates.filter((p) => !known.has(plateName(p, avoid)));
  return fresh.length ? fresh : plates;
}

/** Every alternative for one part, each already re-portioned so the plate still lands on target. What's there now is always one of them. */
export function swapsFor(plate, slot, ctx) {
  const dish = DISH[plate.dish];
  const avoid = ctx.settings?.avoid ?? [];
  const taken = new Set(Object.entries(plate.pick).filter(([s, id]) => id && s !== slot && s !== 'boost').map(([, id]) => id));
  const found = optionsFor(dish, slot)
    .filter((o) => !taken.has(o.id) && (o.id === plate.pick[slot] || isAllowed(o.id, avoid)))
    .map((o) => ({ id: o.id, plate: o.id === plate.pick[slot] ? plate : fit(plate.dish, { ...plate.pick, [slot]: o.id }, ctx, { hold: slot === 'boost' || plate.held?.includes('boost') }) }));
  if (slot === 'boost') found.push({ id: null, plate: plate.pick.boost ? fit(plate.dish, { ...plate.pick, boost: null }, ctx, { hold: true }) : plate });
  return found;
}

/** Re-solves a plate as it stands, for when the target changes. Null if it has anything they leave out. */
export function refit(plate, ctx) {
  if (!fits(plate.pick, ctx.settings?.avoid)) return null;
  return { ...fit(plate.dish, plate.pick, ctx, { hold: plate.held?.includes('boost') }), held: plate.held };
}

/** The same, for a plate someone already has or kept on purpose: only an allergen rules it out. */
export const refitAnyway = (plate, ctx) => refit(plate, ctx) ?? refit(plate, lenient(ctx));

/** The same dish with only the parts they leave out changed. Null if one of them has no stand-in. */
export function patch(plate, ctx) {
  const avoid = ctx.settings?.avoid ?? [];
  let next = plate;
  for (const slot of Object.keys(plate.pick)) {
    const id = next.pick[slot];
    if (!id || isAllowed(id, avoid)) continue;
    const others = swapsFor(next, slot, ctx).filter((o) => o.id !== id);
    if (!others.length) return null;
    next = { ...others.reduce((best, o) => (o.plate.score < best.plate.score ? o : best)).plate, held: plate.held };
  }
  return next;
}

/** Bases near enough alike that changing one for another is still the same meal. */
const ALIKE = {
  'brown-rice': 'rice', 'white-rice': 'rice', 'ww-pasta': 'pasta', 'lentil-pasta': 'pasta', 'chickpea-pasta': 'pasta',
  'soy-milk': 'milk', 'pea-milk': 'milk', bread: 'bread', bagel: 'bread', lettuce: 'greens', spinach: 'greens', kale: 'greens',
};

/**
 * How many different meals a shelf can make. A change of dish, base or protein makes a different
 * meal. A change of vegetable or sauce doesn't, and nor does brown rice for white.
 */
export function mealsFrom(have, avoid = []) {
  const ready = (o) => isAllowed(o.id, avoid) && shelfItems(o.id).every((x) => have.includes(x));
  const meals = new Set(); // by name, so two firmnesses of tofu don't count twice
  for (const dish of DISHES) {
    const slots = Object.keys(dish.slots).filter((s) => s !== 'boost');
    const open = Object.fromEntries(slots.map((s) => [s, optionsFor(dish, s).filter(ready).map((o) => o.id)]));
    if (slots.some((s) => !open[s].length)) continue;
    const others = slots.filter((s) => s !== 'base' && s !== 'protein');
    for (const b of open.base) {
      for (const p of open.protein) {
        if (p !== b && others.every((s) => open[s].some((id) => id !== b && id !== p))) meals.add(`${dish.id} ${ALIKE[b] ?? b} ${part(dish, 'protein', p).w}`);
      }
    }
  }
  return meals.size;
}

/** The few things that would open up the most meals next, best first. */
export function worthAdding(have, avoid = [], most = 3) {
  const now = mealsFrom(have, avoid);
  return Object.keys(FOODS)
    .filter((id) => FOODS[id].k && !have.includes(id) && isAllowed(id, avoid))
    .map((id) => ({ id, more: mealsFrom([...have, id], avoid) - now }))
    .filter((x) => x.more > 0)
    .sort((a, b) => b.more - a.more)
    .slice(0, most);
}
