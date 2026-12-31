/**
 * Meals people already eat. These are INPUT: something to match for protein and size.
 * Nothing in this file is ever put on a plate or shown as a suggestion.
 *
 * items   [FoodData Central id, grams, kg of commodity per kg served]. Raw weight is used for
 *         meat, so cooked chicken counts about 1.33. For mixed dishes (chili, pizza, curry) the
 *         shares are estimates.
 * of      the serving those numbers are for, shown under the comparison
 * first   the plate to open with
 * like    dishes to offer next, closest first
 */
const CHICKEN = 171477, BEEF = 171799, STEAK = 168634, SALMON = 175168, EGG = 172187, BACON = 167914;
const CHEDDAR = 173414, MILK = 171267, BUTTER = 173410, WHITE_BREAD = 174924, WHEAT_BREAD = 2707709;
const RICE = 168878, OIL = 171413, FRIES = 170698;

export const USUALS = [
  {
    id: 'eggs-toast', n: 'Eggs and toast', s: 'eggs and toast', meals: ['breakfast'],
    of: '3 scrambled eggs, 2 slices of white toast, 2 tsp butter',
    items: [[EGG, 183, { eggs: 0.85, milk: 0.15 }], [WHITE_BREAD, 58, { wheat: 1 }], [BUTTER, 10, { milk: 3 }]],
    first: { dish: 'scramble', base: 'bread', protein: 'tofu-xf', veg: 'spinach', sauce: 'avocado' },
    like: ['scramble', 'toast', 'oats', 'yogurt-bowl'],
  },
  {
    id: 'bacon-egg-cheese', n: 'Bacon, egg and cheese', s: 'bacon, egg and cheese', meals: ['breakfast'],
    of: '1 egg, 2 slices of bacon and 1 of cheddar on a bagel',
    items: [[EGG, 61, { eggs: 0.85, milk: 0.15 }], [BACON, 16, { pork: 3 }], [CHEDDAR, 21, { cheese: 1 }], [174899, 105, { wheat: 1 }]],
    first: { dish: 'scramble', base: 'bagel', protein: 'tofu-xf', veg: 'tomatoes', sauce: 'avocado', boost: 'sausage' },
    like: ['scramble', 'toast', 'sandwich', 'oats'],
  },
  {
    id: 'yogurt-granola', n: 'Greek yogurt and granola', s: 'Greek yogurt and granola', meals: ['breakfast', 'snack'],
    of: '1 cup nonfat Greek yogurt, ⅓ cup granola, ½ cup blueberries',
    items: [[170894, 227, { milk: 3 }], [171646, 40, { oats: 1 }], [171711, 74, { berries: 1 }]],
    first: { dish: 'yogurt-bowl', base: 'granola', protein: 'soy-yogurt', veg: 'blueberries', sauce: 'hemp', boost: 'pea-protein' },
    like: ['yogurt-bowl', 'oats', 'shake', 'toast'],
  },
  {
    id: 'cereal', n: 'Cereal and milk', s: 'cereal and milk', meals: ['breakfast'],
    of: 'a bowl of toasted oat cereal, 1 cup milk, 1 banana',
    items: [[173884, 42, { oats: 1 }], [MILK, 244, { milk: 1 }], [173944, 118, { banana: 1.5 }]],
    first: { dish: 'oats', base: 'oats', milk: 'soy-milk', protein: 'pea-protein', veg: 'banana', sauce: 'pb' },
    like: ['oats', 'yogurt-bowl', 'shake', 'sweet-toast', 'toast'],
  },
  {
    id: 'breakfast-burrito', n: 'Breakfast burrito', s: 'breakfast burrito', meals: ['breakfast'],
    of: 'one egg and sausage burrito',
    items: [[2707344, 190, { eggs: 0.3, pork: 0.15, cheese: 0.1, wheat: 0.35 }]],
    first: { dish: 'scramble', base: 'tortilla-flour', protein: 'tofu-xf', veg: 'peppers', sauce: 'salsa', boost: 'black-beans' },
    like: ['scramble', 'tacos', 'toast', 'burrito-bowl'],
  },
  {
    id: 'protein-shake', n: 'Protein shake', s: 'protein shake', meals: ['breakfast', 'snack'],
    of: '1 scoop whey, 1 cup milk, 1 banana',
    items: [[173180, 32, { milk: 3 }], [MILK, 244, { milk: 1 }], [173944, 118, { banana: 1.5 }]],
    first: { dish: 'shake', base: 'soy-milk', protein: 'pea-protein', veg: 'banana', sauce: 'pb' },
    like: ['shake', 'oats', 'yogurt-bowl', 'sweet-toast', 'toast'],
  },
  {
    id: 'turkey-sandwich', n: 'Turkey sandwich', s: 'turkey sandwich', meals: ['lunch'],
    of: '3 oz turkey, 1 slice of cheddar, tomato and mayo on whole wheat',
    items: [[172941, 85, { poultry: 1.1 }], [CHEDDAR, 21, { cheese: 1 }], [WHEAT_BREAD, 72, { wheat: 1 }], [171009, 14, { eggs: 0.1 }], [170457, 40, { tomato: 1 }]],
    first: { dish: 'sandwich', base: 'bread', protein: 'tofu-baked', veg: 'salad', sauce: 'hummus', boost: 'edamame' },
    like: ['sandwich', 'salad', 'toast', 'burrito-bowl', 'soup'],
  },
  {
    id: 'tuna-sandwich', n: 'Tuna sandwich', s: 'tuna sandwich', meals: ['lunch'],
    of: '⅔ cup tuna salad on whole wheat',
    items: [[2706828, 150, null], [WHEAT_BREAD, 72, { wheat: 1 }]],
    first: { dish: 'sandwich', base: 'bread', protein: 'chickpeas', veg: 'cucumber', sauce: 'vegan-mayo', boost: 'edamame' },
    like: ['sandwich', 'toast', 'salad', 'soup'],
  },
  {
    id: 'chicken-caesar', n: 'Chicken Caesar', s: 'chicken Caesar', meals: ['lunch'],
    of: 'Caesar salad with 3½ oz chicken and 2 tbsp dressing',
    items: [[2709591, 158, { veg: 0.6, cheese: 0.05, wheat: 0.1 }], [CHICKEN, 100, { poultry: 1.33 }], [169055, 29, { eggs: 0.1 }]],
    first: { dish: 'salad', base: 'lettuce', protein: 'tofu-sf', grain: 'bread', sauce: 'caesar-dressing', boost: 'hemp' },
    like: ['salad', 'sandwich', 'rice-bowl', 'burrito-bowl'],
  },
  {
    id: 'burrito-bowl', n: 'Chicken burrito bowl', s: 'chicken burrito bowl', meals: ['lunch', 'dinner'],
    of: '4 oz chicken, 1 cup rice, ½ cup beans, salsa, a little cheese',
    items: [[CHICKEN, 113, { poultry: 1.33 }], [RICE, 158, { rice: 0.37 }], [2644285, 90, { pulses: 0.45 }], [174524, 65, { tomato: 1.1 }], [CHEDDAR, 14, { cheese: 1 }]],
    first: { dish: 'burrito-bowl', base: 'white-rice', protein: 'tvp', boost: 'black-beans', veg: 'peppers', sauce: 'salsa' },
    like: ['burrito-bowl', 'tacos', 'rice-bowl', 'chili', 'salad'],
  },
  {
    id: 'burger-fries', n: 'Burger and fries', s: 'burger and fries', meals: ['lunch', 'dinner'],
    of: 'a quarter-pound cheeseburger and medium fries',
    items: [[BEEF, 85, { beef: 1.35 }], [2707657, 52, { wheat: 1 }], [CHEDDAR, 21, { cheese: 1 }], [FRIES, 117, { potato: 2 }], [168556, 17, { tomato: 1.3 }]],
    first: { dish: 'burger', base: 'bun', protein: 'patty', veg: 'salad', sauce: 'ketchup-mustard', side: 'potato' },
    like: ['burger', 'sheet-pan', 'tacos', 'sandwich'],
  },
  {
    id: 'pizza', n: 'Cheese pizza', s: 'cheese pizza', meals: ['lunch', 'dinner'],
    of: '2 large slices',
    items: [[2708616, 258, { cheese: 0.2, wheat: 0.45, tomato: 0.15 }]],
    first: { dish: 'pizza', base: 'pita', protein: 'white-beans', veg: 'mushrooms', sauce: 'marinara', boost: 'nooch' },
    like: ['pizza', 'pasta', 'burger', 'sandwich'],
  },
  {
    id: 'nuggets-fries', n: 'Nuggets and fries', s: 'nuggets and fries', meals: ['lunch', 'dinner'],
    of: '8 nuggets and medium fries',
    items: [[2706093, 128, { poultry: 0.6, wheat: 0.15 }], [FRIES, 117, { potato: 2 }]],
    first: { dish: 'sheet-pan', base: 'potato', protein: 'chickn', veg: 'broccoli', sauce: 'bbq' },
    like: ['sheet-pan', 'burger', 'sandwich', 'rice-bowl'],
  },
  {
    id: 'chicken-soup', n: 'Chicken noodle soup', s: 'chicken noodle soup', meals: ['lunch', 'dinner'],
    of: '2 cups of soup and a slice of bread',
    items: [[2709149, 490, { poultry: 0.1, wheat: 0.04, veg: 0.05 }], [WHITE_BREAD, 29, { wheat: 1 }]],
    first: { dish: 'soup', base: 'pasta', protein: 'white-beans', veg: 'peas-carrots', sauce: 'brothy', boost: 'nooch' },
    like: ['soup', 'curry', 'noodles', 'chili'],
  },
  {
    id: 'chicken-rice', n: 'Chicken and rice', s: 'chicken and rice', meals: ['dinner', 'lunch'],
    of: '4 oz cooked chicken breast, 1 cup rice, 1 cup broccoli, 1 tsp oil',
    items: [[CHICKEN, 113, { poultry: 1.33 }], [RICE, 158, { rice: 0.37 }], [169967, 156, { brassica: 1 }], [OIL, 4.5, {}]],
    first: { dish: 'rice-bowl', base: 'white-rice', protein: 'tofu-sf', veg: 'broccoli', sauce: 'peanut-lime' },
    like: ['rice-bowl', 'curry', 'fried-rice', 'noodles', 'burrito-bowl', 'sheet-pan'],
  },
  {
    id: 'beef-tacos', n: 'Beef tacos', s: 'beef tacos', meals: ['dinner', 'lunch'],
    of: '3 corn tortillas, 3 oz cooked beef, cheese, salsa, lettuce',
    items: [[BEEF, 85, { beef: 1.4 }], [175036, 72, { maize: 0.7 }], [CHEDDAR, 21, { cheese: 1 }], [174524, 36, { tomato: 1.1 }], [169249, 20, { veg: 1 }]],
    first: { dish: 'tacos', base: 'tortilla-corn', protein: 'tvp', veg: 'cabbage', sauce: 'avocado', boost: 'black-beans' },
    like: ['tacos', 'burrito-bowl', 'chili', 'burger'],
  },
  {
    id: 'spaghetti', n: 'Spaghetti and meat sauce', s: 'spaghetti and meat sauce', meals: ['dinner'],
    of: '1½ cups pasta, 1 cup meat sauce, parmesan',
    items: [[2708357, 210, { wheat: 0.45 }], [2706470, 250, { beef: 0.22, tomato: 0.7 }], [171247, 5, { cheese: 1 }]],
    first: { dish: 'pasta', base: 'ww-pasta', protein: 'lentils', veg: 'mushrooms', sauce: 'marinara', boost: 'nooch' },
    like: ['pasta', 'pizza', 'soup', 'chili'],
  },
  {
    id: 'steak-potatoes', n: 'Steak and potatoes', s: 'steak and potatoes', meals: ['dinner'],
    of: '5 oz cooked steak, a medium potato with butter, green beans',
    items: [[STEAK, 142, { beef: 1.35 }], [170093, 173, { potato: 1.1 }], [BUTTER, 10, { milk: 3 }], [169141, 125, { veg: 1 }]],
    first: { dish: 'sheet-pan', base: 'potato', protein: 'seitan', veg: 'green-beans', sauce: 'maple-mustard', boost: 'white-beans' },
    like: ['sheet-pan', 'rice-bowl', 'burger', 'chili'],
  },
  {
    id: 'salmon-rice', n: 'Salmon and rice', s: 'salmon and rice', meals: ['dinner'],
    of: '4 oz cooked salmon, 1 cup rice, ½ cup asparagus, 1 tsp oil',
    items: [[SALMON, 113, { fish: 1.25 }], [RICE, 158, { rice: 0.37 }], [168390, 90, { veg: 1 }], [OIL, 4.5, {}]],
    first: { dish: 'rice-bowl', base: 'white-rice', protein: 'tofu-sf', veg: 'asparagus', sauce: 'teriyaki', boost: 'edamame' },
    like: ['rice-bowl', 'noodles', 'curry', 'sheet-pan', 'fried-rice'],
  },
  {
    id: 'chicken-curry', n: 'Chicken curry', s: 'chicken curry', meals: ['dinner'],
    of: '1⅓ cups chicken curry and 1 cup rice',
    items: [[2706437, 320, { poultry: 0.25, veg: 0.3 }], [RICE, 158, { rice: 0.37 }]],
    first: { dish: 'curry', base: 'white-rice', protein: 'chickpeas', veg: 'spinach', sauce: 'coconut-curry', boost: 'peas' },
    like: ['curry', 'rice-bowl', 'soup', 'chili'],
  },
  {
    id: 'beef-chili', n: 'Beef chili', s: 'beef chili', meals: ['dinner'],
    of: '1½ cups of chili with beans',
    items: [[2706375, 382, { beef: 0.25, pulses: 0.1, tomato: 0.3 }]],
    first: { dish: 'chili', base: 'white-rice', protein: 'tvp', boost: 'kidney-beans', veg: 'peppers', sauce: 'chili-tomato' },
    like: ['chili', 'burrito-bowl', 'tacos', 'curry'],
  },
  {
    id: 'fried-rice', n: 'Chicken fried rice', s: 'chicken fried rice', meals: ['dinner', 'lunch'],
    of: '2 cups of chicken fried rice',
    items: [[2708953, 350, { poultry: 0.15, eggs: 0.05, rice: 0.25, veg: 0.1 }]],
    first: { dish: 'fried-rice', base: 'white-rice', protein: 'tofu-xf', veg: 'peas-carrots', sauce: 'soy-ginger', boost: 'edamame' },
    like: ['fried-rice', 'noodles', 'rice-bowl', 'curry'],
  },
  {
    id: 'beef-broccoli', n: 'Beef and broccoli', s: 'beef and broccoli', meals: ['dinner'],
    of: '1 cup of beef and broccoli with 1 cup rice',
    items: [[2706738, 217, { beef: 0.45, brassica: 0.4 }], [RICE, 158, { rice: 0.37 }]],
    first: { dish: 'rice-bowl', base: 'white-rice', protein: 'seitan', veg: 'broccoli', sauce: 'hoisin-lime', boost: 'edamame' },
    like: ['rice-bowl', 'noodles', 'fried-rice', 'curry'],
  },
  {
    id: 'mac-cheese', n: 'Mac and cheese', s: 'mac and cheese', meals: ['dinner', 'lunch'],
    of: '1½ cups',
    items: [[2708811, 300, { cheese: 0.15, milk: 0.3, wheat: 0.2 }]],
    first: { dish: 'pasta', base: 'pasta', protein: 'sausage', veg: 'broccoli', sauce: 'creamy-tofu' },
    like: ['pasta', 'pizza', 'burger', 'soup'],
  },
  {
    id: 'cheese-crackers', n: 'Cheese and crackers', s: 'cheese and crackers', meals: ['snack'],
    of: '1½ oz cheddar and a handful of crackers',
    items: [[CHEDDAR, 42, { cheese: 1 }], [174982, 32, { wheat: 1 }]],
    first: { dish: 'snack-plate', base: 'pita', protein: 'hummus', veg: 'cucumber', side: 'apple', boost: 'edamame' },
    like: ['snack-plate', 'toast', 'sweet-toast', 'yogurt-bowl', 'shake'],
  },
  {
    id: 'protein-bar', n: 'Protein bar', s: 'protein bar', meals: ['snack'],
    of: 'one bar, about 50 g',
    items: [[2708126, 50, null]],
    first: { dish: 'snack-plate', base: 'pita', protein: 'edamame', veg: 'raw-carrots', side: 'apple' },
    like: ['snack-plate', 'sweet-toast', 'yogurt-bowl', 'shake', 'toast'],
  },
];

export const MEALS = [
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['dinner', 'Dinner'],
  ['snack', 'Snack'],
];
