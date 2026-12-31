/**
 * How each food is drawn. Every function returns SVG markup for one piece, or one area, seen from
 * above. There are no image files: a plate is a few kilobytes of shapes and always shows what is
 * really on it.
 */
export const r1 = (n) => Math.round(n * 10) / 10;

/** Random helpers over a 0-1 generator. */
export const dice = (random) => ({
  num: (a, b) => a + (b - a) * random(),
  pick: (list) => list[Math.floor(random() * list.length)],
  chance: (p) => random() < p,
});

const circle = (x, y, r, fill, extra = '') => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}"${extra}/>`;
const ellipse = (x, y, rx, ry, fill, rot = 0) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}"${rot ? ` transform="rotate(${Math.round(rot)} ${r1(x)} ${r1(y)})"` : ''}/>`;
const at = (x, y, rot, inner, scale = 1) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${Math.round(rot)})${scale === 1 ? '' : ` scale(${r1(scale * 10) / 10})`}">${inner}</g>`;
const box = (w, h, rad, fill, dx = 0, dy = 0) => `<rect x="${r1(-w / 2 + dx)}" y="${r1(-h / 2 + dy)}" width="${r1(w)}" height="${r1(h)}" rx="${rad}" fill="${fill}"/>`;
const stroke = (d, color, width, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const shade = (x, y, rx, ry = rx) => ellipse(x + 1.5, y + 4, rx, ry, 'rgba(60,30,10,.2)');

/** Many short strokes in one path: rice, shreds, flakes. */
function dashes(points, d, { color, width, long, bend = 0 }) {
  const path = points.map(([x, y]) => {
    const a = d.num(0, Math.PI * 2), l = long * d.num(0.7, 1.15);
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    if (!bend) return `M${r1(x - dx / 2)} ${r1(y - dy / 2)}l${r1(dx)} ${r1(dy)}`;
    const k = d.num(-bend, bend);
    return `M${r1(x - dx / 2)} ${r1(y - dy / 2)}q${r1(dx / 2 - dy * k)} ${r1(dy / 2 + dx * k)} ${r1(dx)} ${r1(dy)}`;
  }).join('');
  return stroke(path, color, width);
}
/** Dots as one path of near-zero strokes with round ends: a tenth of the markup of circles. */
const dots = (points, r, fill) => stroke(points.map(([x, y]) => `M${r1(x)} ${r1(y)}h.1`).join(''), fill, r * 2);
/** Points dealt into one group per colour, so each colour is a single path. */
const deal = (points, colors, draw) => colors.map((color, i) => draw(points.filter((_, j) => (j * 7 + (j >> 2)) % colors.length === i), color)).join('');

/* ---------- pieces: (x, y, dice) => markup ---------- */

/** A fried cube: pale in the middle, browned at the edges and down one side. */
const cube = (face, edge, char, size = 32) => (x, y, d) => {
  const s = size * d.num(0.88, 1.08), k = d.pick([-1, 1]);
  return shade(x, y, s * 0.56) + at(x, y, d.num(-32, 32), box(s, s, 7, char, 0, 2.6) + box(s, s - 1, 7, edge) + box(s - 8, s - 9, 5, face, 0, -0.6)
    + ellipse(k * s * 0.2, s * 0.13, s * 0.13, s * 0.07, edge, k * 24).replace('/>', ' opacity=".55"/>'));
};

/** Half a small potato, cut side up, browned in patches. */
const spud = (face, skin, char) => (x, y, d) => {
  const s = d.num(0.88, 1.14), k = d.pick([-1, 1]);
  return shade(x, y, 16 * s, 13 * s) + at(x, y, d.num(0, 180), ellipse(0, 1.2, 17.5, 14, skin) + ellipse(0, -0.4, 14.6, 11.2, face)
    + `<g opacity=".5">${ellipse(k * 5, 2.6, 5, 2.8, char, k * 20) + ellipse(-k * 6, -3.4, 3, 1.8, char)}</g>`, s);
};

const slab = (face, edge, mark, w = 50, h = 25, seeds = null) => (x, y, d) => {
  const inner = box(w, h, 8, edge) + box(w - 6, h - 7, 6, face, 0, -1.4);
  const lines = mark ? stroke([-0.24, 0, 0.24].map((k) => `M${r1(w * k - 3)} ${r1(h * 0.24)}l6 ${r1(-h * 0.5)}`).join(''), mark, 2.8, ' opacity=".65"') : '';
  const beans = seeds ? [-0.32, -0.12, 0.09, 0.3].map((k, i) => ellipse(w * k, i % 2 ? -h * 0.2 : h * 0.1, 4.2, 3, seeds, i * 40)).join('') : '';
  return shade(x, y, w * 0.5, h * 0.55) + at(x, y, d.num(-32, 32), inner + lines + beans);
};

const bean = (fill, light, rx = 11, ry = 7.5) => (x, y, d) => {
  const a = d.num(0, 180);
  return shade(x, y, rx * 0.95, ry) + at(x, y, a, ellipse(0, 0, rx, ry, fill) + ellipse(-rx * 0.28, -ry * 0.34, rx * 0.38, ry * 0.24, light));
};

const ball = (fill, light, r = 8.5) => (x, y) => shade(x, y, r * 0.95) + circle(x, y, r, fill) + circle(x - r * 0.3, y - r * 0.34, r * 0.3, light);

const crumble = (tones, size = 13) => (x, y, d) => {
  const s = size * d.num(0.7, 1.15);
  const pts = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2, k = s * d.num(0.72, 1.12);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k * 0.86];
  });
  const path = pts.map(([px, py], i) => {
    const [nx, ny] = pts[(i + 1) % 7];
    return `${i ? '' : `M${r1((px + pts[6][0]) / 2)} ${r1((py + pts[6][1]) / 2)}`}Q${r1(px)} ${r1(py)} ${r1((px + nx) / 2)} ${r1((py + ny) / 2)}`;
  }).join('');
  return shade(x, y, s * 0.9, s * 0.8) + `<path d="${path}Z" fill="${d.pick(tones)}"/>` + ellipse(x - s * 0.2, y - s * 0.3, s * 0.32, s * 0.18, 'rgba(255,255,255,.28)');
};

const floret = (dark, mid, light, stem) => (x, y, d) => {
  const s = d.num(0.92, 1.12), a = d.num(-50, 50);
  const blobs = [[-15, -4, 11], [15, -4, 11], [-8, -16, 12], [8, -16, 12], [0, -6, 14]];
  return shade(x, y - 4, 22) + at(x, y, a, stroke('M0 2v15', stem, 11) + blobs.map(([bx, by, br]) => circle(bx, by, br, dark)).join('')
    + [[-12, -8, 7.5], [11, -9, 7.5], [-3, -18, 8], [3, -6, 8]].map(([bx, by, br]) => circle(bx, by, br, mid)).join('')
    + [[-14, -11, 2.4], [9, -13, 2.4], [-3, -21, 2.6], [1, -10, 2.4], [14, -5, 2]].map(([bx, by, br]) => circle(bx, by, br, light)).join(''), s);
};

const leaf = (fill, rib, w = 24, h = 38) => (x, y, d) => at(x, y, d.num(0, 360),
  `<path d="M0 ${h / 2}C${-w * 0.75} ${h * 0.18} ${-w * 0.6} ${-h * 0.42} 0 ${-h / 2}C${w * 0.6} ${-h * 0.42} ${w * 0.75} ${h * 0.18} 0 ${h / 2}Z" fill="${d.pick([].concat(fill))}"/>`
  + stroke(`M0 ${h * 0.46}V${-h * 0.3}M0 ${h * 0.1}l${w * 0.26} ${-h * 0.14}M0 ${-h * 0.04}l${-w * 0.24} ${-h * 0.13}`, rib, 1.9, ' opacity=".75"'), d.num(0.85, 1.12));

const frill = (fills, rib) => (x, y, d) => at(x, y, d.num(0, 360),
  `<path d="M0 34C-9 30 -16 26 -17 18C-26 14 -25 4 -20 0C-27 -8 -21 -18 -14 -20C-13 -31 -3 -35 3 -31C13 -33 19 -24 17 -17C25 -12 25 -2 20 3C25 12 19 20 13 21C12 29 6 33 0 34Z" fill="${d.pick(fills)}"/>`
  + stroke('M0 32C2 14 -2 0 1 -20M1 10l11 -9M0 0l-11 -8', rib, 2.6, ' opacity=".8"'), d.num(0.9, 1.2));

const arc = (colors, width = 9) => (x, y, d) => {
  const k = d.num(12, 18), up = d.num(8, 15);
  const color = d.pick(colors);
  return at(x, y, d.num(0, 360), stroke(`M${r1(-k)} 3Q0 ${r1(3 + up)} ${r1(k)} 3`, 'rgba(60,30,10,.2)', width)
    + stroke(`M${r1(-k)} 0Q0 ${r1(up)} ${r1(k)} 0`, color, width) + stroke(`M${r1(-k * 0.7)} ${r1(-1 + up * 0.1)}Q0 ${r1(up - 3)} ${r1(k * 0.6)} ${r1(-1 + up * 0.1)}`, 'rgba(255,255,255,.35)', 1.8));
};

const pod = (fill, light, long = 26, width = 9, tip = null) => (x, y, d) => {
  const b = d.num(-6, 6);
  return at(x, y, d.num(-60, 60), stroke(`M${-long} 3Q0 ${r1(b + 3)} ${long} 3`, 'rgba(60,30,10,.18)', width) + stroke(`M${-long} 0Q0 ${r1(b)} ${long} 0`, fill, width)
    + stroke(`M${r1(-long * 0.7)} -1.5Q0 ${r1(b - 2)} ${r1(long * 0.6)} -1.5`, light, 2) + (tip ? ellipse(long + 1, 0, 9, width * 0.62, tip) : ''));
};

const disc = (rim, flesh, seeds = null, r = 15) => (x, y, d) => {
  const s = r * d.num(0.9, 1.08), a = d.num(0, 60);
  const pips = seeds ? [0, 60, 120, 180, 240, 300].map((k) => {
    const t = ((k + a) * Math.PI) / 180;
    return ellipse(x + Math.cos(t) * s * 0.4, y + Math.sin(t) * s * 0.4, s * 0.15, s * 0.08, seeds, k + a);
  }).join('') : '';
  return shade(x, y, s * 0.96) + circle(x, y, s, rim) + circle(x, y, s * 0.83, flesh) + pips;
};

const mushroom = (x, y, d) => shade(x, y, 16, 13) + at(x, y, d.num(-70, 70),
  '<path d="M-17 1C-17 -12 -8 -17 0 -17S17 -12 17 1C17 5 10 6 6 4V13C6 17 -6 17 -6 13V4C-10 6 -17 5 -17 1Z" fill="#cbb08c"/>'
  + '<path d="M-13 -1C-12 -10 -6 -13 0 -13S12 -10 13 -1C9 1 5 0 3 0V11C3 13 -3 13 -3 11V0C-5 0 -9 1 -13 -1Z" fill="#f1e2ca"/>' + stroke('M-9 -3Q0 -7 9 -3', '#a98a63', 2));

const tomato = (x, y, d) => {
  const s = 14 * d.num(0.92, 1.1), a = d.num(0, 90);
  const lobes = [0, 120, 240].map((k) => {
    const t = ((k + a) * Math.PI) / 180;
    return ellipse(x + Math.cos(t) * s * 0.42, y + Math.sin(t) * s * 0.42, s * 0.3, s * 0.2, '#ffb27d', k + a + 90);
  }).join('');
  return shade(x, y, s * 0.96) + circle(x, y, s, '#d9331f') + circle(x, y, s * 0.82, '#f2604a') + lobes;
};

const strawberry = (x, y, d) => shade(x, y, 14, 15) + at(x, y, d.num(-60, 60),
  '<path d="M0 18C-9 13 -16 4 -14 -5C-12 -13 -4 -13 0 -10C4 -13 12 -13 14 -5C16 4 9 13 0 18Z" fill="#e0323c"/>'
  + '<path d="M0 12C-6 8 -10 3 -9 -3C-7 -8 -3 -7 0 -5C3 -7 7 -8 9 -3C10 3 6 8 0 12Z" fill="#fb8a86"/><ellipse cx="0" cy="1" rx="3" ry="5" fill="#fff1ea"/>');

const blueberry = (x, y, d) => ball('#41529f', '#8a9be0', 10.5)(x, y) + at(x + 1, y + 1, d.num(0, 90), stroke('M-3.5 0h7M0 -3.5v7', '#2b3876', 2.2));

const appleSlice = (x, y, d) => at(x, y, d.num(-35, 35),
  '<path d="M-24 -7Q0 27 24 -7Q0 9 -24 -7Z" fill="#cf3d35"/><path d="M-21 -7Q0 20 21 -7Q0 7 -21 -7Z" fill="#fff0cf"/>');

const sproutHalf = (x, y, d) => shade(x, y, 15, 17) + at(x, y, d.num(-60, 60), ellipse(0, 0, 15, 17.5, '#4b8b34') + ellipse(0, 1, 11, 13, '#a5cf6b')
  + stroke('M0 14V-6M0 6L-7 -3M0 6L7 -3M0 -1L-4 -8M0 -1L4 -8', '#e9f3c4', 2.2) + stroke('M-9 11Q0 16 9 11', '#8a5a2a', 2.5, ' opacity=".5"'));

const walnut = (x, y, d) => at(x, y, d.num(0, 360), ellipse(0, 3, 12, 9, 'rgba(60,30,10,.2)')
  + '<path d="M-12 0C-13 -8 -5 -11 0 -7C5 -11 13 -8 12 0C13 8 5 10 0 7C-5 10 -13 8 -12 0Z" fill="#a8703c"/>' + stroke('M0 -6V6M-7 -4Q-4 0 -7 4M7 -4Q4 0 7 4', '#754619', 2));

const seed = (x, y, d) => at(x, y, d.num(0, 360), '<path d="M-9 0Q-1 -6.5 9 0Q-1 6.5 -9 0Z" fill="#6d8f3a"/><path d="M-6 -.6Q0 -3.4 5 -.6" fill="none" stroke="#b3cc7a" stroke-width="1.6" stroke-linecap="round"/>');

const sausageCoin = (x, y, d) => shade(x, y, 17, 14) + at(x, y, d.num(-40, 40), ellipse(0, 0, 17, 14, '#8c3a22') + ellipse(-0.5, -1.5, 13.6, 10.8, '#c96f4c')
  + [[-6, -3], [2, 1], [6, -5], [-2, 4]].map(([a, b]) => circle(a, b, 1.7, '#eab395')).join(''));

const avocadoFan = (x, y, d, size = 1) => at(x, y, d.num(-25, 25), [-2, -1, 0, 1, 2].map((i) => at(i * 13, Math.abs(i) * 3, i * 9,
  '<path d="M0 -25C12 -19 14 11 1 25C-9 15 -9 -11 0 -25Z" fill="#4f7f2c"/><path d="M0 -22C9 -16 11 9 1 21C-7 13 -7 -9 0 -22Z" fill="#c4dd74"/><path d="M-2 -13C1 -8 1 6 -1 13C-5 8 -5 -7 -2 -13Z" fill="#eaf0ae"/>')).join(''), size);

const penne = (fill, ridge, end) => (x, y, d) => at(x, y, d.num(0, 180), box(40, 14, 5, 'rgba(60,30,10,.18)', 1, 3.5) + box(40, 14, 5, fill)
  + stroke('M-14 -3h26M-14 1.4h26', ridge, 1.7) + ellipse(18.4, 0, 3, 5.2, end));

/** Foods made of separate pieces. gap is how far apart they sit; the rest is one draw function. */
export const PIECES = {
  'tofu-sf': [cube('#f8dda1', '#dc9a45', '#c07a2c'), 33], 'tofu-xf': [cube('#f8dda1', '#dc9a45', '#c07a2c'), 33],
  'tofu-baked': [slab('#dba566', '#a9692f', '#8d5220', 58, 30), 36], tempeh: [slab('#dcae6a', '#a06a33', null, 56, 26, '#f7e2b4'), 34],
  seitan: [slab('#bd7c4d', '#86502b', '#6d3d1d', 44, 24), 30], chickn: [slab('#f0c583', '#c98b42', '#a96a26', 54, 25), 32],
  tvp: [crumble(['#8f5631', '#ab6e42', '#74421f']), 15], ground: [crumble(['#8f5631', '#ab6e42', '#74421f'], 14), 16],
  'tofu-scramble': [crumble(['#f9d65c', '#fde997', '#ecc040'], 15), 18], 'tofu-ricotta': [crumble(['#fffaf0', '#f4ead6'], 14), 19],
  'chickpea-scramble': [crumble(['#e8bd55', '#f3d684', '#d3a23c'], 13), 16],
  'black-beans': [bean('#33262f', '#776070'), 17], 'pinto-beans': [bean('#b9805c', '#e6bd9b'), 17], 'kidney-beans': [bean('#85262a', '#cc7270', 12.5, 8), 18],
  'white-beans': [bean('#efe3c6', '#ffffff', 11.5, 8), 18], chickpeas: [ball('#dfb365', '#f9e2ae', 9.5), 18], lentils: [bean('#7d5c33', '#b8945f', 6.4, 5.2), 10.5],
  edamame: [bean('#82bb48', '#c5e59a', 12, 8.5), 18], peas: [ball('#74b53d', '#c1e695', 7.8), 15.5],
  broccoli: [floret('#2f7a35', '#4c9e45', '#8fd077', '#9cc865'), 36], cauliflower: [floret('#dccba3', '#f5ebd0', '#ffffff', '#cfdba0'), 36],
  'brussels-sprouts': [sproutHalf, 32], spinach: [leaf(['#3c8a3c', '#4f9f49', '#2f7433'], '#a4d490'), 23], kale: [frill(['#2f6f38', '#3f8445', '#275d30'], '#a8cf96'), 30],
  lettuce: [frill(['#83bf45', '#a3d163', '#6bab38'], '#e2f3bd'), 35], cabbage: [arc(['#8d549f', '#c08fcf', '#dcebc0', '#a7d08a'], 5), 14],
  peppers: [arc(['#dd3b2c', '#f39a1f', '#64a944', '#ecd8ea', '#c789bd'], 9), 21], mushrooms: [mushroom, 28], 'snap-peas': [pod('#64b344', '#b7e08e', 21, 13), 24],
  'green-beans': [pod('#4a9638', '#93cb75', 29, 8.5), 19], asparagus: [pod('#6da945', '#b5da88', 30, 9, '#3f7a34'), 19], carrots: [disc('#ea7417', '#fb9b43', null, 13), 25],
  'raw-carrots': [pod('#f48624', '#ffbd75', 27, 11), 19], zucchini: [disc('#3f7f35', '#edeeb6', '#cfd48a', 17), 31], tomatoes: [tomato, 27], cucumber: [disc('#3f8a3a', '#ddf0bb', '#b5d58d', 17), 30],
  corn: [(x, y, d) => at(x, y, d.num(0, 90), box(12, 12, 4, 'rgba(60,30,10,.18)', 1, 3) + box(12, 12, 4, '#f7c32e') + box(5, 3, 1.5, '#fde897', -1, -2.5)), 14],
  banana: [(x, y, d) => shade(x, y, 17) + circle(x, y, 18, '#f0cf62') + circle(x, y, 16, '#fdf0be') + [0, 120, 240].map((k) => at(x, y, k + d.num(0, 40), ellipse(0, -4.6, 1.8, 3, '#cfa84e'))).join(''), 28],
  blueberries: [blueberry, 20], strawberries: [strawberry, 28], mango: [cube('#ffc247', '#f39a18', '#ffe09a', 24), 26], apple: [appleSlice, 23],
  walnuts: [walnut, 25], peanuts: [bean('#dda95c', '#f6d9a0', 9.5, 6.5), 19], 'pumpkin-seeds': [seed, 17], sausage: [sausageCoin, 32],
  potato: [spud('#fae39a', '#c98a35', '#d99a35'), 31], 'sweet-potato': [spud('#fb9f4e', '#a9521a', '#c9601a'), 31], croutons: [cube('#ecc78d', '#b67638', '#96591f', 24), 27],
  pasta: [penne('#f6d583', '#dcb252', '#b98a33'), 22], 'ww-pasta': [penne('#cf9f60', '#ad7a3d', '#83551f'), 22], 'lentil-pasta': [penne('#ec8a4c', '#cc6528', '#a04a16'), 22], 'chickpea-pasta': [penne('#f0c566', '#d29c36', '#a87620'), 22],
};

const carrotDice = cube('#fb9b43', '#e2701a', '#ffc48a', 15);
const either = (a, b, p = 0.5) => (x, y, d) => (d.chance(p) ? a : b)(x, y, d);
Object.assign(PIECES, {
  'peas-carrots': [either(PIECES.peas[0], carrotDice), 16],
  salad: [either(PIECES.lettuce[0], tomato, 0.6), 30],
  salsa: [either(crumble(['#d83c28', '#e9573f', '#c22f1e'], 9), crumble(['#5fa143', '#efe3e0'], 5.5), 0.72), 11],
  fries: [pod('#f2c04a', '#fce39a', 34, 11), 17], 'sweet-fries': [pod('#ee8330', '#ffba7e', 34, 11), 17],
});

/** Foods that cover an area: (points, dice) => markup. fill is what shows between the pieces. */
export const COVERS = {
  'white-rice': { fill: '#e9dec7', gap: 8, draw: (p, d) => dashes(p.filter((_, i) => i % 3 === 0), d, { color: '#d9cbad', width: 5, long: 8 }) + dashes(p, d, { color: '#fffdf5', width: 5, long: 7.5 }) },
  'brown-rice': { fill: '#a98154', gap: 8, draw: (p, d) => dashes(p, d, { color: '#d2ac78', width: 5, long: 7.5 }) + dashes(p.filter((_, i) => i % 3 === 0), d, { color: '#e8cb9c', width: 4.4, long: 7 }) },
  quinoa: { fill: '#cdb27d', gap: 8, draw: (p) => dots(p, 4, '#f0e0b8') + dots(p.filter((_, i) => i % 4 === 0), 1.6, '#a87d43') },
  couscous: { fill: '#d9b05b', gap: 7.5, draw: (p) => dots(p, 3.6, '#f7dd95') },
  'hash-browns': { fill: '#c78325', gap: 9, draw: (p, d) => dashes(p, d, { color: '#f0bf5c', width: 5, long: 19, bend: 0.4 }) + dashes(p.filter((_, i) => i % 3 === 0), d, { color: '#fbdd94', width: 3.6, long: 16, bend: 0.4 }) },
  oats: { fill: '#d8c096', gap: 10, draw: (p, d) => deal(p, ['#c9ae7f', '#e9d6b0', '#f3e5c8'], (q, color) => dashes(q, d, { color, width: 8.6, long: 4.4 })) },
  granola: { fill: '#9a6a34', gap: 11, draw: (p, d) => deal(p, ['#a8733a', '#c98f48', '#e0b06c', '#efd09a'], (q, color) => dashes(q, d, { color, width: 10.5, long: 4.6 })) },
};

/** Noodles are long strokes across the bowl: [light, dark, width]. */
export const NOODLES = {
  'ramen-noodles': ['#f8dd97', '#dfb35a', 6.4], 'rice-noodles': ['#fbf4e2', '#e2d6b8', 7], soba: ['#b89c82', '#8d735a', 6], 'ww-pasta': ['#d9ab6c', '#b0803f', 6.4],
};

export const SAUCES = {
  'peanut-lime': '#a8652a', 'soy-ginger': '#54301b', teriyaki: '#5f3218', 'hoisin-lime': '#47211b', 'tahini-lemon': '#f0dfb8', 'lime-crema': '#f4f3da',
  'maple-mustard': '#dd9d1d', bbq: '#7b2b17', 'caesar-dressing': '#f3e6bf', 'balsamic-dressing': '#45211f', 'garlic-yogurt': '#fdfaf0', 'vegan-mayo': '#fcf4dc',
  'soy-garlic': '#5c3118', hummus: '#e5c790', marinara: '#cb3524', 'creamy-tofu': '#f8ecd2', 'creamy-bean': '#f3e4c2', 'coconut-curry': '#eda032', 'tomato-curry': '#d4582a',
  'chili-tomato': '#ab3320', brothy: '#e6b45c', 'tomato-brothy': '#d5532d', pb: '#bb7a38', 'almond-butter': '#a8794a', salsa: '#d23f2a', 'ketchup-mustard': '#cf2f22',
  'sticky-orange': '#d9741c', 'spicy-mayo': '#f29a62', buffalo: '#d8481b', 'lemon-garlic': '#f0dd92', gravy: '#865630', 'maple-top': '#b0641f', 'vegan-cheese': '#f8b936',
  'miso-broth': '#dcb878', 'peanut-broth': '#d0903f', 'ginger-broth': '#e6c56f',
};

/** Fine things scattered over the top. */
export const SPRINKLES = {
  hemp: (p) => dots(p, 2.5, '#f1ead0') + dots(p.filter((_, i) => i % 3 === 0), 2.1, '#a3b272'),
  chia: (p) => dots(p, 1.9, '#39343b') + dots(p.filter((_, i) => i % 4 === 0), 1.7, '#8f8790'),
  flax: (p) => dots(p, 2.2, '#8b5a2c'),
  nooch: (p, d) => dashes(p, d, { color: '#f7cb3b', width: 2.8, long: 3.5 }),
  sesame: (p, d) => dashes(p, d, { color: '#fdf0cf', width: 3, long: 3.4 }),
  herbs: (p, d) => dashes(p, d, { color: '#4f9a3d', width: 3, long: 5 }),
};

export { at, avocadoFan, box, circle, ellipse, stroke };
