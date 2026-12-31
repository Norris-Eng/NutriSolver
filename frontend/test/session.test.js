import assert from 'node:assert/strict';
import { test } from 'node:test';
import { USUALS } from '../src/data/usuals.js';
import { coachHash, plateHash } from '../src/engine/link.js';
import { another, begin, canGoBack, choose, contextOf, follow, keep, made, mealAt, plateOf, previous, rate, reopen, setUp, swap, tryCoach } from '../src/engine/session.js';
import { clean, setSettings } from '../src/engine/store.js';
import { swapsFor } from '../src/engine/suggest.js';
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

test('a coach can see what a client would see', () => {
  const session = tryCoach(begin(clean(null), '', evening), { name: 'Dana', protein: 40 }, 1);
  assert.equal(session.notice, 'coach');
  assert.equal(session.state.settings.protein, 40);
  assert.ok(plateOf(session).total.p >= 37);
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
