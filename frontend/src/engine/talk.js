import { totalsFor, USUAL } from './suggest.js';
import { listText } from './week.js';
import { cap, list, plateLine, plateName } from './words.js';

/** Sentences about a plate's numbers. Rounded the way a person would say them. */
export const kcal = (n) => Math.round(n / 10) * 10;
const five = (n) => Math.round(n / 5) * 5;

/** "45 g protein. Your usual has 43 g." */
export function proteinLine(plate, usualId, settings) {
  const has = Math.round(plate.total.p), goal = Math.round(plate.target.p);
  const { s } = USUAL[usualId];
  if (settings.hideNumbers) return has < goal - 5 ? `A bit lighter on protein than your ${s}.` : `Protein to match your ${s}.`;
  if (settings.protein) return has < goal - 5 ? `${has} g protein. That’s ${goal - has} g under your ${goal} g target.` : `${has} g protein, for your ${goal} g target.`;
  return `${has} g protein. Your usual has ${Math.round(totalsFor(usualId).p)} g.`;
}

/** The trade in one line, including the parts that don't flatter us. */
export function compareLine(plate, usualId) {
  const now = plate.total, was = totalsFor(usualId);
  const said = [];
  const more = kcal(now.kcal) - kcal(was.kcal);
  said.push(Math.abs(more) < 40 ? 'about the same calories' : `${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} calories`);
  const times = now.fib / Math.max(1, was.fib);
  if (times >= 1.8) said.push(`${times < 2.5 ? 'twice' : `${Math.round(times)} times`} the fiber`);
  if (was.co2 !== null) {
    const cut = five((1 - now.co2 / was.co2) * 100);
    said.push(cut >= 10 ? `roughly ${cut}% lower emissions` : cut <= -10 ? `roughly ${-cut}% higher emissions` : 'similar emissions');
  }
  const text = `${cap(list(said))}.`;
  const { s, plants } = USUAL[usualId];
  return plants ? `${cap(s)} is already made from plants, so this one is about the protein. ${text}` : text;
}

/** What a client can send their coach at the end of a week. Plain text, and nothing they can't see. */
export function reportText(coach, plates, { avoid = [], hideNumbers = false } = {}) {
  const made = plates.filter((p) => p.done);
  const rows = plates.map((p) => `${p.done ? 'Made' : 'Not yet'}: ${plateName(p, avoid)}${p.again === true ? ' (would have it again)' : p.again === false ? ' (not one for me)' : ''}`);
  const average = made.reduce((sum, p) => sum + p.total.p, 0) / made.length;
  return [`Hi ${coach}, I made ${made.length} of ${plates.length} meals this week.`, '', ...rows, ...(made.length && !hideNumbers ? ['', `The ones I made have about ${Math.round(average)} g of protein a plate.`] : [])].join('\n');
}

/** A whole week as text: the plates, then what to buy. */
export function weekText(plates, rows, { avoid = [] } = {}) {
  const each = plates.map((p) => `${plateName(p, avoid)} ${plateLine(p, avoid)}: ${p.n === 1 ? '1 plate' : `${p.n} plates`}, ${Math.round(p.total.p)} g protein each`);
  return ['Meals', ...each, '', 'To buy', listText(rows)].join('\n');
}
