// Builds what the app's old address serves from now on: moved/index.html, and a service worker that
// clears the app's saved copy there and keeps that page for when there's no connection.
//
//   node scripts/moved.mjs [folder]      the folder is emptied first, and is dist-moved/ unless you name one
//
// It stays out of dist/, which goes to the new address: there this page would send people to itself, forever.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = resolve(process.argv[2] ?? join(root, 'dist-moved'));
const page = readFileSync(join(root, 'moved/index.html'), 'utf8');
const version = createHash('sha256').update(page).digest('hex').slice(0, 10);
const worker = readFileSync(join(root, 'src/sw.js'), 'utf8').replace("'__VERSION__'", JSON.stringify(version)).replace('[/* FILES */]', JSON.stringify(['./']));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), page);
writeFileSync(join(out, 'sw.js'), worker);
