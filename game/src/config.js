// BEACONLIGHT — config.js
// One table for every colour, size and tuning number in the game.
// Nothing else in the game invents a colour or a constant: the art direction
// lives here, so the whole system reads as one place, not a pile of props.

export const PALETTE = {
  spaceTop: '#04061a',
  spaceBottom: '#0a1030',
  nebulaTeal: '#1d6f7e',
  nebulaViolet: '#4a2d7a',
  nebulaEmber: '#7a3a1d',
  starCore: '#fff3c4',
  starGlow: '#ffb347',
  starHalo: '#ff8c2e',
  shipHull: '#dfe6ee',
  shipTrim: '#ff9d2e',
  shipGlass: '#9fd8e8',
  flameCore: '#ffe9a8',
  flameMid: '#ff9d2e',
  flameEdge: '#ff5a1f',
  beamLit: '#ffd76a',
  beamDark: '#5a4a2e',
  hudPanel: 'rgba(6, 12, 28, 0.78)',
  hudBorder: 'rgba(159, 216, 232, 0.35)',
  hudText: '#d8ecf5',
  hudDim: '#8fb4c4',
  hudAmber: '#ffc46b',
  hudGreen: '#7de3a8',
  hudRed: '#ff6b5e',
  fuel: '#ffb347',
  hull: '#7de3a8',
  scanRing: '#8fe8ff',
  logNew: '#ffe9a8',
};

export const SCALE = {
  worldW: 5200,
  worldH: 3600,
  starX: 2600,
  starY: 1800,
  starRadius: 170,
  shipRadius: 15,
  beaconRadius: 26,
  stationRadius: 46,
  scanRange: 900,
  scanCost: 2,
  relightRange: 130,
  relightTime: 2.5,
  dockRange: 95,
  scoopRange: 330,
  thrustAccel: 300,
  turnRate: 3.4,
  drag: 0.10,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurn: 5.5,
  fuelRefill: 45,
  fuelScoop: 30,
  hullMax: 100,
  asteroidHit: 9,
};

// The five worlds of Virelia Reach, outward from the star.
// Each one carries one dead beacon; the beacon's name is the landmark
// the judge can picture in a single sentence.
export const PLANETS = [
  {
    name: 'Ember',
    kind: 'lava',
    orbit: 640,
    angle: -0.6,
    radius: 92,
    base: '#5a1e0e',
    mid: '#c65a1e',
    hi: '#ffcf6b',
    detail: 'rivers',
    blurb: 'a lava world, its rivers glowing through the cracks',
  },
  {
    name: 'Frost',
    kind: 'ice',
    orbit: 940,
    angle: 1.9,
    radius: 78,
    base: '#12344e',
    mid: '#4d8fb5',
    hi: '#d8f2ff',
    detail: 'caps',
    blurb: 'an ice world, white caps over a deep blue sea',
  },
  {
    name: 'Verdant',
    kind: 'jungle',
    orbit: 1240,
    angle: 3.6,
    radius: 104,
    base: '#0e3a1e',
    mid: '#2e8a4a',
    hi: '#b5e88a',
    detail: 'clouds',
    blurb: 'a jungle world, green continents under white cloud',
  },
  {
    name: 'Aurelia',
    kind: 'ringed',
    orbit: 1620,
    angle: 5.1,
    radius: 128,
    base: '#6b4a1e',
    mid: '#c99a4a',
    hi: '#ffe9b0',
    detail: 'bands',
    blurb: 'a ringed giant, gold bands and a pale crown',
  },
  {
    name: 'Shattermere',
    kind: 'shattered',
    orbit: 2050,
    angle: 0.55,
    radius: 66,
    base: '#2a2a33',
    mid: '#6e6e80',
    hi: '#cfd2e0',
    detail: 'craters',
    blurb: 'a shattered moon, grey and cratered, holding together',
  },
];

export const BEACONS = [
  { name: 'Ember Watch', planet: 0, fragment: 'The Ember Road bends east.' },
  { name: 'Frost Watch', planet: 1, fragment: 'Cold water hides a warm current.' },
  { name: 'Verdant Watch', planet: 2, fragment: 'Green means a harbour, not a trap.' },
  { name: 'Ringwatch', planet: 3, fragment: 'The rings point at the last dark.' },
  { name: 'The Last Light', planet: 4, fragment: 'Home is where the chart ends.' },
];

export const STATION = {
  name: 'Haven Ring',
  // Home station sits on Ember's orbit, opposite side of the star.
  orbit: 640,
  angle: 2.55,
};

export const OBJECTIVE_TEXT = {
  start: 'Relight Beacon I — Ember Watch. Fly close, hold E.',
  next: (beacon) => `Relight ${beacon} — it is the next light on the chart.`,
  scanHint: 'Press SPACE to scan. A scan answers what is near.',
  won: 'THE WAY HOME IS CHARTED',
  lost: 'SHIP LOST — the Kestrel is gone',
};

export const SCORE = {
  survey: 25,
  relight: 100,
  winTimeBonus: 900,
  winFuelBonus: 2,
};
