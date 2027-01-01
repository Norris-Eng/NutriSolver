import { PREVIEW } from '../config.js';

/**
 * Getting the app onto a Home Screen. Android browsers say when they're ready, then put it there
 * themselves when asked. iPhones never offer, so there the app can only explain.
 */
let offer = null;

export function watch(target) {
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // or the browser brings it up at a moment of its own choosing
    offer = event;
  });
  target.addEventListener('appinstalled', () => {
    offer = null;
  });
}

const matches = (query) => typeof matchMedia === 'function' && matchMedia(query).matches;

/** Opened from an icon, as an app of its own. */
export const isInstalled = () => globalThis.navigator?.standalone === true || matches('(display-mode: standalone)');

/** What adding it takes here: 'steps', 'button' or 'menu'. Null on a computer, and once it has been added. */
export function wayToAdd() {
  if (PREVIEW || typeof navigator === 'undefined') return null;
  if (navigator.standalone === false) return 'steps'; // only iPhones and iPads have this
  if (!matches('(pointer: coarse)') || isInstalled()) return null;
  if (offer) return 'button';
  return /Android/.test(navigator.userAgent) ? 'menu' : null;
}

/** Brings up the browser's own question. Each offer can be used once. */
export function add() {
  const event = offer;
  offer = null;
  return event?.prompt();
}
