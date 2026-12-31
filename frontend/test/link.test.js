import assert from 'node:assert/strict';
import { test } from 'node:test';
import { USUALS } from '../src/data/usuals.js';
import { cleanUrl, coachHash, plateHash, readHash } from '../src/engine/link.js';
import { suggest } from '../src/engine/suggest.js';

test('coach links survive the trip, accents and emoji included', () => {
  for (const coach of [
    { name: 'Dana', protein: 35, size: 'regular', note: 'Message me if anything’s off', url: 'https://example.com/book' },
    { name: 'Zoë & Søren 💪', protein: null, size: 'match', note: '', url: '' },
  ]) {
    const hash = coachHash(coach);
    assert.match(hash, /^c-[a-z2-7]+$/);
    assert.ok(hash.length < 420, `${hash.length} characters is too long for a QR code people can scan`);
    assert.deepEqual(readHash(`#${hash}`), { kind: 'coach', coach });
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
