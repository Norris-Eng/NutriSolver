import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Writes dist/sw.js with the list of built files, so the app opens without a connection.
 *
 * Also writes a second manifest. The one in public/ names no start page, so an iPhone opens its icon at the
 * address it was added from, which may carry a trainer's week. Chrome and its relatives won't install an app
 * without a start page, so they get the one that has it (main.jsx picks).
 */
function offline() {
  let config;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(resolved) {
      config = resolved;
    },
    generateBundle(_, bundle) {
      const manifest = JSON.parse(readFileSync(join(config.publicDir, 'manifest.webmanifest'), 'utf8'));
      this.emitFile({ type: 'asset', fileName: 'installable.webmanifest', source: JSON.stringify({ ...manifest, start_url: './' }) });
      const ours = readdirSync(config.publicDir).filter((f) => !f.endsWith('.png') && !f.startsWith('_')); // phones and other apps fetch those pictures themselves, and _headers is for the host
      const files = ['./', ...[...Object.keys(bundle).filter((f) => f !== 'index.html'), ...ours].sort()]; // in order, so that the same site always comes out as the same files
      const hash = createHash('sha256').update(Object.keys(bundle).sort().join()).update(String(bundle['index.html']?.source ?? '')).digest('hex').slice(0, 10);
      const source = readFileSync(join(config.root, 'src/sw.js'), 'utf8').replace("'__VERSION__'", JSON.stringify(hash)).replace('[/* FILES */]', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './', // works at any address, including a GitHub Pages project page
  build: { license: { fileName: 'licenses.txt' } }, // React, the QR code maker and the font ask for their notices to travel with them
  plugins: [react(), offline()],
});
