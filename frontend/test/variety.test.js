import assert from 'node:assert/strict';
import { test } from 'node:test';
import { USUALS } from '../src/data/usuals.js';
import { lacksLysine } from '../src/engine/solver.js';
import { suggest } from '../src/engine/suggest.js';
import { plateLine, plateName } from '../src/engine/words.js';
import { taps } from './taps.js';

test('tapping "Something else" keeps giving something else', () => {
  for (const { id } of USUALS) {
    const names = taps(id, 10).map((p) => `${plateName(p)} ${plateLine(p)}`);
    assert.equal(new Set(names).size, names.length, `${id} repeats: ${names.join(' / ')}`);
    const dishes = taps(id, 10).map((p) => p.dish);
    assert.ok(new Set(dishes).size >= 3, `${id} only offers ${[...new Set(dishes)]}`);
  }
});

test('no two usual meals open with the same plate', () => {
  const names = USUALS.map((u) => plateName(taps(u.id, 1)[0]));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test('what people like comes up more, and what they don’t comes up less', () => {
  const uses = (taste) => {
    let n = 0;
    for (let seed = 0; seed < 60; seed++) {
      const opener = suggest({ usual: 'chicken-rice', settings: {}, seed: 1 });
      if (suggest({ usual: 'chicken-rice', settings: {}, taste, recent: [opener], seed }).pick.protein === 'tempeh') n += 1;
    }
    return n;
  };
  const [liked, neutral, disliked] = [uses({ tempeh: 3 }), uses({}), uses({ tempeh: -3 })];
  assert.ok(liked > neutral && neutral > disliked, `${liked} > ${neutral} > ${disliked}`);
});

test('seitan nearly always arrives with a bean, pea or soy food beside it', () => {
  const seitan = USUALS.flatMap(({ id }) => taps(id, 12)).filter((p) => p.pick.protein === 'seitan');
  assert.ok(seitan.length > 5);
  assert.ok(seitan.filter((p) => lacksLysine(p.pick)).length <= seitan.length * 0.1);
});
