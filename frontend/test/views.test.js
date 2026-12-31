import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { coachHash } from '../src/engine/link.js';

/** Every page drawn to text, so a crash or a stray "undefined" shows up without a browser. */
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', configFile: false, esbuild: { jsx: 'automatic' } });
after(() => server.close());
const { default: App } = await server.ssrLoadModule('/src/App.jsx');

const storage = (state) => ({ getItem: () => (state ? JSON.stringify(state) : null), setItem() {} });
const show = (hash, state) => renderToString(createElement(App, { hash, storage: storage(state) }));
/** The words on the page: no tags, no drawings, entities read back. */
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const saved = [
  { usual: 'chicken-rice', dish: 'rice-bowl', pick: { base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime', boost: null }, held: [], made: 2 },
  { usual: 'pizza', dish: 'pizza', pick: { base: 'pita', protein: 'white-beans', veg: 'mushrooms', sauce: 'marinara', boost: null }, held: [], made: 0 },
];
const states = {
  new: null,
  'well used': { settings: { protein: 45, size: 'big', avoid: ['peanut'], kitchenOnly: true }, have: ['tofu-xf', 'white-rice', 'broccoli', 'soy-sauce'], saved, days: ['2027-01-04'], made: 3, coach: { name: 'Dana', protein: 45, size: 'big', note: 'Two a week', url: 'https://example.com' } },
  'numbers hidden': { settings: { hideNumbers: true } },
  'nothing allowed but the basics': { settings: { avoid: ['soy', 'gluten', 'peanut', 'treenut', 'sesame'] }, saved },
};

test('every page draws in every state', () => {
  for (const [name, state] of Object.entries(states)) {
    for (const hash of ['', '#home', '#make', '#kitchen', '#plates', '#setup', '#coach', '#about', '#nonsense']) {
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

test('hiding the numbers hides all of them', () => {
  for (const hash of ['', '#make']) assert.doesNotMatch(words(show(hash, states['numbers hidden'])), /\d+ g\b|calorie|\bkg\b/i, hash);
});

test('a coach’s name, note and link show up, and can’t carry markup or scripts', () => {
  const text = words(show(`#${coachHash({ name: 'Dana', protein: 35, note: 'Two a week', url: 'example.com' })}`, null));
  assert.match(text, /Set up by Dana\. Aiming for 35 g of protein a plate\. “Two a week”/);
  const html = show(`#${coachHash({ name: '<img src=x onerror=alert(1)>', note: '<script>', url: 'javascript:alert(1)' })}`, null);
  assert.doesNotMatch(html, /<img|<script|javascript:/i);
});
