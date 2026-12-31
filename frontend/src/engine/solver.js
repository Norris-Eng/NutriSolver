import { DISH } from '../data/dishes.js';
import { FOODS } from '../data/foods.js';
import { add, perUnit, zero } from './nutrition.js';
import { part } from './words.js';

/**
 * How far a plate is from what was asked, in one number. Lower is better.
 *
 * Falling short on protein is the failure people notice, so it is weighed heaviest. A little over
 * is fine, and so is being within 60 calories. Past that, calories pull harder the further out it is.
 */
const WEIGHT = { short: 0.35, over: 0.06, overGrace: 5, kcal: 0.9, kcalGrace: 60 };

export function fitCost(total, target) {
  const short = Math.max(0, target.p - total.p);
  const over = Math.max(0, total.p - target.p - WEIGHT.overGrace);
  const kcal = Math.max(0, Math.abs(total.kcal - target.kcal) - WEIGHT.kcalGrace) / 100;
  return WEIGHT.short * short * short + WEIGHT.over * over * over + WEIGHT.kcal * kcal * kcal;
}

/**
 * Keeps portions looking like portions. Vegetables and fruit are never the place to save 30
 * calories, so cutting them costs most and adding to them costs least.
 */
function portionCost(part, n) {
  const d = (n - part.t) / part.t;
  if (part.k === 'veg' || part.k === 'fruit') return (d < 0 ? 5 : 0.4) * d * d;
  if (part.k === 'base') return 2 * d * d;
  return 1.1 * d * d;
}

/** Oil for the pan: the dish's, plus any an option brings. */
export function oilFor(dish, parts) {
  return dish.oil + parts.reduce((n, p) => n + (p.oil ?? 0), 0);
}

/**
 * Finds the best amount of every part by trying each measurable combination (at most a few
 * thousand). Because it only ever tries amounts on the list, the answer is always something
 * you could measure: half a block, not 109.6 g.
 */
export function solve(dishId, pick, target, avoid = []) {
  const dish = DISH[dishId];
  const parts = Object.entries(pick).filter(([, id]) => id).map(([slot, id]) => part(dish, slot, id, avoid));
  const oil = oilFor(dish, parts);
  const fixed = add(zero(), perUnit('oil'), oil);

  const steps = parts.map((p) => {
    const unit = perUnit(p.id, avoid);
    return p.q.map((n) => ({ n, p: unit.p * n, kcal: unit.kcal * n, cost: portionCost(p, n) }));
  });

  let best = null;
  const chosen = new Array(parts.length);
  const walk = (i, p, kcal, cost) => {
    if (best && cost >= best.cost) return;
    if (i === parts.length) {
      const total = cost + fitCost({ p, kcal }, target);
      if (!best || total < best.cost) best = { cost: total, amounts: chosen.map((s) => s.n) };
      return;
    }
    for (const step of steps[i]) {
      chosen[i] = step;
      walk(i + 1, p + step.p, kcal + step.kcal, cost + step.cost);
    }
  };
  walk(0, fixed.p, fixed.kcal, 0);

  const amounts = {};
  const total = { ...fixed };
  parts.forEach((p, i) => {
    amounts[p.slot] = best.amounts[i];
    add(total, perUnit(p.id, avoid), best.amounts[i]);
  });
  return { dish: dishId, pick: { ...pick }, amounts, oil, total, cost: best.cost };
}

/**
 * Seitan is wheat gluten, which is short of lysine, and so are grains. A bean, pea or soy food on
 * the same plate fills the gap, so plates without one are marked down. Sauces are too small to count.
 */
export function lacksLysine(pick) {
  return pick.protein === 'seitan' && !Object.entries(pick).some(([slot, id]) => id && slot !== 'sauce' && FOODS[id].leg);
}
