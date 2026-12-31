import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISHES } from '../src/data/dishes.js';
import { ALLERGENS, FOODS } from '../src/data/foods.js';
import { USUALS } from '../src/data/usuals.js';
import { allergensOf, resolve } from '../src/engine/nutrition.js';
import { recipeText } from '../src/engine/recipe.js';
import { isPossible, refit, targetFor } from '../src/engine/suggest.js';
import { plateName } from '../src/engine/words.js';
import { taps } from './taps.js';

const allergens = ALLERGENS.map(([id]) => id);
const pairs = allergens.flatMap((a, i) => allergens.slice(i + 1).map((b) => [a, b]));

test('allergen filters never leak, and every pair still leaves meals to eat', () => {
  // Names to look for in the method, since a stray "splash of soy sauce" would be a leak too.
  const spoken = (avoid) => Object.entries(FOODS)
    .filter(([id, f]) => !f.parts && f.a.some((x) => avoid.includes(x)) && resolve(id) === id)
    .map(([id]) => FOODS[id].n.toLowerCase())
    .filter((n) => n !== 'pasta'); // chickpea and lentil pasta are fine without gluten
  for (const avoid of [...allergens.map((a) => [a]), ...pairs]) {
    const banned = spoken(avoid);
    for (const { id } of USUALS) {
      const shown = taps(id, 3, { settings: { avoid } });
      for (const plate of shown) {
        assert.ok(plate, `nothing for ${id} without ${avoid}`);
        for (const x of Object.values(plate.pick).filter(Boolean)) {
          assert.deepEqual(allergensOf(x, avoid).filter((a) => avoid.includes(a)), [], `${plateName(plate, avoid)} has ${x} without ${avoid}`);
        }
        const text = recipeText(plate, plateName(plate, avoid), avoid).toLowerCase();
        for (const word of banned) assert.ok(!text.includes(word), `${plateName(plate, avoid)} without ${avoid} mentions ${word}`);
        assert.ok(plate.total.p >= targetFor(id).p - 12, `${plateName(plate, avoid)} without ${avoid}: ${plate.total.p.toFixed(0)} g of ${targetFor(id).p}`);
      }
    }
  }
});

test('with every allergen switched off there are still meals', () => {
  assert.ok(DISHES.filter((d) => isPossible(d, allergens)).length >= 6);
  for (const { id } of USUALS) for (const plate of taps(id, 3, { settings: { avoid: allergens } })) assert.ok(plate, id);
});

test('re-solving drops a plate that a new allergen rules out', () => {
  const [plate] = taps('chicken-rice', 1);
  assert.equal(refit(plate, { usual: 'chicken-rice', settings: { avoid: ['soy'] } }), null);
  assert.ok(refit(plate, { usual: 'chicken-rice', settings: { avoid: ['treenut'] } }));
});
