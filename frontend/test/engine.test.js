import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISH, DISHES } from '../src/data/dishes.js';
import { FOODS, STARTER } from '../src/data/foods.js';
import { USUALS } from '../src/data/usuals.js';
import { add, allergensOf, perUnit, resolve, zero } from '../src/engine/nutrition.js';
import { batch, ingredientsFor, minutesFor, recipeText, stepsFor } from '../src/engine/recipe.js';
import { fit, isPossible, mealsFrom, missingFrom, refit, swapsFor, targetFor, totalsFor, worthAdding } from '../src/engine/suggest.js';
import { compareLine } from '../src/engine/talk.js';
import { optionsFor, part, partsOf, plateLine, plateName } from '../src/engine/words.js';
import { taps } from './taps.js';

test('every plate reaches its protein, in amounts from the list', () => {
  for (const { id } of USUALS) {
    const target = targetFor(id);
    for (const plate of taps(id, 12)) {
      const name = `${id}: ${plateName(plate)}`;
      assert.ok(plate.total.p >= target.p - 3, `${name} has ${plate.total.p.toFixed(0)} g of ${target.p} g`);
      assert.ok(plate.total.p <= target.p + 15, `${name} overshoots: ${plate.total.p.toFixed(0)} g of ${target.p} g`);
      assert.ok(Math.abs(plate.total.kcal - target.kcal) < 260, `${name} has ${plate.total.kcal.toFixed(0)} calories of ${target.kcal.toFixed(0)}`);
      for (const [slot, n] of Object.entries(plate.amounts)) assert.ok(part(DISH[plate.dish], slot, plate.pick[slot]).q.includes(n), `${name}: ${n}`);
    }
  }
});

test('plates are less salty than the meals they stand in for, and none is a salt lick', () => {
  const middle = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const plates = USUALS.flatMap(({ id }) => taps(id, 12)).map((p) => p.total.na);
  assert.ok(middle(plates) < 0.8 * middle(USUALS.map(({ id }) => totalsFor(id).na)));
  assert.ok(Math.max(...plates) < 2000);
  assert.ok(plates.filter((na) => na > 1000).length < 0.2 * plates.length);
});

test('protein targets from 20 to 50 g are met at every size', () => {
  for (const { id, meals } of USUALS) {
    if (meals[0] === 'snack') continue;
    for (const protein of [20, 30, 40, 50]) {
      for (const size of ['match', 'light', 'regular', 'big']) {
        const [plate] = taps(id, 1, { settings: { protein, size } });
        // Fifty grams in 450 calories is a real ask, so the small size gets a little more room.
        const room = size === 'light' && protein === 50 ? 8 : 5;
        assert.ok(plate.total.p >= protein - room, `${id} ${protein} g ${size}: ${plateName(plate)} has ${plate.total.p.toFixed(0)} g`);
      }
    }
  }
});

test('the same seed always gives the same plate', () => {
  assert.deepEqual(taps('chicken-rice', 5), taps('chicken-rice', 5));
});

test('swapping any part keeps the rest of the plate and stays on target', () => {
  for (const { id } of USUALS) {
    const ctx = { usual: id, settings: {} };
    for (const plate of taps(id, 3)) {
      for (const slot of Object.keys(DISH[plate.dish].slots)) {
        for (const option of swapsFor(plate, slot, ctx)) {
          assert.equal(option.plate.pick[slot], option.id);
          for (const other of Object.keys(plate.pick)) {
            if (other !== slot && other !== 'boost') assert.equal(option.plate.pick[other], plate.pick[other], `${plateName(plate)}: swapping ${slot} moved ${other}`);
          }
          if (slot !== 'protein' && slot !== 'boost') {
            assert.ok(option.plate.total.p >= targetFor(id).p - 8, `${plateName(option.plate)} with ${option.id}: ${option.plate.total.p.toFixed(0)} g of ${targetFor(id).p}`);
          }
        }
      }
    }
  }
});

test('an extra someone chose, or refused, stays that way through other swaps', () => {
  const ctx = { usual: 'chicken-rice', settings: {} };
  const [plate] = taps('chicken-rice', 1);
  for (const boost of ['peanuts', null]) {
    const chosen = { ...fit(plate.dish, { ...plate.pick, boost }, ctx, { hold: true }), held: ['boost'] };
    for (const { plate: next } of swapsFor(chosen, 'protein', ctx)) assert.equal(next.pick.boost, boost);
    assert.equal(refit(chosen, { ...ctx, settings: { protein: 30 } }).pick.boost, boost);
  }
});

test('the extra steps aside when the same food becomes a main part', () => {
  let twins = 0;
  for (const dish of DISHES.filter((d) => d.slots.boost)) {
    const first = Object.fromEntries(Object.keys(dish.slots).map((slot) => [slot, slot === 'boost' ? null : optionsFor(dish, slot)[0].id]));
    for (const { id: boost } of optionsFor(dish, 'boost')) {
      for (const slot of Object.keys(dish.slots)) {
        if (slot === 'boost' || !optionsFor(dish, slot).some((o) => o.id === boost)) continue;
        const ctx = { usual: 'chicken-rice', settings: {} };
        const other = optionsFor(dish, slot).find((o) => o.id !== boost).id;
        const plate = refit({ dish: dish.id, pick: { ...first, [slot]: other, boost }, held: ['boost'] }, ctx);
        const options = swapsFor(plate, slot, ctx);
        assert.ok(options.every((o) => o.plate.amounts[slot] > 0), `${dish.id}: ${slot} with extra ${boost}`);
        assert.equal(options.find((o) => o.id === boost).plate.pick.boost, null);
        twins += 1;
      }
    }
  }
  assert.ok(twins > 10);
});

test('the starter bag makes the meals it says it makes, with nothing else needed', () => {
  assert.equal(STARTER.length, 21);
  assert.equal(mealsFrom(STARTER), 29);
  for (const usual of ['chicken-rice', 'spaghetti', 'burrito-bowl', 'eggs-toast', 'beef-tacos']) {
    for (const plate of taps(usual, 4, { have: STARTER, settings: { kitchenOnly: true } })) {
      assert.deepEqual(missingFrom(plate.pick, STARTER), [], `${usual}: ${plateName(plate)}`);
    }
  }
});

test('recipes read cleanly, name everything on the plate and add up to its numbers', () => {
  for (const dish of DISHES) {
    const slots = Object.keys(dish.slots);
    const most = Math.max(...slots.map((s) => optionsFor(dish, s).length));
    for (const avoid of [[], ['gluten']]) {
      if (!isPossible(dish, avoid)) continue;
      for (let i = 0; i < most; i++) {
        const pick = {};
        for (const slot of slots) {
          const open = optionsFor(dish, slot).filter((o) => !Object.values(pick).includes(o.id) && !allergensOf(o.id, avoid).some((a) => avoid.includes(a)));
          pick[slot] = open.length ? open[i % open.length].id : null;
        }
        if (slots.some((s) => s !== 'boost' && !pick[s])) continue;
        const plate = fit(dish.id, pick, { usual: 'chicken-rice', settings: { avoid } }, { hold: true });
        const name = plateName(plate, avoid);
        const steps = stepsFor(plate, avoid);
        const text = [name, plateLine(plate, avoid), ...steps].join(' ');

        assert.doesNotMatch(text, /undefined|null|NaN|\{|\}|\s\s|\(\)|,\s*[.,]|\band\s*[.,]|with\s*[.,]/, text);
        assert.ok(steps.length >= 2 && steps.length <= 7, `${name}: ${steps.length} steps`);
        for (const s of steps) assert.match(s, /^[A-Z].*\.$/, s);

        const rows = ingredientsFor(plate, avoid);
        const total = add(zero(), perUnit('oil'), plate.oil);
        for (const [slot, n] of Object.entries(plate.amounts)) add(total, perUnit(plate.pick[slot], avoid), n);
        assert.ok(Math.abs(total.p - plate.total.p) < 1e-6 && Math.abs(total.kcal - plate.total.kcal) < 1e-6, name);
        assert.ok(rows.every((r) => r.grams >= 0 && r.name && r.amount), name);
        for (const p of Object.values(partsOf(plate, avoid)).filter(Boolean)) {
          const words = [p.n, p.pl, p.s, p.w].filter(Boolean).map((w) => w.toLowerCase());
          const inSauce = p.parts?.every(([x]) => text.toLowerCase().includes(FOODS[resolve(x, avoid)].n.toLowerCase()));
          assert.ok(inSauce || words.some((w) => text.toLowerCase().includes(w)), `${name} never mentions ${p.n}: ${steps.join(' ')}`);
        }
        assert.ok(minutesFor(plate, avoid) >= 5 && minutesFor(plate, avoid) <= 60, name);
      }
    }
  }
});

test('plates are lighter on emissions than the meals they stand in for, unless those were nearly plants already', () => {
  // Flour, sugar and peanut butter are light to begin with. What the plate adds there is protein.
  const light = ['pancakes', 'muffin', 'pbj'];
  for (const { id, plants } of USUALS) {
    const before = totalsFor(id);
    if (before.co2 === null) continue;
    const [plate] = taps(id, 1);
    if (light.includes(id)) {
      assert.ok(before.co2 < 0.5 && plate.total.p > before.p * 1.5, id);
      assert.match(compareLine(plate, id), /higher emissions/, `${id} should say so`);
    } else assert.ok(plate.total.co2 < before.co2, `${id}: ${plate.total.co2.toFixed(2)} vs ${before.co2.toFixed(2)}`);
    assert.equal(/already made from plants/.test(compareLine(plate, id)), Boolean(plants), id);
  }
});

test('a few plain things already make dinner, and the next purchase named is the one that helps most', () => {
  const have = ['tofu-xf', 'white-rice', 'broccoli', 'soy-sauce'];
  assert.equal(mealsFrom(have), 2); // a rice bowl and fried rice
  const [first, ...rest] = worthAdding(have);
  assert.equal(mealsFrom([...have, first.id]), 2 + first.more);
  for (const x of rest) assert.ok(x.more <= first.more);
  assert.ok(!worthAdding(STARTER).some((x) => x.id === 'tofu-xf'), 'a second firmness of tofu is not a new meal');
  assert.ok(!worthAdding(have, ['gluten']).some((x) => x.id === 'seitan'));
});

test('cooking several at once multiplies everything and still reads like a recipe', () => {
  for (const { id } of USUALS) {
    for (const plate of taps(id, 3)) {
      const one = ingredientsFor(plate);
      for (const count of [2, 3, 6]) {
        const many = ingredientsFor(batch(plate, count));
        many.forEach((row, i) => assert.ok(Math.abs(row.grams - one[i].grams * count) <= count, `${row.name}: ${one[i].grams} g becomes ${row.grams} g`));
        const text = recipeText(plate, plateName(plate), [], count);
        assert.doesNotMatch(text, /undefined|NaN|null|[{}]|\b0 |\d\.\d/, text);
        assert.match(text, new RegExp(`, ${count} plates`));
      }
    }
  }
});
