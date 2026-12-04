// BEACONLIGHT — scan.js
// The scan answers, and the relight lands. A scan pulse expands from the
// ship and pings whatever it crosses; holding E beside a dead beacon
// channels a beam into it until the light catches. Every first is logged:
// the log is the game's memory of what was found.

import { SCALE, SCORE } from './config.js';
import { dist } from './random.js';
import { currentBeacon, litCount } from './world.js';

export function makeScan() {
  return {
    active: false,
    radius: 0,
    max: SCALE.scanRange,
    speed: 780,
    cooldown: 0,
    pinged: new Set(),
  };
}

export function makeLog() {
  return [];
}

export function logLine(log, time, text, kind) {
  const mm = String(Math.floor(time / 60)).padStart(2, '0');
  const ss = String(Math.floor(time % 60)).padStart(2, '0');
  log.unshift({ time: `T+${mm}:${ss}`, text, kind: kind || 'info' });
  if (log.length > 7) log.length = 7;
}

export function fireScan(scan, ship, onEvent) {
  if (scan.cooldown > 0 || scan.active) return false;
  scan.active = true;
  scan.radius = 0;
  scan.cooldown = 1.4;
  ship.fuel = Math.max(0, ship.fuel - SCALE.scanCost);
  onEvent('scan');
  return true;
}

// A scan ping: whatever the expanding ring crosses is named in the log
// the first time it is found. Planets pay survey points; the beacon
// answers with its name.
export function updateScan(scan, ship, world, log, time, onEvent, score, dt) {
  if (scan.cooldown > 0) scan.cooldown -= dt;
  if (!scan.active) return;
  scan.radius += scan.speed * dt;
  if (scan.radius >= scan.max) {
    scan.active = false;
    scan.radius = 0;
    return;
  }
  const ring = scan.radius;
  for (const planet of world.planets) {
    const d = dist(ship.x, ship.y, planet.x, planet.y);
    const key = `planet-${planet.index}`;
    if (Math.abs(d - ring) < 26 && !scan.pinged.has(key)) {
      scan.pinged.add(key);
      if (!planet.surveyed) {
        planet.surveyed = true;
        score.points += SCORE.survey;
        logLine(log, time, `Surveyed ${planet.name} — ${planet.blurb}. +${SCORE.survey}`, 'survey');
      } else {
        logLine(log, time, `${planet.name} on scope, ${Math.round(d)}u out.`, 'info');
      }
      onEvent('ping');
    }
  }
  const beacon = currentBeacon(world);
  if (beacon) {
    const d = dist(ship.x, ship.y, beacon.x, beacon.y);
    const key = `beacon-${beacon.index}`;
    if (Math.abs(d - ring) < 26 && !scan.pinged.has(key)) {
      scan.pinged.add(key);
      logLine(log, time, `Scan answers: ${beacon.name}, ${Math.round(d)}u out.`, 'scan');
      onEvent('ping');
    }
  }
}

export function makeRelight() {
  return { progress: 0, target: null, active: false };
}

// Holding E beside the current beacon channels light into it.
// The moment it catches is the game's discovery: beam, banner, fragment.
export function updateRelight(relight, input, ship, world, log, time, onEvent, score, dt) {
  const beacon = currentBeacon(world);
  relight.target = beacon;
  if (!beacon) {
    relight.progress = 0;
    relight.active = false;
    return null;
  }
  const d = dist(ship.x, ship.y, beacon.x, beacon.y);
  const inRange = d < SCALE.relightRange;
  if (inRange && input.relight) {
    relight.active = true;
    relight.progress += dt / SCALE.relightTime;
    if (Math.random() < 0.3) onEvent('channel');
    if (relight.progress >= 1) {
      beacon.lit = true;
      relight.progress = 0;
      relight.active = false;
      score.points += SCORE.relight;
      const lit = litCount(world);
      logLine(log, time, `${beacon.name} RELIT — ${beacon.fragment}`, 'discovery');
      const next = world.beacons[beacon.index + 1];
      if (next) {
        next.hidden = false;
        logLine(log, time, `Chart fragment ${lit}/5 — ${next.name} appears on the chart.`, 'discovery');
      } else {
        logLine(log, time, `Chart fragment 5/5 — the way home is charted.`, 'discovery');
      }
      onEvent('relight');
      return beacon;
    }
  } else {
    relight.active = false;
    relight.progress = Math.max(0, relight.progress - dt * 0.8);
  }
  return null;
}
