import { DISH } from '../data/dishes.js';
import { ALLERGENS, FOODS } from '../data/foods.js';
import { MEALS } from '../data/usuals.js';
import { cleanCoach } from './link.js';
import { USUAL } from './suggest.js';
import { optionsFor } from './words.js';

/**
 * Everything the app remembers. It lives in this browser and is never sent anywhere.
 * These are plain functions over a plain object, so they can be tested without a browser.
 */
const KEY = 'nutrisolver.1';
export const SIZES = ['match', 'light', 'regular', 'big'];
const allergens = ALLERGENS.map(([id]) => id);

const whole = (n, lo, hi, otherwise) => (Number.isInteger(n) && n >= lo && n <= hi ? n : otherwise);
const isFood = (id) => typeof id === 'string' && Object.hasOwn(FOODS, id);
const listOf = (value, ok) => (Array.isArray(value) ? [...new Set(value.filter(ok))] : []);
const tally = (value, lo, hi) => Object.fromEntries(Object.entries(value ?? {}).filter(([id, n]) => isFood(id) && Number.isFinite(n)).map(([id, n]) => [id, Math.min(hi, Math.max(lo, n))]));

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

/** Turns whatever was in storage, however old or damaged, into a state the app can use. */
export function clean(raw) {
  const s = raw?.settings ?? {};
  const now = cleanPlate(raw?.now);
  return {
    settings: {
      protein: whole(s.protein, 15, 60, null),
      size: SIZES.includes(s.size) ? s.size : 'match',
      avoid: listOf(s.avoid, (x) => allergens.includes(x)),
      kitchenOnly: s.kitchenOnly === true,
      hideNumbers: s.hideNumbers === true,
    },
    have: listOf(raw?.have, (id) => isFood(id) && FOODS[id].k),
    taste: tally(raw?.taste, -4, 4),
    saved: (Array.isArray(raw?.saved) ? raw.saved : [])
      .map((x) => ({ ...cleanPlate(x), made: whole(x?.made, 0, 9999, 0) })).filter((x) => x.dish).slice(0, 200),
    now: now && { ...now, at: Number.isFinite(raw.now.at) ? raw.now.at : 0 },
    seen: (Array.isArray(raw?.seen) ? raw.seen : []).map(cleanPlate).filter(Boolean).slice(-16),
    usual: Object.fromEntries(MEALS.map(([meal]) => [meal, raw?.usual?.[meal]]).filter(([, id]) => typeof id === 'string' && Object.hasOwn(USUAL, id))),
    coach: raw?.coach?.name ? cleanCoach(raw.coach) : null,
    days: listOf(raw?.days, (x) => /^\d{4}-\d\d-\d\d$/.test(x)).slice(-120),
    made: whole(raw?.made, 0, 99999, 0),
    swapped: tally(raw?.swapped, 0, 9999),
  };
}

export function load(storage) {
  try {
    return clean(JSON.parse(storage.getItem(KEY)));
  } catch {
    return clean(null);
  }
}

/** Returns false when the browser refuses, so the app can say that nothing will be remembered. */
export function save(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

const samePlate = (a, b) => a.dish === b.dish && Object.keys(DISH[a.dish].slots).every((slot) => (a.pick[slot] ?? null) === (b.pick[slot] ?? null));
export const isSaved = (state, plate) => state.saved.some((x) => samePlate(x, plate));

const nudge = (taste, id, by) => (id ? { ...taste, [id]: Math.min(4, Math.max(-4, (taste[id] ?? 0) + by)) } : taste);

export const setSettings = (state, change) => ({ ...state, settings: { ...state.settings, ...change } });
export const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function openedOn(state, day) {
  return state.days.includes(day) ? state : { ...state, days: [...state.days, day].slice(-120) };
}

/** Swapping something out is a small vote against it, and a small vote for what replaced it. */
export function swappedFor(state, from, to) {
  if (!from || from === to) return { ...state, taste: nudge(state.taste, to, 0.5) };
  return { ...state, taste: nudge(nudge(state.taste, from, -0.5), to, 0.5), swapped: { ...state.swapped, [from]: (state.swapped[from] ?? 0) + 1 } };
}

export function togglePlate(state, usual, plate) {
  if (isSaved(state, plate)) return { ...state, saved: state.saved.filter((x) => !samePlate(x, plate)) };
  return { ...state, saved: [{ ...cleanPlate({ ...plate, usual }), made: 0 }, ...state.saved] };
}

/** Made it. Keeps the plate and counts it. */
export function madePlate(state, usual, plate) {
  const old = state.saved.find((x) => samePlate(x, plate));
  const entry = old ? { ...old, made: old.made + 1 } : { ...cleanPlate({ ...plate, usual }), made: 1 };
  return { ...state, made: state.made + 1, saved: [entry, ...state.saved.filter((x) => x !== old)] };
}

/** "Would you have it again?" moves the protein most, since that is what people mean by it. */
export function rated(state, plate, again) {
  const by = again ? 1 : -1.5;
  let taste = nudge(state.taste, plate.pick.protein, by);
  for (const slot of ['veg', 'sauce']) taste = nudge(taste, plate.pick[slot], by / 3);
  const saved = again ? state.saved : state.saved.filter((x) => !samePlate(x, plate));
  return { ...state, taste, saved };
}

/** Joining a coach brings their protein and size with it. Allergens and kitchen stay as they were. */
export function joinCoach(state, coach) {
  const c = cleanCoach(coach);
  return { ...state, coach: c, settings: { ...state.settings, protein: c.protein ?? state.settings.protein, size: c.size } };
}

/** The pilot's only analytics: a few lines a tester can choose to copy and send. */
export function myNumbers(state) {
  const top = Object.entries(state.swapped).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${FOODS[id].n} (${n})`);
  return [
    `Days opened: ${state.days.length}`,
    `Plates made: ${state.made}`,
    `Different plates kept: ${state.saved.length}`,
    `Made more than once: ${state.saved.filter((x) => x.made > 1).length}`,
    `Most swapped away: ${top.join(', ') || 'nothing yet'}`,
  ].join('\n');
}
