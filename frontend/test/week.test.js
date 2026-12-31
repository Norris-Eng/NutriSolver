import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISHES } from '../src/data/dishes.js';
import { ALLERGENS, FOODS } from '../src/data/foods.js';
import { PACKS } from '../src/data/packs.js';
import { USUALS } from '../src/data/usuals.js';
import { allergensOf, isAllowed, shelfItems } from '../src/engine/nutrition.js';
import { alsoFor, batch, ingredientsFor, stepsFor } from '../src/engine/recipe.js';
import { refit, rng, suggest } from '../src/engine/suggest.js';
import { addMeal, change, count, emptyWeek, kitchenAfter, listText, measure, mend, needsOf, plan, remove, shoppingList, swapIn, usualDinners } from '../src/engine/week.js';
import { optionsFor, plateName } from '../src/engine/words.js';

const ctx = { settings: {}, have: [], taste: {}, made: 0 };
const dinners = USUALS.filter((u) => u.meals[0] === 'dinner').map((u) => u.id);
const without = (avoid) => ({ ...ctx, settings: { avoid } });

/** A different few dinners for each seed. */
function some(seed, n = 4) {
  const random = rng(seed), pool = [...dinners];
  return Array.from({ length: n }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

/** Things a recipe can call for in passing, and what has to be written down somewhere when it does. */
const IN_PASSING = [[/\b(lemon|lime)\b/, 'lime'], [/\bbroth\b/, 'broth'], [/\bvinegar\b/, 'vinegar'], [/\bsugar\b/, 'sugar'], [/\bgarlic\b(?! (powder|and ginger powder))/, 'fresh garlic']];

test('whatever a recipe calls for is in its ingredients, and on the list or assumed at home', () => {
  let read = 0;
  for (const avoid of [[], ['soy'], ['gluten']]) {
    for (const dish of DISHES) {
      const open = (slot) => optionsFor(dish, slot).filter(({ id }) => isAllowed(id, avoid));
      const slots = Object.keys(dish.slots);
      if (slots.some((slot) => slot !== 'boost' && !open(slot).length)) continue;
      const first = Object.fromEntries(slots.map((slot) => [slot, slot === 'boost' ? null : open(slot)[0].id]));
      for (const slot of slots) {
        for (const { id } of open(slot)) {
          const plate = { ...refit({ dish: dish.id, pick: { ...first, [slot]: id }, held: ['boost'] }, { ...without(avoid), usual: 'chicken-rice' }), n: 1 };
          const { need, given } = needsOf([plate]);
          const steps = stepsFor(plate, avoid).join(' ').toLowerCase().replace(/(lemon-|soy-)garlic sauce|garlic yogurt|garlicky/g, '');
          const written = [...ingredientsFor(plate, avoid).map((r) => r.id), ...alsoFor(plate)].map((x) => (x === 'balsamic' ? 'vinegar' : x));
          for (const [word, what] of IN_PASSING) {
            if (!word.test(steps)) continue;
            assert.ok(what in need || given.includes(what) || (what === 'vinegar' && 'balsamic' in need), `the list for ${plateName(plate)} has no ${what}: ${steps}`);
            assert.ok(written.includes(what), `the ingredients for ${plateName(plate)} have no ${what}: ${steps}`);
          }
          read += 1;
        }
      }
    }
  }
  assert.ok(read > 1200, `${read}`);
});

test('a planned week needs far fewer things from the store, and still gives people their meals', () => {
  let apart = 0, together = 0, strays = 0;
  const weeks = 24;
  for (let seed = 1; seed <= weeks; seed++) {
    const usuals = some(seed);
    const alone = usuals.map((usual) => ({ ...suggest({ ...ctx, usual, seed }), usual, n: 2 }));
    const planned = measure(plan(usuals, ctx, { seed }), ctx);
    assert.equal(planned.length, 4);
    apart += shoppingList(alone).rows.length;
    together += shoppingList(planned).rows.length;
    assert.ok(new Set(planned.map((p) => p.dish)).size >= 3, 'the same dish keeps coming up');
    for (const p of planned) {
      assert.ok(p.total.p >= p.target.p - 5, `${plateName(p)}: ${p.total.p.toFixed(0)} of ${p.target.p} g`);
      if (!USUALS.find((u) => u.id === p.usual).like.includes(p.dish)) strays += 1;
    }
  }
  assert.ok(together < apart * 0.7, `${(together / weeks).toFixed(1)} things to buy, against ${(apart / weeks).toFixed(1)} for the same meals picked one at a time`);
  assert.ok(strays <= 3, `${strays} plates weren’t the kind of meal that was asked for`);
});

test('the list covers every ingredient in the recipes', () => {
  for (const [seed, avoid] of [[1, []], [2, ['gluten']], [3, ['soy']], [4, ['sesame', 'peanut']], [5, ALLERGENS.map(([id]) => id)]]) {
    const usuals = [...some(seed, 3), 'pancakes', 'oatmeal', 'turkey-sandwich', 'protein-shake', 'ramen', 'cheese-crackers'];
    const plates = measure(plan(usuals, without(avoid), { seed, counts: [1, 2, 3, 4, 5] }), without(avoid));
    const { rows, given } = shoppingList(plates, { avoid });
    const used = {};
    for (const p of plates) {
      for (const r of ingredientsFor(batch(p, p.n), avoid)) {
        const shelf = FOODS[r.id].from ?? r.id;
        if (Array.isArray(shelf)) for (const id of shelf) assert.ok(rows.some((x) => x.id === id), `${id} for ${plateName(p)}`);
        else used[shelf] = (used[shelf] ?? 0) + r.grams;
      }
    }
    for (const [id, grams] of Object.entries(used)) {
      const row = rows.find((r) => r.id === id || FOODS[r.id].alt === id);
      if (!row) {
        assert.ok(given.includes(id), `${id} is in a recipe and not on the list`);
        continue;
      }
      const bought = row.n * PACKS[row.id][0] * FOODS[row.id].g;
      assert.ok(bought >= grams * 0.88 - 5, `${row.amount} ${row.name} is ${Math.round(bought)} g, and the recipes use ${grams} g`);
    }
  }
});

test('every shelf item can be bought, in a pack that holds at least one ordinary amount', () => {
  assert.deepEqual(Object.keys(PACKS).sort(), Object.keys(FOODS).filter((id) => FOODS[id].k).sort());
  for (const [id, [size, pack, days, names]] of Object.entries(PACKS)) {
    assert.ok(size >= Math.min(FOODS[id].t ?? 0, 2), `${id}: a pack holds ${size}`);
    assert.ok(typeof pack === 'string' && (days === undefined || days > 0), id);
    if (!pack) assert.ok(names?.length === 2 || FOODS[id].pl, `${id} needs a plural`);
  }
});

test('the list names what is really bought, and reads like one', () => {
  const plates = [{ usual: 'spaghetti', dish: 'fried-rice', pick: { base: 'white-rice', protein: 'edamame', veg: 'corn', sauce: 'soy-ginger', boost: null }, n: 2 }, { usual: 'oatmeal', dish: 'oats', pick: { base: 'oats', milk: 'pea-milk', protein: 'hemp', veg: 'banana', sauce: 'chia', boost: null }, n: 3 }];
  const list = (avoid) => shoppingList(measure(plates, without(avoid)).filter(Boolean), { avoid });
  assert.match(listText(list([]).rows), /1 bottle soy sauce/);
  assert.match(listText(list([]).rows), /^3 bananas/m);
  const text = listText(list(['gluten', 'sesame']).rows);
  assert.match(text, /gluten-free tamari/);
  assert.match(text, /gluten-free oats/);
  assert.doesNotMatch(text, /sesame|undefined|soy sauce/);
  assert.deepEqual(list([]).given, ['oil', 'vinegar']);
});

test('nothing anyone leaves out gets into their week, or their list', () => {
  for (const avoid of [...ALLERGENS.map(([id]) => [id]), ['soy', 'gluten'], ALLERGENS.map(([id]) => id)]) {
    const c = without(avoid);
    for (let seed = 1; seed <= 4; seed++) {
      let week = { ...emptyWeek(), plates: plan(some(seed), c, { seed }) };
      week = change(addMeal(week, 'pancakes', c, seed), 0, c, seed);
      assert.equal(week.plates.length, 5);
      for (const p of measure(week.plates, c)) {
        assert.ok(p, `a plate is ruled out without ${avoid}`);
        for (const id of Object.values(p.pick).filter(Boolean)) assert.deepEqual(allergensOf(id, avoid).filter((a) => avoid.includes(a)), [], `${plateName(p)} without ${avoid}`);
      }
    }
  }
});

test('changing one meal leaves the others alone, and doesn’t bring back what was turned down', () => {
  let week = { ...emptyWeek(), plates: plan(usualDinners({}), ctx, { seed: 5 }) };
  const names = new Set();
  const rest = week.plates.slice(1);
  for (let i = 0; i < 6; i++) {
    names.add(plateName(week.plates[0]));
    week = change(week, 0, ctx, i + 1);
    assert.deepEqual(week.plates.slice(1), rest);
  }
  assert.equal(names.size, 6);
  const { usual } = week.plates[1];
  week = change(week, 1, ctx, 1, 'pizza');
  assert.equal(week.plates[1].usual, 'pizza');
  assert.notEqual(usual, 'pizza');
});

test('more plates of a meal, fewer meals, and a swapped part', () => {
  let week = { ...emptyWeek(), plates: plan(['chicken-rice', 'beef-tacos'], ctx) };
  assert.deepEqual(count(week, 1).plates.map((p) => p.n), [3, 3]);
  assert.deepEqual(count(week, -1, 1).plates.map((p) => p.n), [2, 1]);
  assert.deepEqual(count(count(count(week, -1), -1), -1).plates.map((p) => p.n), [1, 1]);
  const [plate] = measure(week.plates, ctx);
  week = swapIn(week, 0, { ...plate, pick: { ...plate.pick, boost: null } });
  assert.equal(week.plates[0].pick.boost, null);
  assert.equal(remove(week, 0).plates.length, 1);
  assert.ok(needsOf(measure(count(week, 1).plates, ctx)).need[shelfItems(plate.pick.protein)[0]] > needsOf(measure(week.plates, ctx)).need[shelfItems(plate.pick.protein)[0]]);
});

test('new settings replace only the plates they rule out', () => {
  const week = { ...emptyWeek(), plates: plan(['chicken-rice', 'beef-tacos', 'spaghetti', 'chicken-curry'], ctx, { seed: 2 }) };
  const after = mend(week, without(['soy']));
  for (const [i, p] of after.plates.entries()) {
    const fine = measure([week.plates[i]], without(['soy']))[0];
    if (fine) assert.deepEqual(p, week.plates[i]);
    else assert.notEqual(plateName(p), plateName(week.plates[i]));
    assert.equal(p.usual, week.plates[i].usual);
  }
  assert.equal(mend(week, ctx), week);
});

test('after a week, what lasts is still in the kitchen and what doesn’t is gone', () => {
  const plate = { usual: 'chicken-rice', dish: 'rice-bowl', pick: { base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime', boost: 'edamame' }, n: 4 };
  const week = { ...emptyWeek(), plates: [plate], got: ['white-rice', 'edamame', 'tofu-sf', 'broccoli'] };
  const after = kitchenAfter(week, { ...ctx, have: ['white-rice', 'edamame', 'tofu-sf', 'broccoli', 'soy-sauce', 'spinach'] });
  assert.ok(after.includes('white-rice') && after.includes('soy-sauce') && after.includes('spinach'));
  assert.ok(!after.includes('tofu-sf') && !after.includes('broccoli'));
});
