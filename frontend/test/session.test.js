import assert from 'node:assert/strict';
import { test } from 'node:test';
import { USUALS } from '../src/data/usuals.js';
import { coachHash, plateHash, weekHash } from '../src/engine/link.js';
import {
  addToWeek, another, begin, canGoBack, check, choose, contextOf, cook, editWeek, follow, keep, lastChange, made, mealAt, nextWeek, plateOf, previous, rate, reopen,
  setUp, stopTrying, swap, tryLink, undoWeek, weekContext,
} from '../src/engine/session.js';
import { clean, setSettings } from '../src/engine/store.js';
import { swapsFor } from '../src/engine/suggest.js';
import { measure, plan, remove, shoppingList } from '../src/engine/week.js';
import { plateName } from '../src/engine/words.js';

const evening = new Date(2027, 0, 4, 18, 30);
const at = (hours) => new Date(evening.getTime() + hours * 3600e3);
const roundTrip = (session) => clean(JSON.parse(JSON.stringify(session.state)));

test('it opens on a meal for the time of day, with a plate already there', () => {
  assert.deepEqual([3, 8, 12, 18, 23].map(mealAt), ['snack', 'breakfast', 'lunch', 'dinner', 'snack']);
  const session = begin(clean(null), '', evening);
  assert.equal(session.usual, 'chicken-rice');
  assert.equal(plateName(plateOf(session)), 'Crispy tofu rice bowl');
  assert.equal(canGoBack(session), false);
});

test('coming back within half a day finds the same plate, swaps and all', () => {
  let session = begin(clean(null), '', evening);
  const edamame = swapsFor(plateOf(session), 'protein', contextOf(session)).find((o) => o.id === 'edamame');
  session = swap(session, 'protein', edamame, 1);
  const later = begin(clean({ ...roundTrip(session), now: { ...roundTrip(session).now, at: evening.getTime() } }), '', at(3));
  assert.deepEqual(plateOf(later).pick, plateOf(session).pick);
  assert.deepEqual(plateOf(later).amounts, plateOf(session).amounts);
});

test('the next evening starts with something new, for the meal chosen last time', () => {
  let session = choose(begin(clean(null), '', evening), 'beef-tacos', evening.getTime());
  const first = plateName(plateOf(session));
  session = begin(roundTrip(session), '', at(24));
  assert.equal(session.usual, 'beef-tacos');
  assert.notEqual(plateName(plateOf(session)), first);
});

test('"Something else" and back retrace the same plates', () => {
  let session = begin(clean(null), '', evening);
  const names = [plateName(plateOf(session))];
  for (let i = 1; i < 5; i++) {
    session = another(session, i);
    names.push(plateName(plateOf(session)));
  }
  assert.equal(new Set(names).size, 5);
  for (let i = 3; i >= 0; i--) {
    session = previous(session, 1);
    assert.equal(plateName(plateOf(session)), names[i]);
  }
  assert.equal(previous(session, 1), session);
});

test('leaving a meal and returning finds it as it was', () => {
  let session = another(begin(clean(null), '', evening), 5);
  const name = plateName(plateOf(session));
  session = choose(choose(session, 'spaghetti', 6), 'chicken-rice', 7);
  assert.equal(plateName(plateOf(session)), name);
  assert.equal(canGoBack(session), true);
});

test('a swap says which amounts moved, and is not a new turn', () => {
  const session = begin(clean(null), '', evening);
  const seitan = swapsFor(plateOf(session), 'protein', contextOf(session)).find((o) => o.id === 'seitan');
  const next = swap(session, 'protein', seitan, 1);
  assert.equal(next.turn, session.turn);
  assert.ok(next.changed.includes('protein'));
  assert.equal(next.state.swapped['tofu-sf'], 1);
  assert.equal(swap(next, 'protein', { id: 'seitan', plate: plateOf(next) }, 2), next);
});

test('new settings re-measure the plate, and replace it only when they must', () => {
  const session = begin(clean(null), '', evening);
  const leaner = setUp(session, (s) => setSettings(s, { protein: 30 }), 1);
  assert.equal(plateName(plateOf(leaner)), plateName(plateOf(session)));
  assert.ok(plateOf(leaner).total.p < plateOf(session).total.p);
  const noSoy = setUp(session, (s) => setSettings(s, { avoid: ['soy'] }), 1);
  assert.notEqual(plateName(plateOf(noSoy)), plateName(plateOf(session)));
});

test('a coach’s link sets things up once, and later changes survive a reload', () => {
  const hash = `#${coachHash({ name: 'Dana', protein: 35, size: 'regular' })}`;
  let session = begin(clean(null), hash, evening);
  assert.equal(session.notice, 'coach');
  assert.equal(session.state.settings.protein, 35);
  session = setUp(session, (s) => setSettings(s, { protein: 25 }), 1);
  const reloaded = begin(roundTrip(session), hash, evening);
  assert.equal(reloaded.notice, null);
  assert.equal(reloaded.state.settings.protein, 25);
});

test('a coach can see what a client would see, without touching their own plates', () => {
  const own = setUp(begin(clean(null), '#week', evening), (s) => setSettings(s, { avoid: ['soy'] }), 1);
  const trying = tryLink(own, coachHash({ name: 'Dana', protein: 40 }, danasWeek()), evening.getTime());
  assert.equal(trying.notice, 'coach');
  assert.equal(trying.state.settings.protein, 40);
  assert.deepEqual(trying.state.settings.avoid, []);
  assert.equal(trying.state.week.from, 'Dana');
  assert.ok(plateOf(trying).total.p >= 37);
  assert.deepEqual(another(trying, 5).mine, own.state);
  assert.deepEqual(stopTrying(another(trying, 5), evening.getTime()).state.week, own.state.week);
});

const danasWeek = () => plan(['chicken-rice', 'beef-tacos', 'spaghetti'], { settings: { protein: 35 }, have: [] }, { seed: 4 });

test('the week page starts with four dinners, and stays as it was left', () => {
  const session = begin(clean(null), '#week', evening);
  assert.equal(session.state.week.plates.length, 4);
  assert.equal(begin(clean(null), '', evening).state.week, null);
  const came = follow(begin(clean(null), '', evening), '#week', evening);
  assert.equal(came.state.week.plates.length, 4);
  assert.equal(follow(came, '#week', at(1)), came);
  assert.deepEqual(begin(roundTrip(session), '#week', at(30)).state.week, session.state.week);
  // It starts from what this person has been eating.
  const mine = choose(begin(clean(null), '', evening), 'enchiladas', 5);
  assert.equal(follow(mine, '#week', evening).state.week.plates.filter((p) => p.usual === 'enchiladas').length, 1);
});

test('checking things off the list fills the kitchen, and the next week starts from what is left', () => {
  let session = begin(clean(null), '#week', evening);
  const rows = (s) => shoppingList(measure(s.state.week.plates, weekContext(s)), { have: s.state.have, got: s.state.week.got }).rows;
  const all = rows(session);
  for (const r of all) session = check(session, r.id);
  assert.ok(rows(session).every((r) => r.got && !r.home));
  assert.equal(session.state.have.length, all.length);
  session = check(session, all[0].id);
  assert.equal(session.state.have.includes(all[0].id), false);

  const next = nextWeek(session, 7);
  assert.ok(next.state.have.length > 0 && next.state.have.length < all.length);
  assert.ok(rows(next).some((r) => r.home), 'nothing carried over');
  assert.deepEqual(next.state.week.plates.map((p) => p.usual).sort(), session.state.week.plates.map((p) => p.usual).sort());
  const names = (s) => s.state.week.plates.map((p) => plateName(p));
  assert.deepEqual(names(next).filter((n) => names(session).includes(n)), []);
  assert.deepEqual([undoWeek(next).state.week, undoWeek(next).state.have], [session.state.week, session.state.have]);
});

test('cooking from the week marks the plate, and remembers how many and whether to have it again', () => {
  let session = begin(clean(null), '#week', evening);
  const planned = session.state.week.plates[2];
  session = cook(session, 2, 9);
  assert.equal(session.cooking, 2);
  assert.deepEqual(plateOf(session).pick, planned.pick);
  session = rate(made(session), false);
  assert.deepEqual(session.state.week.plates.map((p) => [p.done, p.again]), [[false, null], [false, null], [true, false], [false, null]]);
  assert.equal(another(session, 10).cooking, null);
  const more = addToWeek(session, 11);
  assert.equal(more.state.week.plates.length, 5);
  assert.equal(undoWeek(editWeek(more, (w) => remove(w, 0), 'removed', 12)).state.week.plates.length, 5);
});

test('undo lasts until something else changes, so it can never take that with it', () => {
  const session = editWeek(begin(clean(null), '#week', evening), (w) => remove(w, 0), 'removed', 2);
  assert.equal(lastChange(session).after, 'removed');
  assert.equal(lastChange(another(session, 3)).after, 'removed'); // a new plate has nothing to do with the week
  assert.equal(undoWeek(session).state.week.plates.length, 4);
  for (const later of [check(session, 'lime'), made(cook(session, 0, 3)), setUp(session, (s) => ({ ...s, have: ['tofu-xf'] }), 4)]) {
    assert.equal(lastChange(later), null);
    assert.equal(undoWeek(later), later);
  }
});

test('reloading halfway through cooking for two still cooks for two', () => {
  const session = cook(begin(clean(null), '#week', evening), 1, evening.getTime());
  const later = begin(roundTrip(session), '#make', at(0.2));
  assert.deepEqual(plateOf(later).pick, plateOf(session).pick);
  assert.equal(later.cooking, 2);
  assert.equal(begin(roundTrip(another(session, evening.getTime())), '#make', at(0.2)).cooking, null);
});

test('a week from a coach opens once, on the week page, and survives a Home Screen relaunch', () => {
  const hash = `#${coachHash({ name: 'Dana', protein: 35, avoid: ['peanut'] }, danasWeek())}`;
  let session = begin(clean(null), hash, evening);
  assert.equal(session.state.week.from, 'Dana');
  assert.equal(session.state.week.plates.length, 3);
  assert.deepEqual(session.state.settings.avoid, ['peanut']);
  session = check(editWeek(session, (w) => remove(w, 0), '', 1), 'lime');
  const again = begin(roundTrip(session), hash, at(20));
  assert.deepEqual(again.state.week, session.state.week);
  assert.equal(again.notice, null);
  assert.equal(follow(again, hash, at(21)), again);
  // Their next week is new, though they aren't.
  const second = follow(again, `#${coachHash({ name: 'Dana', protein: 35, avoid: ['peanut'] }, danasWeek().slice(1))}`, at(100));
  assert.equal(second.state.week.plates.length, 2);
  assert.equal(second.notice, 'week');
  assert.deepEqual(undoWeek(second).state.week, session.state.week);
});

test('a week someone sends has nothing in it that this person leaves out', () => {
  const sent = danasWeek();
  const session = begin(clean({ settings: { avoid: ['soy', 'gluten'] } }), `#${weekHash(sent)}`, evening);
  assert.equal(session.notice, 'week');
  assert.equal(session.state.week.from, '');
  assert.deepEqual(session.state.week.plates.map((p) => p.usual), sent.map((p) => p.usual));
  assert.ok(measure(session.state.week.plates, weekContext(session)).every(Boolean));
  assert.ok(session.state.week.passed.length > 0);
});

test('a coach who leaves something out takes it out of the week someone already had', () => {
  const mine = begin(clean({ week: { plates: danasWeek() } }), '#week', evening);
  assert.ok(measure(mine.state.week.plates, { ...weekContext(mine), settings: { avoid: ['soy'] } }).includes(null), 'the week needs soy in it for this to mean anything');
  const joined = follow(mine, `#${coachHash({ name: 'Dana', protein: 35, avoid: ['soy'] })}`, evening);
  assert.equal(joined.state.week.plates.length, 3);
  assert.ok(measure(joined.state.week.plates, weekContext(joined)).every(Boolean));
});

test('going back to the first page keeps the plates already seen, and a new link starts over', () => {
  const dana = `#${coachHash({ name: 'Dana', protein: 35 })}`;
  const session = another(begin(clean(null), dana, evening), 5);
  for (const hash of ['', '#home', '#make', dana]) assert.equal(follow(session, hash, evening), session, hash);
  const other = follow(session, `#${coachHash({ name: 'Sam', protein: 40 })}`, evening);
  assert.equal(other.state.coach.name, 'Sam');
  assert.equal(other.state.settings.protein, 40);
  assert.equal(follow(session, '#c-nonsense', evening).notice, 'broken');
});

test('a shared plate opens as sent, unless it holds something you leave out', () => {
  const sent = plateOf(another(begin(clean(null), '', evening), 9));
  const hash = `#${plateHash('chicken-rice', sent)}`;
  const opened = begin(clean(null), hash, evening);
  assert.equal(opened.notice, 'shared');
  assert.deepEqual(plateOf(opened).pick, sent.pick);
  const opener = plateOf(begin(clean(null), '', evening));
  const blocked = begin(clean({ settings: { avoid: ['soy'] } }), `#${plateHash('chicken-rice', opener)}`, evening);
  assert.equal(blocked.notice, 'blocked');
  assert.ok(plateOf(blocked));
  assert.equal(begin(clean(null), '#c-broken', evening).notice, 'broken');
});

test('a week counts once, and only when something from it is bought or cooked', () => {
  let session = begin(clean(null), '#week', evening);
  assert.equal(session.state.weeks, 0, 'opening the page plans a week, which says nothing about anyone using it');
  const [first, second] = shoppingList(measure(session.state.week.plates, weekContext(session))).rows;
  session = check(session, first.id);
  session = check(editWeek(session, (w) => remove(w, 0), 'removed', 2), second.id);
  session = made(cook(session, 0, 3));
  assert.equal(session.state.weeks, 1);

  // A new week starts at nothing, taking it back changes nothing, and neither does a reload.
  const next = nextWeek(session, 4);
  assert.equal(next.state.weeks, 1);
  assert.equal(check(undoWeek(next), 'maple').state.weeks, 1);
  assert.equal(made(cook(begin(roundTrip(session), '#week', at(1)), 0, 5)).state.weeks, 1);
  assert.equal(made(cook(next, 0, 5)).state.weeks, 2);

  // Neither does saying something isn't at home after all, or cooking a plate that isn't in the week.
  const stocked = begin(clean({ have: ['soy-sauce'] }), '#week', evening);
  assert.equal(check(stocked, 'soy-sauce').state.weeks, 0);
  assert.equal(made(choose(begin(clean({ week: { plates: danasWeek() } }), '', evening), 'pancakes', 6)).state.weeks, 0);
});

test('plates can be kept, made, rated and opened again', () => {
  let session = begin(clean(null), '', evening);
  session = rate(made(keep(session)), true);
  assert.equal(session.state.saved.length, 1);
  assert.equal(session.state.saved[0].made, 1);
  assert.ok(session.state.taste['tofu-sf'] > 0);
  const [saved] = session.state.saved;
  assert.equal(plateName(plateOf(reopen(another(session, 3), saved, 4))), 'Crispy tofu rice bowl');
  const noSoy = setUp(session, (s) => setSettings(s, { avoid: ['soy'] }), 5);
  assert.equal(reopen(noSoy, saved, 6), null);
});

test('every usual meal opens with its own plate the first time', () => {
  let session = begin(clean(null), '', evening);
  for (const u of USUALS) {
    session = choose(session, u.id, 1);
    assert.equal(plateOf(session).dish, u.first.dish, u.id);
  }
});
