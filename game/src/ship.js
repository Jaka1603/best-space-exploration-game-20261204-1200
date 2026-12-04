// BEACONLIGHT — ship.js
// The survey skiff Kestrel: Newtonian thrust and drift, a star's gravity
// pulling at it, fuel that burns on thrust, a hull that dents on rock.
// No thrust, no movement — drift is the whole feel of the game.

import { SCALE } from './config.js';
import { clamp, dist } from './random.js';

export function makeShip(world) {
  const station = world.station;
  return {
    x: station.x + 90,
    y: station.y + 40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SCALE.fuelMax,
    hull: SCALE.hullMax,
    thrusting: false,
    braking: false,
    invuln: 0,
    docked: false,
    scooping: false,
    shake: 0,
  };
}

export function updateShip(ship, input, world, dt, onEvent) {
  const star = { x: SCALE.starX, y: SCALE.starY };

  if (input.left) ship.angle -= SCALE.turnRate * dt;
  if (input.right) ship.angle += SCALE.turnRate * dt;

  ship.thrusting = false;
  ship.braking = false;
  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * SCALE.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SCALE.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SCALE.fuelBurn * dt);
  }
  if (input.brake) {
    ship.braking = true;
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
  }

  // The star pulls: weak far away, a real tug close in. Flying near the
  // star for a scoop is fast fuel, paid for in steering.
  const dStar = dist(ship.x, ship.y, star.x, star.y);
  const pull = 260000 / Math.max(dStar * dStar, 90000);
  const capped = Math.min(pull, 60);
  ship.vx += ((star.x - ship.x) / dStar) * capped * dt;
  ship.vy += ((star.y - ship.y) / dStar) * capped * dt;

  // Gentle drag so the ship settles instead of sliding forever.
  ship.vx *= Math.pow(1 - SCALE.drag, dt * 10);
  ship.vy *= Math.pow(1 - SCALE.drag, dt * 10);

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SCALE.maxSpeed) {
    ship.vx = (ship.vx / speed) * SCALE.maxSpeed;
    ship.vy = (ship.vy / speed) * SCALE.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system has an edge: the chart ends, and so does the flight.
  const margin = 120;
  if (ship.x < -margin || ship.x > SCALE.worldW + margin
    || ship.y < -margin || ship.y > SCALE.worldH + margin) {
    ship.x = clamp(ship.x, -margin, SCALE.worldW + margin);
    ship.y = clamp(ship.y, -margin, SCALE.worldH + margin);
    ship.vx *= -0.4;
    ship.vy *= -0.4;
    onEvent('edge');
  }

  // Docking at Haven Ring refuels; scooping near the star refuels too.
  const dStation = dist(ship.x, ship.y, world.station.x, world.station.y);
  ship.docked = dStation < SCALE.dockRange;
  ship.scooping = dStar < SCALE.starRadius + SCALE.scoopRange
    && dStar > SCALE.starRadius + 40;
  if (ship.docked) {
    ship.fuel = Math.min(SCALE.fuelMax, ship.fuel + SCALE.fuelRefill * dt);
  } else if (ship.scooping) {
    ship.fuel = Math.min(SCALE.fuelMax, ship.fuel + SCALE.fuelScoop * dt);
  }

  // Asteroids: a hit dents the hull, knocks the ship, and the screen shakes.
  if (ship.invuln > 0) ship.invuln -= dt;
  for (const rock of world.asteroids) {
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.radius + SCALE.shipRadius && ship.invuln <= 0) {
      ship.hull = Math.max(0, ship.hull - SCALE.asteroidHit);
      ship.invuln = 0.9;
      ship.shake = 9;
      const push = 190;
      ship.vx += ((ship.x - rock.x) / d) * push;
      ship.vy += ((ship.y - rock.y) / d) * push;
      onEvent('hit');
    }
  }

  if (ship.shake > 0) ship.shake = Math.max(0, ship.shake - dt * 22);
  return speed;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
