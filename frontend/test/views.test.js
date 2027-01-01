import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { CONTACT, NAME } from '../src/config.js';
import { FOODS } from '../src/data/foods.js';
import { coachHash, plateHash } from '../src/engine/link.js';
import { kindOf } from '../src/engine/nutrition.js';
import { plan } from '../src/engine/week.js';

/** Every page drawn to text, so a crash or a stray "undefined" shows up without a browser. */
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', configFile: false, esbuild: { jsx: 'automatic' } });
after(() => server.close());
const { default: App } = await server.ssrLoadModule('/src/App.jsx');

const storage = (state) => ({ getItem: () => (state ? JSON.stringify(state) : null), setItem() {} });
const show = (hash, state, came) => renderToString(createElement(App, { hash, came, storage: storage(state) }));
/** The words on the page: no tags, no drawings, entities read back. */
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const saved = [
  { usual: 'chicken-rice', dish: 'rice-bowl', pick: { base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime', boost: null }, held: [], made: 2 },
  { usual: 'pizza', dish: 'pizza', pick: { base: 'pita', protein: 'white-beans', veg: 'mushrooms', sauce: 'marinara', boost: null }, held: [], made: 0 },
];
const plates = plan(['chicken-rice', 'beef-tacos', 'eggs-toast'], { settings: { protein: 35 }, have: [] }, { seed: 4 });
const week = { plates: plates.map((p, i) => ({ ...p, done: i === 0, again: i === 0 || null, n: i + 1 })), got: ['lime'], passed: plates.slice(1), from: 'Dana' };
const dana = { name: 'Dana', protein: 45, size: 'big', note: 'Two a week', url: 'https://example.com' };
const states = {
  new: null,
  'well used': { settings: { protein: 45, size: 'big', avoid: ['peanut'], kitchenOnly: true }, have: ['tofu-xf', 'white-rice', 'broccoli', 'soy-sauce'], saved, days: ['2027-01-04'], made: 3, coach: dana, week, desk: { ...dana, week } },
  'an empty week': { week: { plates: [] }, desk: { name: 'Dana', week: { plates: [] } } },
  'numbers hidden': { settings: { numbers: 'none' }, week: { ...week, from: '' } },
  'numbers hidden, before there were three choices': { settings: { hideNumbers: true } },
  'every number': { settings: { numbers: 'all', no: ['tofu', 'peanut-lime', 'mushrooms'] }, week },
  'nothing allowed but the basics': { settings: { avoid: ['soy', 'gluten', 'peanut', 'treenut', 'sesame'] }, saved },
};

test('every page draws in every state', () => {
  for (const [name, state] of Object.entries(states)) {
    for (const hash of ['', '#home', '#make', '#week', '#kitchen', '#plates', '#setup', '#coach', '#about', '#nonsense']) {
      const html = show(hash, state);
      assert.match(html, /<h1/, `${hash} (${name})`);
      assert.doesNotMatch(words(html), /undefined|NaN|\[object|null/, `${hash} (${name})`);
      assert.doesNotMatch(html, /="(undefined|NaN|null)"/, `${hash} (${name})`);
    }
  }
});

test('the first page asks one question, shows a plate and says it is made from plants', () => {
  const text = words(show('', null));
  assert.match(text, /What would you normally eat\?/);
  assert.match(text, /\d+ g protein\. Your usual has \d+ g\./);
  assert.match(text, /Every plate here is made from plants, on purpose\./);
});

/** Draws a page as an iPhone would, in a browser tab or from the Home Screen. */
function onIPhone(fromHomeScreen, draw) {
  Object.defineProperty(navigator, 'standalone', { value: fromHomeScreen, configurable: true });
  try {
    return words(draw());
  } finally {
    delete navigator.standalone;
  }
}

test('an iPhone is told once how to add this to the Home Screen, and Saved keeps the offer', () => {
  const back = { days: ['2026-12-30'] };
  const card = /Add this to your Home Screen It opens like an app, even offline\. Show me how/;
  const offer = /Add this to your Home Screen Safari clears a site’s data after 7 days without a visit\. .* Show me how/;
  assert.match(onIPhone(false, () => show('', back)), card);
  assert.match(onIPhone(false, () => show('#plates', back)), offer);
  assert.doesNotMatch(onIPhone(false, () => show('', null)), /Home Screen/, 'not before someone has looked around');
  assert.doesNotMatch(onIPhone(false, () => show('', { ...back, asked: true })), /Home Screen/, 'not twice');
  assert.match(onIPhone(false, () => show('#plates', { asked: true })), offer);
  // A week that came in a link goes with the icon. One planned here wouldn't, so there the page stays quiet.
  const link = `#${coachHash(dana, plates)}`;
  assert.match(onIPhone(false, () => show(link, null)), card);
  assert.doesNotMatch(onIPhone(false, () => show('#week', back)), /Home Screen/);
  // Opened from the Home Screen, or on a computer, there's nothing to say.
  for (const hash of ['', '#plates', link]) {
    assert.doesNotMatch(onIPhone(true, () => show(hash, back)), /Home Screen/, hash);
    assert.doesNotMatch(words(show(hash, back)), /Home Screen/, hash);
  }
});

test('people who come from the old address are told it is the same app, and a link they came for goes first', () => {
  const told = /NutriSolver is now Your New Usual\. Anything you saved came along\./;
  assert.match(words(show('', { saved }, { moved: true })), told);
  assert.doesNotMatch(words(show('', { saved })), told);
  const link = words(show(`#${plateHash('pizza', saved[1])}`, { saved }, { moved: true }));
  assert.match(link, /Someone sent you this plate/);
  assert.doesNotMatch(link, told);
});

test('saved plates that came with a link are asked about on any page', () => {
  const ask = /This link came with saved plates and settings\. Are they yours\? Yes, use them No/;
  for (const hash of ['', `#${coachHash(dana, plates)}`]) {
    assert.match(words(show(hash, null, { carried: { saved } })), ask);
    assert.doesNotMatch(words(show(hash, null)), ask);
  }
});

test('hiding the numbers hides all of them', () => {
  for (const state of ['numbers hidden', 'numbers hidden, before there were three choices']) {
    for (const hash of ['', '#make', '#week']) assert.doesNotMatch(words(show(hash, states[state])), /\d+ g\b|calorie|\bkg\b/i, `${hash} (${state})`);
  }
});

test('asking for every number brings carbs, fat and minerals, and says what isn’t counted', () => {
  const home = words(show('', states['every number']));
  assert.match(home, /\d+ g protein\. .* \d+ g carbs, \d+ g fat, \d+ calories, about \d+ minutes/);
  assert.match(home, /Carbs \d+ g \d+ g Fat \d+ g \d+ g Saturated fat \d+ g \d+ g Sodium [\d,]+ mg [\d,]+ mg Iron \d+\.\d mg \d+\.\d mg Calcium [\d,]+ mg [\d,]+ mg/);
  assert.match(home, /Salt you add yourself isn’t counted on either side/);
  assert.match(words(show('#make', states['every number'])), /minutes, \d+ g protein, \d+ g carbs, \d+ g fat, \d+ calories\./);
  assert.match(words(show('#week', states['every number'])), /\d+ g protein, \d+ g carbs, \d+ g fat, \d+ calories, \d+ min/);
  // Nobody sees any of that without asking.
  assert.doesNotMatch(words(show('', null)), /carbs|sodium/i);
});

test('when a long list of dislikes leaves nothing, the page says so, but not about a plate someone chose', () => {
  const says = /Nothing for this meal leaves out everything you don’t like, so this one has [a-z]/;
  const most = Object.keys(FOODS).filter((id) => ['protein', 'base', 'veg'].includes(FOODS[id].k)).map(kindOf);
  assert.match(words(show('', { settings: { no: [...new Set(most)] } })), says);
  const now = { usual: 'chicken-rice', dish: 'rice-bowl', pick: { base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime', boost: null }, held: [], at: Date.now() - 1000 };
  const chosen = words(show('', { settings: { no: ['tofu'] }, now, saved: [{ ...now, made: 1 }] }));
  assert.match(chosen, /Crispy tofu rice bowl/);
  assert.doesNotMatch(chosen, says);
  assert.match(show('#plates', { settings: { no: ['tofu'] }, saved: [{ ...now, made: 1 }] }), /class="saved-open"[^]*?<svg/);
});

test('there is a way to write to someone, with a note started and nothing personal in it', () => {
  const links = (hash, state) => [...show(hash, state).matchAll(/href="(mailto:[^"]+)"/g)].map((m) => new URL(m[1].replaceAll('&amp;', '&')));
  const [about] = links('#about', null);
  assert.equal(about.pathname, CONTACT);
  assert.ok(words(show('#about', null)).includes(CONTACT), 'and it can be read and copied, for anyone without an email app');
  const [meal] = links('', null);
  assert.deepEqual([meal.pathname, meal.searchParams.get('subject'), meal.searchParams.get('body')], [CONTACT, `${NAME}: a meal to add`, 'I’d normally eat: ']);
  const [numbers] = links('#plates', { days: ['2027-01-04'], made: 2, coach: dana });
  assert.match(numbers.searchParams.get('body'), /^Days opened: \d+\r\nPlates made: 2\r\n[\s\S]*What I’d change: $/);
  assert.doesNotMatch(numbers.href, /Dana/);
});

test('a coach’s week opens on the week, under their name, with one list to shop from', () => {
  const link = `#${coachHash({ ...dana, avoid: ['peanut'] }, plates)}`;
  const text = words(show(link, null));
  assert.match(text, /Your week From Dana\. Swap anything you like: it stays on target\. “Two a week” Dana’s page/);
  assert.match(text, /for your chicken and rice/);
  assert.match(text, /\d+ things to buy Check off what you already have/);
  assert.match(words(show('#home', { week })), /Your week Next: [a-z][^.]+\. 1 of 3 made/);
  assert.match(words(show('#week', { week })), /Tell Dana how it went .* Hi Dana, I made 1 of 3 meals this week\. Made: .* \(would have it again\) Not yet: /);
  assert.match(words(show('#coach', { desk: { ...dana, week } })), /for their chicken and rice .* 3 meals and a shopping list of \d+ things go with it\./);
  // A link that was cut short says so, on the first page.
  assert.match(words(show(link.slice(0, -5), null)), /That link was cut short/);
});

test('a coach’s name, note and link show up, and can’t carry markup or scripts', () => {
  const text = words(show(`#${coachHash({ name: 'Dana', protein: 35, note: 'Two a week', url: 'example.com' })}`, null));
  assert.match(text, /Set up by Dana\. Aiming for 35 g of protein a plate\. “Two a week”/);
  const html = show(`#${coachHash({ name: '<img src=x onerror=alert(1)>', note: '<script>', url: 'javascript:alert(1)' })}`, null);
  assert.doesNotMatch(html, /<img|<script|javascript:/i);
});
