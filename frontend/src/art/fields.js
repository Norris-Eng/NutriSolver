/** The colour each dish sits on. Names match the --field-* values in styles.css. */
const FIELDS = {
  'rice-bowl': 'sky', noodles: 'coral', 'fried-rice': 'lilac', 'burrito-bowl': 'marigold', tacos: 'sky', scramble: 'lilac', oats: 'coral',
  shake: 'mint', toast: 'mint', 'sweet-toast': 'sky', 'yogurt-bowl': 'marigold', pasta: 'mint', curry: 'lilac', chili: 'marigold',
  sandwich: 'marigold', burger: 'mint', salad: 'coral', 'sheet-pan': 'marigold', pizza: 'sky', soup: 'coral', 'snack-plate': 'mint',
  pancakes: 'sky', melt: 'lilac', ramen: 'marigold', 'sushi-bowl': 'coral', 'hot-sandwich': 'mint', mash: 'lilac',
};
export const fieldOf = (dishId) => FIELDS[dishId];
