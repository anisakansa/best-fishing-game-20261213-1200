// Danau Senja — Twilight Lake Fishing.
// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, waterY: 196, dockX: 216 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of fishing in one day; three days make a full game. */
export const DAY_LENGTH = 120;
export const DAYS_TOTAL = 3;

/** The four times of day inside one day, as fractions of DAY_LENGTH. */
export const TIMES = [
  { id: 'dawn', label: 'Dawn', from: 0.0, to: 0.25 },
  { id: 'day', label: 'Day', from: 0.25, to: 0.55 },
  { id: 'dusk', label: 'Dusk', from: 0.55, to: 0.85 },
  { id: 'night', label: 'Night', from: 0.85, to: 1.0 },
];

/** The three fishing spots: where the bobber lands decides what can bite. */
export const SPOTS = [
  { id: 'shallows', label: 'Shallows', x: 430, depth: 'shallow', hint: 'Common fish, gentle fights' },
  { id: 'deep', label: 'Deep Water', x: 760, depth: 'deep', hint: 'Bigger fish, stronger pulls' },
  { id: 'lilies', label: 'Lily Pads', x: 1060, depth: 'lilies', hint: 'Rare fish hide here' },
];

/** Rod / reel / bait upgrades sold in the shop between days. */
export const UPGRADES = {
  rod: {
    label: 'Rod',
    levels: [
      { name: 'Bamboo Rod', cast: 1.0, lineMax: 100, price: 0 },
      { name: 'Fibreglass Rod', cast: 1.25, lineMax: 115, price: 18 },
      { name: 'Carbon Rod', cast: 1.5, lineMax: 130, price: 38 },
    ],
  },
  reel: {
    label: 'Reel',
    levels: [
      { name: 'Hand Reel', power: 1.0, control: 1.0, price: 0 },
      { name: 'Spinning Reel', power: 1.35, control: 1.15, price: 22 },
      { name: 'Baitcaster Pro', power: 1.7, control: 1.3, price: 45 },
    ],
  },
  bait: {
    label: 'Bait',
    levels: [
      { name: 'Bread Crumbs', tier: 1, price: 0 },
      { name: 'Worms & Corn', tier: 2, price: 26 },
      { name: 'Golden Lures', tier: 3, price: 52 },
    ],
  },
};

/** How much harder each later day fights: fish pull and escape grow. */
export const DAY_SCALING = [1.0, 1.18, 1.38];

export const PALETTE = {
  backdrop: '#0b1020',
  skyDawn: ['#f7b267', '#e07a5f', '#7d5ba6'],
  skyDay: ['#7ec8e3', '#aee3f5', '#dff3fb'],
  skyDusk: ['#ff9e5e', '#e86a92', '#5b4b8a'],
  skyNight: ['#0d1530', '#1b2a52', '#2c4a7c'],
  hills: '#2e4a3a',
  hillsNight: '#16241d',
  waterDeep: '#14506e',
  waterShallow: '#2f8fa8',
  waterNight: '#0e2f4a',
  dock: '#7a5230',
  dockDark: '#5d3d22',
  angler: '#e8b04b',
  anglerShirt: '#3f6fb5',
  line: '#e8e8e8',
  bobber: '#e5534b',
  bobberWhite: '#f5f5f0',
  panel: '#1c2436',
  panelEdge: '#3a4a6b',
  text: '#f2f5f8',
  muted: '#9aa7bd',
  gold: '#f2c94c',
  green: '#5ec98a',
  red: '#e5534b',
  tensionLow: '#5ec98a',
  tensionMid: '#f2c94c',
  tensionHigh: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's worth is kept between visits (this browser only). */
export const BEST_KEY = 'danau-senja.best-day';
