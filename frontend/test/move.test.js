import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME } from '../src/config.js';
import { weekHash } from '../src/engine/link.js';
import { arrive, bringOver, pack } from '../src/engine/move.js';
import { begin, keep, made, another, choose, plateOf, setUp } from '../src/engine/session.js';
import { clean, joinCoach, load, save, setSettings, startOver } from '../src/engine/store.js';
import { plan } from '../src/engine/week.js';

const evening = new Date('2027-01-04T18:30:00');
const week = { plates: plan(['chicken-rice', 'beef-tacos', 'pizza'], { settings: {}, have: [] }, { seed: 4 }).map((p, i) => ({ ...p, n: 2, done: i === 0 })), got: ['lime'], used: true };

/** Someone who has used it for a while: a coach with an accent and an emoji, allergies, dislikes, plates and a week. */
function regular() {
  let s = begin(clean({ days: ['2027-01-01', '2027-01-03'], week, have: ['tofu-sf'], weeks: 2, swapped: { tempeh: 3 } }), '', evening);
  s = setUp(s, (x) => setSettings(joinCoach(x, { name: 'Zoë 💪', protein: 40, size: 'match' }), { avoid: ['soy'], no: ['mushrooms'], numbers: 'none' }), 1);
  for (const [at, usual] of ['pizza', 'beef-tacos', 'burger-fries'].entries()) s = (at ? keep : made)(choose(s, usual, evening.getTime() + at));
  return s.state;
}

/** A browser at an address, with what it has stored there. */
function browser(href, stored = null, installed = false) {
  const kept = {}, url = new URL(href);
  const storage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
  if (stored) save(storage, stored);
  const went = [];
  const location = { ...Object.fromEntries(['hash', 'hostname', 'origin', 'pathname', 'search'].map((k) => [k, url[k]])), replace: (to) => went.push(to) };
  const history = { state: { view: 'plates' }, replaceState(state, _, to) { this.state = state; location.hash = new URL(to, href).hash; } };
  return { location, history, storage, installed, went, state: () => load(storage) };
}

/** The way the page at the old address packs it (moved.test.js runs the page itself). */
const sent = (from, state, rest = '') => `${HOME}#${from}-${Buffer.from(JSON.stringify(state)).toString('base64url')}.${rest}`;
const without = (state) => ({ ...state, brought: [] });

test('everything saved at the old address arrives, once', async () => {
  const old = regular();
  assert.ok(old.saved.length === 3 && old.made === 1 && old.coach.name === 'Zoë 💪', 'there should be something to lose');
  const b = browser(sent('m', old));
  assert.deepEqual(await arrive(b), { moved: true });
  assert.deepEqual(without(b.state()), without(old));
  assert.equal(b.location.hash, '');
  assert.deepEqual(b.history.state, { view: 'plates' }, 'the page people were on');

  // They remove a plate, then open an old link again. It shouldn't come back.
  save(b.storage, { ...b.state(), saved: b.state().saved.slice(1) });
  const again = { ...browser(sent('m', old)), storage: b.storage };
  assert.deepEqual(await arrive(again), {});
  assert.equal(load(b.storage).saved.length, 2);
  assert.equal(again.location.hash, '');
});

test('what someone already did at the new address stays', async () => {
  const old = regular();
  let s = begin(clean(null), '#week', evening);
  assert.ok(s.state.week && !s.state.week.used, 'a week the app planned by itself');
  s = keep(choose(setUp(s, (x) => setSettings(x, { protein: 30, avoid: ['peanut'] }), 1), 'chicken-rice', evening.getTime() + 60000));
  const b = browser(sent('m', old), s.state);
  await arrive(b);
  const now = b.state();
  assert.equal(now.settings.protein, 30);
  assert.equal(now.settings.numbers, 'none', 'numbers someone hid stay hidden');
  assert.deepEqual(now.settings.avoid.toSorted(), ['peanut', 'soy'], 'an allergy is never dropped');
  assert.deepEqual(now.settings.no, ['mushrooms']);
  assert.deepEqual(now.saved.map((x) => x.usual), ['chicken-rice', ...old.saved.map((x) => x.usual)]);
  assert.equal(now.now.usual, 'chicken-rice');
  assert.deepEqual(now.week, old.week, 'a week someone is shopping from beats one nobody asked for');
  assert.equal(now.coach.name, 'Zoë 💪');

  // Once they've used the new one, or opened one from a link, that's the one they want.
  for (const mine of [{ ...s.state.week, used: true }, { ...s.state.week, link: 'w-abc' }]) assert.deepEqual(bringOver({ ...s.state, week: mine }, old, 'm').week, mine);
  // Unless it's the same link, which the other place is further along with.
  const further = { ...old.week, link: 'w-abc' };
  assert.deepEqual(bringOver({ ...s.state, week: { ...s.state.week, link: 'w-abc' } }, { ...old, week: further }, 'k').week, further);
});

test('a plate saved in both places is kept once, and counts add up', () => {
  const old = regular();
  const both = bringOver({ ...old, saved: old.saved.slice(0, 2) }, old, 'm');
  assert.equal(both.saved.length, 3);
  assert.deepEqual([both.made, both.weeks, both.swapped.tempeh, both.days.length], [2, old.weeks * 2, old.swapped.tempeh * 2, old.days.length]);
});

test('a Home Screen icon starts with what the browser had, and opens where it was added', async () => {
  const old = regular(), link = weekHash(week.plates);
  const packed = await pack(old);
  assert.match(packed, /^k-[\w-]+\.$/);
  assert.ok(packed.length < 2000, `${packed.length} characters is a lot for an address`);
  const icon = browser(`${HOME}#${packed}${link}`, null, true);
  assert.deepEqual(await arrive(icon), {}, 'nothing to announce');
  assert.deepEqual(without(icon.state()), { ...without(old), seen: [] });
  assert.equal(icon.location.hash, `#${link}`);

  // An icon opens at the same address every time, so it has to leave later changes alone.
  save(icon.storage, { ...icon.state(), saved: [] });
  const next = { ...browser(`${HOME}#${packed}`, null, true), storage: icon.storage };
  await arrive(next);
  assert.deepEqual(load(icon.storage).saved, []);
});

test('in a browser that address is offered, not taken', async () => {
  const mine = keep(another(begin(clean(null), '', evening), 5)).state;
  const b = browser(`${HOME}#${await pack(regular())}`, mine);
  const { carried, ...rest } = await arrive(b);
  assert.deepEqual(rest, {});
  assert.deepEqual(b.state(), mine);
  assert.equal(b.location.hash, '', 'or it would be sent on again');
  assert.equal(bringOver(mine, carried, 'k').saved.length, 4);
  // With nothing in it to miss, there's nothing to ask.
  const visitor = begin(clean(null), '', evening);
  assert.ok(plateOf(visitor));
  assert.deepEqual(await arrive(browser(`${HOME}#${await pack(visitor.state)}`)), {});
});

test('the page an iPhone is moved from asks to be added again', async () => {
  const b = browser(sent('i', { ...regular(), asked: true }));
  assert.deepEqual(await arrive(b), { moved: true });
  assert.equal(b.state().asked, false);
  // Its plates and the browser's were kept apart, so both come along.
  const other = { ...browser(sent('m', { ...clean(null), have: ['tempeh'] })), storage: b.storage };
  assert.deepEqual(await arrive(other), { moved: true });
  assert.deepEqual(load(b.storage).have.toSorted(), ['tempeh', 'tofu-sf']);
});

test('starting over is final', async () => {
  const packed = await pack(regular());
  for (const [hash, installed] of [[sent('m', regular()), false], [sent('i', regular()), false], [`${HOME}#${packed}`, true], [`${HOME}#${packed}`, false]]) {
    const b = browser(hash, startOver(), installed);
    assert.deepEqual(await arrive(b), {});
    assert.deepEqual(b.state(), startOver());
  }
  assert.deepEqual(without(startOver()), without(clean(null)));
});

test('a damaged one is dropped, and the rest of the address still opens', async () => {
  const link = weekHash(week.plates);
  const packed = await pack(regular());
  for (const bad of ['m-', 'm-AAAA.', 'm-e30', `m-${Buffer.from('{"saved":').toString('base64url')}.`, 'i-_w.', 'k-AAAA.', `${packed.slice(0, 90)}.`, 'k-.']) {
    const b = browser(`${HOME}#${bad}${bad.endsWith('.') ? link : ''}`, null, true);
    await arrive(b);
    assert.deepEqual(without(b.state()), without(clean(null)), bad);
    assert.equal(b.location.hash, bad.endsWith('.') ? `#${link}` : '', bad);
  }
  for (const other of ['', '#week', `#${link}`, '#make', '#kitchen', '#mine', '#p-abc']) {
    const b = browser(HOME + other);
    assert.deepEqual(await arrive(b), {});
    assert.equal(b.location.hash, other);
  }
});

test('http and www lead to the one address, link and all', async () => {
  for (const from of ['http://yournewusual.com/', 'https://www.yournewusual.com/', 'http://www.yournewusual.com/']) {
    const b = browser(`${from}#w-abc`);
    assert.deepEqual(await arrive(b), { leaving: true });
    assert.deepEqual(b.went, [`${HOME}#w-abc`]);
  }
  for (const stay of [HOME, 'http://localhost:5173/', 'https://norris-eng.github.io/NutriSolver/', 'https://notyournewusual.com/']) {
    const b = browser(stay);
    await arrive(b);
    assert.deepEqual(b.went, [], stay);
  }
});

test('a browser that blocks storage, or keeps nothing, still opens', async () => {
  const b = browser(sent('m', regular(), 'week'));
  const storage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  for (const blocked of [storage, null]) {
    assert.deepEqual(await arrive({ ...b, storage: blocked }), {});
    assert.equal(b.location.hash, '#week');
    b.location.hash = new URL(sent('m', regular(), 'week')).hash;
  }
});

test('an older iPhone that can’t squeeze it keeps a plain address', async () => {
  const own = globalThis.CompressionStream;
  try {
    for (const broken of [undefined, class { constructor() { throw new TypeError('deflate-raw'); } }]) {
      globalThis.CompressionStream = broken;
      assert.equal(await pack(regular()), '');
    }
  } finally {
    globalThis.CompressionStream = own;
  }
});
