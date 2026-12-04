// BEACONLIGHT — shots.js
// The legitimate demo mode: URL parameters pose the camera and seed a
// real scene, then the game simulates itself in fixed 1/60 steps with a
// scripted autopilot — the same physics, the same rendering, no hand
// drawing, no compositing. Every screenshot is the game's own code.
//
// ?shot=cover&seed=1 — ship closing on Ember Watch, thrust on, planet big.
// ?shot=scan&seed=1 — a scan ring answering, near Frost.
// ?shot=relight&seed=1 — the channel beam into Frost Watch, mid-relight.
// ?shot=charted&seed=1 — the last beacon lit, the way home charted.

import { SCALE } from './config.js';
import { angleTo, dist, turnToward } from './random.js';
import { currentBeacon } from './world.js';
import { shipSpeed } from './ship.js';

export const SHOT_TABLE = {
  cover: { t: 5.9, zoom: 1.35, mode: 'follow', scanAt: null },
  scan: { t: 11.25, zoom: 1.1, mode: 'follow', scanAt: 11.0 },
  relight: { t: 15.3, zoom: 1.5, mode: 'follow', scanAt: null },
  charted: { t: 60, zoom: 1.15, mode: 'follow', scanAt: null },
};

// The autopilot flies the way a careful player would: turn toward the
// target, burn while aligned, brake when close and fast, hold E to
// relight, and detour to Haven Ring when the tank runs low. It is also
// the headless playtest: if it cannot finish the game, no player can.
export function autopilotInput(state, input, dt) {
  const { ship, world } = state;
  input.left = false;
  input.right = false;
  input.thrust = false;
  input.brake = false;
  input.relight = false;

  let target = currentBeacon(world);
  let targetKind = 'beacon';
  if (!target) {
    // Everything is lit: drift home to the station and stop.
    target = world.station;
    targetKind = 'station';
  } else if (ship.fuel < 32 && !ship.docked) {
    target = world.station;
    targetKind = 'station';
  }

  const d = dist(ship.x, ship.y, target.x, target.y);
  const desired = angleTo(ship.x, ship.y, target.x, target.y);
  const turn = turnToward(ship.angle, desired, 3.4 * dt);
  if (turn > 0.001) input.right = true;
  if (turn < -0.001) input.left = true;
  const aligned = Math.abs(turnToward(ship.angle, desired, Math.PI)) < 0.55;
  const speed = shipSpeed(ship);

  if (targetKind === 'beacon' && d < SCALE.relightRange - 8) {
    // On station: hold still and channel the light in.
    input.relight = true;
    if (speed > 60) input.brake = true;
    return;
  }
  if (targetKind === 'station' && d < SCALE.dockRange - 10) {
    if (speed > 40) input.brake = true;
    return;
  }
  if (d < 260 && speed > 170) {
    input.brake = true;
    return;
  }
  if (aligned && d > 90) input.thrust = true;
}

// Run the game forward in fixed steps, autopilot at the stick, until
// the shot's time. Returns the sim time reached.
export function runShotSim(state, step, shotName) {
  const shot = SHOT_TABLE[shotName];
  if (!shot) return 0;
  const dt = 1 / 60;
  const steps = Math.round(shot.t / dt);
  let scanned = false;
  for (let i = 0; i < steps; i++) {
    if (state.phase === 'won' || state.phase === 'lost') break;
    // Stop inside the win celebration, while the banner still burns —
    // that is the charted moment, before the end screen appears.
    if (state.phase === 'celebration' && state.time >= state.celebrateUntil - 0.4) break;
    autopilotInput(state, state.input, dt);
    if (shot.scanAt !== null && !scanned && state.time >= shot.scanAt) {
      state.scanRequest = true;
      scanned = true;
    }
    step(dt);
  }
  return state.time;
}

// Where the camera sits for each shot, after the sim has run.
export function shotCamera(state, shotName) {
  const shot = SHOT_TABLE[shotName];
  const cam = { x: state.ship.x, y: state.ship.y, zoom: shot ? shot.zoom : 1 };
  if (shotName === 'cover') {
    // Pull the camera a little toward the beacon, so ship and beacon
    // share the frame with the planet behind them.
    const beacon = currentBeacon(state.world);
    if (beacon) {
      cam.x = state.ship.x * 0.65 + beacon.x * 0.35;
      cam.y = state.ship.y * 0.65 + beacon.y * 0.35;
    }
  }
  if (shotName === 'charted') {
    // Widen out: the last beacon, its planet, and the chart lanes.
    const beacon = state.world.beacons[state.world.beacons.length - 1];
    cam.x = state.ship.x * 0.6 + beacon.x * 0.4;
    cam.y = state.ship.y * 0.6 + beacon.y * 0.4;
  }
  return cam;
}
