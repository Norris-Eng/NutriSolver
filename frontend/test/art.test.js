import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldOf } from '../src/art/fields.js';
import { plateArt } from '../src/art/plate.js';
import { DISHES } from '../src/data/dishes.js';
import { fit } from '../src/engine/suggest.js';
import { optionsFor } from '../src/engine/words.js';

const ctx = { usual: 'chicken-rice', settings: {} };

test('every part of every dish can be drawn', () => {
  for (const dish of DISHES) {
    const slots = Object.keys(dish.slots);
    const first = Object.fromEntries(slots.map((s) => [s, s === 'boost' ? null : optionsFor(dish, s)[0].id]));
    const plain = plateArt(fit(dish.id, first, ctx, { hold: true }), 'x');
    assert.ok(fieldOf(dish.id), `${dish.id} has no colour`);
    for (const slot of slots) {
      for (const { id } of optionsFor(dish, slot)) {
        if (Object.entries(first).some(([s, other]) => s !== slot && other === id)) continue; // the same food twice
        const art = plateArt(fit(dish.id, { ...first, [slot]: id }, ctx, { hold: true }), 'x');
        const name = `${dish.id}, ${slot} ${id}`;
        assert.doesNotMatch(art, /undefined|NaN|null/, name);
        assert.ok(art.length < 200_000, `${name} is ${art.length} characters`);
        // Milk is under the oats and in the shake. Everything else should change the picture.
        if (id !== first[slot] && slot !== 'milk') assert.notEqual(art, plain, `${name} looks like the first option`);
      }
    }
  }
});

test('a plate looks the same every time it is drawn', () => {
  const plate = fit('rice-bowl', { base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime', boost: null }, ctx);
  assert.equal(plateArt(plate, 'x'), plateArt(plate, 'x'));
});
