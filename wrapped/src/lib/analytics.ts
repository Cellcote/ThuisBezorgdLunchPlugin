import type { Order } from './types.ts';
import { cuisineOf, type Cuisine } from './restaurants.ts';
import { ARCHETYPES, type Archetype, type ArchetypeKey } from './archetypes.ts';

const TZ = 'Europe/Amsterdam';
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Minutes after midnight, Amsterdam time. */
export function minutesOfDay(ms: number): number {
  const [h, m] = timeFmt.format(new Date(ms)).split(':').map(Number);
  return h * 60 + m;
}
export function fmtMinutes(min: number): string {
  const r = Math.round(min);
  return `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
}

/** 0 = Monday … 6 = Sunday, from a YYYY-MM-DD string. */
export const weekdayOf = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DAY = 86400000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function stdev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
}
function tally<T>(items: T[], key: (t: T) => string): [string, number][] {
  const m = new Map<string, number>();
  for (const it of items) m.set(key(it), (m.get(key(it)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export interface RestaurantStat { slug: string; name: string; count: number; cuisine: Cuisine }
export interface CuisineStat { cuisine: Cuisine; count: number; share: number }
export interface DayCell { date: string; ordered: boolean; officeOrders: number }

export interface PersonStats {
  person: string;
  firstName: string;
  orders: number;
  rank: number;
  /** share of office lunch days this person ordered on */
  frequency: number;
  daysOrdered: number;
  perWeek: number;
  topRestaurants: RestaurantStat[];
  uniqueRestaurants: number;
  topShare: number;
  /** 0–1: how evenly orders are spread over different restaurants */
  variety: number;
  discoveries: string[];
  cuisines: CuisineStat[];
  weekdayCounts: number[];
  favouriteWeekday: number;
  longestStreak: number;
  typicalOrderTime: number;
  orderTimeSpread: number;
  consistency: number;
  calendar: DayCell[][];
  health: number;
  healthiest: RestaurantStat | null;
  guiltiest: RestaurantStat | null;
  groupOrders: number;
  soloOrders: number;
  led: number;
  followed: number;
  buddy: { person: string; count: number } | null;
  biggestGroup: number;
  archetype: Archetype;
  traits: { label: string; value: number }[];
}

export interface OfficeStats {
  year: number;
  orders: number;
  people: number;
  restaurants: number;
  lunchDays: number;
  topRestaurants: RestaurantStat[];
  topCuisines: CuisineStat[];
  busiestDay: { date: string; count: number } | null;
  weekdayCounts: number[];
  biggestGroup: { date: string; restaurant: string; people: string[] } | null;
  groupShare: number;
  health: number;
  typicalOrderTime: number;
  leaderboard: { person: string; orders: number }[];
  zoo: { archetype: Archetype; count: number }[];
}

export interface Wrapped {
  years: number[];
  year: number;
  /** everyone with an order this year, most orders first */
  people: string[];
  office: OfficeStats;
  byPerson: Map<string, PersonStats>;
}

interface Group { date: string; slug: string; members: Order[] }

const yearOf = (o: Order) => Number(o.date.slice(0, 4));

/** Most common display name per slug (a slug is sometimes posted with a different name). */
function restaurantNames(orders: Order[]): Map<string, string> {
  const bySlug = new Map<string, Order[]>();
  for (const o of orders) bySlug.set(o.slug, [...(bySlug.get(o.slug) ?? []), o]);
  const out = new Map<string, string>();
  for (const [slug, os] of bySlug) out.set(slug, tally(os, (o) => o.restaurant)[0][0]);
  return out;
}

function restaurantStats(orders: Order[], names: Map<string, string>): RestaurantStat[] {
  return tally(orders, (o) => o.slug).map(([slug, count]) => {
    const name = names.get(slug) ?? slug;
    return { slug, name, count, cuisine: cuisineOf(slug, name) };
  });
}

function cuisineStats(orders: Order[], names: Map<string, string>): CuisineStat[] {
  const byKey = new Map<string, Cuisine>();
  const keyOf = (o: Order) => {
    const c = cuisineOf(o.slug, names.get(o.slug));
    byKey.set(c.key, c);
    return c.key;
  };
  return tally(orders, keyOf).map(([key, count]) => ({
    cuisine: byKey.get(key)!, count, share: count / orders.length,
  }));
}

const healthOf = (orders: Order[], names: Map<string, string>) =>
  Math.round(mean(orders.map((o) => cuisineOf(o.slug, names.get(o.slug)).health)));

const mondayOf = (date: string) => new Date(`${date}T00:00:00Z`).getTime() - weekdayOf(date) * DAY;

/** Weeks (Mon–Fri) spanning the first to last office lunch day. */
function buildCalendar(officeByDate: Map<string, number>, mine: Set<string>): DayCell[][] {
  const dates = [...officeByDate.keys()].sort();
  if (!dates.length) return [];
  const weeks: DayCell[][] = [];
  for (let t = mondayOf(dates[0]); t <= mondayOf(dates[dates.length - 1]); t += 7 * DAY) {
    const week: DayCell[] = [];
    for (let d = 0; d < 5; d++) {
      const date = new Date(t + d * DAY).toISOString().slice(0, 10);
      week.push({ date, ordered: mine.has(date), officeOrders: officeByDate.get(date) ?? 0 });
    }
    weeks.push(week);
  }
  return weeks;
}

/**
 * Each animal gets a 0–1 score for how strongly this person shows its trait;
 * the strongest trait wins. Thresholds are tuned so a typical mixed orderer
 * scores low everywhere and lands on the chameleon.
 */
function pickArchetype(s: {
  orders: number; led: number; leadRate: number; followRate: number; soloRate: number;
  topShare: number; variety: number; health: number; frequency: number; time: number; officeTime: number;
}): ArchetypeKey {
  if (s.orders < 3) return 'unicorn';
  const scores: [ArchetypeKey, number][] = [
    ['wolf', s.led >= 2 ? clamp01(s.leadRate / 0.4) : 0],
    ['sheep', clamp01(s.followRate / 0.45)],
    ['cat', clamp01((s.soloRate - 0.55) / 0.4)],
    ['koala', clamp01((s.topShare - 0.3) / 0.4)],
    ['fox', clamp01((s.variety - 0.6) / 0.3) * 0.9],
    ['rabbit', clamp01((s.health - 62) / 16)],
    ['raccoon', clamp01((46 - s.health) / 18)],
    ['bee', clamp01((s.frequency - 0.55) / 0.3) * 0.95],
    ['rooster', clamp01((s.officeTime - s.time - 20) / 50) * 0.9],
    ['owl', clamp01((s.time - s.officeTime - 20) / 50) * 0.9],
  ];
  const [key, best] = scores.sort((a, b) => b[1] - a[1])[0];
  return best < 0.3 ? 'chameleon' : key;
}

export function availableYears(orders: Order[]): number[] {
  return [...new Set(orders.map(yearOf))].sort((a, b) => b - a);
}

export function buildWrapped(all: Order[], year?: number): Wrapped {
  const years = availableYears(all);
  const y = year && years.includes(year) ? year : years[0] ?? new Date().getFullYear();
  const orders = all.filter((o) => yearOf(o) === y).sort((a, b) => a.orderedAt - b.orderedAt);
  const names = restaurantNames(orders);

  // A "group" = everyone who ordered at the same restaurant for the same lunch.
  // Members are in order of ordering, so members[0] led the group.
  const groups = new Map<string, Group>();
  for (const o of orders) {
    const k = `${o.date}|${o.slug}`;
    if (!groups.has(k)) groups.set(k, { date: o.date, slug: o.slug, members: [] });
    const g = groups.get(k)!;
    if (!g.members.some((m) => m.person === o.person)) g.members.push(o);
  }

  const officeByDate = new Map(tally(orders, (o) => o.date));
  const lunchDays = [...officeByDate.keys()].sort();
  const weeks = Math.max(1, new Set(lunchDays.map(mondayOf)).size);
  const officeTime = median(orders.map((o) => minutesOfDay(o.orderedAt)));
  const firstAt = new Map<string, string>();
  for (const o of orders) if (!firstAt.has(o.slug)) firstAt.set(o.slug, o.person);

  const perPerson = new Map<string, Order[]>();
  for (const o of orders) perPerson.set(o.person, [...(perPerson.get(o.person) ?? []), o]);
  const ranked = [...perPerson.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  const byPerson = new Map<string, PersonStats>();
  for (const [person, mine] of ranked) {
    const n = mine.length;
    const myDates = new Set(mine.map((o) => o.date));
    const rest = restaurantStats(mine, names);
    const times = mine.map((o) => minutesOfDay(o.orderedAt));
    const weekdayCounts: number[] = Array(7).fill(0);
    for (const d of myDates) weekdayCounts[weekdayOf(d)]++;

    let longest = 0;
    let run = 0;
    for (const d of lunchDays) {
      run = myDates.has(d) ? run + 1 : 0;
      longest = Math.max(longest, run);
    }

    let led = 0;
    let followed = 0;
    let solo = 0;
    let biggest = 1;
    const co = new Map<string, number>();
    for (const o of mine) {
      const g = groups.get(`${o.date}|${o.slug}`)!;
      if (g.members.length < 2) { solo++; continue; }
      biggest = Math.max(biggest, g.members.length);
      if (g.members[0].person === person) led++; else followed++;
      for (const m of g.members) if (m.person !== person) co.set(m.person, (co.get(m.person) ?? 0) + 1);
    }
    const buddy = [...co.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

    const frequency = myDates.size / lunchDays.length;
    const topShare = rest[0].count / n;
    // Variety = "effective" number of restaurants (inverse Simpson index: 5 places
    // visited equally count as 5, one favourite plus a few one-offs as ~1.5),
    // relative to how many this person could have tried. Capped at 10 so a
    // full year of orders is judged the same way as a single month.
    const effective = 1 / rest.reduce((sum, r) => sum + (r.count / n) ** 2, 0);
    const variety = effective / Math.min(n, 10);
    const health = healthOf(mine, names);
    const typical = median(times);
    const spread = stdev(times);
    const byHealth = [...rest].sort((a, b) => b.cuisine.health - a.cuisine.health || b.count - a.count);

    // Consistency = how predictable someone is: showing up, ordering at the
    // same time of day, and returning to the same places.
    const consistency = Math.round(100 * (
      0.4 * clamp01(frequency / 0.8) +
      0.3 * (n < 2 ? 0 : clamp01(1 - spread / 60)) +
      0.3 * (n < 2 ? 0 : clamp01((1 - variety) / 0.6))
    ));

    const key = pickArchetype({
      orders: n, led, leadRate: led / n, followRate: followed / n, soloRate: solo / n,
      topShare, variety, health, frequency, time: typical, officeTime,
    });

    byPerson.set(person, {
      person,
      firstName: person.split(' ')[0],
      orders: n,
      rank: 0,
      frequency,
      daysOrdered: myDates.size,
      perWeek: n / weeks,
      topRestaurants: rest.slice(0, 5),
      uniqueRestaurants: rest.length,
      topShare,
      variety,
      discoveries: rest.filter((r) => firstAt.get(r.slug) === person).map((r) => r.name),
      cuisines: cuisineStats(mine, names),
      weekdayCounts,
      favouriteWeekday: weekdayCounts.indexOf(Math.max(...weekdayCounts)),
      longestStreak: longest,
      typicalOrderTime: typical,
      orderTimeSpread: spread,
      consistency,
      calendar: buildCalendar(officeByDate, myDates),
      health,
      healthiest: byHealth[0] ?? null,
      guiltiest: byHealth.length > 1 ? byHealth[byHealth.length - 1] : null,
      groupOrders: led + followed,
      soloOrders: solo,
      led,
      followed,
      buddy: buddy ? { person: buddy[0], count: buddy[1] } : null,
      biggestGroup: biggest,
      archetype: ARCHETYPES[key],
      traits: [
        { label: 'Frequency', value: Math.round(100 * clamp01(frequency)) },
        { label: 'Consistency', value: consistency },
        { label: 'Healthy-ness', value: health },
        { label: 'Adventure', value: Math.round(100 * (n < 2 ? 0.5 : clamp01(variety))) },
        { label: 'Pack instinct', value: Math.round((100 * (led + followed)) / n) },
      ],
    });
  }

  const list = [...byPerson.values()];
  for (const p of list) p.rank = 1 + list.filter((q) => q.orders > p.orders).length;

  const multi = [...groups.values()].filter((g) => g.members.length > 1);
  const biggest = [...multi].sort((a, b) => b.members.length - a.members.length || a.date.localeCompare(b.date))[0];
  const busiest = [...officeByDate.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const officeWeekdays: number[] = Array(7).fill(0);
  for (const o of orders) officeWeekdays[weekdayOf(o.date)]++;

  return {
    years,
    year: y,
    people: ranked.map(([p]) => p),
    byPerson,
    office: {
      year: y,
      orders: orders.length,
      people: perPerson.size,
      restaurants: names.size,
      lunchDays: lunchDays.length,
      topRestaurants: restaurantStats(orders, names).slice(0, 5),
      topCuisines: orders.length ? cuisineStats(orders, names).slice(0, 4) : [],
      busiestDay: busiest ? { date: busiest[0], count: busiest[1] } : null,
      weekdayCounts: officeWeekdays,
      biggestGroup: biggest
        ? { date: biggest.date, restaurant: names.get(biggest.slug) ?? biggest.slug, people: biggest.members.map((m) => m.person) }
        : null,
      groupShare: orders.length ? multi.reduce((a, g) => a + g.members.length, 0) / orders.length : 0,
      health: healthOf(orders, names),
      typicalOrderTime: officeTime,
      leaderboard: ranked.slice(0, 5).map(([person, os]) => ({ person, orders: os.length })),
      zoo: tally(list, (p) => p.archetype.key).map(([k, count]) => ({ archetype: ARCHETYPES[k as ArchetypeKey], count })),
    },
  };
}

/** Loose name lookup: exact, then prefix, then "contains" (all case-insensitive). */
export function findPerson(w: Wrapped, query: string): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return (
    w.people.find((p) => p.toLowerCase() === q) ??
    w.people.find((p) => p.toLowerCase().startsWith(q)) ??
    w.people.find((p) => p.toLowerCase().includes(q)) ??
    null
  );
}
