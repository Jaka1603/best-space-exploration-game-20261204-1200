// BEACONLIGHT — world.js
// Builds the Virelia Reach system from a seed: planets on their orbits,
// one dead beacon beside each planet, the home station, three asteroid
// belts, a layered starfield and a pre-rendered nebula backdrop.
// The same seed always builds the same system.

import { PALETTE, SCALE, PLANETS, BEACONS, STATION } from './config.js';
import { mulberry32, range } from './random.js';

function planetPos(planet) {
  return {
    x: SCALE.starX + Math.cos(planet.angle) * planet.orbit,
    y: SCALE.starY + Math.sin(planet.angle) * planet.orbit,
  };
}

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map((def, i) => {
    const pos = planetPos(def);
    return { ...def, x: pos.x, y: pos.y, index: i, surveyed: false };
  });

  // Each beacon hangs just off its planet, so the planet is always the
  // backdrop when the player arrives to relight it. The offset is a fixed
  // 210u from the planet's centre, which keeps every beacon inside the
  // world no matter which way its orbit points.
  const beacons = BEACONS.map((def, i) => {
    const planet = planets[def.planet];
    const a = planet.angle + 1.9;
    return {
      ...def,
      index: i,
      x: planet.x + Math.cos(a) * 210,
      y: planet.y + Math.sin(a) * 210,
      lit: false,
      hidden: i !== 0,
      beamAngle: rng() * Math.PI * 2,
      beamSpeed: 0.35 + rng() * 0.25,
    };
  });

  const stationPos = {
    x: SCALE.starX + Math.cos(STATION.angle) * STATION.orbit,
    y: SCALE.starY + Math.sin(STATION.angle) * STATION.orbit,
  };
  const station = { ...STATION, x: stationPos.x, y: stationPos.y };

  // Three asteroid belts between the orbits, drifting slowly.
  const asteroids = [];
  const beltRadii = [790, 1430, 1840];
  for (const belt of beltRadii) {
    const count = 30;
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2;
      const r = belt + range(rng, -70, 70);
      asteroids.push({
        x: SCALE.starX + Math.cos(a) * r,
        y: SCALE.starY + Math.sin(a) * r,
        radius: range(rng, 9, 26),
        spin: range(rng, -0.6, 0.6),
        rot: rng() * Math.PI * 2,
        drift: range(rng, 2, 7),
        angle: a,
        orbit: r,
        crags: Math.floor(range(rng, 5, 9)),
      });
    }
  }

  // Starfield in three parallax layers: far (dim, many), mid, near (bright).
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * SCALE.worldW,
        y: rng() * SCALE.worldH,
        r: [0.7, 1.1, 1.7][layer],
        a: [0.45, 0.7, 1][layer],
        tw: rng() * Math.PI * 2,
        layer,
      });
    }
  }

  // The comet: one long loop across the system, a piece of ambient life
  // that is always somewhere in the sky.
  const comet = {
    angle: rng() * Math.PI * 2,
    radius: 2350,
    speed: 0.045,
    tail: 150,
  };

  const nebula = paintNebula(rng);

  return {
    seed,
    planets,
    beacons,
    station,
    asteroids,
    stars,
    comet,
    nebula,
    time: 0,
  };
}

// The nebula is painted once, at load, onto an offscreen canvas the size
// of the world. Three soft clouds (teal, violet, ember) plus grain, so
// no stretch of space is ever a flat colour.
function paintNebula(rng) {
  const canvas = document.createElement('canvas');
  canvas.width = SCALE.worldW;
  canvas.height = SCALE.worldH;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, SCALE.worldH);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCALE.worldW, SCALE.worldH);

  const clouds = [
    { x: 900, y: 700, r: 900, c: PALETTE.nebulaTeal },
    { x: 4300, y: 900, r: 1000, c: PALETTE.nebulaViolet },
    { x: 3600, y: 2900, r: 1100, c: PALETTE.nebulaEmber },
    { x: 1100, y: 2900, r: 800, c: PALETTE.nebulaViolet },
    { x: 2600, y: 1800, r: 700, c: PALETTE.nebulaTeal },
  ];
  for (const cloud of clouds) {
    const g = ctx.createRadialGradient(
      cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r,
    );
    g.addColorStop(0, cloud.c + '55');
    g.addColorStop(0.6, cloud.c + '22');
    g.addColorStop(1, cloud.c + '00');
    ctx.fillStyle = g;
    ctx.fillRect(cloud.x - cloud.r, cloud.y - cloud.r, cloud.r * 2, cloud.r * 2);
  }
  // Fine grain so the dark is never perfectly flat.
  for (let i = 0; i < 5200; i++) {
    const v = Math.floor(rng() * 60);
    ctx.fillStyle = `rgba(${v + 40},${v + 60},${v + 110},0.05)`;
    ctx.fillRect(rng() * SCALE.worldW, rng() * SCALE.worldH, 2, 2);
  }
  return canvas;
}

// The next beacon the chart points at: the first unlit one that is known.
export function currentBeacon(world) {
  return world.beacons.find((b) => !b.lit && !b.hidden) || null;
}

export function litCount(world) {
  return world.beacons.filter((b) => b.lit).length;
}
