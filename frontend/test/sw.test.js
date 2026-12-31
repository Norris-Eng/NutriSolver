import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const SOURCE = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8').replace('[/* FILES */]', "['./', 'assets/index-1.js']");
const never = () => new Promise(() => {});

/** Runs the service worker's own file inside a pretend browser. `site` answers requests, and `slow` lets the wait run out. */
function browser({ site, slow = false, saved = { from: 'saved copy' } }) {
  const on = {}, asked = [], stored = [];
  vm.runInNewContext(SOURCE, {
    URL,
    Request: class { constructor(url, options) { Object.assign(this, { url }, options); } },
    fetch: (url, options) => { asked.push({ url, ...options }); return site(); },
    setTimeout: (act, ms, value) => { if (slow) queueMicrotask(() => act(value)); },
    caches: { open: async () => ({ addAll: async (files) => stored.push(...files) }), match: async (file) => (file === './' ? saved : undefined) },
    self: { addEventListener: (name, act) => { on[name] = act; }, skipWaiting() {}, location: { origin: 'https://example.com' } },
  });
  return {
    asked,
    stored,
    install: () => { let done; on.install({ waitUntil: (p) => { done = p; } }); return done; },
    visit: () => { let answer; on.fetch({ request: { method: 'GET', mode: 'navigate', url: 'https://example.com/app/' }, respondWith: (p) => { answer = p; } }); return answer; },
  };
}

test('an update saves its own page, not one the browser kept from the last version', async () => {
  const b = browser({ site: never });
  await b.install();
  assert.deepEqual(b.stored.map((r) => [r.url, r.cache]), [['./', 'no-cache'], ['assets/index-1.js', 'no-cache']]);
});

test('the page comes from the site, which is asked every time', async () => {
  const b = browser({ site: async () => ({ status: 200, from: 'site' }) });
  assert.equal((await b.visit()).from, 'site');
  assert.deepEqual(b.asked, [{ url: 'https://example.com/app/', cache: 'no-cache', redirect: 'manual' }]);
});

test('the saved copy opens when the page is late, the site is in trouble or there is no connection', async () => {
  assert.equal((await browser({ site: never, slow: true }).visit()).from, 'saved copy');
  for (const status of [429, 500, 503]) assert.equal((await browser({ site: async () => ({ status }) }).visit()).from, 'saved copy');
  assert.equal((await browser({ site: async () => { throw new TypeError('no connection'); } }).visit()).from, 'saved copy');
});

test('a page that is gone or has moved is not covered up', async () => {
  for (const status of [404, 410, 0]) assert.equal((await browser({ site: async () => ({ status }) }).visit()).status, status);
});

test('with nothing saved yet, the site’s answer stands', async () => {
  assert.equal((await browser({ site: async () => ({ status: 503 }), saved: null }).visit()).status, 503);
});
