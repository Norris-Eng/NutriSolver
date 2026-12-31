import { DISH } from '../data/dishes.js';
import { USUAL } from './suggest.js';
import { optionsFor } from './words.js';

/** A plate worth keeping, or null if any part of it is no longer on the menu. */
export function cleanPlate(p) {
  if (!p || !Object.hasOwn(USUAL, p.usual ?? '') || !Object.hasOwn(DISH, p.dish ?? '')) return null;
  const pick = {};
  for (const slot of Object.keys(DISH[p.dish].slots)) {
    const id = p.pick?.[slot] ?? null;
    if (id ? !optionsFor(DISH[p.dish], slot).some((o) => o.id === id) : slot !== 'boost') return null;
    pick[slot] = id;
  }
  return { usual: p.usual, dish: p.dish, pick, held: Array.isArray(p.held) && p.held.includes('boost') ? ['boost'] : [] };
}

export const samePlate = (a, b) => a.dish === b.dish && Object.keys(DISH[a.dish].slots).every((slot) => (a.pick[slot] ?? null) === (b.pick[slot] ?? null));

export const MOST_EACH = 7;

/**
 * A plate in a week: how many of it to make, whether that's done, and whether they'd have it again.
 * Its optional part stays put, so everyone who opens the week gets the same plate.
 */
export function weekPlate(p) {
  const plate = cleanPlate(p);
  if (!plate) return null;
  return {
    ...plate, held: ['boost'], n: Number.isInteger(p.n) && p.n >= 1 && p.n <= MOST_EACH ? p.n : 2,
    done: p.done === true, again: typeof p.again === 'boolean' ? p.again : null,
  };
}
