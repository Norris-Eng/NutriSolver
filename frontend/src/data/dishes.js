/**
 * Dishes are templates that only list parts that belong together, so any swap still makes a meal.
 *
 * slots   part -> options, best default first. An option is a food id, or [id, overrides].
 *         "boost" is optional: the solver adds it only when it helps reach the protein.
 * labels  what a part is called when "Protein", "Veg" and so on would be wrong
 * oil     teaspoons for the pan or tray, counted in the numbers. An option can add its own.
 * how     per-slot cooking line that replaces the food's own. Only salt, spices, water and lime may
 *         be mentioned here without being an ingredient: anything else could hide an allergen
 * also    what the instructions call for beyond the ingredients, like a squeeze of lime, so that a
 *         shopping list has it. On a dish, an option, or a food in foods.js
 * pot     parts that go into the pot together, unless they need browning first
 * end     the last step. sauce and cold arrive as ready-made text ("the peanut-lime sauce",
 *         "2 tbsp hemp hearts"); cold may be empty. sauces and colds are the same, unjoined.
 *         all() lists cold, sauce and anything passed in
 * steps   every step, for dishes that don't cook part by part. inside(slot) lists what a mix is made of
 * name    uses .s (adjective: "white bean") and .w (after "with": "white beans")
 * rest    parts named in the line under the title, or a function of the parts
 *
 * Names lead with taste rather than "vegan": see README, "Why it works this way".
 */
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const CRISPY = { s: 'crispy tofu' };
const CRISPY_CHICKPEA = { s: 'crispy chickpea', w: 'crispy chickpeas', how: 'Rinse {x}, pat dry, and fry in the oil until they crackle, 6 to 8 minutes.' };
const SMASHED_CHICKPEA = { s: 'smashed chickpea', w: 'smashed chickpeas', q: [0.5, 0.75, 1], t: 0.75, m: 4, how: 'Rinse {x} and smash with lemon, salt and pepper.', also: ['lime'] };
const SMOKY_CRUMBLE = { s: 'smoky crumble', w: 'smoky crumbles', how: 'Cover {x} with the same amount of hot broth for 5 minutes. Brown it in the oil with chili powder, cumin and smoked paprika.' };
const SMOKY_GROUND = { s: 'smoky crumble', w: 'smoky crumbles', how: 'Break up {x} in a hot pan and brown it with chili powder and cumin, 6 to 8 minutes.' };
const SMOKY_TOFU = { s: 'smoky tofu', how: 'Crumble {x} into the hot oil with chili powder, cumin and salt. Fry until golden, about 8 minutes.' };
const SMOKY_TEMPEH = { s: 'smoky tempeh', how: 'Slice {x} thin and fry it in the oil with smoked paprika, garlic powder and salt, 3 minutes a side.' };
const SCRAMBLE = { s: 'tofu scramble', how: 'Crumble {x} into the hot oil with turmeric, garlic powder and salt. Fry 6 to 8 minutes.' };

/** Smaller amounts, for when a food is the extra and not the main event. */
const extra = (id, more = {}) => [id, { q: [0.25, 0.5, 0.75], t: 0.5, ...more }];
const RICES = ['white-rice', 'brown-rice', 'quinoa'];
const FRUIT = ['banana', 'blueberries', 'strawberries', 'mango'];
const TOPPER = {
  walnuts: ['walnuts', { s: 'walnut' }],
  hemp: ['hemp', { s: 'hemp', w: 'hemp hearts' }],
  pepitas: ['pumpkin-seeds', { s: 'pumpkin seed', w: 'pumpkin seeds' }],
};

const FRIES = [
  ['potato', { w: 'oven fries', how: 'Cut {x} into fries, toss with the oil and salt, and roast at 425°F for 25 to 30 minutes.' }],
  ['sweet-potato', { w: 'sweet potato fries', how: 'Cut {x} into fries, toss with the oil and salt, and roast at 425°F for 25 to 30 minutes.' }],
];
const TOFU_SLAB = { ...CRISPY, how: 'Cut {x} into a slab the size of the bun and fry it in the oil, 4 minutes a side.' };

/** Sauces that make the dish what it is, so they go in its name and not in the line under it. */
const TASTE = { bbq: 'BBQ ', buffalo: 'Buffalo ', 'spicy-mayo': 'spicy ', teriyaki: 'teriyaki ', 'sticky-orange': 'sticky orange ' };
const taste = (p) => TASTE[p.sauce.id] ?? '';
const unlessNamed = (rest) => (p) => rest.filter((slot) => slot !== 'sauce' || !taste(p));

const isCaesar = (p) => p.sauce.id === 'caesar-dressing' && p.base.id === 'lettuce';

export const DISHES = [
  {
    id: 'rice-bowl', art: 'bowl', oil: 1,
    name: (p) => `${cap(taste(p) + (taste(p) ? p.protein.s.replace('crispy ', '') : p.protein.s))} ${p.base.s} bowl`, rest: unlessNamed(['veg', 'sauce', 'boost']),
    slots: {
      base: [...RICES, 'couscous'],
      protein: [['tofu-sf', CRISPY], ['tofu-xf', CRISPY], 'tempeh', 'seitan', 'chickn', ['chickpeas', CRISPY_CHICKPEA], 'edamame', 'tofu-baked'],
      veg: ['broccoli', 'peppers', 'snap-peas', 'green-beans', 'mushrooms', 'cabbage', 'asparagus'],
      sauce: ['peanut-lime', 'soy-ginger', 'teriyaki', 'hoisin-lime', 'tahini-lemon', 'sticky-orange', 'soy-garlic'],
      boost: [extra('edamame'), 'peanuts', 'hemp', 'pumpkin-seeds'],
    },
    end: ({ sauce, cold }) => `Pile it all into a bowl${cold && ` with ${cold}`} and spoon over ${sauce}.`,
  },
  {
    id: 'noodles', art: 'bowl', oil: 1,
    name: (p) => `${{ 'peanut-lime': 'Peanut-lime', 'soy-ginger': 'Soy-ginger', 'hoisin-lime': 'Sticky hoisin', 'soy-garlic': 'Soy-garlic' }[p.sauce.id]} noodles with ${p.protein.w}`, rest: ['veg', 'boost'],
    slots: {
      base: ['rice-noodles', 'soba', 'ramen-noodles', ['ww-pasta', { n: 'Whole-wheat spaghetti' }]],
      protein: [['tofu-sf', CRISPY], ['tofu-xf', CRISPY], 'tempeh', 'seitan', 'chickn', 'edamame'],
      veg: ['peppers', 'cabbage', 'snap-peas', 'broccoli', 'mushrooms', 'carrots'],
      sauce: ['peanut-lime', 'soy-ginger', 'hoisin-lime', 'soy-garlic'],
      boost: [extra('edamame'), 'peanuts', 'hemp'],
    },
    end: ({ sauce, cold }) => `Toss the noodles with everything and ${sauce}${cold && `, then top with ${cold}`}.`,
  },
  {
    id: 'fried-rice', art: 'bowl', oil: 2,
    name: (p) => `${cap(p.protein.s)} fried rice`, rest: ['veg', 'sauce', 'boost'],
    slots: {
      base: [
        ['white-rice', { how: 'Have {a} cooked rice ready, cold if you can. A pouch works too.' }],
        ['brown-rice', { how: 'Have {a} cooked brown rice ready, cold if you can. A pouch works too.' }],
      ],
      protein: [
        ['tofu-xf', { s: 'golden tofu', how: 'Crumble {x} into the hot oil and fry until golden, about 8 minutes.' }],
        ['tofu-sf', { s: 'golden tofu', how: 'Crumble {x} into the hot oil and fry until golden, about 8 minutes.' }],
        'edamame', 'chickn', 'tempeh',
      ],
      veg: ['peas-carrots', 'cabbage', 'broccoli', 'corn', 'peppers'],
      sauce: ['soy-ginger', 'teriyaki', 'soy-garlic'],
      boost: [extra('edamame'), 'peanuts', 'pumpkin-seeds'],
    },
    end: ({ sauce, cold }) => `Turn the heat up, add the rice and ${sauce}, and fry until the edges catch, about 3 minutes.${cold && ` Add ${cold}.`}`,
  },
  {
    id: 'burrito-bowl', art: 'bowl', oil: 1, also: ['lime'],
    name: (p) => `${cap(p.protein.s)} burrito bowl`, rest: ['veg', 'boost', 'sauce'], labels: { boost: 'Beans or seeds' },
    slots: {
      base: RICES,
      protein: [['tvp', SMOKY_CRUMBLE], ['tofu-xf', SMOKY_TOFU], ['tofu-sf', SMOKY_TOFU], ['ground', SMOKY_GROUND], 'seitan', 'black-beans', 'pinto-beans', ['tempeh', SMOKY_TEMPEH], 'chickn'],
      veg: ['peppers', 'corn', 'lettuce', 'tomatoes', 'cabbage'],
      sauce: ['salsa', 'avocado', 'lime-crema'],
      boost: [extra('black-beans', { how: 'Rinse {x} and warm them through.' }), extra('pinto-beans', { how: 'Rinse {x} and warm them through.' }), 'pumpkin-seeds'],
    },
    end: ({ sauce, cold }) => `Pile it all into a bowl${cold && ` with ${cold}`}, then finish with ${sauce} and a squeeze of lime.`,
  },
  {
    id: 'tacos', art: 'tacos', oil: 1, also: ['lime'],
    name: (p) => `${cap(p.protein.s)} ${p.base.id === 'tortilla-flour' ? 'burrito' : 'tacos'}`, rest: ['veg', 'boost', 'sauce'], labels: { base: 'Tortillas', boost: 'Beans or corn' },
    slots: {
      base: ['tortilla-corn', 'tortilla-flour'],
      protein: [['tvp', SMOKY_CRUMBLE], ['ground', SMOKY_GROUND], 'black-beans', ['tofu-sf', CRISPY], ['tofu-xf', SMOKY_TOFU], ['tempeh', SMOKY_TEMPEH], 'seitan', 'chickn', 'pinto-beans'],
      veg: ['cabbage', 'salad', 'peppers', 'tomatoes'],
      sauce: ['avocado', 'salsa', 'lime-crema'],
      boost: [extra('black-beans', { how: 'Rinse {x} and warm them through.' }), extra('pinto-beans', { how: 'Rinse {x} and warm them through.' }), extra('corn'), 'pumpkin-seeds'],
    },
    end: ({ sauce, cold, all, p }) => (p.base.id === 'tortilla-flour' ? `Pile everything in with ${all('a squeeze of lime')}, and roll it up.`
      : `Fill the tortillas${cold && `, adding ${cold}`}. Finish with ${sauce} and a squeeze of lime.`),
  },
  {
    id: 'scramble', art: 'open', oil: 1,
    name: (p) => ({
      bread: `${cap(p.protein.s)} on toast`, bagel: `${cap(p.protein.s)} bagel`, 'hash-browns': `${cap(p.protein.s)} and hash browns`,
      'tortilla-flour': `Breakfast burrito with ${p.protein.s}`, 'tortilla-corn': `Breakfast tacos with ${p.protein.s}`,
    })[p.base.id], rest: ['veg', 'sauce', 'boost'],
    slots: {
      base: ['bread', 'bagel', 'hash-browns', 'tortilla-flour', 'tortilla-corn'],
      protein: [
        ['tofu-xf', SCRAMBLE], ['tofu-sf', SCRAMBLE],
        ['chickpeas', { s: 'chickpea scramble', how: 'Mash {x} and fry in the oil with turmeric, garlic powder and salt, about 5 minutes.' }],
      ],
      veg: ['spinach', 'peppers', 'mushrooms', 'tomatoes'],
      sauce: ['avocado', 'salsa', 'hummus'],
      boost: [['sausage', { q: [0.5, 1], t: 1 }], extra('black-beans', { how: 'Rinse {x} and warm them through.' }), 'nooch', 'hemp'],
    },
    end: ({ all, p }) => (p.base.id === 'tortilla-flour' ? `Pile everything in with ${all()}, and roll it up.` : `Serve it hot with ${all('black pepper')}.`),
  },
  {
    id: 'oats', art: 'oats', oil: 0,
    name: (p) => `${cap(p.sauce.s)} ${p.veg.s} oats`, rest: ['protein', 'milk'], labels: { base: 'Oats', veg: 'Fruit', sauce: 'On top' },
    slots: {
      base: [['oats', { how: 'Microwave {x} with {milk}, 2 minutes. Stir, and rest it a minute.' }]],
      milk: [['soy-milk', { how: '' }], ['pea-milk', { how: '' }]],
      protein: [['pea-protein', { how: 'Stir in {x} until smooth.' }], ['soy-yogurt', { q: [0.25, 0.5, 0.75], t: 0.5, how: 'Stir in {x}.' }], ['hemp', { how: 'Stir in {x}.' }]],
      veg: ['banana', 'blueberries', 'strawberries', 'apple', 'mango'],
      sauce: ['pb', 'almond-butter', TOPPER.walnuts, 'chia', 'flax', TOPPER.hemp, TOPPER.pepitas],
    },
    order: ['base', 'protein', 'veg', 'sauce'],
    end: ({ all }) => `Top with ${all()}.`,
  },
  {
    id: 'shake', art: 'glass', oil: 0,
    name: (p) => `${cap(p.veg.s)} ${p.sauce.s} shake`, rest: ['protein', 'base', 'boost'], labels: { base: 'Milk', veg: 'Fruit', sauce: 'Nut butter or seeds', boost: 'Make it filling' },
    slots: {
      base: ['soy-milk', 'pea-milk'],
      protein: ['pea-protein', 'tofu-silken'],
      veg: FRUIT,
      sauce: ['pb', 'almond-butter', 'flax', 'chia', TOPPER.hemp],
      boost: [['oats', { q: [0.25, 0.5], t: 0.25 }]],
    },
    steps: ({ say, p }) => [
      `Put ${say('base')}, ${say('protein')}, ${say('veg')} and ${say('sauce')} in a blender${p.boost ? ` with ${say('boost')}` : ''}.`,
      'Add a handful of ice and blend until smooth, about a minute.',
    ],
  },
  {
    id: 'toast', art: 'open', oil: 0,
    name: (p) => `${cap(p.protein.s)} ${p.base.s}`, rest: ['veg', 'sauce', 'boost'],
    slots: {
      base: ['bread', 'bagel', 'pita'],
      protein: [
        ['white-beans', { s: 'garlicky white bean', w: 'garlicky white beans', q: [0.5, 0.75, 1], t: 0.75, how: 'Rinse {x} and mash with garlic powder, lemon and salt.', also: ['lime'] }],
        ['chickpeas', SMASHED_CHICKPEA], ['hummus', { q: [1 / 4, 1 / 3, 1 / 2], t: 1 / 3 }], 'tofu-baked', ['tempeh', { ...SMOKY_TEMPEH, oil: 1 }],
      ],
      veg: ['tomatoes', 'cucumber', ['mushrooms', { oil: 1 }], ['spinach', { q: [1, 2], t: 1, how: 'Add {x}, raw.' }]],
      sauce: ['avocado', 'tahini-lemon', 'garlic-yogurt'],
      boost: ['hemp', 'pumpkin-seeds', 'nooch', extra('edamame')],
    },
    end: ({ all, p }) => `Pile it on the ${p.base.s} with ${all('black pepper')}.`,
  },
  {
    id: 'sweet-toast', art: 'open', oil: 0,
    name: (p) => `${cap(p.protein.s)} ${p.veg.s} ${p.base.s}`, rest: ['sauce', 'boost'], labels: { protein: 'Spread', veg: 'Fruit', sauce: 'On top', boost: 'On the side' },
    slots: {
      base: ['bread', 'bagel'],
      protein: [['pb', { q: [1, 1.5, 2], t: 2, how: 'Spread on {x}.' }], ['almond-butter', { q: [1, 1.5, 2], t: 2, how: 'Spread on {x}.' }]],
      veg: ['banana', 'strawberries', 'blueberries', 'apple'],
      sauce: [TOPPER.hemp, 'chia', TOPPER.walnuts],
      boost: [['soy-milk', { q: [0.5, 1], t: 1, how: 'Have {x} with it.' }], ['pea-milk', { q: [0.5, 1], t: 1, how: 'Have {x} with it.' }], ['soy-yogurt', { q: [0.5, 0.75], t: 0.5, how: 'Have {x} on the side.' }]],
    },
    order: ['base', 'boost', 'protein', 'veg', 'sauce'],
    end: ({ all }) => `Top with ${all()}.`,
  },
  {
    id: 'yogurt-bowl', art: 'oats', oil: 0,
    name: (p) => `${cap(p.veg.s)} yogurt bowl`, rest: ['base', 'sauce', 'boost'], labels: { base: 'Crunch', protein: 'Yogurt', veg: 'Fruit', sauce: 'On top', boost: 'Stirred in' },
    slots: {
      base: ['granola', ['oats', { q: [0.25, 0.5], t: 0.5, how: 'Stir in {x}, raw, and let them soften for 5 minutes.' }]],
      protein: [['soy-yogurt', { how: 'Spoon out {x}.' }]],
      veg: ['blueberries', 'strawberries', 'banana', 'mango'],
      sauce: [TOPPER.hemp, TOPPER.walnuts, TOPPER.pepitas, 'almond-butter', 'chia'],
      boost: [['pea-protein', { q: [0.5, 1], t: 0.5, how: 'Whisk {x} into the yogurt until smooth.' }]],
    },
    order: ['protein', 'boost', 'base', 'veg', 'sauce'],
    end: ({ all }) => `Top with ${all()}.`,
  },
  {
    id: 'pasta', art: 'pasta', oil: 1,
    name: (p) => (p.sauce.id !== 'marinara' ? `${p.sauce.id === 'lemon-garlic' ? 'Lemon-garlic' : 'Creamy'} pasta with ${p.protein.w}`
      : p.protein.id === 'lentils' ? 'Lentil bolognese'
        : ['tvp', 'ground'].includes(p.protein.id) ? 'Meatless bolognese' : `Marinara pasta with ${p.protein.w}`),
    rest: ['veg', 'boost'],
    slots: {
      base: ['ww-pasta', 'pasta', 'lentil-pasta', 'chickpea-pasta'],
      protein: ['lentils', ['tvp', { w: 'savory crumbles', how: 'Cover {x} with the same amount of hot broth for 5 minutes, then brown it in the oil with garlic powder and oregano.' }], ['ground', { w: 'savory crumbles' }], 'white-beans', ['sausage', { q: [0.5, 1, 1.5, 2] }], ['tofu-xf', { s: 'golden tofu', how: 'Crumble {x} into the hot oil and fry until golden, about 8 minutes.' }], 'chickn', 'chickpeas'],
      veg: ['mushrooms', 'spinach', 'zucchini', 'broccoli', 'tomatoes', 'peppers'],
      sauce: ['marinara', 'creamy-tofu', 'creamy-bean', 'lemon-garlic'],
      boost: ['nooch', 'hemp', 'peas', 'walnuts'],
    },
    pot: ['protein'],
    end: ({ cold }) => `Toss it all with the drained pasta and a splash of its water${cold && `, plus ${cold}`}.`,
  },
  {
    id: 'curry', art: 'curry', oil: 1,
    name: (p) => `${cap(p.protein.s)} ${p.sauce.s}`, rest: ['veg', 'boost', 'base'],
    slots: {
      base: RICES,
      protein: ['chickpeas', 'lentils', 'tofu-sf', 'tofu-xf', 'seitan', 'chickn'],
      veg: ['spinach', 'cauliflower', 'green-beans', 'peppers', 'broccoli'],
      sauce: ['coconut-curry', 'tomato-curry'],
      boost: ['peas', extra('edamame'), extra('lentils'), 'pumpkin-seeds'],
    },
    order: ['base', 'protein', 'sauce', 'veg', 'boost'],
    pot: ['protein', 'veg', 'boost'],
    end: ({ cold, p }) => `Spoon it over the ${p.base.s}${cold && ` and top with ${cold}`}.`,
  },
  {
    id: 'chili', art: 'curry', oil: 1,
    name: (p) => (p.boost && p.boost.id.endsWith('beans') ? `${cap(p.protein.s)} and ${p.boost.s} chili` : `${cap(p.protein.s)} chili`), rest: ['veg', 'base'], labels: { boost: 'Beans' },
    slots: {
      base: [...RICES, ['potato', { how: 'Bake or microwave {x} until soft: 7 minutes in the microwave, turning once.', m: 8 }], 'tortilla-corn'],
      protein: [['tvp', SMOKY_CRUMBLE], ['ground', SMOKY_GROUND], 'lentils', 'black-beans', 'pinto-beans', 'seitan'],
      veg: ['peppers', 'corn', 'zucchini', 'mushrooms'],
      sauce: ['chili-tomato'],
      boost: [extra('kidney-beans'), extra('black-beans'), extra('pinto-beans')],
    },
    order: ['base', 'protein', 'veg', 'sauce', 'boost'],
    pot: ['protein', 'veg', 'boost'],
    end: ({ p }) => `Taste for salt and serve it ${p.base.id === 'tortilla-corn' ? 'with' : 'over'} the ${p.base.s}.`,
  },
  {
    id: 'sandwich', art: 'open', oil: 0,
    name: (p) => `${cap(p.protein.s)} ${{ bread: 'sandwich', pita: 'pita', 'tortilla-flour': 'wrap', bagel: 'bagel', roll: 'sub' }[p.base.id]}`, rest: ['veg', 'sauce', 'boost'], labels: { boost: 'On the side' },
    slots: {
      base: ['bread', 'pita', 'tortilla-flour', 'roll', 'bagel'],
      protein: ['tofu-baked', ['chickpeas', SMASHED_CHICKPEA], ['tempeh', { ...SMOKY_TEMPEH, oil: 1 }], ['chickn', { oil: 1 }], ['seitan', { oil: 1 }]],
      veg: ['salad', 'cucumber', ['spinach', { q: [1, 2], t: 1, how: 'Add {x}, raw.' }], 'cabbage'],
      sauce: ['hummus', 'vegan-mayo', ['avocado', { cut: 'mashed' }], 'maple-mustard', 'garlic-yogurt', 'tahini-lemon', 'spicy-mayo'],
      boost: [extra('edamame', { how: 'Microwave {x} with salt for the side, 2 minutes.' }), ['soy-yogurt', { q: [0.5, 0.75], t: 0.5, how: 'Have {x} on the side.' }]],
    },
    end: ({ sauce, cold, p }) => `Spread the ${p.base.id === 'tortilla-flour' ? 'tortilla' : p.base.s} with ${sauce}. Layer on ${[!p.protein.cold || p.protein.how ? `the ${p.protein.w}` : '', cold].filter(Boolean).join(' and ')}, then ${p.base.id === 'tortilla-flour' ? 'roll it up' : 'cut it in half'}.`,
  },
  {
    id: 'burger', art: 'burger', oil: 1,
    name: (p) => `${{ patty: 'Plant-based', 'bean-patty': 'Black bean', 'tofu-sf': 'Crispy tofu', tempeh: 'Smoky tempeh' }[p.protein.id]} burger with ${p.side.w}`, rest: ['veg', 'sauce', 'boost'],
    labels: { base: 'Bun', protein: 'Patty', veg: 'Toppings', side: 'Side', boost: 'Extra side' },
    slots: {
      base: ['bun'],
      protein: ['patty', 'bean-patty', ['tofu-sf', TOFU_SLAB], ['tempeh', SMOKY_TEMPEH]],
      veg: ['salad', 'cabbage', 'mushrooms'],
      sauce: ['ketchup-mustard', 'vegan-mayo', 'bbq', 'avocado'],
      side: [...FRIES, 'corn', 'broccoli'],
      boost: [extra('edamame')],
    },
    order: ['side', 'protein', 'base', 'veg', 'sauce', 'boost'],
    end: ({ all }) => `Build the burger while it’s hot, with ${all()}.`,
  },
  {
    id: 'salad', art: 'salad', oil: 1,
    name: (p) => (isCaesar(p) ? `${cap(p.protein.s)} Caesar` : `Big ${p.protein.s} salad`), rest: (p) => (isCaesar(p) ? ['grain', 'boost'] : ['grain', 'sauce', 'boost']), labels: { base: 'Greens', grain: 'Something filling', boost: 'Crunch' },
    slots: {
      base: ['lettuce', ['spinach', { q: [2, 3, 4], t: 3 }]],
      protein: [['tofu-sf', CRISPY], ['chickpeas', CRISPY_CHICKPEA], 'chickn', ['tofu-xf', CRISPY], 'tempeh', ['lentils', { how: 'Drain {x}.' }], ['tofu-baked', { how: 'Slice {x}. It’s ready to eat.' }], 'edamame'],
      grain: [['bread', { w: 'croutons', how: 'Cube {x} and toast until crisp, for croutons.' }], 'quinoa', 'pita', 'sweet-potato', 'couscous'],
      sauce: ['caesar-dressing', 'tahini-lemon', 'balsamic-dressing', 'garlic-yogurt'],
      boost: ['hemp', 'pumpkin-seeds', 'walnuts', extra('edamame')],
    },
    order: ['grain', 'protein', 'sauce', 'boost'],
    end: ({ sauce, cold, say }) => `Toss ${say('base')} with everything and ${sauce}${cold && `, then top with ${cold}`}.`,
  },
  {
    id: 'sheet-pan', art: 'tray', oil: 2,
    name: (p) => `Sheet-pan ${taste(p)}${p.protein.w} and ${p.base.s}`, rest: unlessNamed(['veg', 'sauce', 'boost']),
    slots: {
      base: ['potato', 'sweet-potato'],
      protein: ['sausage', ['tofu-sf', CRISPY], ['tofu-xf', CRISPY], 'seitan', 'tempeh', 'chickn', ['chickpeas', { ...CRISPY_CHICKPEA, how: 'Rinse {x}, pat dry, and add for the last 20 minutes.' }]],
      veg: ['broccoli', 'brussels-sprouts', 'green-beans', 'peppers', 'cauliflower', 'asparagus'],
      sauce: ['maple-mustard', 'bbq', 'tahini-lemon', 'garlic-yogurt', 'buffalo'],
      boost: [extra('white-beans', { how: 'Rinse {x} and add for the last 5 minutes.' }), extra('edamame', { how: 'Add {x} for the last 5 minutes.' }), 'hemp', 'pumpkin-seeds'],
    },
    how: { protein: 'Add {x}, cut into bite-size pieces, for the last 15 to 20 minutes.', veg: 'Add {x} for the last 15 minutes.' },
    end: ({ sauce, cold }) => `Toss everything with ${sauce} straight from the oven${cold && `, then top with ${cold}`}.`,
  },
  {
    id: 'pizza', art: 'open', oil: 0,
    name: (p) => `${p.base.id === 'pita' ? 'Pita' : 'Tortilla'} pizza with ${p.protein.w}`, rest: ['veg', 'sauce', 'boost'], labels: { base: 'Crust' },
    slots: {
      base: [['pita', { q: [1, 2], t: 2, how: 'Heat the oven to 450°F and lay {x} on a tray.' }], ['tortilla-flour', { q: [1, 2], t: 1, how: 'Heat the oven to 450°F and lay {x} on a tray.' }]],
      protein: [
        ['white-beans', { s: 'garlicky white bean', w: 'garlicky white beans', q: [0.5, 0.75, 1], t: 0.75, how: 'Rinse {x} and toss with garlic powder and salt.' }],
        ['tofu-xf', { s: 'tofu ricotta', how: 'Mash {x} with lemon, garlic powder and salt until it looks like ricotta.', also: ['lime'] }],
        ['tofu-sf', { s: 'tofu ricotta', how: 'Mash {x} with lemon, garlic powder and salt until it looks like ricotta.', also: ['lime'] }],
        ['sausage', { how: 'Slice {x} thin.' }], ['chickn', { how: 'Thaw and chop {x}.' }],
      ],
      veg: ['mushrooms', 'peppers', ['spinach', { q: [1, 2], t: 1, how: 'Top with {x}.' }], 'tomatoes'],
      sauce: [['marinara', { q: [0.25, 0.5], t: 0.25, m: 1, how: 'Spread with {x}.' }], ['bbq', { how: 'Spread with {x}.' }]],
      boost: ['nooch', 'hemp', 'walnuts'],
    },
    how: { veg: 'Top with {x}, sliced thin.' },
    order: ['base', 'sauce', 'protein', 'veg', 'boost'],
    end: ({ cold }) => `Bake until the edges are crisp, 8 to 10 minutes${cold && `, then finish with ${cold}`}.`, bake: 12,
  },
  {
    id: 'soup', art: 'soup', oil: 1,
    name: (p) => `${cap(p.protein.s)} ${{ pasta: 'noodle ', 'rice-noodles': 'noodle ', 'white-rice': 'and rice ', potato: 'and potato ', bread: '' }[p.base.id]}soup`, rest: ['veg', 'sauce', 'boost'],
    slots: {
      base: [['pasta', { n: 'Small pasta', q: [0.5, 1, 1.5], t: 1, how: 'Boil {d} dry small pasta on its own. You want {a} cooked.' }], ['rice-noodles', { q: [0.5, 0.75, 1], t: 0.75 }], ['white-rice', { q: [0.5, 0.75, 1], t: 0.75 }], ['potato', { how: 'Dice {x} small and boil until tender, 10 minutes.', m: 12 }], ['bread', { w: 'toast' }]],
      protein: ['white-beans', 'lentils', 'chickpeas', 'tofu-xf', 'chickn'],
      veg: ['peas-carrots', 'kale', 'spinach', 'cabbage', 'carrots', 'mushrooms'],
      sauce: ['brothy', 'tomato-brothy'],
      boost: ['nooch', extra('edamame'), 'peas'],
    },
    order: ['base', 'protein', 'veg', 'boost', 'sauce'],
    pot: ['protein', 'veg', 'boost'],
    end: ({ cold, p }) => `${p.base.id === 'bread' ? 'Have the toast on the side' : `Ladle it over the ${{ pasta: 'pasta', 'rice-noodles': 'noodles', 'white-rice': 'rice', potato: 'potato' }[p.base.id]}`}${cold && `, and finish with ${cold}`}.`,
  },
  {
    id: 'snack-plate', art: 'tray', oil: 0,
    name: (p) => `Snack plate with ${p.protein.w}`, rest: ['base', 'veg', 'side', 'boost'], labels: { side: 'Fruit', boost: 'Extra' },
    slots: {
      base: ['pita', ['bread', { q: [1, 2], t: 1 }]],
      protein: [['hummus', { q: [1 / 4, 1 / 3, 1 / 2], t: 1 / 3 }], ['edamame', { q: [0.5, 0.75, 1], t: 0.75, how: 'Microwave {x} with salt, 2 minutes.' }], ['tofu-baked', { q: [1, 1.5, 2], t: 1 }]],
      veg: ['cucumber', 'raw-carrots', 'tomatoes'],
      side: [['apple', { q: [0.5, 1], t: 0.5, cut: 'sliced' }], 'strawberries', 'blueberries', 'mango'],
      boost: [extra('edamame', { q: [0.25, 0.5], how: 'Microwave {x} with salt, 2 minutes.' }), 'walnuts', 'peanuts', 'pumpkin-seeds'],
    },
    end: ({ cold }) => `Set it out with ${cold}.`,
  },
  {
    id: 'pancakes', art: 'stack', oil: 1,
    name: (p) => `${cap(p.veg.s)} oat pancakes`, rest: ['sauce', 'protein', 'boost'], labels: { base: 'Batter', veg: 'Fruit', sauce: 'On top', boost: 'On the side' },
    slots: {
      base: ['oat-pancakes', 'oat-pancakes-pea'],
      protein: [['pea-protein', { q: [0.5, 1, 1.5], t: 0.5 }], ['soy-yogurt', { q: [0.5, 0.75, 1], t: 0.5 }], ['hemp', { q: [2, 3], t: 2 }]],
      veg: ['blueberries', 'banana', 'strawberries', 'apple', 'mango'],
      sauce: ['maple-top', 'pb', 'almond-butter', 'walnuts', 'chia'],
      boost: [['sausage', { q: [0.5, 1], t: 1 }], ['soy-milk', { q: [0.5, 1], t: 1 }], ['pea-milk', { q: [0.5, 1], t: 1 }]],
    },
    steps: ({ say, p, inside, list }) => {
      const stirred = p.protein.id === 'soy-yogurt' ? [] : [say('protein')];
      return [
        `Blend ${list([...inside('base'), ...stirred])} with cinnamon and a pinch of salt, then let it sit for 5 minutes.`,
        p.boost?.id === 'sausage' && `Brown ${say('boost')} in a second pan, about 8 minutes.`,
        `Heat the oil in a non-stick pan and fry ${say('base').split(' ')[0]} small pancakes, about 2 minutes a side.`,
        `Top with ${list([say('veg'), ...(stirred.length ? [] : [say('protein')]), say('sauce')])}.${p.boost && p.boost.id !== 'sausage' ? ` Have ${say('boost')} with it.` : ''}`,
      ];
    },
  },
  {
    id: 'melt', art: 'wedges', oil: 1,
    name: (p) => `${cap(p.protein.s)} ${p.base.id === 'bread' ? 'melt' : 'quesadilla'}`, rest: ['veg', 'side', 'sauce', 'boost'], labels: { side: 'Melty part', sauce: 'To dip' },
    slots: {
      base: [['tortilla-flour', { how: '' }], ['tortilla-corn', { how: '' }], ['bread', { q: [2], t: 2, how: '' }]],
      protein: ['black-beans', ['tvp', SMOKY_CRUMBLE], ['tempeh', SMOKY_TEMPEH], 'chickn', 'pinto-beans', ['ground', SMOKY_GROUND], ['tofu-baked', { q: [1, 1.5, 2], t: 1.5 }]],
      veg: ['peppers', ['spinach', { how: 'Wilt {x} in the pan, a minute or so.' }], 'corn', 'mushrooms', 'tomatoes'],
      side: ['hummus', 'vegan-cheese'],
      sauce: ['salsa', ['avocado', { cut: 'mashed' }], ['marinara', { q: [0.25, 0.5], t: 0.5 }], 'lime-crema'],
      boost: ['nooch', extra('black-beans', { how: 'Rinse {x} and warm them through.' }), extra('edamame', { how: 'Microwave {x} with salt for the side, 2 minutes.' }), 'pumpkin-seeds'],
    },
    order: ['protein', 'veg', 'boost', 'sauce', 'base', 'side'],
    end: ({ sauce, colds, say, p, list }) => {
      const inside = list([...[p.protein, p.veg, p.boost?.id === 'black-beans' && p.boost].filter((x) => x && !(x.cold && !x.how)).map((x) => `the ${x.w}`), ...colds]);
      const dip = `and dip in ${sauce || `the ${p.sauce.w}`}`;
      return p.base.id === 'bread' ? `Build a sandwich on ${say('base')} with ${inside}. Fry until crisp, 3 minutes a side with a lid on, cut it up ${dip}.`
        : `Fill ${say('base')} with ${inside}, and fold over. Fry until crisp, 2 to 3 minutes a side, cut into wedges ${dip}.`;
    },
  },
  {
    id: 'ramen', art: 'soup', oil: 1,
    name: (p) => `${{ 'miso-broth': 'Miso', 'peanut-broth': 'Spicy peanut', 'ginger-broth': 'Ginger-lime' }[p.sauce.id]} ${p.base.id === 'ramen-noodles' ? 'ramen' : 'noodle soup'} with ${p.protein.w}`, rest: ['veg', 'boost'], labels: { sauce: 'Broth' },
    slots: {
      base: ['ramen-noodles', 'rice-noodles', 'soba'],
      protein: [['tofu-sf', CRISPY], ['tofu-xf', CRISPY], 'edamame', 'tempeh', 'chickn', 'seitan', 'tofu-baked'],
      veg: ['mushrooms', 'spinach', 'corn', 'cabbage', 'broccoli', 'carrots', 'snap-peas'],
      sauce: ['miso-broth', 'peanut-broth', 'ginger-broth'],
      boost: [extra('edamame'), 'peanuts', 'hemp'],
    },
    order: ['base', 'protein', 'veg', 'boost', 'sauce'],
    pot: ['protein', 'veg', 'boost'],
    end: ({ colds, p, list }) => {
      const top = list([...(p.protein.pan ? [`the ${p.protein.w}`] : []), ...colds]);
      return `Ladle it over the noodles${top && ` and top with ${top}`}.`;
    },
  },
  {
    id: 'sushi-bowl', art: 'bowl', oil: 0,
    name: (p) => `${cap(p.protein.s)} sushi bowl`, rest: ['veg', 'side', 'sauce', 'boost'], labels: { side: 'Avocado or mango' },
    slots: {
      base: ['white-rice', 'brown-rice', 'quinoa'],
      protein: ['tofu-baked', 'edamame', ['tofu-sf', { ...CRISPY, oil: 1 }], ['tofu-xf', { ...CRISPY, oil: 1 }], ['tempeh', { oil: 1 }], ['chickn', { oil: 1 }]],
      veg: ['cucumber', 'raw-carrots', 'cabbage', ['snap-peas', { how: 'Slice {x}. They’re good raw.' }]],
      side: ['avocado', 'mango'],
      sauce: ['spicy-mayo', 'soy-ginger', 'soy-garlic', 'teriyaki'],
      boost: [extra('edamame'), 'hemp'],
    },
    end: ({ sauce, colds, p, list }) => `Lay ${list([...[p.protein, p.veg, p.boost].filter((x) => x && !(x.cold && !x.how)).map((x) => `the ${x.w}`), ...colds])} over the ${p.base.s}, and drizzle with ${sauce}.`,
  },
  {
    id: 'hot-sandwich', art: 'burger', oil: 1,
    name: (p) => {
      const what = p.protein.id === 'sausage' ? `${p.protein.s} in a ${p.base.s}` : ['tvp', 'ground', 'lentils'].includes(p.protein.id) ? 'sloppy joe' : `${p.protein.s} ${p.base.id === 'roll' ? 'sub' : 'sandwich'}`;
      return `${cap(taste(p) + what)} with ${p.side.w}`;
    },
    rest: unlessNamed(['veg', 'sauce', 'boost']), labels: { base: 'Bun', veg: 'Toppings', side: 'Side', boost: 'Extra side' },
    slots: {
      base: ['bun', 'roll'],
      protein: [['chickn', { s: 'crispy chick’n' }], ['tofu-sf', TOFU_SLAB], ['seitan', { how: 'Slice {x} thin and brown it in the oil, 4 to 5 minutes.' }], ['tempeh', SMOKY_TEMPEH], ['tvp', SMOKY_CRUMBLE], 'sausage', ['tofu-xf', TOFU_SLAB], ['ground', SMOKY_GROUND], ['lentils', { how: 'Warm {x} with chili powder and salt.' }]],
      veg: ['cabbage', 'salad', 'peppers', 'cucumber', 'mushrooms'],
      sauce: ['bbq', 'vegan-mayo', 'buffalo', 'spicy-mayo', 'garlic-yogurt', 'ketchup-mustard'],
      side: [...FRIES, 'corn', 'green-beans', 'broccoli'],
      boost: [extra('edamame', { how: 'Microwave {x} with salt for the side, 2 minutes.' })],
    },
    order: ['side', 'boost', 'protein', 'base', 'veg', 'sauce'],
    end: ({ sauce, sauces, colds, p, list }) => {
      const inside = [...(p.veg.cold ? [] : [`the ${p.veg.w}`]), ...colds];
      const tossed = ['bbq', 'buffalo'].includes(p.sauce.id) && p.protein.id !== 'sausage';
      return tossed ? `Toss the ${p.protein.w} with ${sauce}, then pile it into the ${p.base.s} with ${list(inside)}.` : `Pile the ${p.protein.w} into the ${p.base.s} with ${list([...inside, ...sauces])}.`;
    },
  },
  {
    id: 'mash', art: 'dinner', oil: 2,
    name: (p) => `${cap(p.protein.w)} and ${p.base.s}`, rest: ['veg', 'sauce', 'boost'],
    slots: {
      base: [
        ['potato', { s: 'mash', m: 20, how: 'Cube {x} and boil until soft, about 12 minutes. Mash with half the oil, salt and a splash of the water.' }],
        ['sweet-potato', { s: 'sweet potato mash', m: 20, how: 'Cube {x} and boil until soft, about 12 minutes. Mash with half the oil, salt and a splash of the water.' }],
      ],
      protein: ['sausage', 'seitan', ['tvp', { w: 'savory crumbles', how: 'Cover {x} with the same amount of hot broth for 5 minutes, then brown it in the oil with garlic powder and thyme.' }], 'tempeh', ['tofu-sf', CRISPY], ['lentils', { how: 'Warm {x} with thyme, salt and pepper.' }], ['tofu-xf', CRISPY], 'chickn'],
      veg: ['green-beans', 'peas-carrots', 'broccoli', 'brussels-sprouts', ['kale', { how: 'Cook {x} with a splash of water until soft. It starts as two big handfuls raw.' }], 'mushrooms', 'carrots'],
      sauce: ['gravy', 'maple-mustard', 'bbq'],
      boost: [['peas', { how: 'Microwave {x}, 2 minutes from frozen.' }], 'nooch', extra('white-beans', { how: 'Rinse {x} and warm them through.' }), extra('edamame'), 'hemp'],
    },
    order: ['base', 'protein', 'veg', 'boost', 'sauce'],
    end: ({ sauce, cold }) => `Spoon out the mash, set everything else beside it, and pour over ${sauce}${cold && `. Top with ${cold}`}.`,
  },
];

export const DISH = Object.fromEntries(DISHES.map((d) => [d.id, d]));

/** What each part is called on the row, unless the dish says otherwise. */
export const SLOT_LABELS = {
  base: 'Base', protein: 'Protein', veg: 'Veg', sauce: 'Sauce', boost: 'Extra protein', milk: 'Milk', side: 'Side', grain: 'Grain',
};
