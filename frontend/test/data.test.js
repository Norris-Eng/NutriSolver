import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISH, DISHES, SLOT_LABELS } from '../src/data/dishes.js';
import { EMISSIONS } from '../src/data/emissions.js';
import { ALLERGENS, FOODS, KINDS, SHELVES, STARTER } from '../src/data/foods.js';
import { USDA } from '../src/data/usda.generated.js';
import { MEALS, USUALS } from '../src/data/usuals.js';
import { frac, optionsFor, part } from '../src/engine/words.js';

const foods = Object.entries(FOODS);
const recordsOf = (f) => [f.fdc, f.fiber, ...(f.mix ?? []).map(([id]) => id)].filter(Boolean);

test('every food and usual meal points at a real USDA record, and none is unused', () => {
  const used = new Set([...foods.flatMap(([, f]) => recordsOf(f)), ...USUALS.flatMap((u) => u.items.map(([id]) => id))]);
  for (const id of used) assert.ok(USDA[id], `FDC ${id} is missing from the snapshot`);
  assert.deepEqual(Object.keys(USDA).map(Number).filter((id) => !used.has(id)), []);
});

test('nothing that can land on a plate comes from an animal', () => {
  const animal = /\b(chicken|beef|pork|bacon|turkey|fish|salmon|tuna|shrimp|eggs?|milk|cheese|yogurt|butter|cream|honey|gelatin|whey|casein|lard|parmesan)\b/i;
  // Records whose USDA name trips the check but which are plant foods.
  const plants = {
    1999630: 'soy milk', 1945193: 'pea milk', 170173: 'coconut milk', 2707444: 'soy yogurt',
    172470: 'peanut butter', 168588: 'almond butter', 170189: 'sesame butter', 2663629: 'Beyond Beef, plant-based',
  };
  for (const [name, f] of foods) {
    for (const id of recordsOf(f)) {
      if (animal.test(USDA[id].d)) assert.ok(plants[id], `${name}: "${USDA[id].d}"`);
    }
  }
  const eaten = new Set(USUALS.flatMap((u) => u.items).filter(([, , co2]) => ['beef', 'pork', 'poultry', 'fish', 'eggs', 'milk', 'cheese'].some((x) => co2?.[x])).map(([id]) => id));
  for (const [name, f] of foods) assert.ok(!recordsOf(f).some((id) => eaten.has(id)), name);
});

test('what stands in for meat or cheese says to look for “vegan” on the pack', () => {
  // Some U.S. brands of each have egg or milk in them, and “plant-based” on the front doesn't rule that out.
  for (const id of [...KINDS.meats[1], 'bean-patty', 'vegan-cheese']) assert.match(FOODS[id].check ?? '', /“vegan”/, id);
});

test('USDA calories agree with their own protein, fat and carbs', () => {
  // Curry and chili powder are a third fiber, which carries few calories. Baking powder is mostly
  // minerals. Below about 25 calories, rounding and fruit acids swamp the sum.
  const odd = [170924, 171319, 172804];
  for (const [id, r] of Object.entries(USDA)) {
    const worked = 4 * r.p + 9 * r.f + 4 * r.c;
    if (r.kcal <= 25 || odd.includes(Number(id))) continue;
    assert.ok(Math.abs(worked - r.kcal) / r.kcal < 0.25, `${id} ${r.d}: ${r.kcal} vs ${worked.toFixed(0)}`);
  }
});

test('the other numbers are there, in the right units, and saturated fat is never more than all fat', () => {
  // USDA has no saturated fat for these: canned beans, grape tomatoes and nutritional yeast, all nearly fat free.
  const unknown = [321360, 2486564, 2644285, 2644286, 2644288, 2644289, 2644292];
  for (const [id, r] of Object.entries(USDA)) {
    for (const k of ['na', 'fe', 'ca']) assert.ok(typeof r[k] === 'number' || Number(id) === 2486564, `${id} ${r.d}: ${k}`);
    if (unknown.includes(Number(id))) assert.ok(r.sat === null && r.f < 6, `${id} ${r.d}`);
    else assert.ok(r.sat >= 0 && r.sat <= r.f + 0.1, `${id} ${r.d}: ${r.sat} of ${r.f}`);
  }
  // A few anyone can check against a label, per 100 g: sodium in milligrams, not grams.
  assert.ok(USDA[174277].na > 5000 && USDA[2695224].na < 60 && USDA[172442].na > 3000);
});

test('foods only refer to things that exist', () => {
  const allergens = ALLERGENS.map(([id]) => id);
  const shelves = SHELVES.map(([id]) => id);
  for (const [name, f] of foods) {
    assert.ok(f.k === null || shelves.includes(f.k), `${name}: shelf ${f.k}`);
    if (f.parts) {
      for (const [p] of f.parts) assert.ok(FOODS[p] && !FOODS[p].parts, `${name}: ${p}`);
      continue;
    }
    assert.ok(f.a.every((x) => allergens.includes(x)), `${name}: allergens`);
    assert.ok(f.g > 0 && f.buy, name);
    for (const x of [f.alt, ...[].concat(f.from ?? [])].filter(Boolean)) assert.ok(FOODS[x], `${name}: ${x}`);
    for (const x of Object.keys(f.co2 ?? {})) assert.ok(x in EMISSIONS, `${name}: ${x}`);
  }
  for (const u of USUALS) for (const [, , co2] of u.items) for (const x of Object.keys(co2 ?? {})) assert.ok(x in EMISSIONS, `${u.id}: ${x}`);
  for (const id of STARTER) assert.ok(FOODS[id].k, `starter: ${id} isn’t on a shelf`);
});

test('every amount is one a measuring cup, spoon or scale can show', () => {
  for (const [id, f] of Object.entries(FOODS)) if (f.q && (f.u === '' || f.u === 'medium' || f.u === 'large')) assert.ok(f.pl || f.n.endsWith('s'), `${id} needs a plural for two or more`);
  const eighths = new Set(['¼', '⅓', '½', '⅔', '¾', '']);
  for (const dish of DISHES) {
    for (const slot of Object.keys(dish.slots)) {
      for (const { id } of optionsFor(dish, slot)) {
        const p = part(dish, slot, id);
        assert.ok(p.q.length && p.t > 0, `${dish.id}/${id}`);
        assert.deepEqual(p.q, [...p.q].sort((a, b) => a - b), `${dish.id}/${id} amounts out of order`);
        for (const n of p.q) {
          const text = frac(n);
          assert.ok(eighths.has(text.replace(/^\d+/, '')) && text !== '0', `${dish.id}/${id}: ${n} -> ${text}`);
          const value = Number(text.match(/^\d+/)?.[0] ?? 0) + ({ '¼': 1 / 4, '⅓': 1 / 3, '½': 1 / 2, '⅔': 2 / 3, '¾': 3 / 4 }[text.at(-1)] ?? 0);
          assert.ok(Math.abs(value - n) < 1e-6, `${dish.id}/${id}: ${n} shown as ${text}`);
        }
      }
    }
  }
});

test('dishes and usual meals only use parts that are on their lists', () => {
  const meals = MEALS.map(([id]) => id);
  for (const dish of DISHES) {
    for (const [slot, options] of Object.entries(dish.slots)) {
      assert.ok(options.length && SLOT_LABELS[slot], `${dish.id}/${slot}`);
      const ids = optionsFor(dish, slot).map((o) => o.id);
      assert.equal(new Set(ids).size, ids.length, `${dish.id}/${slot} lists something twice`);
      for (const id of ids) assert.ok(FOODS[id], `${dish.id}/${slot}: ${id}`);
    }
    for (const slot of [...(dish.order ?? []), ...(dish.pot ?? [])]) assert.ok(dish.slots[slot], `${dish.id}: ${slot}`);
  }
  for (const u of USUALS) {
    assert.ok(u.meals.length && u.meals.every((m) => meals.includes(m)), u.id);
    for (const id of u.like) assert.ok(DISH[id], `${u.id} likes ${id}`);
    assert.ok(u.like.includes(u.first.dish), `${u.id} opens with a dish it doesn’t list`);
    const { dish, ...pick } = u.first;
    for (const slot of Object.keys(DISH[dish].slots)) {
      if (slot === 'boost' && !pick.boost) continue;
      assert.ok(optionsFor(DISH[dish], slot).some((o) => o.id === pick[slot]), `${u.id} opens with ${pick[slot]} as ${slot}`);
    }
    for (const slot of Object.keys(pick)) assert.ok(DISH[dish].slots[slot], `${u.id}: ${slot}`);
  }
});
