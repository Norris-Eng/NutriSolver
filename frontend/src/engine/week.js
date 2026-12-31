import { FOODS, SHELVES } from '../data/foods.js';
import { PACKS } from '../data/packs.js';
import { USUALS } from '../data/usuals.js';
import { resolve } from './nutrition.js';
import { cleanPlate, MOST_EACH, weekPlate } from './plate.js';
import { alsoFor } from './recipe.js';
import { candidates, family, patch, refit, refitAnyway, USUAL } from './suggest.js';
import { cap, lower, plateName } from './words.js';

/**
 * A week is a list of plates and how many of each to make. The plates are picked to share
 * ingredients, so one short shopping list covers them.
 *
 * week   { plates (see weekPlate), got: [shelf ids checked off the list], passed: [plates turned
 *          down], from: a coach's name or '', link: the link it came in or '' }
 * ctx    { settings, have, taste, made }, as for suggest()
 */
export const MOST = 12;
const DINNERS = ['chicken-rice', 'beef-tacos', 'spaghetti', 'steak-potatoes'];

/** Taken as given, like salt and dried spices, and only mentioned under the list. */
const GIVEN = ['oil', 'vinegar', 'broth', 'chili-powder', 'sugar'];

/** Everything some plates use up: shelf id -> kitchen units, and which of the basics they need. */
export function needsOf(plates) {
  const need = {}, given = new Set();
  const draw = (id, units) => {
    const food = FOODS[id];
    if (!food) {
      given.add(id);
      return;
    }
    if (food.parts) {
      for (const [part, x] of food.parts) draw(part, (units * x) / food.per);
      return;
    }
    const shelves = [food.from ?? (food.k ? id : [])].flat();
    if (!shelves.length) given.add(id);
    // "Lettuce and tomato" is one row on a plate and two in the store.
    for (const [i, shelf] of shelves.entries()) {
      const grams = shelves.length > 1 ? food.mix[i][1] : food.g;
      need[shelf] = (need[shelf] ?? 0) + (units * grams) / FOODS[shelf].g;
    }
  };
  for (const plate of plates) {
    for (const [slot, id] of Object.entries(plate.pick)) if (id) draw(id, plate.amounts[slot] * plate.n);
    for (const id of alsoFor(plate)) draw(id, plate.n);
    if (plate.oil) given.add('oil');
  }
  return { need, given: GIVEN.filter((id) => given.has(id)) };
}

/** Whole packs to cover an amount. A tenth of a pack short is close enough for cooking. */
const packsFor = (id, units) => Math.max(1, Math.ceil(units / PACKS[id][0] - 0.1));
const leftOver = (id, units) => Math.max(0, packsFor(id, units) - units / PACKS[id][0]);
export const keeps = (id) => !PACKS[id][2];

/**
 * What the list costs someone, for comparing plans: each extra thing to buy, and the part of a
 * fresh pack that would go to waste.
 */
function listCost(plates, have) {
  let cost = 0;
  for (const [id, units] of Object.entries(needsOf(plates).need)) {
    if (!have.includes(id)) cost += 1.6 + (keeps(id) ? 0 : 1.4 * leftOver(id, units));
  }
  return cost;
}

/** Someone who taps spaghetti wants something like spaghetti, however well a curry would share. */
function strayed(plate) {
  const at = USUAL[plate.usual].like.indexOf(plate.dish);
  return at < 0 ? 8 : 1.8 * at;
}

/** Sharing a block of tofu between two dinners is the point. The same dinner twice isn't. */
function sameness(plate, others) {
  const times = (same) => others.filter(same).length;
  const again = (n) => [0, 0.8, 3.8][n] ?? 0.8 + 3 * n;
  return again(times((o) => family(o.pick.protein) === family(plate.pick.protein)))
    + again(times((o) => o.pick.base && family(o.pick.base) === family(plate.pick.base)))
    + 3.5 * times((o) => o.dish === plate.dish) + 2 * times((o) => o.pick.sauce === plate.pick.sauce) + 1.2 * times((o) => o.pick.veg === plate.pick.veg)
    + (others.some((o) => plateName(o) === plateName(plate)) ? 12 : 0);
}

const forWeek = (ctx) => ({ taste: {}, made: 0, ...ctx, have: ctx.have ?? [], settings: { ...ctx.settings, kitchenOnly: false } });

/** The best plate for one usual meal, given everything else that will be cooked that week. */
function bestFor(usual, others, ctx, { n, seed, passed = [], now }) {
  const stock = [...new Set([...ctx.have, ...Object.keys(needsOf(others).need)])];
  const options = candidates({ ...ctx, usual, have: stock, seed, recent: passed }, 14, now ? [now] : []);
  let best = null;
  for (const plate of options) {
    const one = { ...plate, usual, n };
    const cost = plate.score + listCost([...others, one], ctx.have) + sameness(one, others) + strayed(one);
    if (!best || cost < best.cost) best = { cost, plate: one };
  }
  return best?.plate ?? null;
}

/** Every plate measured for today's settings, or null where an allergen rules one out. */
export const measure = (plates, ctx) => plates.map((p) => {
  const plate = refitAnyway(p, { ...forWeek(ctx), usual: p.usual });
  return plate && { ...plate, usual: p.usual, n: p.n, done: p.done, again: p.again };
});

/** Days until the first thing on the plate goes bad. */
const spoils = (plate) => Math.min(99, ...Object.keys(needsOf([plate]).need).map((id) => PACKS[id][2] ?? 99));

/** Plans plates for some usual meals together. Listed so the quick-to-spoil ones get cooked first. */
export function plan(usuals, ctx, { counts = [], seed = 1, passed = [] } = {}) {
  const c = forWeek(ctx);
  const plates = [];
  for (let pass = 0; pass < 3; pass++) {
    for (const [i, usual] of usuals.entries()) {
      const others = plates.filter((p, at) => p && at !== i);
      plates[i] = bestFor(usual, others, c, { n: counts[i] ?? 2, seed: seed + 101 * pass + i, passed, now: plates[i] });
    }
  }
  return plates.filter(Boolean).sort((a, b) => spoils(a) - spoils(b)).map(weekPlate);
}

/** Four dinners to start from: ones this person has picked before, then common ones. */
export function usualDinners(state, count = 4) {
  const dinner = (id) => USUAL[id]?.meals[0] === 'dinner';
  const own = [state.usual?.dinner, ...(state.saved ?? []).map((x) => x.usual), ...(state.seen ?? []).map((x) => x.usual).reverse()];
  return [...new Set([...own.filter(dinner), ...DINNERS, ...USUALS.map((u) => u.id).filter(dinner)])].slice(0, count);
}

export const emptyWeek = () => ({ plates: [], got: [], passed: [], from: '', link: '', used: false });

const others = (week, at, ctx) => measure(week.plates.filter((_, i) => i !== at), ctx).filter(Boolean);
const put = (week, at, plate) => ({ ...week, plates: week.plates.map((p, i) => (i === at ? plate : p)) });

/** One more meal, picked to go with what is already planned. */
export function addMeal(week, usual, ctx, seed) {
  if (week.plates.length >= MOST) return week;
  const c = forWeek(ctx);
  const n = week.plates[0]?.n ?? 2;
  const plate = bestFor(usual, others(week, -1, c), c, { n, seed, passed: week.passed });
  return plate ? { ...week, plates: [...week.plates, weekPlate(plate)] } : week;
}

/** A plate someone already likes, as it is. */
export function addPlate(week, usual, plate) {
  if (week.plates.length >= MOST) return week;
  return { ...week, plates: [...week.plates, weekPlate({ usual, dish: plate.dish, pick: plate.pick, n: week.plates[0]?.n })] };
}

/** "Something else" for one meal, or a different meal in its place. */
export function change(week, at, ctx, seed, usual = week.plates[at].usual) {
  const c = forWeek(ctx);
  const old = week.plates[at];
  const passed = [...week.passed, cleanPlate(old)].slice(-12);
  const plate = bestFor(usual, others(week, at, c), c, { n: old.n, seed, passed });
  return plate ? { ...put(week, at, weekPlate(plate)), passed } : week;
}

export const remove = (week, at) => ({ ...week, plates: week.plates.filter((_, i) => i !== at) });
export const swapIn = (week, at, plate) => put(week, at, weekPlate({ ...week.plates[at], pick: plate.pick }));

const within = (n) => Math.min(MOST_EACH, Math.max(1, n));
/** More or fewer plates of one meal, or of every meal. */
export const count = (week, by, at) => ({ ...week, plates: week.plates.map((p, i) => (at === undefined || i === at ? { ...p, n: within(p.n + by) } : p)) });

/**
 * Replaces whatever new settings rule out, and leaves the rest alone. A plate keeps its dish where it
 * can, so the week stays close to what was planned. One that's already cooked stays, unless it has
 * an allergen in it.
 */
export function mend(week, ctx, seed = 1) {
  const c = forWeek(ctx);
  return week.plates.reduce((w, old, at) => {
    const own = { ...c, usual: old.usual };
    const safe = refitAnyway(old, own);
    if (refit(old, own) || (old.done && safe)) return w;
    const patched = patch(old, own);
    if (patched && !others(w, at, c).some((o) => plateName(o) === plateName(patched))) {
      return { ...put(w, at, weekPlate({ usual: old.usual, dish: old.dish, pick: patched.pick, n: old.n })), passed: [...w.passed, cleanPlate(old)].slice(-12) };
    }
    const next = change(w, at, c, seed + at);
    // When every plate for this meal has something they don't like, another one is no better.
    return safe && !refit(next.plates[at], own) ? w : next;
  }, week);
}

const plural = (pack, n) => (n === 1 ? pack : { loaf: 'loaves', box: 'boxes', bunch: 'bunches', pouch: 'pouches' }[pack] ?? `${pack}s`);
const order = SHELVES.map(([id]) => id);

/**
 * The shopping list. Rows come fresh things first, then by shelf.
 * home is true for what was in the kitchen already, and got for what has been checked off since.
 */
export function shoppingList(plates, { have = [], got = [], avoid = [] } = {}) {
  const { need, given } = needsOf(plates);
  const rows = Object.entries(need).filter(([id]) => resolve(id, avoid) !== 'oil').map(([id, units]) => {
    const food = FOODS[resolve(id, avoid)];
    const [, pack, days = null, [one, many] = []] = PACKS[id];
    const n = packsFor(id, units);
    const several = pack || n > 1;
    const name = (several ? many : one) ?? food.list ?? (several && food.pl ? food.pl : cap(food.n));
    return {
      id, name, n, days, shelf: FOODS[id].k, check: food.check,
      amount: pack ? `${n} ${plural(pack, n)}` : String(n), got: got.includes(id), home: have.includes(id) && !got.includes(id),
    };
  });
  rows.sort((a, b) => Number(b.days !== null) - Number(a.days !== null) || order.indexOf(a.shelf) - order.indexOf(b.shelf) || a.name.localeCompare(b.name));
  return { rows, given };
}

/** Grains that more than one plate uses, which only need cooking once. */
export function cookOnce(plates, avoid = []) {
  const uses = {};
  for (const p of plates) {
    const id = p.pick.base;
    if (id && FOODS[id].dryCups) (uses[id] ??= []).push(p);
  }
  return Object.entries(uses).filter(([, x]) => x.length > 1)
    .map(([id, x]) => ({ id, cups: x.reduce((sum, p) => sum + p.amounts.base * p.n, 0), plates: x.map((p) => plateName(p, avoid)) }));
}

/** The list as text, for a notes app or whoever is going to the store. */
export const listText = (rows) => rows.filter((r) => !r.home && !r.got).map((r) => `${r.amount} ${lower(r.name)}`).join('\n');

/**
 * What is still in the kitchen once a week is over: fresh things are gone, and so is anything that
 * was bought for it and mostly used.
 */
export function kitchenAfter(week, ctx) {
  const { need } = needsOf(measure(week.plates, ctx).filter(Boolean));
  return ctx.have.filter((id) => {
    if (!(id in need)) return true;
    if (!keeps(id)) return false;
    return !week.got.includes(id) || leftOver(id, need[id]) >= 0.3;
  });
}
