import { ALLERGENS, FOODS } from '../data/foods.js';
import { MEALS } from '../data/usuals.js';
import { cleanCoach, LIMITS } from './link.js';
import { isKind } from './nutrition.js';
import { cleanPlate, samePlate, weekPlate } from './plate.js';
import { USUAL } from './suggest.js';
import { MOST } from './week.js';

/**
 * Everything the app remembers. It lives in this browser and is never sent anywhere.
 * These are plain functions over a plain object, so they can be tested without a browser.
 */
const KEY = 'nutrisolver.1'; // the app's first name. Changing it would lose what everyone has saved
export const SIZES = ['match', 'light', 'regular', 'big'];
/** How much of the arithmetic to show: none of it, protein and calories, or everything. */
export const NUMBERS = ['none', 'main', 'all'];
/** The places what's saved can be brought over from, once each (move.js). */
const PLACES = ['m', 'i', 'k'];
const allergens = ALLERGENS.map(([id]) => id);

const whole = (n, lo, hi, otherwise) => (Number.isInteger(n) && n >= lo && n <= hi ? n : otherwise);
const isFood = (id) => typeof id === 'string' && Object.hasOwn(FOODS, id);
const listOf = (value, ok) => (Array.isArray(value) ? [...new Set(value.filter(ok))] : []);
const tally = (value, lo, hi) => Object.fromEntries(Object.entries(value ?? {}).filter(([id, n]) => isFood(id) && Number.isFinite(n)).map(([id, n]) => [id, Math.min(hi, Math.max(lo, n))]));

const plates = (value, tidy, most) => (Array.isArray(value) ? value : []).map(tidy).filter(Boolean).slice(-most);
const isShelf = (id) => isFood(id) && FOODS[id].k;

function cleanWeek(w) {
  if (!Array.isArray(w?.plates)) return null;
  return {
    plates: plates(w.plates, weekPlate, MOST), got: listOf(w.got, isShelf), passed: plates(w.passed, cleanPlate, 12),
    from: typeof w.from === 'string' ? w.from.slice(0, LIMITS.name) : '', link: typeof w.link === 'string' && /^[cw]-[a-z2-7-]+$/.test(w.link) ? w.link : '', used: w.used === true,
  };
}

/** What a coach fills in to make their link. It stays put, so next week's takes less typing. */
export const cleanDesk = (d) => ({ ...cleanCoach(d), week: cleanWeek(d?.week) });

/** Turns whatever was in storage, however old or damaged, into a state the app can use. */
export function clean(raw) {
  const s = raw?.settings ?? {};
  const now = cleanPlate(raw?.now);
  return {
    settings: {
      protein: whole(s.protein, 15, 60, null),
      size: SIZES.includes(s.size) ? s.size : 'match',
      avoid: listOf(s.avoid, (x) => allergens.includes(x)),
      no: listOf(s.no, isKind),
      kitchenOnly: s.kitchenOnly === true,
      numbers: NUMBERS.includes(s.numbers) ? s.numbers : s.hideNumbers === true ? 'none' : 'main', // it was once only on or off
    },
    have: listOf(raw?.have, isShelf),
    taste: tally(raw?.taste, -4, 4),
    saved: (Array.isArray(raw?.saved) ? raw.saved : [])
      .map((x) => ({ ...cleanPlate(x), made: whole(x?.made, 0, 9999, 0) })).filter((x) => x.dish).slice(0, 200),
    now: now && { ...now, at: Number.isFinite(raw.now.at) ? raw.now.at : 0 },
    seen: plates(raw?.seen, cleanPlate, 16),
    usual: Object.fromEntries(MEALS.map(([meal]) => [meal, raw?.usual?.[meal]]).filter(([, id]) => typeof id === 'string' && Object.hasOwn(USUAL, id))),
    coach: raw?.coach?.name ? cleanCoach(raw.coach) : null,
    week: cleanWeek(raw?.week),
    desk: cleanDesk(raw?.desk),
    opened: listOf(raw?.opened, (x) => typeof x === 'string' && /^[a-z0-9]{1,7}$/.test(x)).slice(-12),
    days: listOf(raw?.days, (x) => /^\d{4}-\d\d-\d\d$/.test(x)).slice(-120),
    made: whole(raw?.made, 0, 99999, 0),
    weeks: whole(raw?.weeks, 0, 9999, 0),
    asked: raw?.asked === true,
    brought: listOf(raw?.brought, (x) => PLACES.includes(x)),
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

/** Reading window.localStorage can itself throw where storage is blocked. */
export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Nothing saved, and nothing brought back either: a Home Screen icon can still have the old things in its address. */
export const startOver = () => clean({ brought: PLACES });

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

/** The same plate in this week, if it's there. */
const inWeek = (state, plate, change) => state.week && { ...state.week, plates: state.week.plates.map((p) => (samePlate(p, plate) ? { ...p, ...change } : p)) };

/** A week counts once, when something on its list is checked off or a plate in it is made. Opening the page plans one, so that alone says nothing. */
export const weekUsed = (state) => (state.week.used ? state : { ...state, weeks: state.weeks + 1, week: { ...state.week, used: true } });

/** Made it. Keeps the plate, counts it, and marks it in the week. */
export function madePlate(state, usual, plate) {
  const old = state.saved.find((x) => samePlate(x, plate));
  const entry = old ? { ...old, made: old.made + 1 } : { ...cleanPlate({ ...plate, usual }), made: 1 };
  const next = { ...state, made: state.made + 1, saved: [entry, ...state.saved.filter((x) => x !== old)], week: inWeek(state, plate, { done: true }) };
  return state.week?.plates.some((p) => samePlate(p, plate)) ? weekUsed(next) : next;
}

/** "Would you have it again?" moves the protein most, since that is what people mean by it. */
export function rated(state, plate, again) {
  const by = again ? 1 : -1.5;
  let taste = nudge(state.taste, plate.pick.protein, by);
  for (const slot of ['veg', 'sauce']) taste = nudge(taste, plate.pick[slot], by / 3);
  const saved = again ? state.saved : state.saved.filter((x) => !samePlate(x, plate));
  return { ...state, taste, saved, week: inWeek(state, plate, { again }) };
}

/** Stays with the plates, and forgets the coach and their link. */
export const leaveCoach = (state) => ({ ...state, coach: null, week: state.week && { ...state.week, from: '', link: '' } });

/**
 * Joining a coach brings their protein and size with it. What they leave out is added to what this
 * person already leaves out, never taken from it.
 */
export function joinCoach(state, coach) {
  const c = cleanCoach(coach);
  const { protein, size, avoid } = state.settings;
  // The old week's link would bring its own coach back, so it goes. A target the coach leaves open stays this person's own.
  return { ...state, coach: c, week: state.week && { ...state.week, link: '' }, settings: { ...state.settings, protein: c.protein ?? protein, size: c.size === 'match' ? size : c.size, avoid: [...new Set([...avoid, ...c.avoid])] } };
}

/** The pilot's only analytics: a few lines a tester can choose to copy and send. */
export function myNumbers(state) {
  const top = Object.entries(state.swapped).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, n]) => `${FOODS[id].n} (${n})`);
  return [
    `Days opened: ${state.days.length}`,
    `Plates made: ${state.made}`,
    `Weeks shopped or cooked from: ${state.weeks}`,
    `Different plates kept: ${state.saved.length}`,
    `Made more than once: ${state.saved.filter((x) => x.made > 1).length}`,
    `Most swapped away: ${top.join(', ') || 'nothing yet'}`,
  ].join('\n');
}
