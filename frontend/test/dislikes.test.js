import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALLERGENS, FOODS, KINDS } from '../src/data/foods.js';
import { USUALS } from '../src/data/usuals.js';
import { isAllowed, isKind, kindName, kindOf } from '../src/engine/nutrition.js';
import { recipeText } from '../src/engine/recipe.js';
import { plateHash } from '../src/engine/link.js';
import { begin, choose, contextOf, cook, editWeek, lastChange, made, plateOf, reopen, ruleOut, setUp, stillShown, swap, takeBack, weekContext } from '../src/engine/session.js';
import { clean, setSettings } from '../src/engine/store.js';
import { anythingFits, patch, rng, suggest, swapsFor, targetFor } from '../src/engine/suggest.js';
import { measure, plan } from '../src/engine/week.js';
import { plateName } from '../src/engine/words.js';
import { taps } from './taps.js';

const allergens = ALLERGENS.map(([id]) => id);
/** Everything someone could rule out, from a plate or from Setup. */
const kinds = [...new Set(Object.keys(FOODS).filter((id) => FOODS[id].k || FOODS[id].parts).map(kindOf))];
const unwanted = (plate, avoid) => Object.values(plate.pick).filter((id) => id && !isAllowed(id, avoid));
const evening = new Date(2027, 0, 4, 18, 30);
const start = (settings = {}, hash = '') => begin(clean({ settings }), hash, evening);
const roundTrip = (session) => clean(JSON.parse(JSON.stringify(session.state)));

test('kinds of food have names, stand for real foods, and can’t be mistaken for allergens', () => {
  for (const [kind, [name, foods]] of Object.entries(KINDS)) assert.ok(name && foods.length && foods.every((id) => FOODS[id]), kind);
  for (const kind of kinds) {
    assert.ok(isKind(kind) && kindName(kind), kind);
    assert.ok(!allergens.includes(kind), kind);
  }
  assert.deepEqual(['tofu-sf', 'silken-sauce', 'raw-carrots', 'maple-top', 'bean-patty', 'chickpeas', 'peas-carrots'].map(kindOf), ['tofu', 'tofu', 'carrots', 'maple', 'beans', 'chickpeas', 'peas-carrots']);
  assert.deepEqual(['tofu-sf', 'raw-carrots', 'kryptonite', 'toString', 7].map(isKind), [false, false, false, false, false]);
  // Inside a sauce or a mix counts too.
  for (const [id, kind] of [['creamy-tofu', 'tofu'], ['peas-carrots', 'carrots'], ['salad', 'tomatoes'], ['spicy-mayo', 'hot-sauce'], ['oat-pancakes', 'banana'], ['creamy-bean', 'beans']]) assert.equal(isAllowed(id, [kind]), false, id);
  assert.equal(isAllowed('tempeh', ['tofu']), true);
});

test('any one food can go, and every meal still has a plate that reaches its protein without it', () => {
  for (const [i, kind] of kinds.entries()) {
    for (const [j, { id }] of USUALS.entries()) {
      if ((i + j) % 3) continue;
      const plate = suggest({ usual: id, settings: { avoid: [kind] }, seed: i });
      assert.deepEqual(unwanted(plate, [kind]), [], `${plateName(plate)} for ${id} without ${kind}`);
      assert.ok(plate.total.p >= targetFor(id).p - 8, `${plateName(plate)} for ${id} without ${kind}`);
    }
  }
});

test('a long list of dislikes bends when nothing fits, and allergens never do', () => {
  const random = rng(5);
  for (let i = 0; i < 400; i++) {
    const no = [...kinds].sort(() => random() - 0.5).slice(0, [4, 10, 30, 60][i % 4]);
    const allergic = allergens.filter(() => random() < 0.3);
    const { id } = USUALS[i % USUALS.length];
    const plate = suggest({ usual: id, settings: { avoid: [...allergic, ...no] }, seed: i });
    assert.deepEqual(unwanted(plate, allergic), [], `${plateName(plate)} without ${allergic}`);
    if (no.length <= 10) assert.deepEqual(unwanted(plate, no), [], `${plateName(plate)} for ${id} without ${no}`);
    assert.doesNotMatch(recipeText(plate, plateName(plate)), /undefined|NaN/);
  }
  for (const avoid of [kinds, [...kinds, ...allergens]]) {
    for (const { id } of USUALS) assert.deepEqual(unwanted(suggest({ usual: id, settings: { avoid }, seed: 1 }), avoid.filter((x) => allergens.includes(x))), [], id);
    assert.equal(plan(['chicken-rice', 'pizza', 'cereal'], { settings: { avoid }, have: [] }, { seed: 3 }).length, 3);
  }
});

test('swaps leave out what someone doesn’t like, but always show what’s there now', () => {
  const [plate] = taps('chicken-rice', 1);
  const ids = swapsFor(plate, 'protein', { usual: 'chicken-rice', settings: { avoid: ['tofu', 'seitan'] } }).map((o) => o.id);
  assert.ok(ids.includes(plate.pick.protein) && ids.includes('tempeh'));
  assert.deepEqual(ids.filter((id) => ['tofu-xf', 'tofu-baked', 'seitan'].includes(id)), []);
});

test('patching a plate keeps the dish and changes only what has to go', () => {
  const [plate] = taps('chicken-rice', 1);
  const ctx = { usual: 'chicken-rice', settings: { avoid: ['tofu'] } };
  const next = patch(plate, ctx);
  assert.equal(next.dish, plate.dish);
  assert.deepEqual([next.pick.base, next.pick.veg, next.pick.sauce], [plate.pick.base, plate.pick.veg, plate.pick.sauce]);
  assert.deepEqual(unwanted(next, ['tofu']), []);
  assert.ok(next.total.p >= next.target.p - 4);
  assert.deepEqual(patch(plate, { ...ctx, settings: { avoid: ['tempeh'] } }).pick, plate.pick);
  assert.equal(patch(taps('pancakes', 1)[0], { usual: 'pancakes', settings: { avoid: ['pancakes'] } }), null); // nothing else makes a pancake
});

test('“don’t suggest tofu again” changes the plate where it stands, and can be taken back', () => {
  const before = start();
  const plate = plateOf(before);
  assert.equal(kindOf(plate.pick.protein), 'tofu');
  const after = ruleOut(before, 'tofu', evening.getTime());
  assert.deepEqual(after.state.settings.no, ['tofu']);
  assert.deepEqual(after.state.settings.avoid, []);
  assert.equal(plateOf(after).dish, plate.dish);
  assert.equal(after.turn, before.turn);
  assert.ok(after.changed.includes('protein'));
  assert.deepEqual([lastChange(after).kind, stillShown(after)], ['tofu', true]);
  assert.deepEqual(plateOf(begin(roundTrip(after), '', evening)).pick, plateOf(after).pick);
  for (const { id } of USUALS) assert.deepEqual(unwanted(plateOf(choose(after, id, 6)), ['tofu']), [], id);

  const back = takeBack(after);
  assert.deepEqual(back.state.settings.no, []);
  assert.deepEqual(plateOf(back).pick, plate.pick);
  assert.deepEqual(back.state.now.pick, plate.pick);
  assert.equal(lastChange(back), null);

  // Once the plate has moved on, taking it back returns tofu to the menu and leaves the new plate alone.
  const moved = swap(after, 'veg', swapsFor(plateOf(after), 'veg', contextOf(after)).find((o) => o.id === 'mushrooms'), 7);
  assert.equal(stillShown(moved), false);
  assert.deepEqual([takeBack(moved).state.settings.no, plateOf(takeBack(moved)).pick], [[], plateOf(moved).pick]);
  assert.equal(lastChange(setUp(after, (s) => setSettings(s, { protein: 30 }), 8)), null);
});

test('ruling a food out twice counts once, and says so only when a meal really has nothing else', () => {
  const at = evening.getTime();
  assert.deepEqual(ruleOut(ruleOut(start(), 'tofu', at), 'tofu', at).state.settings.no, ['tofu']);
  const fits = (no, usual) => anythingFits({ usual, settings: { avoid: no } });
  for (const { id } of USUALS) assert.equal(fits(['tofu', 'broccoli'], id), true, id);
  assert.equal(fits(kinds, 'chicken-rice'), false);
});

test('a plate someone kept, or is cooking, opens as it was unless it has an allergen in it', () => {
  const at = evening.getTime();
  const [tofu] = taps('chicken-rice', 1);
  const kept = { usual: 'chicken-rice', dish: tofu.dish, pick: tofu.pick, held: [], made: 2 };
  const session = start({ no: ['tofu', 'broccoli'] }, '#plates');
  assert.deepEqual(unwanted(plateOf(session), ['tofu', 'broccoli']), []);
  const opened = reopen(session, kept, at);
  assert.deepEqual(plateOf(opened).pick, tofu.pick);
  assert.ok(plateOf(opened).amounts.protein > 0);
  // Reloading at the stove doesn't change dinner either.
  assert.deepEqual(plateOf(begin(roundTrip(opened), '#make', new Date(at + 6e5))).pick, tofu.pick);
  assert.equal(reopen(start({ avoid: ['soy'] }), kept, at), null);
});

test('a plate someone was sent, or has on screen, only changes where it has to', () => {
  const [plate] = taps('chicken-rice', 1);
  for (const settings of [{ no: ['broccoli'] }, { avoid: ['peanut'] }]) {
    const slot = settings.no ? 'veg' : 'sauce';
    const same = Object.keys(plate.pick).filter((s) => s !== slot);
    const sent = start(settings, `#${plateHash('chicken-rice', plate)}`);
    assert.equal(sent.notice, 'blocked');
    const changed = setUp(start(), (s) => setSettings(s, settings), evening.getTime());
    for (const now of [plateOf(sent), plateOf(changed)]) {
      assert.equal(now.dish, plate.dish);
      assert.deepEqual(same.map((s) => now.pick[s]), same.map((s) => plate.pick[s]));
      assert.notEqual(now.pick[slot], plate.pick[slot]);
      assert.deepEqual(unwanted(now, [...settings.no ?? [], ...settings.avoid ?? []]), []);
    }
  }
});

test('a dislike changes the week too, dish by dish, but not what’s already cooked', () => {
  const session = made(cook(start({}, '#week'), 0, 3));
  const { plates } = session.state.week;
  const kind = kindOf(plates[1].pick.protein);
  const after = ruleOut(session, kind, 4);
  assert.deepEqual(after.state.week.plates[0], plates[0]);
  const later = after.state.week.plates;
  assert.notDeepEqual(later[1].pick, plates[1].pick);
  assert.equal(later[1].dish, plates[1].dish);
  assert.deepEqual(later.map((p) => [p.usual, p.n]), plates.map((p) => [p.usual, p.n]));
  for (const p of later.slice(1)) assert.deepEqual(unwanted(p, [kind]), []);
  assert.equal(new Set(later.map((p) => plateName(p))).size, later.length);
  assert.ok(measure(later, weekContext(after)).every(Boolean), 'the cooked one still shows');
  assert.deepEqual(takeBack(after).state.week, session.state.week);
});

test('when no plate fits, the week settles on one and doesn’t change at every visit', () => {
  const session = editWeek(start({ no: kinds.filter((x) => x !== 'broccoli') }, '#week'), (w) => w, '', 2);
  const visits = [1, 2, 3].map((day) => begin(roundTrip(session), '#week', new Date(2027, 0, 4 + day)).state.week.plates);
  for (const plates of visits) assert.deepEqual(plates, session.state.week.plates);
});
