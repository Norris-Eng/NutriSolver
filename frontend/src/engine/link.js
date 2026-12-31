import { DISH } from '../data/dishes.js';
import { optionsFor } from './words.js';
import { USUAL } from './suggest.js';

/**
 * Links carry their data after the "#", which browsers never send to a server. The payload is
 * base32 so it survives texting, QR codes and hosts that only pass plain anchors along. It is
 * readable by anyone who has the link: it is packaging, not encryption.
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

const pack = (data) => {
  const body = toBase32(new TextEncoder().encode(JSON.stringify(data)));
  return body + checksum(body);
};

function unpack(text) {
  const body = text.slice(0, -2);
  if (!body || checksum(body) !== text.slice(-2)) return null;
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase32(body)));
  } catch {
    return null;
  }
}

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
  };
}

export function coachHash(coach) {
  const c = cleanCoach(coach);
  return `c-${pack([1, c.name, c.protein, c.size, c.note, c.url.replace(/^https:\/\//, '')])}`;
}

export function plateHash(usual, plate) {
  return `p-${pack([1, usual, plate.dish, ...Object.keys(DISH[plate.dish].slots).map((slot) => plate.pick[slot] ?? '')])}`;
}

/** A full address for a coach's or a plate's hash. */
export const linkTo = (hash) => `${globalThis.location?.origin ?? ''}${globalThis.location?.pathname ?? '/'}#${hash}`;

/** Reads a location hash. Returns {kind: 'coach' | 'plate' | 'broken' | 'none', ...}. */
export function readHash(hash) {
  const m = /^#?([cp])-([a-z2-7]+)$/.exec(hash ?? '');
  if (!m) return { kind: /^#?[cp]-/.test(hash ?? '') ? 'broken' : 'none' };
  const data = unpack(m[2]);
  if (!Array.isArray(data) || data[0] !== 1) return { kind: 'broken' };

  if (m[1] === 'c') {
    const [, name, protein, size, note, url] = data;
    const coach = cleanCoach({ name, protein, size, note, url });
    return coach.name ? { kind: 'coach', coach } : { kind: 'broken' };
  }

  const [, usual, dishId, ...ids] = data;
  if (!Object.hasOwn(USUAL, usual) || !Object.hasOwn(DISH, dishId)) return { kind: 'broken' };
  const dish = DISH[dishId];
  const pick = {};
  for (const [i, slot] of Object.keys(dish.slots).entries()) {
    const id = ids[i] || null;
    if (id ? !optionsFor(dish, slot).some((o) => o.id === id) : slot !== 'boost') return { kind: 'broken' };
    pick[slot] = id;
  }
  return { kind: 'plate', usual, dish: dishId, pick };
}
