import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanPlate } from '../src/engine/plate.js';
import { clean, isSaved, joinCoach, load, madePlate, myNumbers, openedOn, rated, save, setSettings, swappedFor, togglePlate } from '../src/engine/store.js';
import { suggest } from '../src/engine/suggest.js';

const plate = suggest({ usual: 'chicken-rice', settings: {}, seed: 1 });
const memory = () => {
  const kept = {};
  return { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
};

test('state comes back from storage as it went in', () => {
  const storage = memory();
  let state = load(storage);
  state = openedOn(madePlate(setSettings(state, { protein: 40, avoid: ['soy'] }), 'chicken-rice', plate), '2027-01-04');
  assert.equal(save(storage, state), true);
  assert.deepEqual(load(storage), state);
});

test('a browser that blocks storage still gets a working app', () => {
  const blocked = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  assert.deepEqual(load(blocked), clean(null));
  assert.equal(save(blocked, clean(null)), false);
});

test('damaged or outdated storage is repaired, never fatal', () => {
  const junk = clean({
    settings: { protein: 'lots', size: 'vast', avoid: ['soy', 'soy', 'kryptonite'], kitchenOnly: 'yes' },
    have: ['tofu-sf', 'chicken', 7, '__proto__'], taste: { 'tofu-sf': 99, nope: 1, tempeh: 'x' },
    saved: [null, { dish: 'gone' }, { usual: 'chicken-rice', dish: plate.dish, pick: plate.pick, made: -3 }, { usual: 'chicken-rice', dish: plate.dish, pick: { ...plate.pick, protein: 'chicken' } }],
    week: { plates: [{ usual: 'chicken-rice', dish: plate.dish, pick: plate.pick, n: 40, done: 'yes' }, { usual: 'chicken-rice', dish: 'gone' }], got: ['tofu-sf', 'chicken'], from: 7, link: 'javascript:alert(1)' },
    desk: { name: 'Dana\u202E', url: 'http://x.com', avoid: ['soy', 'kryptonite'], protein: 'x' }, opened: ['abc', '<b>', 4],
    now: { usual: 'nope' }, usual: { dinner: 'beef-tacos', lunch: 'nope', brunch: 'beef-tacos' }, coach: { name: 'Dana', url: 'javascript:alert(1)' }, days: ['today', '2027-01-04'], made: 1.5, swapped: [],
  });
  assert.deepEqual(junk.settings, { protein: null, size: 'match', avoid: ['soy'], no: [], kitchenOnly: false, numbers: 'main' });
  assert.deepEqual(junk.have, ['tofu-sf']);
  assert.deepEqual(junk.taste, { 'tofu-sf': 4 });
  assert.equal(junk.saved.length, 1);
  assert.equal(junk.saved[0].made, 0);
  assert.equal(junk.now, null);
  assert.deepEqual(junk.week.plates.map((p) => [p.dish, p.n, p.done, p.again]), [[plate.dish, 2, false, null]]);
  assert.deepEqual([junk.week.got, junk.week.from, junk.week.link], [['tofu-sf'], '', '']);
  assert.deepEqual([junk.desk.name, junk.desk.url, junk.desk.avoid, junk.desk.protein, junk.desk.week], ['Dana', '', ['soy'], null, null]);
  assert.deepEqual(junk.opened, ['abc']);
  assert.deepEqual(junk.usual, { dinner: 'beef-tacos' });
  assert.equal(junk.coach.url, '');
  assert.deepEqual(junk.days, ['2027-01-04']);
  for (const raw of [null, 3, 'x', [], { saved: 'x', have: 4, taste: 'y', days: {} }]) assert.ok(clean(raw).settings);
  assert.equal(cleanPlate({ usual: 'constructor', dish: 'toString', pick: {} }), null);
});

test('how many numbers to show survives, including from when it was only on or off', () => {
  const kept = (settings) => clean({ settings }).settings.numbers;
  assert.deepEqual([kept({}), kept({ hideNumbers: true }), kept({ hideNumbers: false }), kept({ numbers: 'all' }), kept({ numbers: 'most' }), kept({ numbers: 'all', hideNumbers: true })], ['main', 'none', 'main', 'all', 'main', 'all']);
  assert.deepEqual(clean({ settings: { no: ['tofu', 'tofu', 'tofu-sf', 'chicken', 3, '__proto__', 'mushrooms'] } }).settings.no, ['tofu', 'mushrooms']);
});

test('making a plate keeps it, counts it, and moves it to the top', () => {
  const other = suggest({ usual: 'beef-tacos', settings: {}, seed: 1 });
  let state = togglePlate(clean(null), 'chicken-rice', plate);
  assert.equal(state.saved[0].made, 0);
  state = madePlate(togglePlate(state, 'beef-tacos', other), 'chicken-rice', plate);
  assert.equal(state.saved.length, 2);
  assert.equal(state.saved[0].dish, plate.dish);
  assert.equal(state.saved[0].made, 1);
  assert.equal(state.made, 1);
  assert.equal(isSaved(togglePlate(state, 'chicken-rice', plate), plate), false);
});

test('ratings and swaps change taste a little at a time, within limits', () => {
  let state = clean(null);
  for (let i = 0; i < 20; i++) state = rated(state, plate, false);
  assert.equal(state.taste[plate.pick.protein], -4);
  state = swappedFor(clean(null), 'tempeh', 'seitan');
  assert.deepEqual(state.taste, { tempeh: -0.5, seitan: 0.5 });
  assert.deepEqual(state.swapped, { tempeh: 1 });
  assert.equal(swappedFor(clean(null), null, 'edamame').swapped.edamame, undefined);
  assert.equal(isSaved(rated(togglePlate(clean(null), 'chicken-rice', plate), plate, false), plate), false);
});

test('a coach who sets no targets leaves everyone with their own, and none are set to begin with', () => {
  const { desk } = clean(null);
  assert.deepEqual([desk.protein, desk.size, desk.avoid], [null, 'match', []]);
  const { settings } = joinCoach(setSettings(clean(null), { protein: 45, size: 'big' }), { ...desk, name: 'Dana' });
  assert.deepEqual([settings.protein, settings.size], [45, 'big']);
});

test('joining a coach sets protein and size, and can add to what is left out but never take away', () => {
  const state = joinCoach(setSettings(clean(null), { avoid: ['peanut'], protein: 25 }), { name: 'Dana', protein: 35, size: 'regular', avoid: ['soy'] });
  assert.equal(state.settings.protein, 35);
  assert.equal(state.settings.size, 'regular');
  assert.deepEqual(state.settings.avoid, ['peanut', 'soy']);
  assert.equal(joinCoach(state, { name: 'Sam', protein: null }).settings.protein, 35);
});

test('the numbers a tester can send are readable and contain nothing personal', () => {
  const state = madePlate(swappedFor(openedOn(clean(null), '2027-01-04'), 'tempeh', 'seitan'), 'chicken-rice', plate);
  assert.equal(myNumbers(state), 'Days opened: 1\nPlates made: 1\nWeeks shopped or cooked from: 0\nDifferent plates kept: 1\nMade more than once: 0\nMost swapped away: Tempeh (1)');
});
