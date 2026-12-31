import { DISH } from '../data/dishes.js';
import { rng } from '../engine/suggest.js';
import { part } from '../engine/words.js';
import { at, avocadoFan, circle, COVERS, dice, ellipse, NOODLES, PIECES, r1, SAUCES, SPRINKLES, stroke } from './foods.js';

/** Everything is drawn in a 400 x 400 square with the plate in the middle. */
export const VIEW = '0 0 400 400';

/* ---------- shapes to fill ---------- */
const disk = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
const rect = (x0, y0, x1, y1) => (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
const oval = (rx, ry) => (x, y) => (x / rx) ** 2 + (y / ry) ** 2 < 1;
/** A slice of a bowl, clockwise in degrees from three o'clock. */
const wedge = (from, to, r = 146, cx = 200, cy = 200) => (x, y) => {
  const q = Math.hypot(x - cx, y - cy);
  const a = ((Math.atan2(y - cy, x - cx) * 180) / Math.PI - from + 720) % 360;
  return q < r && a <= to - from;
};

/** Evenly spread points inside a shape, nudged so they look dropped and not placed. Back to front. */
function spread(inside, gap, d, [x0, y0, x1, y1] = [30, 30, 370, 370]) {
  const points = [];
  for (let y = y0, odd = false; y <= y1; y += gap * 0.86, odd = !odd) {
    for (let x = x0 + (odd ? gap / 2 : 0); x <= x1; x += gap) {
      const px = x + d.num(-0.3, 0.3) * gap, py = y + d.num(-0.3, 0.3) * gap;
      if (inside(px, py)) points.push([px, py]);
    }
  }
  return points;
}

/** Keeps n of the points, still back to front. */
function some(points, n, d) {
  const left = [...points];
  while (left.length > Math.max(1, Math.round(n))) left.splice(Math.floor(d.num(0, left.length)), 1);
  return left;
}

/* ---------- putting food in shapes ---------- */
const LOCAL = [-150, -150, 150, 150];

/** Draws a food inside a shape, whatever kind of food it is. n limits how many pieces. */
function fill(kind, inside, d, { bounds, n, gap } = {}) {
  if (PIECES[kind]) {
    const [draw, space] = PIECES[kind];
    const points = spread(inside, gap ?? space, d, bounds);
    return (n ? some(points, n, d) : points).map(([x, y]) => draw(x, y, d)).join('');
  }
  if (SPRINKLES[kind]) return SPRINKLES[kind](some(spread(inside, gap ?? 9, d, bounds), n ?? 60, d), d);
  if (COVERS[kind]) return COVERS[kind].draw(spread(inside, COVERS[kind].gap, d, bounds), d);
  return '';
}

const smooth = (pts) => pts.map(([x, y], i) => {
  if (!i) return `M${r1(x)} ${r1(y)}`;
  const [px, py] = pts[i - 1];
  return `Q${r1(px)} ${r1(py)} ${r1((px + x) / 2)} ${r1((py + y) / 2)}`;
}).join('');

/** Sauce zigzagged over the top. */
function drizzle(color, d, { cx = 200, cy = 200, rx = 118, ry = 92, width = 6.5, turns = 6, rot = -24 } = {}) {
  const pts = [];
  for (let i = 0; i <= turns * 2 + 1; i++) {
    const t = i / (turns * 2 + 1);
    pts.push([-rx + 2 * rx * t, (i % 2 ? 1 : -1) * ry * d.num(0.8, 1.05) * Math.sqrt(1 - (2 * t - 1) ** 2 * 0.72)]);
  }
  const path = smooth(pts);
  return at(cx, cy, rot, stroke(path, 'rgba(50,20,0,.2)', width, ' transform="translate(1 4)"') + stroke(path, color, width)
    + stroke(path, 'rgba(255,255,255,.35)', 1.6, ' transform="translate(-1.2 -1.4)"'));
}

/** A loose, rounded blob: a spread, a pool of sauce. */
function blob(rx, ry, color, d, wobble = 0.1) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2, k = d.num(1 - wobble, 1 + wobble);
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  });
  const path = pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % 10], [px, py] = pts[(i + 9) % 10];
    return `${i ? '' : `M${r1((px + x) / 2)} ${r1((py + y) / 2)}`}Q${r1(x)} ${r1(y)} ${r1((x + nx) / 2)} ${r1((y + ny) / 2)}`;
  }).join('');
  return `<path d="${path}Z" fill="${color}"/>`;
}

const swirl = (r, color, width) => stroke(`M${r1(-r * 0.62)} ${r1(r * 0.1)}C${r1(-r * 0.5)} ${r1(-r * 0.75)} ${r1(r * 0.75)} ${r1(-r * 0.7)} ${r1(r * 0.62)} ${r1(r * 0.12)}C${r1(r * 0.45)} ${r1(r * 0.7)} ${r1(-r * 0.36)} ${r1(r * 0.55)} ${r1(-r * 0.24)} 0C${r1(-r * 0.12)} ${r1(-r * 0.36)} ${r1(r * 0.3)} ${r1(-r * 0.25)} ${r1(r * 0.2)} ${r1(r * 0.08)}`, color, width);

/* ---------- crockery ---------- */
const well = (id, inner) => `<clipPath id="${id}"><circle cx="200" cy="200" r="154"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
const bowl = (inner, id, inside = '#d8cfbf') => ellipse(200, 212, 178, 177, 'rgba(50,25,0,.17)') + circle(200, 200, 177, '#fffdf9') + circle(200, 200, 157, inside)
  + well(id, inner) + '<circle cx="200" cy="200" r="155.5" fill="none" stroke="rgba(70,40,10,.16)" stroke-width="5"/>';
const plate = (inner) => ellipse(200, 210, 180, 179, 'rgba(50,25,0,.17)') + circle(200, 200, 180, '#fffdf9') + circle(200, 200, 142, '#f5f1e9')
  + '<circle cx="200" cy="200" r="142" fill="none" stroke="rgba(70,40,10,.09)" stroke-width="3"/>' + inner;

/* ---------- which drawing stands for which food, in which dish ---------- */
function look(p, dish) {
  const id = p.id;
  const crumbled = { scramble: 'tofu-scramble', 'fried-rice': 'tofu-scramble', pasta: 'tofu-scramble', pizza: 'tofu-ricotta', 'burrito-bowl': 'tvp' };
  if (id === 'tofu-xf' && dish === 'tacos') return 'tvp';
  if ((id === 'tofu-xf' || id === 'tofu-sf') && crumbled[dish]) return crumbled[dish];
  if (id === 'chickpeas' && ['scramble', 'toast', 'sandwich'].includes(dish)) return 'chickpea-scramble';
  if (id === 'bread' && dish === 'salad') return 'croutons';
  return id;
}

/** Puts a sauce, spread or fan of avocado on top of a filling. */
function dress(p, d, opts = {}) {
  const { cx = 200, cy = 200, size = 1 } = opts;
  if (p.id === 'avocado') return avocadoFan(cx + 34 * size, cy - 22 * size, d, 1.15 * size);
  if (p.id === 'salsa') return fill('salsa', disk(cx + 20 * size, cy - 12 * size, 44 * size), d);
  if (p.id === 'hummus') return at(cx + 26 * size, cy - 18 * size, 0, ellipse(2, 5, 40 * size, 36 * size, 'rgba(60,30,10,.18)') + blob(39 * size, 35 * size, SAUCES.hummus, d) + swirl(34 * size, '#f8e6bd', 6 * size));
  return drizzle(SAUCES[p.id] ?? '#a8652a', d, { cx, cy, rx: 118 * size, ry: 92 * size, width: Math.max(4.5, 6.5 * size), ...opts });
}

const share = (p, n) => Math.min(1.5, Math.max(0.62, n / p.t));

/* ---------- layouts ---------- */
const LAYOUTS = {
  bowl({ parts, n, d, id, dish }) {
    const { base, protein, veg, sauce, side, boost } = parts;
    const noodles = dish === 'noodles' ? NOODLES[base.id] : null;
    const under = noodles ? noodleNest(noodles, d) : circle(200, 200, 157, COVERS[base.id].fill) + fill(base.id, disk(200, 200, 152), d);
    const small = boost && SPRINKLES[look(boost, dish)];
    const sizes = [[protein, 1.35], [veg, 1.1], ...(side ? [[side, 0.8]] : []), ...(boost && !small ? [[boost, 0.62]] : [])].map(([p, k]) => [p, k * share(p, n[p.slot])]);
    const open = noodles ? 0.55 : 0.85 * share(base, n.base);
    const turn = 360 / (open + sizes.reduce((t, [, k]) => t + k, 0));
    let from = -118;
    const wedges = sizes.map(([p, k]) => {
      const to = from + k * turn;
      const mid = (((from + to) / 2) * Math.PI) / 180;
      const area = { y: Math.sin(mid), svg: p.id === 'avocado' ? avocadoFan(200 + Math.cos(mid) * 90, 200 + Math.sin(mid) * 90, d, 1.3) : fill(look(p, dish), wedge(from + 4, to - 4, 143), d) };
      from = to;
      return area;
    });
    const mixed = dish === 'fried-rice' ? sizes.map(([p, k]) => fill(look(p, dish), disk(200, 200, 140), d, { n: 34 * k })).join('') : null;
    const top = dish === 'fried-rice' ? fill('herbs', disk(200, 200, 130), d, { n: 26 }) + fill('sesame', disk(200, 200, 135), d, { n: 34 }) : dress(sauce, d, { cx: 196, cy: 192, size: 0.92 });
    return bowl(under + (mixed ?? wedges.sort((a, b) => a.y - b.y).map((w) => w.svg).join('')) + top
      + (small ? fill(boost.id, disk(200, 196, 118), d, { n: 70 * share(boost, n.boost) }) : ''), id);
  },

  curry({ parts, n, d, id, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    const tilt = -52;
    const edge = `M-170 12C-120 -22 -78 30 -28 4S66 -22 104 8S150 6 170 -4V180H-170Z`;
    const inSauce = (x, y) => {
      const a = (-tilt * Math.PI) / 180, dx = x - 200, dy = y - 200;
      return Math.hypot(dx, dy) < 142 && dx * Math.sin(a) + dy * Math.cos(a) > 20;
    };
    const colour = SAUCES[sauce.id];
    const side = COVERS[base.id] ? circle(200, 200, 157, COVERS[base.id].fill) + fill(base.id, disk(200, 200, 152), d)
      : base.id === 'potato' ? circle(200, 200, 157, '#efe6d6') + fill('potato', wedge(-150, 30, 140), d) : circle(200, 200, 157, '#efe6d6') + [0, 1, 2].map((i) => at(126 + i * 44, 118 - i * 12, -40 + i * 22, tortilla(56, '#f3cd69', '#c58d35', d))).join('');
    const many = { tvp: 26, ground: 24, lentils: 46, chickpeas: 26, corn: 22, 'black-beans': 24, 'pinto-beans': 24 };
    const loose = [[veg, 12], [protein, 17], ...(boost && !SPRINKLES[boost.id] ? [[boost, 17]] : [])];
    return bowl(side + at(200, 200, tilt, `<path d="${edge}" fill="rgba(60,30,10,.18)" transform="translate(0 -5)"/><path d="${edge}" fill="${colour}"/>`)
      + loose.map(([p, k]) => fill(look(p, dish), inSauce, d, { n: (many[p.id] ?? k) * share(p, n[p.slot]) })).join('')
      + at(238, 262, tilt + 20, stroke('M-86 -10Q-30 22 20 -6T96 6', sauce.id === 'coconut-curry' ? '#fbe3b0' : 'rgba(255,255,255,.32)', 5))
      + fill('herbs', inSauce, d, { n: 16 }) + (boost && SPRINKLES[boost.id] ? fill(boost.id, inSauce, d, { n: 40 }) : ''), id);
  },

  pasta({ parts, n, d, id, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    const colour = SAUCES[sauce.id];
    const middle = disk(200, 196, 96);
    return bowl(circle(200, 200, 157, colour) + fill(base.id, disk(200, 200, 146), d) + at(200, 196, d.num(0, 90), blob(92, 80, colour, d, 0.16)) + at(188, 184, 20, stroke('M-52 10Q-20 -30 26 -20', 'rgba(255,255,255,.28)', 6))
      + fill(look(veg, dish), disk(200, 200, 128), d, { n: 9 * share(veg, n.veg) }) + fill(look(protein, dish), middle, d, { n: (protein.id === 'lentils' ? 44 : 14) * share(protein, n.protein) })
      + (boost ? fill(boost.id, disk(200, 200, 110), d, { n: (SPRINKLES[boost.id] ? 70 : 14) }) : '') + fill('herbs', disk(200, 200, 110), d, { n: 14 }), id, colour);
  },

  salad({ parts, n, d, id, dish }) {
    const { base, protein, grain, sauce, boost } = parts;
    const grainKind = look(grain, dish);
    const grains = COVERS[grainKind] ? at(0, 0, 0, fill(grainKind, disk(142, 246, 52), d)) : fill(grainKind === 'pita' ? 'croutons' : grainKind, disk(200, 200, 126), d, { n: 9 });
    return bowl(circle(200, 200, 157, '#5b9434') + fill(base.id, disk(200, 200, 150), d) + grains
      + fill(look(protein, dish), disk(206, 196, 100), d, { n: (protein.id === 'lentils' ? 46 : 13) * share(protein, n.protein) })
      + dress(sauce, d, { size: 0.95, turns: 5, width: 7 }) + (boost ? fill(boost.id, disk(200, 200, 118), d, { n: SPRINKLES[boost.id] ? 80 : 14 }) : ''), id);
  },

  soup({ parts, n, d, id, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    const broth = SAUCES[sauce.id];
    const inside = disk(200, 200, 140);
    const starch = base.id === 'pasta' ? fill('pasta', inside, d, { n: 12 }) : NOODLES[base.id] ? noodleNest(NOODLES[base.id], d, dish === 'ramen' ? 26 : 14, false) : COVERS[base.id] ? fill(base.id, disk(168, 176, 78), d) : base.id === 'potato' ? fill('potato', inside, d, { n: 9 }) : '';
    const inner = circle(200, 200, 157, broth) + circle(186, 186, 118, 'rgba(255,255,255,.1)') + starch
      + fill(look(veg, dish), inside, d, { n: (veg.id === 'peas-carrots' ? 34 : 14) * share(veg, n.veg) }) + fill(look(protein, dish), inside, d, { n: (protein.id === 'lentils' ? 60 : 18) * share(protein, n.protein) })
      + (boost && !SPRINKLES[boost.id] ? fill(boost.id, inside, d, { n: 16 }) : '')
      + [[130, 262, 9], [268, 120, 7], [282, 238, 10], [112, 150, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(255,255,255,.2)" stroke="rgba(255,255,255,.45)" stroke-width="1.6"/>`).join('')
      + fill('herbs', inside, d, { n: 18 }) + (boost && SPRINKLES[boost.id] ? fill(boost.id, disk(200, 200, 90), d, { n: 60 }) : '');
    return bowl(inner, id, broth) + (base.id === 'bread' ? at(318, 322, 24, slice(d), 0.78) : '');
  },

  oats({ parts, n, d, id, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    const yogurt = dish === 'yogurt-bowl';
    const ground = yogurt ? circle(200, 200, 157, '#fbf7ee') + at(200, 200, -20, swirl(120, '#eee6d8', 13)) : circle(200, 200, 157, COVERS.oats.fill) + fill('oats', disk(200, 200, 152), d);
    const crunch = yogurt ? fill(base.id, wedge(95, 215, 138), d) : '';
    const fruit = fill(veg.id, wedge(-68, 84, 136), d, veg.id === 'banana' ? { n: 15 * Math.max(0.55, n.veg), gap: 25 } : {});
    const spoon = PIECES[sauce.id] ? fill(sauce.id, wedge(100, 262, 118), d, { n: 13 })
      : SPRINKLES[sauce.id] ? fill(sauce.id, wedge(90, 270, 124), d, { n: 100 })
        : at(140, yogurt ? 132 : 182, 0, ellipse(2, 6, 53, 47, 'rgba(60,30,10,.18)') + blob(52, 46, SAUCES[sauce.id], d) + swirl(44, '#dda866', 7));
    const mix = protein && !yogurt && SPRINKLES[protein.id] ? fill(protein.id, disk(200, 200, 140), d, { n: 46 }) : protein?.id === 'soy-yogurt' && !yogurt ? at(150, 252, 0, blob(38, 32, '#fffaf0', d) + swirl(30, '#ece2d0', 5)) : '';
    return bowl(ground + mix + crunch + spoon + fruit + (boost && SPRINKLES[boost.id] ? fill(boost.id, disk(200, 200, 120), d) : ''), id, yogurt ? '#fbf7ee' : '#d8c096');
  },

  tacos({ parts, n, d, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    if (base.id === 'tortilla-flour') return LAYOUTS.open({ parts, n, d, dish });
    const spots = { 2: [[122, 200, -12], [278, 200, 12]], 3: [[200, 116, 0], [118, 258, -16], [282, 258, 16]], 4: [[124, 124, -10], [276, 124, 10], [124, 276, -8], [276, 276, 12]] }[n.base] ?? [[200, 200, 0]];
    const size = n.base === 4 ? 0.86 : 1;
    return plate(spots.map(([x, y, rot]) => {
      const band = oval(60, 31), box4 = [-70, -40, 70, 40];
      return at(x, y, rot, tortilla(82, '#f4cf6e', '#c98f38', d) + fill(look(veg, dish), oval(66, 38), d, { bounds: box4 }) + fill(look(protein, dish), band, d, { bounds: box4 })
        + (boost ? fill(boost.id, band, d, { bounds: box4, n: SPRINKLES[boost.id] ? 24 : 7 }) : '')
        + (sauce.id === 'avocado' ? avocadoFan(10, -10, d, 0.62) : sauce.id === 'salsa' ? fill('salsa', oval(34, 17), d, { bounds: box4 }) : drizzle(SAUCES[sauce.id], d, { cx: 0, cy: 0, rx: 52, ry: 20, width: 6, turns: 3, rot: 0 })), size);
    }).join(''));
  },

  open({ parts, n, d, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    if (base.id === 'tortilla-corn') return LAYOUTS.tacos({ parts, n, d, dish });
    const tops = surfaces(base.id, n.base, d);
    const spreads = { pb: 1, 'almond-butter': 1, hummus: 1, 'vegan-mayo': 1, marinara: 1, bbq: 1 };
    const smear = (p, s) => (p && (spreads[p.id] || (p.id === 'white-beans' && dish === 'toast')) ? at(0, 0, 0, blob(s.rx * 0.92, s.ry * 0.9, p.id === 'white-beans' ? '#eadcb9' : SAUCES[p.id], d, 0.05) + (['pb', 'almond-butter', 'hummus'].includes(p.id) ? swirl(Math.min(s.rx, s.ry) * 0.85, 'rgba(255,255,255,.28)', 7) : '')) : '');
    const beside = [];
    const drawn = tops.map((s, i) => {
      const bounds = LOCAL;
      const put = (p, k) => (p && !spreads[p.id] ? fill(look(p, dish), s.inside, d, { bounds, n: SPRINKLES[p.id] ? k * 4 : k }) : '');
      const each = 1 / Math.sqrt(tops.length);
      const count = (p, most) => Math.max(3, (most * share(p, n[p.slot]) * s.rx * s.ry) / 5200);
      const saucy = sauce && !spreads[sauce.id] && !SPRINKLES[sauce.id] && !PIECES[sauce.id] ? (sauce.id === 'avocado' ? (i === 0 ? avocadoFan(s.rx * 0.16, s.ry * 0.12, d, 0.95 * each + 0.18) : '') : drizzle(SAUCES[sauce.id], d, { cx: 0, cy: 0, rx: s.rx * 0.8, ry: s.ry * 0.5, width: 6, turns: 3 })) : '';
      return at(s.x, s.y, s.rot, s.svg + smear(sauce, s) + smear(protein, s)
        + (dish === 'pizza' || dish === 'sweet-toast' ? put(veg, count(veg, 13)) + put(protein, count(protein, 14)) : put(protein, count(protein, protein.id === 'tofu-baked' ? 7 : 30)) + put(veg, count(veg, 9)))
        + saucy + (sauce && (SPRINKLES[sauce.id] || PIECES[sauce.id]) ? put(sauce, 14) : '') + (boost && SPRINKLES[boost.id] ? put(boost, 14) : ''), s.scale);
    }).join('');
    if (boost && PIECES[boost.id]) beside.push(fill(boost.id, disk(200, 316, 48), d, { n: boost.id === 'sausage' ? 5 : 16 }));
    if (boost?.id.endsWith('-milk') || boost?.id === 'soy-yogurt') beside.push(cup(312, 312, boost.id === 'soy-yogurt'));
    return plate(drawn + beside.join(''));
  },

  burger({ parts, d, dish }) {
    const { base, protein, veg, sauce, side, boost } = parts;
    const patty = { patty: ['#7c3f22', '#985532'], 'bean-patty': ['#4a2c28', '#6b433c'], 'tofu-sf': ['#d99a45', '#f3cf8d'], 'tofu-xf': ['#d99a45', '#f3cf8d'], tempeh: ['#a8713a', '#d3a463'], chickn: ['#a8621f', '#d9933f'] }[protein.id];
    const sideKind = { potato: 'fries', 'sweet-potato': 'sweet-fries' }[side.id] ?? side.id;
    const green = veg.id === 'cabbage' ? '#9a62ad' : veg.id === 'mushrooms' ? '#c9a77c' : '#7fbe45';
    const stack = ellipse(0, 92, 104, 14, 'rgba(60,30,10,.2)')
      + '<path d="M-98 56H98C98 84 84 92 66 92H-66C-84 92 -98 84 -98 56Z" fill="#dc9c4e"/><path d="M-98 56H98V64H-98Z" fill="#f4d29b"/>'
      + (patty ? `<rect x="-104" y="26" width="208" height="34" rx="16" fill="${patty[0]}"/><rect x="-98" y="29" width="196" height="13" rx="6.5" fill="${patty[1]}"/>`
        : fill(look(protein, dish), rect(-96, 26, 96, 58), d, { bounds: [-100, 24, 100, 60] }))
      + (sauce.id === 'avocado' ? '<rect x="-94" y="14" width="188" height="16" rx="8" fill="#b9d768"/>' : `<path d="M-94 18H94C96 30 84 30 78 28C70 40 58 42 52 29C30 32 6 27 -10 30C-16 46 -32 44 -36 29C-60 30 -96 32 -94 18Z" fill="${SAUCES[sauce.id]}"/>`)
      + (veg.id === 'salad' ? '<rect x="-90" y="4" width="180" height="15" rx="7" fill="#e2452f"/><rect x="-84" y="7" width="168" height="4" rx="2" fill="#f58a6f"/>' : '')
      + `<path d="M-106 -2C-98 -14 -84 -12 -76 -6C-64 -14 -50 -13 -42 -6C-30 -14 -14 -13 -6 -6C6 -14 22 -13 30 -6C42 -14 56 -13 64 -6C76 -14 98 -14 106 -2C102 12 90 10 84 5C72 14 58 13 50 6C38 14 22 13 14 6C2 14 -14 13 -22 6C-34 14 -50 13 -58 6C-70 13 -84 13 -90 6C-98 11 -104 8 -106 -2Z" fill="${green}"/>`
      + '<path d="M-100 -8C-100 -66 -52 -84 0 -84S100 -66 100 -8Z" fill="#dc9c4e"/><path d="M-84 -26C-78 -60 -40 -73 0 -74C22 -74 40 -70 54 -62C20 -66 -48 -62 -84 -26Z" fill="#efbd78"/>'
      + [[-46, -50, 20], [-14, -62, -10], [20, -56, 25], [50, -42, -20], [-68, -30, -30], [4, -38, 10], [-28, -32, 40], [38, -24, -5], [72, -22, 30]].map(([x, y, a]) => ellipse(x, y, 5.5, 3.4, '#fff1d2', a)).join('');
    const long = base.id === 'roll' || protein.id === 'sausage';
    return plate(fill(sideKind, wedge(-78, 74, 134, 196, 196), d) + (boost ? fill(boost.id, disk(214, 312, 40), d, { n: 13 }) : '') + (long ? at(142, 198, -9, longRoll(parts, d, dish)) : at(150, 196, -3, stack, 1.02)));
  },

  stack({ parts, n, d }) {
    const { protein, veg, sauce, boost } = parts;
    const around = Math.min(5, n.base - 1), r = around > 3 ? 68 : 76;
    const turn = d.num(0, 60);
    const ring = Array.from({ length: around }, (_, i) => {
      const a = ((turn + (i * 360) / around) * Math.PI) / 180;
      return [200 + Math.cos(a) * 58, 200 + Math.sin(a) * 58];
    }).sort((a, b) => a[1] - b[1]);
    const cake = ([x, y]) => at(x, y, d.num(0, 360), ellipse(3, 8, r, r * 0.98, 'rgba(60,30,10,.22)') + circle(0, 0, r, '#f0c57f') + circle(0, 0, r - 6, '#c9853c')
      + Array.from({ length: 7 }, () => ellipse(d.num(-r * 0.5, r * 0.5), d.num(-r * 0.5, r * 0.5), d.num(9, 20), d.num(6, 13), '#dca055', d.num(0, 180)).replace('/>', ' opacity=".6"/>')).join(''));
    const dollop = protein.id === 'soy-yogurt' ? at(222, 172, 0, blob(36, 31, '#fffaf0', d) + swirl(28, '#eadfcb', 5)) : '';
    const runny = SAUCES[sauce.id];
    /** One run of syrup: wide where it leaves the pool, round at the end. */
    const run = (a, l) => at(200, 200, a, `<path d="M-44 14C-22 34 -17 44 -15 ${l}A15 15 0 0 0 15 ${l}C17 44 22 34 44 14Z" fill="${runny}"/>`);
    const top = runny ? run(d.num(15, 50), 66) + run(d.num(130, 165), 58) + run(d.num(245, 285), 69) + at(200, 200, d.num(0, 90), blob(56, 52, runny, d, 0.06)) + at(190, 184, 10, stroke('M-24 8Q-6 -18 20 -10', 'rgba(255,255,255,.4)', 5)) : '';
    return plate(ring.map(cake).join('') + cake([200, 200]) + top + dollop + fill(veg.id, disk(200, 200, veg.id === 'blueberries' ? 60 : 72), d, { n: (veg.id === 'blueberries' ? 13 : 7) * share(veg, n.veg) })
      + (runny ? '' : fill(sauce.id, disk(200, 200, 78), d, { n: SPRINKLES[sauce.id] ? 60 : 9 })) + (SPRINKLES[protein.id] ? fill(protein.id, disk(200, 200, 84), d, { n: 40 }) : '')
      + (boost?.id === 'sausage' ? at(304, 276, -52, link()) : boost ? cup(312, 296) : ''));
  },

  wedges({ parts, n, d, dish }) {
    const { base, protein, veg, sauce, side, boost } = parts;
    const melty = side.id === 'hummus' ? SAUCES.hummus : SAUCES['vegan-cheese'];
    const stuff = [look(protein, dish), look(veg, dish), ...(boost && PIECES[boost.id] && boost.id !== 'edamame' ? [boost.id] : [])].filter((k) => PIECES[k]);
    /** Filling pushed out along a cut edge, from (x0, y0) to (x1, y1). */
    const edge = (x0, y0, x1, y1, count) => stroke(`M${x0} ${y0}L${x1} ${y1}`, melty, 17) + Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count;
      const kind = stuff[i % stuff.length];
      return at(x0 + (x1 - x0) * t + d.num(-3, 3), y0 + (y1 - y0) * t + d.num(-3, 3), 0, PIECES[kind][0](0, 0, d), kind === 'spinach' || kind === 'tofu-baked' ? 0.62 : 0.78);
    }).join('');
    const spots = (count, w, h, y) => Array.from({ length: count }, () => ellipse(d.num(-w, w), y + d.num(-h, h), d.num(5, 11), d.num(4, 7), '#bd8138', d.num(0, 180)).replace('/>', ' opacity=".55"/>')).join('');
    const extra = boost && SPRINKLES[boost.id] ? fill(boost.id, disk(200, 176, 96), d, { n: 30 }) : '';
    const beside = boost?.id === 'edamame' ? fill('edamame', disk(108, 292, 42), d, { n: 11 }) : '';
    const dip = (x, y) => circle(x + 2, y + 7, 47, 'rgba(60,30,10,.2)') + circle(x, y, 47, '#fffdf9') + circle(x, y, 38, sauce.id === 'avocado' ? '#b7d566' : SAUCES[sauce.id])
      + (sauce.id === 'salsa' ? fill('salsa', disk(x, y, 32), d) : at(x, y, 0, swirl(28, 'rgba(255,255,255,.35)', 5)));

    if (base.id === 'bread') {
      const half = '<path d="M-84 -78Q-92 -92 -76 -92H78Q94 -90 84 -76L-74 82Q-88 92 -88 76Z" fill="#a86a33"/><path d="M-76 -72Q-82 -82 -70 -82H62Q74 -80 66 -70L-64 60Q-76 70 -76 56Z" fill="#dda75c"/>';
      const toast = (x, y, rot) => at(x, y, rot, '<path d="M-84 -78Q-92 -92 -76 -92H78Q94 -90 84 -76L-74 82Q-88 92 -88 76Z" fill="rgba(60,30,10,.2)" transform="translate(4 9)"/>' + edge(76, -66, -64, 74, 9) + half
        + Array.from({ length: 5 }, (_, i) => stroke(`M${-66 + i * 24} -74L${-66 + i * 5} ${44 - i * 25}`, '#a96a2c', 6, ' opacity=".45"')).join(''));
      return plate(toast(158, 172, -6) + toast(236, 246, 174) + extra + dip(302, 116) + beside);
    }
    if (base.id === 'tortilla-corn') {
      const moon = '<path d="M-72 14A72 72 0 0 1 72 14Q0 26 -72 14Z" fill="#f1c866"/>';
      const spread4 = { 2: [[148, 144, -24], [226, 254, -10]], 3: [[128, 142, -24], [262, 158, 16], [166, 268, -8]], 4: [[126, 134, -20], [272, 146, 16], [126, 254, -12], [262, 262, 10]] }[n.base];
      const size = n.base > 3 ? 0.86 : 1;
      return plate(spread4.map(([x, y, rot]) => at(x, y, rot, '<path d="M-72 14A72 72 0 0 1 72 14Z" fill="rgba(60,30,10,.2)" transform="translate(3 10)"/>' + edge(-60, 18, 60, 18, 7) + moon + spots(6, 40, 14, -22), size)).join('') + extra + dip(n.base === 2 ? 306 : 206, n.base === 2 ? 158 : 204) + beside);
    }
    const slices = n.base > 1 ? [-98, -49, 0, 49, 98] : [-66, 0, 66];
    const half = n.base > 1 ? 17 : 24;
    const [cx, cy] = [Math.sin((half * Math.PI) / 180) * 150, -Math.cos((half * Math.PI) / 180) * 150];
    const shape = `M0 -8L${r1(-cx)} ${r1(cy)}A150 150 0 0 1 ${r1(cx)} ${r1(cy)}Z`;
    return plate(slices.map((rot) => at(200, 262, rot, `<path d="${shape}" fill="rgba(60,30,10,.2)" transform="translate(3 9)"/>` + edge(-11, -30, -cx - 5, cy + 10, 7) + edge(11, -30, cx + 5, cy + 10, 7)
      + `<path d="${shape}" fill="#efd096" stroke="#efd096" stroke-width="9" stroke-linejoin="round"/>` + stroke(`M${r1(-cx + 2)} ${r1(cy + 1)}A150 150 0 0 1 ${r1(cx - 2)} ${r1(cy + 1)}`, '#c98f45', 6, ' opacity=".6"') + spots(12, half * 1.05, 36, -98))).join('') + extra + dip(200, 296) + beside);
  },

  dinner({ parts, n, d, dish }) {
    const { base, protein, veg, sauce, boost } = parts;
    const [light, ridge] = base.id === 'potato' ? ['#f8e9bf', '#e6cf95'] : ['#f3a05a', '#dc7f36'];
    const size = 0.86 + 0.14 * share(base, n.base);
    const pool = SAUCES[sauce.id];
    const mound = at(142, 164, d.num(-20, 20), ellipse(4, 9, 88 * size, 80 * size, 'rgba(60,30,10,.18)') + blob(88 * size, 80 * size, light, d, 0.07) + swirl(80 * size, ridge, 9) + blob(42, 35, pool, d, 0.1) + at(-6, -6, 0, stroke('M-18 6Q-4 -14 16 -8', 'rgba(255,255,255,.3)', 4.5)));
    const low = (x, y) => ((x - 204) / 128) ** 2 + ((y - 284) / 50) ** 2 < 1;
    return plate(mound + fill(look(protein, dish), disk(274, 164, 68), d) + drizzle(pool, d, { cx: 274, cy: 164, rx: 54, ry: 34, width: 7, turns: 3 }) + fill(veg.id, low, d, { n: (veg.id === 'peas-carrots' ? 58 : 26) * share(veg, n.veg) })
      + (boost ? (SPRINKLES[boost.id] ? fill(boost.id, disk(142, 164, 74), d, { n: 40 }) : fill(boost.id, low, d, { n: 13 })) : ''));
  },

  tray({ parts, n, d, dish }) {
    if (dish === 'snack-plate') return board({ parts, n, d, dish });
    const { base, protein, veg, sauce, boost } = parts;
    const lean = (x, y) => x + (y - 200) * 0.22;
    const zone = (a, b) => (x, y) => lean(x, y) > a && lean(x, y) < b && x > 56 && x < 336 && y > 88 && y < 304;
    const w = [base, protein, veg].map((p) => share(p, n[p.slot]));
    const unit = 312 / w.reduce((a, b) => a + b, 0);
    const [a, b] = [44 + w[0] * unit, 44 + (w[0] + w[1]) * unit];
    const pan = '<rect x="22" y="66" width="356" height="284" rx="34" fill="rgba(50,25,0,.17)"/><rect x="22" y="52" width="356" height="284" rx="34" fill="#aab2be"/><rect x="34" y="64" width="332" height="260" rx="25" fill="#dfe3e9"/><rect x="34" y="64" width="332" height="260" rx="25" fill="none" stroke="rgba(40,50,70,.14)" stroke-width="4"/>';
    return pan + fill(look(base, dish), zone(40, a - 6), d) + fill(look(veg, dish), zone(b + 6, 362), d) + fill(look(protein, dish), zone(a + 4, b - 4), d)
      + (boost ? (SPRINKLES[boost.id] ? fill(boost.id, zone(60, 340), d, { n: 90 }) : fill(boost.id, zone(60, 340), d, { n: 15 * share(boost, n.boost) })) : '')
      + drizzle(SAUCES[sauce.id], d, { cx: 200, cy: 192, rx: 134, ry: 74, width: 7, turns: 5, rot: -6 });
  },

  glass({ parts, d }) {
    const { base, veg, sauce } = parts;
    const tone = { banana: ['#f6e3ae', '#fdf3d3'], blueberries: ['#8f7fc4', '#b9aee0'], strawberries: ['#f39aa3', '#fbc8cc'], mango: ['#ffc05a', '#ffdf9f'] }[veg.id] ?? ['#f6e3ae', '#fdf3d3'];
    const ribbon = SAUCES[sauce.id] ? stroke('M150 118C176 150 146 178 164 214S150 268 168 306M252 118C228 158 254 184 238 226S250 282 236 312', SAUCES[sauce.id], 9, ' opacity=".75"') : '';
    const spots = disk(200, 336, 1);
    return ellipse(200, 352, 128, 24, 'rgba(50,25,0,.17)') + stroke('M232 96L262 18', '#fffdf9', 13) + stroke('M232 96L262 18', '#e4572e', 13, ' stroke-dasharray="1 24" opacity=".9"')
      + `<path d="M118 74H282L262 330C260 346 250 352 238 352H162C150 352 140 346 138 330Z" fill="rgba(255,255,255,.55)"/>`
      + `<path d="M126 108H274L257 326C256 338 248 343 238 343H162C152 343 144 338 143 326Z" fill="${tone[0]}"/>${ribbon}`
      + `<path d="M126 108C132 84 162 96 172 92C182 74 214 76 224 90C246 82 270 90 274 108C262 122 240 116 228 120C206 130 186 124 172 120C152 124 134 122 126 108Z" fill="${tone[1]}"/>`
      + stroke('M146 140L156 300', 'rgba(255,255,255,.55)', 9) + (SPRINKLES[sauce.id] ? fill(sauce.id, (x, y) => rect(150, 94, 250, 112)(x, y), d, { n: 22 }) : fill(base.id, spots, d))
      + fill(veg.id, (x, y) => ((x > 56 && x < 128) || (x > 276 && x < 344)) && y > 306 && y < 356, d, { gap: veg.id === 'blueberries' ? 24 : 33 });
  },
};

/* ---------- things to put food on ---------- */
function tortilla(r, face, char, d) {
  const spots = Array.from({ length: Math.round(r / 6) }, () => {
    const a = d.num(0, 6.28), q = r * Math.sqrt(d.num(0, 0.82));
    return ellipse(Math.cos(a) * q, Math.sin(a) * q, d.num(3, 7), d.num(2.5, 5), char, d.num(0, 180)).replace('/>', ' opacity=".5"/>');
  }).join('');
  return ellipse(2, 6, r, r * 0.99, 'rgba(60,30,10,.18)') + circle(0, 0, r, face) + spots + `<circle r="${r1(r - 2)}" fill="none" stroke="${char}" stroke-width="3" opacity=".45"/>`;
}

const LOAF = 'M-58 50C-60 20 -62 -6 -60 -24C-79 -33 -76 -66 -44 -66H44C76 -66 79 -33 60 -24C62 -6 60 20 58 50C58 61 52 65 44 65H-44C-52 65 -58 61 -58 50Z';
const slice = (d) => `<path d="${LOAF}" fill="rgba(60,30,10,.2)" transform="translate(2 6)"/><path d="${LOAF}" fill="#a86a33"/><path d="${LOAF}" fill="#deb37a" transform="scale(.89 .88)"/>`
  + Array.from({ length: 16 }, () => ellipse(d.num(-44, 44), d.num(-46, 46), d.num(1.4, 3), d.num(1.2, 2.4), '#c08d52')).join('');

function surfaces(kind, n, d) {
  if (kind === 'bread') {
    const spots = n === 1 ? [[200, 200, -6, 1.6]] : n === 2 ? [[121, 194, -8, 1.17], [279, 202, 7, 1.17]] : [[200, 116, 0, 0.92], [122, 254, -10, 0.92], [278, 254, 10, 0.92]];
    return spots.map(([x, y, rot, scale]) => ({ x, y, rot, scale, rx: 56, ry: 56, svg: slice(d), inside: rect(-46, -50, 46, 50) }));
  }
  if (kind === 'bagel') {
    const spots = n < 1 ? [[200, 200, 0, 1.4]] : [[126, 190, -8, 1], [274, 206, 8, 1]];
    const ring = '<circle cx="2" cy="6" r="78" fill="rgba(60,30,10,.2)"/><circle r="78" fill="#b9762f"/><circle r="70" fill="#f1d8a6"/>';
    return spots.map(([x, y, rot, scale]) => ({ x, y, rot, scale, rx: 66, ry: 66, svg: ring + '<circle r="13" fill="#c98d48"/><circle r="9" fill="#f5f1e9"/>', inside: (px, py) => { const q = Math.hypot(px, py); return q < 60 && q > 14; } }));
  }
  if (kind === 'roll') {
    const crumb = '<rect x="-150" y="-58" width="300" height="122" rx="60" fill="rgba(60,30,10,.2)"/><rect x="-150" y="-66" width="300" height="122" rx="60" fill="#c98540"/><rect x="-140" y="-57" width="280" height="103" rx="51" fill="#f3dba8"/>';
    return [{ x: 200, y: 204, rot: -16, scale: 1, rx: 126, ry: 50, svg: crumb + stroke('M-132 -4H132', '#ddb877', 4), inside: oval(122, 40) }];
  }
  if (kind === 'hash-browns') {
    return [{ x: 148, y: 196, rot: -8, scale: 1, rx: 84, ry: 92, svg: blob(88, 96, COVERS[kind].fill, d, 0.06) + fill(kind, oval(80, 88), d, { bounds: LOCAL }), inside: () => false },
      { x: 268, y: 204, rot: 6, scale: 1, rx: 70, ry: 88, svg: '', inside: oval(62, 88) }];
  }
  const flat = kind === 'tortilla-flour';
  const face = flat ? ['#f6e8c9', '#c79f63'] : ['#e3bd83', '#ab773b'];
  const round = (r) => ({ rx: r * 0.86, ry: r * 0.86, svg: tortilla(r, ...face, d), inside: flat ? oval(r * 0.82, r * 0.5) : oval(r * 0.76, r * 0.76) });
  if (n <= 1) return [{ x: 200, y: 200, rot: -14, scale: 1, ...round(flat ? 142 : 122) }];
  return [{ x: 122, y: 178, rot: -12, scale: 1, ...round(86) }, { x: 280, y: 222, rot: 10, scale: 1, ...round(86) }];
}

/** A glass or a small bowl beside the plate, from above. */
const cup = (x, y, thick = false) => circle(x + 2, y + 8, 46, 'rgba(60,30,10,.2)') + circle(x, y, 46, '#fffdf9') + circle(x, y, 38, thick ? '#fbf5e8' : '#f6ecd6') + (thick ? at(x, y, 0, swirl(28, '#e6dac3', 5)) : circle(x - 10, y - 11, 9, 'rgba(255,255,255,.75)'));

/** One whole sausage. */
const link = () => ellipse(2, 8, 62, 18, 'rgba(60,30,10,.2)') + '<rect x="-62" y="-19" width="124" height="38" rx="19" fill="#8c3a22"/><rect x="-52" y="-13" width="100" height="10" rx="5" fill="#c06a48"/>' + stroke('M-30 -14L-38 12M-4 -14L-12 12M22 -14L14 12M46 -12L40 10', '#5f2213', 4);

/** A long roll from above, split and filled. */
function longRoll({ protein, veg, sauce }, d, dish) {
  const lying = { bounds: [-44, -120, 44, 120] };
  const inside = oval(30, 112);
  const loose = sauce.id === 'avocado' ? avocadoFan(0, 0, d, 0.8) : drizzle(SAUCES[sauce.id], d, { cx: 0, cy: 0, rx: 100, ry: 13, width: 6, turns: 7, rot: 90 });
  return '<rect x="-58" y="-128" width="122" height="272" rx="60" fill="rgba(60,30,10,.2)"/><rect x="-61" y="-136" width="122" height="272" rx="60" fill="#d3924a"/><rect x="-42" y="-126" width="84" height="252" rx="42" fill="#f4d7a2"/><path d="M-50 -76Q-58 0 -50 76" fill="none" stroke="#e9b777" stroke-width="7" stroke-linecap="round"/>'
    + fill(look(veg, dish), oval(37, 118), d, lying) + (protein.id === 'sausage' ? at(0, 0, 90, '<rect x="-122" y="-22" width="244" height="44" rx="22" fill="#8c3a22"/><rect x="-108" y="-15" width="210" height="11" rx="5.5" fill="#c06a48"/>') : fill(look(protein, dish), inside, d, lying)) + loose;
}

function noodleNest([light, dark, width], d, count = 64, floor = true) {
  const strands = Array.from({ length: count }, (_, i) => {
    const a = d.num(0, 360), r = d.num(40, 142);
    const path = `M${r1(-r)} ${r1(d.num(-30, 30))}C${r1(-r * 0.4)} ${r1(d.num(50, 120) * (i % 2 ? 1 : -1))} ${r1(r * 0.4)} ${r1(d.num(50, 120) * (i % 2 ? -1 : 1))} ${r1(r)} ${r1(d.num(-30, 30))}`;
    return at(200 + d.num(-34, 34), 200 + d.num(-34, 34), a, stroke(path, 'rgba(70,40,10,.16)', width + 2.4) + stroke(path, i % 3 ? light : dark, width));
  }).join('');
  return (floor ? circle(200, 200, 157, dark) : '') + strands;
}

function board({ parts, n, d, dish }) {
  const { base, protein, veg, side, boost } = parts;
  const wood = '<rect x="24" y="60" width="352" height="296" rx="40" fill="rgba(50,25,0,.17)"/><rect x="24" y="46" width="352" height="296" rx="40" fill="#cf9a5f"/>'
    + stroke('M52 98H348M52 150Q200 158 348 148M52 204H348M52 256Q210 248 348 260M52 306H348', 'rgba(110,60,15,.17)', 3);
  const bread = base.id === 'pita' ? [0, 1, 2, 3].slice(0, Math.max(2, Math.round(n.base * 4))).map((i) => at(92 + (i % 2) * 62, 112 + Math.floor(i / 2) * 58, i * 74 - 20,
    '<path d="M-34 26Q0 40 34 26L4 -34Q0 -40 -4 -34Z" fill="rgba(60,30,10,.2)" transform="translate(1 4)"/><path d="M-34 26Q0 40 34 26L4 -34Q0 -40 -4 -34Z" fill="#e3bd83"/><path d="M-34 26Q0 40 34 26" fill="none" stroke="#ab773b" stroke-width="5" stroke-linecap="round"/>')).join('') : at(112, 138, -8, slice(d), 0.92);
  const dip = PIECES[look(protein, dish)] ? circle(224, 190, 64, 'rgba(60,30,10,.2)') + circle(222, 184, 64, '#fffdf9') + circle(222, 184, 52, '#e9e1d3') + fill(look(protein, dish), disk(222, 184, 46), d)
    : circle(224, 190, 64, 'rgba(60,30,10,.2)') + circle(222, 184, 64, '#fffdf9') + at(222, 184, 0, blob(52, 52, SAUCES.hummus, d, 0.02) + swirl(46, '#f8e6bd', 8) + circle(6, 0, 7, '#c9812a')) + fill('herbs', disk(222, 184, 40), d, { n: 10 });
  return wood + bread + fill(veg.id, veg.id === 'raw-carrots' ? rect(308, 78, 338, 218) : rect(296, 76, 352, 214), d) + fill(side.id, rect(200, 264, 340, 316), d)
    + (boost ? fill(boost.id, disk(108, 272, 48), d, SPRINKLES[boost.id] ? { n: 50 } : {}) : '') + dip;
}

/** The whole picture, as SVG markup for the inside of <svg viewBox={VIEW}>. */
export function plateArt(plate, id = 'plate', avoid = []) {
  const dish = DISH[plate.dish];
  const parts = Object.fromEntries(Object.keys(dish.slots).map((slot) => [slot, part(dish, slot, plate.pick[slot], avoid)]));
  // Seeded by what is on the plate, so a drawing only changes when the food does.
  const seed = Object.values(plate.pick).join().split('').reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);
  return LAYOUTS[dish.art]({ parts, n: plate.amounts, d: dice(rng(seed)), id: `${id}-well`, dish: plate.dish });
}
