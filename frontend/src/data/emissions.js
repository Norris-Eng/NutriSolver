/**
 * Greenhouse gas emissions of food, kg CO2e per kg, global means.
 * Poore & Nemecek (2018), as tabulated by Our World in Data (CC BY).
 *
 * Choices that lean against us, on purpose:
 *  - beef uses the lower, dairy-herd figure (33.3). Beef-herd beef is 99.5.
 *  - soy and pea proteins with no figure of their own are scaled from tofu by protein content.
 *  - every nut and seed uses the peanut figure, not the near-zero one for tree nuts.
 * Cooking oil is left out of both sides. Treat the results as rough.
 */
export const EMISSIONS = {
  beef: 33.3,
  cheese: 23.88,
  shrimp: 26.87,
  fish: 13.63,
  pork: 12.31,
  poultry: 9.87,
  eggs: 4.67,
  milk: 3.15,

  rice: 4.45,
  nuts: 3.23,
  sugar: 3.2,
  tofu: 3.16,
  oats: 2.48,
  tomato: 2.09,
  pulses: 1.79,
  maize: 1.7,
  wheat: 1.57,
  berries: 1.53,
  fruit: 1.05,
  soymilk: 0.98,
  peas: 0.98,
  banana: 0.86,
  veg: 0.53,
  brassica: 0.51,
  potato: 0.46,
  root: 0.43,
  apple: 0.43,
};
