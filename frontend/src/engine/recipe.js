import { DISH } from '../data/dishes.js';
import { FOODS } from '../data/foods.js';
import { gramsPerUnit, resolve } from './nutrition.js';
import { amount, cap, dryAmount, grams, list, lower, part, partsOf, phrase, spoons, title, totals } from './words.js';

const orderOf = (dish) => dish.order ?? Object.keys(dish.slots);

/** A stirred-together sauce, scaled to the amount on the plate. */
function sauceParts(part, n, avoid) {
  return part.parts.map(([id, x]) => {
    const real = resolve(id, avoid);
    const food = FOODS[real];
    const count = (x * n) / part.per;
    return { id: real, amount: spoons(count, food.u), name: food.n, grams: Math.round(gramsPerUnit(real) * count), check: food.check };
  });
}

const named = (rows) => rows.map((x) => `${x.amount} ${lower(x.name)}`);

/** "Stir together 1 tbsp peanut butter, … and a splash of warm water." */
function sauceStep(part, n, avoid, pot) {
  const rows = named(sauceParts(part, n, avoid));
  const late = part.late ? rows.splice(-part.late) : [];
  const cook = part.cook ?? 'Stir together {parts}.';
  // A tail that starts with "and" joins the list. One that starts with "with" follows it.
  const join = (items) => (part.tail?.startsWith('and ') ? `${items.join(', ')} ${part.tail}` : [list(items), part.tail].filter(Boolean).join(' '));
  return cook.replace('{all}', join([...pot, ...rows])).replace('{parts}', join(rows)).replace('{pot}', list(pot)).replace('{late}', list(late));
}

/**
 * Short cooking steps with the plate's real amounts written in. Anything that needs no cooking is
 * gathered into the last step, and one-pot dishes add their parts together, so most plates come
 * out at three to five lines.
 */
export function stepsFor(plate, avoid = []) {
  const dish = DISH[plate.dish];
  const parts = partsOf(plate, avoid);
  const say = (slot) => {
    const p = parts[slot];
    return `${phrase(p, plate.amounts[slot])}${p.cut ? ` (${p.cut})` : ''}`;
  };
  if (dish.steps) {
    const inside = (slot) => named(sauceParts(parts[slot], plate.amounts[slot], avoid));
    return dish.steps({ say: (slot) => phrase(parts[slot], plate.amounts[slot]), p: parts, inside, list }).filter(Boolean);
  }

  const steps = [], pot = [], cold = [];
  let sauce = [];
  let potAt = -1;

  const inPot = (p) => dish.pot?.includes(p.slot) && !p.pan && !(p.cold && p.k === 'staple');
  for (const slot of orderOf(dish)) if (parts[slot] && inPot(parts[slot])) pot.push(say(slot));

  for (const slot of orderOf(dish)) {
    const p = parts[slot];
    if (!p || inPot(p)) continue;
    const n = plate.amounts[slot];

    if (slot === 'sauce') {
      if (p.loose) sauce = named(sauceParts(p, n, avoid));
      else if (p.parts) {
        const cook = p.cook ?? '';
        steps.push(sauceStep(p, n, avoid, pot));
        sauce = [`the ${p.w}`];
        potAt = /\{(pot|all)\}/.test(cook) ? -1 : steps.length;
        continue;
      } else if (p.cold && !p.how) sauce = [say(slot)];
      if (sauce.length) continue;
      potAt = steps.length + 1;
    }
    if (p.cold && !p.how) {
      cold.push(say(slot));
      continue;
    }
    steps.push(p.how
      .replace('{x}', phrase(p, n)).replace('{a}', amount(p, n)).replace('{d}', dryAmount(p, n))
      .replace(/\{(\w+)\}/g, (_, other) => (parts[other] ? phrase(parts[other], plate.amounts[other]) : '')));
  }
  if (pot.length && potAt >= 0) {
    const raw = dish.pot.some((slot) => parts[slot]?.k === 'veg' && inPot(parts[slot]) && !parts[slot].leg);
    steps.splice(potAt, 0, `Stir in ${list(pot)} and ${raw ? 'cook until just tender, about 5 minutes' : 'heat through, about 3 minutes'}.`);
  }
  if (dish.end) steps.push(dish.end({ sauce: list(sauce), cold: list(cold), sauces: sauce, colds: cold, all: (...more) => list([...cold, ...sauce, ...more]), list, say, p: parts }));
  return steps.filter(Boolean);
}

/** The same plate, cooked several at a time. */
export const batch = (plate, count) => ({
  ...plate, oil: plate.oil * count, amounts: Object.fromEntries(Object.entries(plate.amounts).map(([slot, n]) => [slot, n * count])),
});

/** What to get out, with weights for people who use a scale. */
export function ingredientsFor(plate, avoid = []) {
  const dish = DISH[plate.dish];
  const parts = partsOf(plate, avoid);
  const rows = [];
  for (const slot of Object.keys(dish.slots)) {
    const p = parts[slot];
    if (!p) continue;
    const n = plate.amounts[slot];
    if (p.parts) rows.push(...sauceParts(p, n, avoid).map((x) => ({ ...x, name: cap(x.name), sauce: true })));
    else rows.push({ id: p.real, amount: amount(p, n), name: title(p, n), grams: grams(p, n, avoid), check: p.check });
  }
  if (plate.oil) rows.push({ id: 'oil', amount: spoons(plate.oil, 'tsp'), name: 'Cooking oil', grams: Math.round(plate.oil * FOODS.oil.g) });
  return rows;
}

/** What the steps call for beyond the ingredients: a squeeze of lime, broth to soak something in. */
export const alsoFor = ({ dish, pick }) => [...new Set([DISH[dish], ...Object.entries(pick).map(([slot, id]) => part(DISH[dish], slot, id))].flatMap((x) => x?.also ?? []))];

const ALSO = { lime: 'a squeeze of lemon or lime', broth: 'low-sodium vegetable broth for soaking', vinegar: 'a splash of vinegar', sugar: 'a pinch of sugar' };
export const alsoText = (plate) => list(alsoFor(plate).map((id) => ALSO[id]));

/** Things worth checking on a label, most often hidden egg, milk or fish. */
export function labelChecks(plate, avoid = []) {
  return ingredientsFor(plate, avoid).filter((r) => r.check).map((r) => ({ name: r.name, text: r.check }));
}

/** A fair guess at time, start to finish: the slowest part, some overlap, rounded up to 5. */
export function minutesFor(plate, avoid = []) {
  const times = Object.values(partsOf(plate, avoid)).filter(Boolean).map((p) => p.m ?? 1).sort((a, b) => b - a);
  const total = times[0] + times.slice(1).reduce((a, b) => a + b, 0) * 0.25 + (DISH[plate.dish].bake ?? 0);
  return Math.max(5, Math.ceil(total / 5) * 5);
}

/** Plain-text recipe for copying into notes or a message. */
export function recipeText(plate, name, avoid = [], count = 1, numbers = 'main') {
  const all = batch(plate, count);
  const also = alsoText(plate);
  const rows = [...ingredientsFor(all, avoid).map((r) => `${r.amount} ${lower(r.name)}`), ...(also ? [`Also: ${also}`] : [])];
  const steps = stepsFor(all, avoid).map((s, i) => `${i + 1}. ${s}`);
  const each = numbers === 'none' ? [] : ['', `${totals(plate.total, numbers).join(', ')}${count > 1 ? ' a plate' : ''}`];
  return [count > 1 ? `${name}, ${count} plates` : name, '', ...rows, '', ...steps, ...each].join('\n');
}
