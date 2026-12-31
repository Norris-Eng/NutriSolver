/**
 * How each shelf item is sold, so a week of plates turns into things you can put in a basket.
 *
 * [size, pack, days, [one, many]]
 *   size  how much one pack holds, in the food's own kitchen unit from foods.js. For rice and pasta
 *         that is the cooked amount. These are typical US packs, estimated from their label weight
 *   pack  what you ask for. '' when you buy the thing itself, one at a time
 *   days  how long it keeps in the fridge (avocados, once ripe), for things that don't last. From
 *         the Food Keeper, by the Food Marketing Institute and Cornell University, except where
 *         marked with *, which are estimates
 *   one, many  names, for things bought one at a time that foods.js measures in cups or spoons
 */
export const PACKS = {
  'tofu-sf': [1, 'block', 7], 'tofu-xf': [1, 'block', 7], 'tofu-silken': [1.5, 'pack', 7], 'tofu-baked': [3.5, 'pack', 7],
  tempeh: [1, 'block'], seitan: [8, 'pack', 7 /* * */], tvp: [3, 'bag'], chickn: [10, 'bag'], ground: [12, 'pack'], patty: [2, 'pack'],
  'bean-patty': [4, 'box'], sausage: [4, 'pack'], 'pea-protein': [17, 'tub'], 'soy-yogurt': [2.75, 'tub', 14],
  'black-beans': [1.5, 'can'], 'pinto-beans': [1.5, 'can'], 'kidney-beans': [1.5, 'can'], 'white-beans': [1.5, 'can'], chickpeas: [1.5, 'can'],
  lentils: [1.25, 'pouch'], edamame: [2, 'bag'],

  'white-rice': [14, 'bag'], 'brown-rice': [14, 'bag'], quinoa: [6, 'bag'], couscous: [4, 'box'], 'rice-noodles': [4, 'pack'], soba: [5, 'pack'], 'ramen-noodles': [5, 'pack'],
  pasta: [8, 'box'], 'ww-pasta': [6.5, 'box'], 'lentil-pasta': [8, 'box'], 'chickpea-pasta': [8, 'box'], potato: [1, ''], 'sweet-potato': [1, ''], 'hash-browns': [4, 'bag'],
  bread: [16, 'loaf', 14], bagel: [5, 'bag', 14], 'tortilla-corn': [30, 'pack', 7], 'tortilla-flour': [8, 'pack', 7], pita: [6, 'pack', 7], bun: [8, 'pack', 14], roll: [6, 'pack', 14],
  oats: [6, 'tub'], granola: [2.75, 'bag'],

  broccoli: [2, 'bag', 5], cauliflower: [2.5, 'bag', 5], 'brussels-sprouts': [2, 'bag', 5], cabbage: [5, 'bag', 14], kale: [1.5, 'bunch', 2], spinach: [4.7, 'bag', 2],
  peppers: [3, 'bag', 5], mushrooms: [3, 'pack', 3], 'snap-peas': [1.4, 'bag', 4 /* * */], 'green-beans': [2.5, 'bag', 4], asparagus: [1.5, 'bunch', 4], carrots: [2.75, 'bag', 21],
  zucchini: [1, '', 5, ['Zucchini', 'Zucchini']], tomatoes: [1.8, 'box', 3], cucumber: [2.5, '', 5, ['Cucumber', 'Cucumbers']], lettuce: [6, 'head', 7], corn: [1.5, 'can'], peas: [2, 'bag'], 'peas-carrots': [2, 'bag'],

  banana: [1, '', 5 /* * */], blueberries: [2, 'box', 2], strawberries: [2.5, 'box', 2], mango: [1, '', 7, ['Mango', 'Mangoes']], apple: [1, '', 21], avocado: [1, '', 4],

  'soy-milk': [8, 'carton', 10], 'pea-milk': [6, 'bottle', 10],
  pb: [28, 'jar'], 'almond-butter': [21, 'jar'], hemp: [22, 'bag'], 'pumpkin-seeds': [28, 'bag'], walnuts: [31, 'bag'], peanuts: [50, 'jar'], chia: [28, 'bag'], flax: [56, 'bag'], nooch: [28, 'tub'],
  hummus: [1.1, 'tub', 7 /* * */], salsa: [1.75, 'jar'], marinara: [2.5, 'jar'], teriyaki: [16, 'bottle'], bbq: [30, 'bottle'], 'vegan-cheese': [2, 'bag', 14 /* * */], 'vegan-mayo': [24, 'jar'],
  'soy-sauce': [60, 'bottle'], maple: [50, 'bottle'], lime: [6, '', undefined, ['Lemon or lime', 'Lemons or limes']], balsamic: [50, 'bottle'], 'sesame-oil': [30, 'bottle'], tahini: [85, 'jar'], mustard: [45, 'bottle'], ketchup: [100, 'bottle'],
  hoisin: [45, 'bottle'], 'coconut-milk': [27, 'can'], 'crushed-tomatoes': [28, 'small can'], 'hot-sauce': [28, 'bottle'], miso: [23, 'tub'], 'orange-juice': [18, 'small bottle'],
  'baking-powder': [49, 'can'], cornstarch: [160, 'box'], 'curry-powder': [28, 'jar'],
};
