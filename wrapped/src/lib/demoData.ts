import type { Order } from './types.ts';

// Made-up colleagues and orders for `?demo` — lets anyone click through the
// story without signing in, and never ships real names in the bundle.

const PLACES: [slug: string, name: string][] = [
  ['sushi-sakura', 'Sushi Sakura'],
  ['poke-palace', 'Poké Palace'],
  ['pasta-paolo', 'Pasta Paolo'],
  ['burger-barn', 'Burger Barn'],
  ['taco-loco', 'Taco Loco'],
  ['broodje-van-kootje', 'Broodje van Kootje'],
  ['wok-this-way', 'Wok This Way'],
  ['pizza-pronto', 'Pizza Pronto'],
  ['donut-disturb', 'Donut Disturb'],
  ['pho-real', 'Pho Real Vietnamese'],
  ['kapsalon-koning', 'Kapsalon Koning Kebab'],
  ['bagel-boss', 'Bagel Boss Sandwiches'],
  ['toastie-town', 'Toastie Town Lunchroom'],
];

interface Persona {
  name: string;
  /** chance to order on a given lunch day */
  appetite: number;
  /** chance to join whatever group already exists that day */
  herd: number;
  /** favourite places (indexes into PLACES), most loved first */
  favs: number[];
  /** chance to stick to favs[0] */
  loyalty: number;
  /** typical order time, minutes after midnight (Amsterdam) */
  time: number;
}

const PEOPLE: Persona[] = [
  { name: 'Wendy Wolf', appetite: 0.7, herd: 0.05, favs: [0, 2, 4, 6], loyalty: 0.3, time: 585 },
  { name: 'Sam Schaap', appetite: 0.65, herd: 0.9, favs: [2, 0], loyalty: 0.4, time: 660 },
  { name: 'Kees Kat', appetite: 0.5, herd: 0, favs: [10, 11, 12], loyalty: 0, time: 650 },
  { name: 'Koen Koala', appetite: 0.6, herd: 0.1, favs: [5], loyalty: 0.95, time: 640 },
  { name: 'Fenna Vos', appetite: 0.55, herd: 0.03, favs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], loyalty: 0.05, time: 655 },
  { name: 'Roos Konijn', appetite: 0.6, herd: 0.1, favs: [1, 9, 0], loyalty: 0.5, time: 645 },
  { name: 'Wes Wasbeer', appetite: 0.6, herd: 0.1, favs: [3, 8, 7], loyalty: 0.5, time: 665 },
  { name: 'Bas Bij', appetite: 0.97, herd: 0.2, favs: [6, 5, 2, 0], loyalty: 0.3, time: 650 },
  { name: 'Uma Uil', appetite: 0.45, herd: 0.03, favs: [4, 6, 2], loyalty: 0.3, time: 735 },
  { name: 'Ella Eenhoorn', appetite: 0.008, herd: 0.5, favs: [1], loyalty: 1, time: 650 },
];

/** Small seeded PRNG so the demo looks the same on every load. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoOrders(year = new Date().getFullYear()): Order[] {
  const rnd = mulberry32(2026);
  const orders: Order[] = [];
  const now = Date.now();
  for (let t = Date.UTC(year, 0, 5); t <= Math.min(now, Date.UTC(year, 11, 20)); t += 86400000) {
    const d = new Date(t);
    const dow = d.getUTCDay();
    // Office days: Tuesday–Thursday mostly, sometimes Monday.
    if (dow === 0 || dow === 6 || dow === 5 || (dow === 1 && rnd() < 0.6)) continue;
    const date = d.toISOString().slice(0, 10);
    const lunch: Order[] = [];
    // Early birds first, so they get the chance to lead a group.
    for (const p of [...PEOPLE].sort((a, b) => a.time - b.time)) {
      if (rnd() > p.appetite) continue;
      let place: number;
      if (lunch.length && rnd() < p.herd) {
        const joined = lunch[Math.floor(rnd() * lunch.length)].slug;
        place = PLACES.findIndex(([s]) => s === joined);
      } else {
        place = rnd() < p.loyalty ? p.favs[0] : p.favs[Math.floor(rnd() * p.favs.length)];
      }
      const minutes = p.time + Math.round((rnd() - 0.5) * 40);
      lunch.push({
        person: p.name,
        slug: PLACES[place][0],
        restaurant: PLACES[place][1],
        date,
        // minutes are Amsterdam wall-clock; UTC+1 is close enough for a demo
        orderedAt: t + (minutes - 60) * 60000,
      });
    }
    orders.push(...lunch);
  }
  return orders;
}
