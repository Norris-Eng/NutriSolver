import { coachHash, markOf, readHash } from './link.js';
import { cleanPlate, samePlate } from './plate.js';
import { clean, joinCoach, madePlate, openedOn, rated, setSettings, swappedFor, togglePlate, weekUsed } from './store.js';
import { missingFrom, patch, refit, refitAnyway, suggest, USUAL } from './suggest.js';
import { addPlate, emptyWeek, kitchenAfter, measure, mend, plan, usualDinners } from './week.js';

/**
 * What is on screen: which usual meal, and the plates shown for it so far. Each function takes the
 * session and returns the next one. "now" is a time in milliseconds, which doubles as the seed.
 *
 * state    everything remembered between visits (store.js)
 * trails   usual id -> { plates, at }, so going back to a meal finds it as it was left
 * turn     goes up with each new plate, but not with a swap
 * changed  parts whose amount the last swap moved
 * cooking  how many plates to make, when this one was opened from the week
 * undo     the last change that can be taken back: { after: what it was, was, is }, each { week, have,
 *          settings }. If the plate on screen came along, "shown" has the trails before and after
 * mine     a coach's own state, kept aside while they look at what a client sees
 */
const FIRST = { breakfast: 'eggs-toast', lunch: 'turkey-sandwich', dinner: 'chicken-rice', snack: 'protein-bar' };
const HALF_DAY = 12 * 60 * 60 * 1000;

export const mealAt = (hour) => (hour < 4 ? 'snack' : hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 22 ? 'dinner' : 'snack');
export const plateOf = (session) => session.trails[session.usual].plates[session.trails[session.usual].at];
export const canGoBack = (session) => session.trails[session.usual].at > 0;

const merged = new WeakMap();
/** Settings as the engine wants them, with foods someone doesn't like next to their allergens. */
function rulesOf(settings) {
  if (!settings.no.length) return settings;
  if (!merged.has(settings)) merged.set(settings, { ...settings, avoid: [...settings.avoid, ...settings.no] });
  return merged.get(settings);
}
const about = (state) => ({ settings: rulesOf(state.settings), have: state.have, taste: state.taste, made: state.made });
export const contextOf = ({ usual, state }) => ({ usual, ...about(state) });
export const weekContext = ({ state }) => about(state);

function dayOf(date) {
  const two = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Puts a plate at the end of this meal's trail, or in place of the current one. */
function show(session, plate, now, { replace = false, changed = [] } = {}) {
  const { usual } = session;
  const trail = session.trails[usual] ?? { plates: [], at: -1 };
  const plates = [...trail.plates.slice(0, trail.at + (replace ? 0 : 1)), plate];
  const kept = cleanPlate({ ...plate, usual });
  return {
    ...session, changed, cooking: null,
    turn: replace ? session.turn : session.turn + 1,
    trails: { ...session.trails, [usual]: { plates, at: plates.length - 1 } },
    state: { ...session.state, now: { ...kept, at: now }, seen: replace ? session.state.seen : [...session.state.seen, kept].slice(-16) },
  };
}

const fresh = (session, now) => suggest({ ...contextOf(session), seed: now, recent: session.state.seen.slice(-12) });

/**
 * A coach's link stays in the address bar, and a Home Screen app opens with it every time. So a link
 * only counts as news the first time: later changes in Setup, and checks on the list, have to survive.
 */
const isNewCoach = (state, link) => link.kind === 'coach' && !(state.coach && coachHash(state.coach) === coachHash(link.coach));
const isNewWeek = (state, link, hash) => Boolean(link.plates?.length) && !state.opened.includes(markOf(hash));

/** Whatever someone leaves out has to leave their week too. */
const mended = (state, seed) => (state.week ? { ...state, week: mend(state.week, about(state), seed) } : state);

const receive = (state, link, hash, seed) => mended({
  ...state, opened: [...state.opened, markOf(hash)].slice(-12),
  week: { ...emptyWeek(), plates: link.plates, from: link.coach?.name ?? '', link: hash.replace(/^#/, '') },
}, seed);

const isWeekPage = (hash) => /^#?week$/.test(hash);

const planOf = ({ week, have, settings }) => ({ week, have, settings });
/** Notes a change that someone may want to take back. */
const noted = (session, before, after) => ({ ...session, undo: { after, was: planOf(before), is: planOf(session.state) } });
/** The change that can still be undone. Once anything else has moved, undoing it would lose that too. */
export const lastChange = ({ undo, state }) => (undo && Object.keys(undo.is).every((k) => undo.is[k] === state[k]) ? undo : null);

/** A first week needs no questions: four dinners, for meals this person has picked before if any. */
const firstWeek = (state, now) => ({ ...emptyWeek(), plates: plan(usualDinners(state), about(state), { seed: now }) });

export function begin(stored, hash = '', date = new Date()) {
  const now = date.getTime();
  const link = readHash(hash);
  let session = { state: mended(openedOn(stored, dayOf(date)), now), meal: mealAt(date.getHours()), usual: null, trails: {}, turn: 0, changed: [], notice: null, cooking: null, undo: null, mine: null };

  if (link.kind === 'broken') session.notice = 'broken';
  if (isNewCoach(session.state, link)) {
    session.state = mended(joinCoach(session.state, link.coach), now);
    session.notice = 'coach';
  }
  if (isNewWeek(session.state, link, hash)) {
    const before = session.state;
    session = { ...session, state: receive(before, link, hash, now), notice: session.notice ?? 'week' };
    if (before.week) session = noted(session, before, 'link');
  }
  if (isWeekPage(hash) && !session.state.week) session.state = { ...session.state, week: firstWeek(session.state, now) };

  let plate = null;
  const last = session.state.now;
  if (link.kind === 'plate') {
    session.usual = link.usual;
    const sent = { dish: link.dish, pick: link.pick, held: ['boost'] };
    plate = refit(sent, contextOf(session));
    session.notice = plate ? 'shared' : 'blocked';
    plate ??= patch(sent, contextOf(session));
  } else if (last && now >= last.at && now - last.at < HALF_DAY) {
    session.usual = last.usual;
    plate = refitAnyway(last, contextOf(session)); // someone may be halfway through cooking it
  }
  session.usual ??= session.state.usual[session.meal] ?? FIRST[session.meal];
  const next = show(session, plate ?? fresh(session, now), now);
  // Reloading halfway through cooking for two shouldn't halve the recipe.
  const planned = link.kind === 'none' && plate && next.state.week?.plates.find((p) => samePlate(p, plate));
  return planned ? { ...next, cooking: planned.n } : next;
}

/** A change of address while the app is open. Only a link that brings something new starts things over. */
export function follow(session, hash, date = new Date()) {
  const { state } = session;
  const link = readHash(hash);
  if (isWeekPage(hash) && !state.week) return { ...session, state: { ...state, week: firstWeek(state, date.getTime()) } };
  if (link.kind === 'none') return session;
  if (link.kind !== 'plate' && link.kind !== 'broken' && !isNewCoach(state, link) && !isNewWeek(state, link, hash)) return session;
  return { ...begin(state, hash, date), mine: session.mine };
}

export function choose(session, usual, now) {
  const { meals } = USUAL[usual];
  const meal = meals.includes(session.meal) ? session.meal : meals[0];
  const next = { ...session, usual, notice: null, state: { ...session.state, usual: { ...session.state.usual, [meal]: usual } } };
  if (!next.trails[usual]) return show(next, fresh(next, now), now);
  const back = { ...next, turn: next.turn + 1, changed: [] };
  return { ...back, state: { ...back.state, now: { ...cleanPlate({ ...plateOf(back), usual }), at: now } } };
}

export const another = (session, now) => show({ ...session, notice: null }, fresh(session, now), now);

export function previous(session, now) {
  const trail = session.trails[session.usual];
  if (!trail.at) return session;
  const next = { ...session, turn: session.turn + 1, changed: [], trails: { ...session.trails, [session.usual]: { ...trail, at: trail.at - 1 } } };
  return { ...next, state: { ...next.state, now: { ...cleanPlate({ ...plateOf(next), usual: next.usual }), at: now } } };
}

const moved = (before, after) => Object.keys(after.amounts).filter((s) => after.amounts[s] !== before.amounts[s] || after.pick[s] !== before.pick[s]);

/** option is one entry of swapsFor(): the plate as it would be with that part changed. */
export function swap(session, slot, option, now) {
  const before = plateOf(session);
  if (option.id === before.pick[slot]) return session;
  const after = { ...option.plate, held: slot === 'boost' ? ['boost'] : before.held ?? [] };
  const next = show(session, after, now, { replace: true, changed: moved(before, after) });
  return { ...next, state: swappedFor(next.state, before.pick[slot], option.id) };
}

/** Opens a saved plate, measured for today's settings. Null if it has an allergen they leave out. */
export function reopen(session, saved, now) {
  const next = { ...session, usual: saved.usual, notice: null };
  const plate = refitAnyway(saved, contextOf(next));
  return plate ? show(next, { ...plate, held: saved.held }, now) : null;
}

/** Applies a change to settings, kitchen or coach, then makes the plate on screen fit it, changing as little of it as it can. */
export function setUp(session, change, now) {
  const before = plateOf(session);
  const next = { ...session, state: mended(change(session.state), now), trails: {}, notice: null };
  const { settings, have } = next.state;
  const near = refit(before, contextOf(next)) ?? patch(before, contextOf(next));
  const kept = near && !(settings.kitchenOnly && missingFrom(near.pick, have).length);
  return show(next, kept ? { ...near, held: before.held } : fresh(next, now), now);
}

/**
 * "Don't suggest tofu again." The plate on screen keeps its dish, with something else in tofu's place.
 * Can be taken back, along with whatever it changed in the week.
 */
export function ruleOut(session, kind, now) {
  const before = plateOf(session);
  const state = mended(setSettings(session.state, { no: [...new Set([...session.state.settings.no, kind])] }), now);
  const next = { ...session, state, trails: {}, notice: null };
  const plate = patch(before, contextOf(next));
  const after = plate ? show(next, plate, now, { replace: true, changed: moved(before, plate) }) : show(next, fresh(next, now), now);
  const done = noted(after, session.state, 'ruled');
  return { ...done, undo: { ...done.undo, kind, shown: { was: session.trails, is: after.trails, now: session.state.now } } };
}

/** The same for the week a coach is putting together for someone. */
export function editDesk(session, change, now) {
  const { state } = session;
  const desk = change(state.desk, now);
  return { ...session, state: { ...state, desk } };
}

/** Shows a coach what a client sees, on a clean slate. Their own state waits in "mine", untouched. */
export const tryLink = (session, hash, now) => ({ ...begin(clean(null), `#${hash}`, new Date(now)), mine: session.state });
export const stopTrying = (session, now) => begin(session.mine, '', new Date(now));

/** Runs one of the functions in week.js on the week. Name the change to be able to undo it. */
export function editWeek(session, change, name, now) {
  const { state } = session;
  const next = { ...session, state: { ...state, week: change(state.week ?? emptyWeek(), about(state), now) } };
  return name ? noted(next, state, name) : next;
}

/** Whether the plate on screen is still the one the last change put there. */
export const stillShown = ({ undo, trails }) => Boolean(undo?.shown) && undo.shown.is === trails;

export function takeBack(session) {
  if (!lastChange(session)) return session;
  const { was, shown } = session.undo;
  const back = { ...session, undo: null, notice: null, state: { ...session.state, ...was } };
  return stillShown(session) ? { ...back, trails: shown.was, changed: [], turn: session.turn + 1, state: { ...back.state, now: shown.now } } : back;
}

/** Same meals, different plates. What was bought and used up is taken out of the kitchen. */
export function nextWeek(session, now) {
  const { state } = session;
  const old = state.week ?? emptyWeek();
  const have = kitchenAfter(old, about(state));
  const usuals = old.plates.length ? old.plates.map((p) => p.usual) : usualDinners(state);
  const plates = plan(usuals, { ...about(state), have }, { counts: old.plates.map((p) => p.n), seed: now, passed: old.plates });
  return noted({ ...session, notice: null, state: { ...state, have, week: { ...emptyWeek(), plates } } }, state, 'new');
}

/** Checking a row off says it's in the kitchen now. Clearing it says it isn't. */
export function check(session, id) {
  const { state } = session;
  const { got } = state.week;
  const off = got.includes(id) || state.have.includes(id);
  const without = (list) => list.filter((x) => x !== id);
  const next = { ...state, have: off ? without(state.have) : [...state.have, id], week: { ...state.week, got: off ? without(got) : [...got, id] } };
  return { ...session, state: off ? next : weekUsed(next) };
}

/** Opens one of the week's plates to cook, in the number planned. */
export function cook(session, at, now) {
  const planned = session.state.week.plates[at];
  const [plate] = measure([planned], about(session.state));
  if (!plate) return session;
  return { ...show({ ...session, usual: planned.usual, notice: null }, { ...plate, held: ['boost'] }, now), cooking: planned.n };
}

/** Puts the plate on screen in the week. */
export const addToWeek = (session, now) => editWeek(session, (week) => addPlate(week, session.usual, plateOf(session)), 'added', now);

const remember = (session, state) => ({ ...session, state });
export const keep = (session) => remember(session, togglePlate(session.state, session.usual, plateOf(session)));
export const made = (session) => remember(session, madePlate(session.state, session.usual, plateOf(session)));
export const rate = (session, again) => remember(session, rated(session.state, plateOf(session), again));
export const forget = (session, saved) => remember(session, { ...session.state, saved: session.state.saved.filter((x) => x !== saved) });
export const dismiss = (session) => ({ ...session, notice: null });
export const setNumbers = (session, numbers) => remember(session, setSettings(session.state, { numbers }));
/** They've seen how to put this on their Home Screen, or said no. */
export const asked = (session) => remember(session, { ...session.state, asked: true });
