import { DISH_CODES, FOOD_CODES, USUAL_CODES } from '../data/codes.js';
import { DISH } from '../data/dishes.js';
import { ALLERGENS } from '../data/foods.js';
import { cleanPlate, weekPlate } from './plate.js';

/**
 * Links carry their data after the "#", which browsers never send to a server. The payload is
 * base32 so it survives texting, QR codes and hosts that only pass plain anchors along. It is
 * readable by anyone who has the link: it is packaging, not encryption.
 *
 *   c-…    a coach's setup          c-…-…  the same with a week of plates after it
 *   p-…    one plate                w-…    a week of plates
 */
const ABC = 'abcdefghijklmnopqrstuvwxyz234567';

function toBase32(bytes) {
  let bits = 0, value = 0, out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ABC[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  return bits ? out + ABC[(value << (5 - bits)) & 31] : out;
}

function fromBase32(text) {
  let bits = 0, value = 0;
  const out = [];
  for (const ch of text) {
    const i = ABC.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
    value &= (1 << bits) - 1;
  }
  return new Uint8Array(out);
}

/** Two characters that catch a link cut short by a messaging app. */
function checksum(text) {
  let n = 7;
  for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) % 1024;
  return ABC[n >> 5] + ABC[n & 31];
}

const pack = (data) => toBase32(new TextEncoder().encode(JSON.stringify(data)));

function unpack(text) {
  try {
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase32(text)));
    return Array.isArray(data) && data[0] === 1 ? data : null;
  } catch {
    return null;
  }
}

/** Two characters for a place in one of the lists in codes.js. Nothing is 0. */
const place = (codes, id) => {
  const n = id ? codes.indexOf(id) + 1 : 0;
  return ABC[n >> 5] + ABC[n & 31];
};

/** Each plate is its usual, its dish, how many to make, how many parts, then the parts. */
const packPlates = (plates) => plates.map((p) => {
  const ids = Object.keys(DISH[p.dish].slots).map((slot) => p.pick[slot]);
  return place(USUAL_CODES, p.usual) + place(DISH_CODES, p.dish) + ABC[p.n] + ABC[ids.length] + ids.map((id) => place(FOOD_CODES, id)).join('');
}).join('');

const toPlate = (usual, dish, ids) => ({ usual, dish, pick: Object.fromEntries(Object.keys(DISH[dish]?.slots ?? {}).map((slot, i) => [slot, ids[i] || null])) });

/** Plates that can't be read, because the menu has changed since, are left out. */
function unpackPlates(text) {
  const digit = (i) => ABC.indexOf(text[i] ?? 'a');
  const id = (codes, i) => codes[digit(i) * 32 + digit(i + 1) - 1];
  const plates = [];
  for (let i = 0; i < text.length;) {
    const parts = digit(i + 5);
    const ids = Array.from({ length: parts }, (_, k) => id(FOOD_CODES, i + 6 + 2 * k));
    plates.push(weekPlate({ ...toPlate(id(USUAL_CODES, i), id(DISH_CODES, i + 2), ids), n: digit(i + 4) }));
    i += 6 + 2 * parts;
  }
  return plates.filter(Boolean);
}

const seal = (kind, ...parts) => {
  const body = parts.filter(Boolean).join('-');
  return `${kind}-${body}${checksum(body)}`;
};

const SIZES = ['match', 'light', 'regular', 'big'];
export const LIMITS = { name: 40, note: 120, url: 120 };

/** One line of plain text: no control characters or direction overrides. Joined emoji survive. */
const clean = (text, max) => [...String(text ?? '').replace(/(?!\u200d)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');

/** Accepts "dana.com/book" or "https://…". Anything that isn't https comes back empty. */
export function cleanUrl(text) {
  const raw = String(text ?? '').trim();
  if (!raw || raw.length > LIMITS.url) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === 'https:' && url.hostname.includes('.') && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function cleanCoach(c) {
  const p = Number(c?.protein);
  return {
    name: clean(c?.name, LIMITS.name),
    protein: Number.isInteger(p) && p >= 15 && p <= 60 ? p : null,
    size: SIZES.includes(c?.size) ? c.size : 'match',
    note: clean(c?.note, LIMITS.note),
    url: cleanUrl(c?.url),
    avoid: ALLERGENS.map(([id]) => id).filter((id) => Array.isArray(c?.avoid) && c.avoid.includes(id)),
  };
}

export function coachHash(coach, plates = []) {
  const c = cleanCoach(coach);
  const avoid = c.avoid.map((id) => ALLERGENS.findIndex(([x]) => x === id)).join('');
  return seal('c', pack([1, c.name, c.protein, c.size, c.note, c.url.replace(/^https:\/\//, ''), ...(avoid ? [avoid] : [])]), packPlates(plates));
}

export function plateHash(usual, plate) {
  return seal('p', pack([1, usual, plate.dish, ...Object.keys(DISH[plate.dish].slots).map((slot) => plate.pick[slot] ?? '')]));
}

export const weekHash = (plates) => seal('w', packPlates(plates));

/** A full address for a coach's or a plate's hash. */
export const linkTo = (hash) => `${globalThis.location?.origin ?? ''}${globalThis.location?.pathname ?? '/'}#${hash}`;

const BROKEN = { kind: 'broken' };

/** Reads a location hash. Returns {kind: 'coach' | 'plate' | 'week' | 'broken' | 'none', ...}. */
export function readHash(hash) {
  const m = /^#?([cpw])-([a-z2-7]+(?:-[a-z2-7]+)?)$/.exec(hash ?? '');
  if (!m) return /^#?[cpw]-/.test(hash ?? '') ? BROKEN : { kind: 'none' };
  const [, kind, sealed] = m;
  const body = sealed.slice(0, -2);
  if (!body || checksum(body) !== sealed.slice(-2)) return BROKEN;
  const [first, second = ''] = body.split('-');

  if (kind === 'w') {
    const plates = unpackPlates(first);
    return plates.length ? { kind: 'week', plates } : BROKEN;
  }
  const data = unpack(first);
  if (!data) return BROKEN;

  if (kind === 'c') {
    const [, name, protein, size, note, url, avoid = ''] = data;
    const coach = cleanCoach({ name, protein, size, note, url, avoid: [...String(avoid)].map((i) => ALLERGENS[i]?.[0]) });
    return coach.name ? { kind: 'coach', coach, plates: unpackPlates(second) } : BROKEN;
  }

  const [, usual, dish, ...ids] = data;
  const plate = Object.hasOwn(DISH, dish) ? cleanPlate(toPlate(usual, dish, ids)) : null;
  return plate ? { kind: 'plate', usual, dish, pick: plate.pick } : BROKEN;
}

/** A short mark for a link, to remember that it has been opened (32-bit FNV-1a). */
export function markOf(hash) {
  let n = 0x811c9dc5;
  for (const ch of hash.replace(/^#/, '')) n = Math.imul(n ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return n.toString(36);
}
