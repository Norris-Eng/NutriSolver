import { HOME } from '../config.js';
import { samePlate } from './plate.js';
import { clean, load, save } from './store.js';

/**
 * Brings over what someone saved in another place. Browsers keep it per address, and an iPhone keeps
 * it again for each Home Screen icon, so it travels after the "#" of a link, which browsers never
 * send to a server:
 *
 *   m-…  i-…   everything saved at the app's old address, in a browser tab or behind a Home Screen
 *              icon. The page there adds it when it sends people here (moved/index.html)
 *   k-…        everything saved in this browser, for the Home Screen version. An iPhone's icon opens
 *              at the address it was added from, so the address carries this while the steps are open.
 *              In a browser it's offered, not taken: it may be from someone who shared the page then
 *
 * After the next dot comes the address as it would have been without it.
 */
const LOADED = /^#?([mik])-([\w-]*)\.?(.*)$/;

const toText = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const toBytes = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Older browsers can't squeeze it, and in full it's too long for an address someone keeps. */
export const canPack = () => typeof CompressionStream === 'function';

/** Everything the Home Screen version needs to carry on, ready to go in front of the rest of the address. */
export async function pack(state) {
  const json = JSON.stringify({ ...state, seen: [] }); // what was suggested lately only matters for today
  try {
    return `k-${toText(await through(new TextEncoder().encode(json), new CompressionStream('deflate-raw')))}.`;
  } catch {
    return '';
  }
}

async function unpack(from, text) {
  try {
    const bytes = from === 'k' ? await through(toBytes(text), new DecompressionStream('deflate-raw')) : toBytes(text);
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

const both = (a, b) => [...new Set([...a, ...b])];
const sums = (a, b) => Object.fromEntries(both(Object.keys(a), Object.keys(b)).map((id) => [id, (a[id] ?? 0) + (b[id] ?? 0)]));

/**
 * What was saved elsewhere, next to what's here. Where the two disagree, what someone chose here wins.
 * Nobody loses a plate, or anything they leave out.
 */
export function bringOver(state, raw, from) {
  const old = clean(raw);
  const { settings } = state, untouched = clean(null).settings;
  const chosen = Object.fromEntries(Object.entries(settings).filter(([key, value]) => value !== untouched[key]));
  // The app plans a first week by itself, and a week from a link may be the same one, further along.
  const keepWeek = !old.week || state.week?.used || (state.week?.link && state.week.link !== old.week.link);
  return clean({
    settings: { ...old.settings, ...chosen, avoid: both(settings.avoid, old.settings.avoid), no: both(settings.no, old.settings.no) },
    have: both(state.have, old.have),
    taste: { ...old.taste, ...state.taste },
    saved: [...state.saved, ...old.saved.filter((x) => !state.saved.some((y) => samePlate(x, y)))],
    now: [state.now, old.now].filter(Boolean).sort((a, b) => b.at - a.at)[0],
    seen: [...old.seen, ...state.seen],
    usual: { ...old.usual, ...state.usual },
    coach: state.coach ?? old.coach,
    week: keepWeek ? state.week : old.week,
    desk: state.desk.name ? state.desk : old.desk,
    opened: both(old.opened, state.opened),
    days: both(old.days, state.days).sort(),
    made: state.made + old.made,
    weeks: state.weeks + old.weeks,
    asked: from !== 'i' && (state.asked || old.asked), // an icon has to be added again
    swapped: sums(state.swapped, old.swapped),
    brought: both(both(state.brought, old.brought), [from]),
  });
}

/** Whether someone would miss it. A coach and their week are in the rest of the address anyway. */
const worthAsking = ({ saved, have, settings }) => saved.length + have.length > 0 || JSON.stringify(settings) !== JSON.stringify(clean(null).settings);

/**
 * Runs before anything is drawn. Puts away whatever came along, once from each place, and leaves the
 * address as it should be. Answers with one of these, or nothing:
 *
 *   leaving  this isn't quite the app's own address. http and www would have storage of their own too
 *   moved    something came from the old address
 *   carried  what was saved in another browser, if this person says it's theirs
 */
export async function arrive({ location, history, storage, installed }) {
  const home = new URL(HOME);
  if (location.hostname.replace(/^www\./, '') === home.hostname && location.origin !== home.origin) {
    location.replace(HOME + location.hash);
    return { leaving: true };
  }
  const [, from, text, rest] = LOADED.exec(location.hash) ?? [];
  if (!from) return {};
  const state = load(storage);
  const raw = state.brought.includes(from) ? null : await unpack(from, text);
  const ask = from === 'k' && !installed;
  const kept = raw && !ask && save(storage, bringOver(state, raw, from));
  history.replaceState(history.state, '', location.pathname + location.search + (rest && `#${rest}`));
  if (raw && ask) return worthAsking(clean(raw)) ? { carried: raw } : {};
  return kept && from !== 'k' ? { moved: true } : {};
}
