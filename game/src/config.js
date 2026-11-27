// Gobble Run — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to reach the forest and escape dinner. */
export const ESCAPE_DISTANCE = 1200;

export const PLAYER = {
  x: 210,
  width: 62,
  height: 66,
  slideHeight: 34,
  jumpVelocity: -1050,
  gravity: 2500,
  invulnerable: 2,
};

export const FARMER = {
  /** Gap in pixels behind the turkey when a run starts. */
  startGap: 300,
  /** Gap restored after a catch costs a life: close enough to see him. */
  catchGap: 170,
  /** How fast the farmer closes in, in pixels per second. */
  closeRate: 7,
  /** A hit lets the farmer lunge this many pixels closer. */
  hitLunge: 110,
  /** Hiding in a haystack buys this much breathing room. */
  hideBonus: 150,
};

export const LIVES = 3;

/** Pixels of scroll per metre of distance. */
export const PX_PER_METRE = 11;

export const SPEED = { base: 330, perStage: 55, max: 520 };

export const SPAWN = {
  interval: 0.95,
  intervalScale: 0.86,
  minInterval: 0.42,
  knifeChance: 0.3,
  ovenChance: 0.26,
  fenceChance: 0.16,
  haystackChance: 0.12,
  cornChance: 0.55,
  featherChance: 0.06,
};

/** Stage boundaries in metres: farmyard, then the barn, then the kitchen. */
export const STAGES = [
  { name: 'FARMYARD', until: 400 },
  { name: 'BARN', until: 800 },
  { name: 'KITCHEN', until: ESCAPE_DISTANCE },
];

export const SCORES = { corn: 10, feather: 50, pumpkin: 25, dodge: 2, metre: 1 };

/** How many entities can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  farmSkyTop: '#f7b733',
  farmSkyBottom: '#fde8b0',
  barnSkyTop: '#8a5a2e',
  barnSkyBottom: '#d9a05b',
  kitchenSkyTop: '#5b3a4e',
  kitchenSkyBottom: '#c97b4a',
  ground: '#7a4a26',
  grass: '#5e8c3a',
  wood: '#8a5a2e',
  turkeyBody: '#8a5230',
  turkeyTail: ['#b5541e', '#d2691e', '#e8a33c', '#7a3b12'],
  turkeyHead: '#e8d8c0',
  wattle: '#e5534b',
  farmerHat: '#6b4a1f',
  farmerShirt: '#3a6ea5',
  farmerSkin: '#e8b98a',
  knifeBlade: '#d7dce4',
  knifeHandle: '#3a2a1a',
  ovenBody: '#4a4a52',
  ovenFire: ['#ff9d00', '#ff5e00', '#ffd23e'],
  corn: '#f2c94c',
  feather: '#f5e6c8',
  hay: '#e0b64f',
  panel: '#241a12',
  panelEdge: '#e8a33c',
  text: '#fff6e0',
  muted: '#d8c49a',
  danger: '#ff5e3a',
  good: '#7ee081',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score and best distance are kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
export const BEST_DISTANCE_KEY = 'gobble-run.best-distance';
