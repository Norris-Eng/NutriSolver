import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { NAME } from '../src/config.js';
import { add, watch, wayToAdd } from '../src/ui/install.js';
import config from '../vite.config.js';

/** What the phone says about itself. */
let touch = true, installed = false, agent = 'Android 16';
const own = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
before(() => {
  Object.defineProperty(globalThis, 'navigator', { value: { get userAgent() { return agent; } }, configurable: true });
  globalThis.matchMedia = (query) => ({ matches: query.includes('coarse') ? touch : installed });
});
after(() => {
  Object.defineProperty(globalThis, 'navigator', own);
  delete globalThis.matchMedia;
});

test('Android gets a button once the browser offers, and it works once', async () => {
  const page = new EventTarget();
  watch(page);
  assert.equal(wayToAdd(), 'menu');
  let asked = 0;
  const offer = () => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { asked += 1; } });
    page.dispatchEvent(event);
    return event;
  };
  assert.equal(offer().defaultPrevented, true, 'or the browser asks as well');
  assert.equal(wayToAdd(), 'button');
  await add();
  assert.equal(asked, 1);
  assert.equal(wayToAdd(), 'menu');
  await add(); // nothing left to ask, and nothing breaks
  assert.equal(asked, 1);
  // Someone can also add it from the browser's own menu.
  offer();
  page.dispatchEvent(new Event('appinstalled'));
  assert.equal(wayToAdd(), 'menu');
});

test('a computer, an unknown phone and the installed app are left alone', () => {
  touch = false;
  assert.equal(wayToAdd(), null);
  touch = true;
  installed = true;
  assert.equal(wayToAdd(), null);
  installed = false;
  agent = 'Something else';
  assert.equal(wayToAdd(), null);
});

test('the page and its icon carry the name the app uses', () => {
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const page = read('index.html');
  assert.match(page, new RegExp(`<title>${NAME}</title>`));
  assert.match(page, new RegExp(`og:site_name" content="${NAME}"`));
  const icon = JSON.parse(read('public/manifest.webmanifest'));
  assert.equal(icon.name, NAME);
  assert.ok(NAME.endsWith(icon.short_name) && icon.short_name.length <= 12, 'phones cut off a longer name under the icon');
});

test('the build writes both manifests, and lists each file for offline use once', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const plugin = config.plugins.flat().find((p) => p.name === 'offline');
  const bundle = { 'index.html': { source: '' }, 'assets/index-1.js': {} };
  plugin.configResolved({ root, publicDir: `${root}public` });
  plugin.generateBundle.call({ emitFile: ({ fileName, source }) => { bundle[fileName] = { source }; } }, {}, bundle);

  const iphone = JSON.parse(readFileSync(`${root}public/manifest.webmanifest`, 'utf8'));
  assert.equal(iphone.start_url, undefined, 'an iPhone would open there, and lose the week in the address');
  assert.deepEqual(JSON.parse(bundle['installable.webmanifest'].source), { ...iphone, start_url: './' });

  const files = JSON.parse(bundle['sw.js'].source.match(/FILES = (\[[^\]]*\])/)[1]);
  assert.deepEqual(files.toSorted(), [...new Set(files)].toSorted(), 'a browser refuses the whole list over one repeat');
  for (const name of ['./', 'assets/index-1.js', 'manifest.webmanifest', 'installable.webmanifest']) assert.ok(files.includes(name), name);
  assert.ok(!files.includes('_headers'), 'the host keeps that one to itself, and one missing file spoils the list');
  assert.deepEqual(files.slice(1), files.slice(1).toSorted(), 'in another order it counts as a new version, and phones fetch everything again');
});
