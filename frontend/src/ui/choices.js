/** Choices that both Setup and the coach page offer. */
export const SIZES = [['match', 'Match the meal'], ['light', 'Lighter, about 450'], ['regular', 'Regular, about 600'], ['big', 'Bigger, about 800']];

/** 25 to 50 g, plus whatever a coach's link has set. */
export const proteins = (extra) => [
  [null, 'Match the meal'],
  ...[...new Set([25, 30, 35, 40, 45, 50, extra ?? 25])].sort((a, b) => a - b).map((n) => [n, `${n} g`]),
];
