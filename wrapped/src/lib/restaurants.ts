// The backend only stores *where* someone ordered, not *what*. So "healthiness"
// is a playful estimate per restaurant type: 0 = deep fryer, 100 = pure kale.
// First matching rule wins; unknown places land in the neutral middle.

export interface Cuisine {
  key: string;
  label: string;
  emoji: string;
  health: number;
}

const C = (key: string, label: string, emoji: string, health: number): Cuisine => ({ key, label, emoji, health });

const RULES: [RegExp, Cuisine][] = [
  [/pok[eé]|bowl|salad|sla\b|vegan|juice|green/, C('bowls', 'Bowls & greens', '🥗', 88)],
  [/sushi|ikigai|temaki|maki|sashimi/, C('sushi', 'Sushi', '🍣', 78)],
  [/viet|pho|banh/, C('vietnamese', 'Vietnamese', '🍜', 76)],
  [/ramen|takumi|udon/, C('ramen', 'Ramen', '🍜', 58)],
  [/thai|wok|fuso|asia|noodle/, C('asian', 'Wok & Thai', '🥡', 62)],
  [/subway|bakker|broodje|sandwich|spar|sorelline|lunchroom|anne-?max|teds|brunch/, C('sandwich', 'Sandwiches & lunch', '🥪', 60)],
  [/salsa|tex-?mex|taco|burrito|chid|mexic/, C('mexican', 'Mexican', '🌮', 52)],
  [/greek|minos|gyros|pita|ballon|falafel|leban|shoarma|shawarma|doner|kebab/, C('mediterranean', 'Mediterranean', '🥙', 50)],
  [/julia|pasta|italia|trattoria/, C('pasta', 'Pasta', '🍝', 50)],
  [/kitchen|bar\b|bistro|grill/, C('kitchen', 'Kitchen & bar', '🍽️', 48)],
  [/pizza|type00|domino/, C('pizza', 'Pizza', '🍕', 34)],
  [/burger|streetfood|street-food|the-don|mcdonald|kfc|fried|fries|friet|snack|cafetaria|wings/, C('fastfood', 'Burgers & fries', '🍔', 18)],
  [/dunkin|donut|patisserie|bakery|cake|ice|waffle|wafel|dessert/, C('sweet', 'Sweet treats', '🍩', 10)],
];

const UNKNOWN = C('mystery', 'Mystery cuisine', '🛸', 50);

export function cuisineOf(slug: string, name = ''): Cuisine {
  const hay = `${slug} ${name}`.toLowerCase();
  for (const [re, c] of RULES) if (re.test(hay)) return c;
  return UNKNOWN;
}

export function healthVerdict(score: number): { title: string; line: string } {
  if (score >= 74) return { title: 'Kale Royalty', line: 'Your arteries sent a thank-you card.' };
  if (score >= 62) return { title: 'Suspiciously Sensible', line: 'Mostly greens, with a tactical cheat day.' };
  if (score >= 50) return { title: 'Balanced-ish', line: 'A salad here, a regret there. It evens out.' };
  if (score >= 38) return { title: 'Carb Enthusiast', line: 'Vegetables were present. On the menu.' };
  return { title: 'Frituur Connoisseur', line: 'Lunch is a deep-fried love language.' };
}
