import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import vm from 'node:vm';
import { HOME, NAME } from '../src/config.js';
import { arrive } from '../src/engine/move.js';
import { begin, choose, keep } from '../src/engine/session.js';
import { clean, joinCoach, load, save } from '../src/engine/store.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const PAGE = readFileSync(`${root}moved/index.html`, 'utf8');
const SCRIPT = PAGE.match(/<script>([\s\S]*)<\/script>/)[1];
const memory = () => {
  const kept = {};
  return { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
};

/** Opens the page at the old address in a pretend browser. Answers where its button leads, and where it went by itself. */
function visit({ hash = '', storage = memory(), iphoneIcon = false, otherIcon = false, worker = null }) {
  const link = { href: HOME }, root = { className: '' }, went = [];
  vm.runInNewContext(SCRIPT, {
    btoa, TextEncoder, localStorage: storage,
    navigator: { standalone: iphoneIcon || undefined, serviceWorker: worker ?? undefined },
    matchMedia: () => ({ matches: otherIcon }),
    location: { hash, replace: (to) => went.push(to) },
    document: { documentElement: root, querySelector: () => link },
  });
  return { to: link.href, went, explains: root.className === 'icon' };
}

/** The app at the new address, opened from there. */
async function open(to, storage = memory()) {
  const { hash, hostname, origin, pathname, search } = new URL(to);
  const location = { hash, hostname, origin, pathname, search, replace() {} };
  const history = { state: null, replaceState: (_, __, next) => { location.hash = new URL(next, to).hash; } };
  return { came: await arrive({ location, history, storage, installed: false }), hash: location.hash, state: load(storage) };
}

const evening = new Date('2027-01-04T18:30:00').getTime();
const mine = joinCoach(keep(choose(begin(clean(null), '', new Date(evening)), 'pizza', evening)).state, { name: 'Søren 💪 ÿ', protein: 40, note: '???>>>~~~' });

test('the page at the old address says what the app says', () => {
  assert.match(PAGE, new RegExp(`<title>${NAME}</title>`));
  const app = readFileSync(`${root}index.html`, 'utf8');
  for (const page of [PAGE, app]) assert.ok(page.includes(`og:image" content="${HOME}share.png"`));
  const tags = (page) => page.match(/<meta (property|name)="(og|twitter):.*/g);
  assert.deepEqual(tags(PAGE), tags(app));
  assert.ok(PAGE.includes(`<a href="${HOME}">Open ${NAME}</a>`), 'for when nothing runs');
  assert.ok(readFileSync(`${root}../.github/workflows/pages.yml`, 'utf8').includes(`${HOME} | grep -q '<title>${NAME}</title>'`), 'it should check the address people are sent to');
  for (const page of [PAGE, app]) assert.doesNotMatch(page, /property="og:url"|rel="canonical"/, 'an app could send people there without the week in their link');
});

test('a browser tab is sent on at once, with what was saved and the link it came for', async () => {
  const old = memory();
  save(old, mine);
  for (const hash of ['', '#plates', '#w-abc']) {
    const { to, went, explains } = visit({ hash, storage: old });
    assert.deepEqual([went, explains], [[to], false]);
    assert.match(to, /^https:\/\/yournewusual\.com\/#m-[\w-]+\./);
    const there = await open(to);
    assert.deepEqual(there.came, { moved: true });
    assert.equal(there.hash, hash);
    assert.deepEqual({ ...there.state, brought: [] }, mine);
  }
});

test('someone with nothing saved just gets there', () => {
  for (const [hash, to] of [['', HOME], ['#c-abc-def', `${HOME}#c-abc-def`]]) {
    assert.deepEqual(visit({ hash }).went, [to]);
    assert.deepEqual(visit({ hash, storage: { getItem() { throw new Error('denied'); } } }).went, [to]);
  }
});

test('a Home Screen icon explains, and its button brings everything', async () => {
  const old = memory();
  save(old, { ...mine, asked: true });
  for (const kind of [{ iphoneIcon: true }, { otherIcon: true }]) {
    const { to, went, explains } = visit({ hash: '#w-abc', storage: old, ...kind });
    assert.deepEqual([went, explains], [[], true]);
    const there = await open(to);
    assert.deepEqual([there.came, there.hash], [{ moved: true }, '#w-abc']);
    assert.deepEqual({ ...there.state, brought: [] }, { ...mine, asked: false }, 'asked again, because the icon has to be added again');
  }
});

test('the saved copy of the app there is replaced, if there is one', async () => {
  let updated = 0;
  for (const found of [undefined, { update: async () => { updated += 1; } }]) {
    assert.equal(visit({ worker: { getRegistration: async () => found } }).went.length, 1);
    await new Promise(setImmediate);
  }
  assert.equal(updated, 1);

  const out = mkdtempSync(join(tmpdir(), 'moved-'));
  try {
    execFileSync(process.execPath, [`${root}scripts/moved.mjs`, out]);
    assert.deepEqual(readdirSync(out).toSorted(), ['index.html', 'sw.js']);
    assert.equal(readFileSync(join(out, 'index.html'), 'utf8'), PAGE);
    const worker = readFileSync(join(out, 'sw.js'), 'utf8');
    assert.match(worker, /CACHE = `app-\$\{"[0-9a-f]{10}"\}`;\nconst FILES = \["\.\/"\];/);
  } finally {
    rmSync(out, { recursive: true });
  }
});
