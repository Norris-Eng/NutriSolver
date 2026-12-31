import { suggest } from '../src/engine/suggest.js';

/** What someone sees who keeps tapping "Something else". */
export function taps(usual, count, ctx = {}) {
  const shown = [];
  for (let i = 0; i < count; i++) shown.push(suggest({ usual, settings: {}, seed: 40 + i, ...ctx, recent: shown.slice(-12) }));
  return shown;
}
