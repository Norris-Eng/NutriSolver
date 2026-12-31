/**
 * Places for everything a week link can mention. A link holds a plate as positions in these lists,
 * so whatever is here has to stay where it is: add new ids at the end, and leave old ones in even
 * if the meal or food goes away. A plate that names one of those is dropped, and the rest still open.
 */
const ids = (text) => text.trim().split(/\s+/);

export const USUAL_CODES = ids(`
  eggs-toast bacon-egg-cheese yogurt-granola cereal breakfast-burrito protein-shake oatmeal pancakes omelet sausage-eggs bagel muffin turkey-sandwich
  tuna-sandwich chicken-caesar burrito-bowl burger-fries pizza nuggets-fries chicken-soup chicken-sandwich sub grilled-cheese quesadilla pbj gyro sushi
  ramen hot-dogs chicken-rice beef-tacos spaghetti steak-potatoes salmon-rice chicken-curry beef-chili fried-rice beef-broccoli mac-cheese turkey-rice
  roast-chicken pork-chop meatloaf pulled-pork lasagna shrimp-pasta orange-chicken pad-thai wings fish-chips enchiladas cheese-crackers protein-bar
  boiled-eggs cottage-cheese jerky
`);

export const DISH_CODES = ids(`
  rice-bowl noodles fried-rice burrito-bowl tacos scramble oats shake toast sweet-toast yogurt-bowl pasta curry chili sandwich burger salad sheet-pan
  pizza soup snack-plate pancakes melt ramen sushi-bowl hot-sandwich mash
`);

export const FOOD_CODES = ids(`
  tofu-sf tofu-xf tofu-silken tofu-baked tempeh seitan tvp chickn ground patty bean-patty sausage pea-protein soy-yogurt black-beans pinto-beans
  kidney-beans white-beans chickpeas lentils edamame white-rice brown-rice quinoa couscous rice-noodles soba ramen-noodles pasta ww-pasta lentil-pasta
  chickpea-pasta potato sweet-potato hash-browns bread bagel tortilla-corn tortilla-flour pita bun roll oats oat-pancakes oat-pancakes-pea granola
  broccoli cauliflower brussels-sprouts cabbage kale spinach peppers mushrooms snap-peas green-beans asparagus carrots raw-carrots zucchini tomatoes
  cucumber salad lettuce corn peas peas-carrots banana blueberries strawberries mango apple soy-milk pea-milk pb almond-butter hemp pumpkin-seeds
  walnuts peanuts chia flax nooch hummus avocado salsa marinara teriyaki bbq vegan-cheese vegan-mayo maple-top peanut-lime soy-ginger soy-garlic
  hoisin-lime sticky-orange spicy-mayo buffalo tahini-lemon coconut-curry tomato-curry chili-tomato creamy-tofu creamy-bean lime-crema ketchup-mustard
  maple-mustard caesar-dressing balsamic-dressing garlic-yogurt brothy lemon-garlic gravy miso-broth ginger-broth peanut-broth tomato-brothy
`);
