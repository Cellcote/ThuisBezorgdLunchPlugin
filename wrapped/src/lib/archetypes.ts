export type ArchetypeKey =
  | 'wolf' | 'sheep' | 'cat' | 'koala' | 'fox' | 'rabbit'
  | 'raccoon' | 'bee' | 'rooster' | 'owl' | 'unicorn' | 'chameleon';

export interface Archetype {
  key: ArchetypeKey;
  emoji: string;
  name: string;
  tagline: string;
  blurb: string;
  /** gradient stops for the reveal card */
  colors: [string, string];
}

export const ARCHETYPES: Record<ArchetypeKey, Archetype> = {
  wolf: {
    key: 'wolf', emoji: '🐺', name: 'The Alpha Wolf',
    tagline: 'You order. The pack follows.',
    blurb: 'You pick the place first and others pile in behind you. Lunch has a leader, and it is you.',
    colors: ['#7C8CFF', '#1B1464'],
  },
  sheep: {
    key: 'sheep', emoji: '🐑', name: 'The Loyal Sheep',
    tagline: 'Wherever the flock eats, you eat.',
    blurb: 'Why decide when someone already did? You join the group order with zero friction and zero regrets.',
    colors: ['#8EE3C8', '#17604E'],
  },
  cat: {
    key: 'cat', emoji: '🐈', name: 'The Lone Cat',
    tagline: 'Your lunch. Your rules.',
    blurb: 'Group orders come and go, but you walk your own path to your own restaurant, unbothered.',
    colors: ['#C6A2FF', '#3A1078'],
  },
  koala: {
    key: 'koala', emoji: '🐨', name: 'The Koala',
    tagline: 'One tree. One menu. Forever.',
    blurb: 'You found the one and you are not shopping around. Your favourite place could set a clock by you.',
    colors: ['#B7D3CB', '#2F5D62'],
  },
  fox: {
    key: 'fox', emoji: '🦊', name: 'The Curious Fox',
    tagline: 'Never the same den twice.',
    blurb: 'A new restaurant is not a risk, it is a hobby. You have sniffed out more menus than anyone needs.',
    colors: ['#FFB061', '#A63600'],
  },
  rabbit: {
    key: 'rabbit', emoji: '🐇', name: 'The Garden Rabbit',
    tagline: 'Crunchy, green and smug about it.',
    blurb: 'While others reach for fries, you are three bowls deep into something with edamame. Respect.',
    colors: ['#C6FF3D', '#256B29'],
  },
  raccoon: {
    key: 'raccoon', emoji: '🦝', name: 'The Snack Raccoon',
    tagline: 'If it is fried, it is yours.',
    blurb: 'You know what you like, and it comes in a paper bag with extra sauce. No notes.',
    colors: ['#FFB199', '#A3154D'],
  },
  bee: {
    key: 'bee', emoji: '🐝', name: 'The Busy Bee',
    tagline: 'Thuisbezorgd knows you by name.',
    blurb: 'Rain or shine, sprint or standup, your order goes in. You are the heartbeat of the lunch run.',
    colors: ['#FFD93D', '#9A5B00'],
  },
  rooster: {
    key: 'rooster', emoji: '🐓', name: 'The Early Rooster',
    tagline: 'Lunch is sorted before the coffee cools.',
    blurb: 'Your order is in while the rest are still reading Slack. Planning is your love language.',
    colors: ['#FF9E94', '#9E1B1B'],
  },
  owl: {
    key: 'owl', emoji: '🦉', name: 'The Last-Minute Owl',
    tagline: 'Deadline? What deadline.',
    blurb: 'You order at the very last moment and somehow it always arrives. Chaos, but make it punctual.',
    colors: ['#9FB0FF', '#1A237E'],
  },
  unicorn: {
    key: 'unicorn', emoji: '🦄', name: 'The Unicorn',
    tagline: 'Rarely sighted. Possibly a myth.',
    blurb: 'People claim to have seen you order once. There is a blurry photo. Science remains divided.',
    colors: ['#F8BBD0', '#6A1B9A'],
  },
  chameleon: {
    key: 'chameleon', emoji: '🦎', name: 'The Chameleon',
    tagline: 'A little bit of everything.',
    blurb: 'Group or solo, sushi or burger, early or late. You blend into whatever lunch the day brings.',
    colors: ['#80DEEA', '#00594F'],
  },
};
