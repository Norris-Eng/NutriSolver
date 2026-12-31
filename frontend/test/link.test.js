import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DISH_CODES, FOOD_CODES, USUAL_CODES } from '../src/data/codes.js';
import { DISHES } from '../src/data/dishes.js';
import { USUALS } from '../src/data/usuals.js';
import { cleanUrl, coachHash, markOf, plateHash, readHash, weekHash } from '../src/engine/link.js';
import { suggest } from '../src/engine/suggest.js';
import { plan } from '../src/engine/week.js';
import { optionsFor } from '../src/engine/words.js';

test('coach links survive the trip, accents and emoji included', () => {
  for (const coach of [
    { name: 'Dana', protein: 35, size: 'regular', note: 'Message me if anything’s off', url: 'https://example.com/book', avoid: ['peanut', 'sesame'] },
    { name: 'Zoë & Søren 💪', protein: null, size: 'match', note: '', url: '', avoid: [] },
  ]) {
    const hash = coachHash(coach);
    assert.match(hash, /^c-[a-z2-7]+$/);
    assert.ok(hash.length < 420, `${hash.length} characters is too long for a QR code people can scan`);
    assert.deepEqual(readHash(`#${hash}`), { kind: 'coach', coach, plates: [] });
  }
});

test('plate links bring back the same plate', () => {
  for (const { id } of USUALS) {
    const plate = suggest({ usual: id, settings: {}, seed: 3 });
    const read = readHash(`#${plateHash(id, plate)}`);
    assert.equal(read.kind, 'plate');
    assert.equal(read.usual, id);
    assert.equal(read.dish, plate.dish);
    for (const [slot, food] of Object.entries(plate.pick)) assert.equal(read.pick[slot], food);
  }
});

test('a week survives the trip in a link short enough for a QR code', () => {
  const plates = plan(['chicken-rice', 'beef-tacos', 'spaghetti', 'pizza', 'oatmeal', 'turkey-sandwich', 'burger-fries', 'protein-bar'], { settings: {}, have: [] }, { counts: [1, 2, 3, 4, 5, 6, 7, 2] });
  const coach = { name: 'Dana', protein: 35, size: 'regular', note: 'Message me if anything’s off', url: 'https://example.com/book', avoid: ['peanut'] };
  const hash = coachHash(coach, plates);
  assert.ok(hash.length < 420, `${hash.length} characters`);
  assert.deepEqual(readHash(`#${hash}`), { kind: 'coach', coach, plates });
  assert.deepEqual(readHash(weekHash(plates)), { kind: 'week', plates });
  assert.equal(readHash(hash.slice(0, -4)).kind, 'broken');
  assert.equal(readHash(weekHash(plates).slice(0, -7)).kind, 'broken');
  assert.equal(readHash(weekHash([])).kind, 'broken');
  assert.notEqual(markOf(hash), markOf(coachHash(coach, plates.slice(1))));
  assert.equal(markOf(`#${hash}`), markOf(hash));
});

test('everything on the menu has a place in week links, and places never move', () => {
  const foods = new Set(DISHES.flatMap((d) => Object.keys(d.slots).flatMap((s) => optionsFor(d, s).map((o) => o.id))));
  for (const [codes, ids] of [[USUAL_CODES, USUALS.map((u) => u.id)], [DISH_CODES, DISHES.map((d) => d.id)], [FOOD_CODES, foods]]) {
    assert.equal(new Set(codes).size, codes.length);
    assert.ok(codes.length < 1023);
    for (const id of ids) assert.ok(codes.includes(id), `${id} needs a place at the end of its list in codes.js`);
  }
  // Links already sent count on these. If this fails, put the lists back in order and add at the end.
  assert.deepEqual([USUAL_CODES.slice(0, 56), DISH_CODES.slice(0, 27), FOOD_CODES.slice(0, 118)].map((x) => markOf(x.join())), ['4lingt', 'bcqxk0', '1xzwoo3']);
});

test('damaged, cut-short and invented links are refused', () => {
  const good = coachHash({ name: 'Dana', protein: 35 });
  assert.equal(readHash('').kind, 'none');
  assert.equal(readHash('#kitchen').kind, 'none');
  assert.equal(readHash(`#${good.slice(0, -5)}`).kind, 'broken');
  assert.equal(readHash(`#${good.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a'))}`).kind, 'broken');
  assert.equal(readHash('#c-!!!').kind, 'broken');
  assert.equal(readHash('#p-abc').kind, 'broken');
  assert.equal(readHash(`#${coachHash({ name: '   ', protein: 35 })}`).kind, 'broken');
});

test('a coach’s link can only be https, and never a script', () => {
  assert.equal(cleanUrl('dana.com/book'), 'https://dana.com/book');
  assert.equal(cleanUrl('https://dana.com/'), 'https://dana.com/');
  for (const bad of ['http://dana.com', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,hi', ' javascript:alert(1)', 'https://user:pass@dana.com', 'localhost', 'https://', '//', `https://a.com/${'x'.repeat(200)}`, '']) {
    assert.equal(cleanUrl(bad), '', bad);
  }
});

test('a coach’s name and note are kept to one short line of plain text', () => {
  const { coach } = readHash(`#${coachHash({ name: 'Da\u202Ena\n\tSmith', note: 'x'.repeat(500), protein: 400, size: 'huge' })}`);
  assert.equal(coach.name, 'Da na Smith');
  assert.equal(coach.note.length, 120);
  assert.equal(coach.protein, null);
  assert.equal(coach.size, 'match');
});
