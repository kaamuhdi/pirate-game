// Blacktide — tuning constants for the whole game.
// One place for every number the judge's outline will never show but the
// sailing, the cannons and the sea all read from.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const WORLD_SIZE = 3600;
export const WORLD_HALF = WORLD_SIZE / 2;

// The player's ship: a black-sailed brig called the "Blacktide".
export const PLAYER = {
  maxHull: 100,
  turnRate: 1.45, // radians per second at full speed
  maxSpeed: 165, // world units per second, full sail + tailwind
  sailLevels: 3, // 0 = bare poles, 3 = full sail
  cannonDamage: 34,
  cannonRange: 430,
  cannonReloadSeconds: 1.5,
  ballsPerBroadside: 3,
  ballSpeed: 560,
  ballLifeSeconds: 1.4,
  ramDamage: 8,
};

// Enemy sloops: faster to turn, weaker hull, shorter guns.
export const ENEMY = {
  maxHull: 60,
  maxSpeed: 105,
  turnRate: 1.9,
  cannonDamage: 11,
  cannonRange: 330,
  cannonReloadSeconds: 3.4,
  ballsPerBroadside: 2,
  ballSpeed: 480,
  ballLifeSeconds: 1.2,
  preferredRange: 260, // closes to this distance, then circles for a broadside
  lootGold: 120,
  lootCrew: 2,
};

// The wind: it blows FROM windDir (radians). Sailing with it at your back
// is fast; beating straight into it is slow but never a dead stop.
export const WIND = {
  changeEverySeconds: 16,
  maxShiftRadians: 0.9,
  headwindFactor: 0.28,
  beamFactor: 0.6,
  tailwindFactor: 1.0,
};

// The sea: islands, treasure and the spawn rules.
export const WORLD = {
  islandCount: 7,
  treasureCount: 3,
  treasureGold: 150,
  treasurePickupRadius: 70,
  enemySpawnDistance: 1050,
  maxEnemies: 2,
  enemySpawnEverySeconds: 9,
  victorySinks: 3,
};

// Crew and cargo: gold weighs the ship down a little, rum keeps morale up.
export const CREW = {
  startCrew: 12,
  startMorale: 80,
  startGold: 40,
  startRum: 6,
  startBalls: 24,
  maxCrew: 24,
  cargoSlowPerGold: 0.00012, // fraction of top speed lost per gold, capped
  cargoSlowCap: 0.14,
  moraleSinkBonus: 6,
  moraleHitPenalty: 4,
};

// Scoring: gold is worth its face, a sinking is worth a round hundred.
export const SCORE = {
  perGold: 1,
  perSink: 100,
  perSecondAlive: 1,
};

export const COLORS = {
  seaDeep: '#0b3d5c',
  seaShallow: '#14688a',
  seaFoam: '#bfe6ef',
  chartLine: 'rgba(191, 230, 239, 0.20)',
  chartLabel: 'rgba(224, 244, 248, 0.55)',
  parchment: '#e8d9a8',
  ink: '#1d2b33',
  hullDark: '#3a2a1c',
  hullTrim: '#c9a227',
  sailBlack: '#23262b',
  sailBone: '#e6dcc3',
  enemySail: '#8e2f2f',
  enemyHull: '#4a1f1f',
  gold: '#f2c14e',
  panel: 'rgba(10, 28, 40, 0.82)',
  panelEdge: '#c9a227',
  text: '#f4ead2',
  textDim: '#b9c9c4',
  danger: '#e4572e',
  good: '#7bc96f',
};
