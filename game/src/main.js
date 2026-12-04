// BEACONLIGHT — main.js
// Boot, the game loop, the state machine (title / play / won / lost) and
// the HUD. The world lives in world.js, the ship in ship.js, the scan in
// scan.js, the drawing in render.js — this file only wires them together.

import { SCALE, SCORE, OBJECTIVE_TEXT } from './config.js';
import { buildWorld, currentBeacon, litCount } from './world.js';
import { makeShip, updateShip, shipSpeed } from './ship.js';
import {
  makeScan, makeLog, makeRelight, fireScan,
  updateScan, updateRelight, logLine,
} from './scan.js';
import { makeInput, bindInput } from './input.js';
import {
  makeAudio, unlockAudio, toggleMute,
  playScanPing, playPing, playRelight, playWin, playHit, playChannel,
  setThrust,
} from './audio.js';
import {
  makeCamera, worldToScreen, drawSky, drawStar, drawPlanet,
  drawBeacon, drawStation, drawAsteroids, drawComet, drawShip,
  drawScanRing, drawRelight, drawNavArrow, drawMinimap,
} from './render.js';
import { SHOT_TABLE, runShotSim, shotCamera } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimapCanvas = document.getElementById('minimap');
const overlay = document.getElementById('overlay');
const bannerEl = document.getElementById('banner');
const logEl = document.getElementById('log');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1) || 1;
const shotMode = Boolean(shotName && SHOT_TABLE[shotName]);
let logRenderedSig = '';

function newGame(seedValue) {
  const world = buildWorld(seedValue);
  const state = {
    world,
    ship: makeShip(world),
    scan: makeScan(),
    relight: makeRelight(),
    log: makeLog(),
    input: makeInput(),
    audio: makeAudio(),
    cam: makeCamera(),
    score: { points: 0 },
    time: 0,
    phase: shotMode ? 'play' : 'title',
    banner: null,
    bannerUntil: 0,
    scanRequest: false,
    finalScore: 0,
    started: false,
  };
  state.cam.x = state.ship.x;
  state.cam.y = state.ship.y;
  logLine(state.log, 0, 'Kestrel away from Haven Ring. Five beacons dark.', 'info');
  logLine(state.log, 0, 'Objective: relight Ember Watch, the first light.', 'info');
  return state;
}

let state = newGame(seed);

// ---- events: what the game does when the world answers ----

function onEvent(name) {
  const audio = state.audio;
  if (name === 'scan') {
    playScanPing(audio);
  } else if (name === 'ping') {
    playPing(audio);
  } else if (name === 'channel') {
    playChannel(audio);
  } else if (name === 'hit') {
    playHit(audio);
    showBanner('HULL HIT', 'An asteroid clipped the Kestrel.', 1.2);
  } else if (name === 'edge') {
    showBanner('EDGE OF THE CHART', 'Turn back — nothing is charted out here.', 1.2);
  } else if (name === 'relight') {
    playRelight(audio);
    const lit = litCount(state.world);
    if (lit >= 5) {
      winGame();
    } else {
      const next = currentBeacon(state.world);
      showBanner(
        `BEACON ${lit} OF 5 RELIT`,
        next ? `Next light: ${next.name}.` : '',
        2.6,
      );
    }
  }
}

function showBanner(title, sub, seconds) {
  state.banner = { title, sub };
  state.bannerUntil = state.time + seconds;
}

function winGame() {
  const timeBonus = Math.max(0, SCORE.winTimeBonus - Math.floor(state.time));
  const fuelBonus = Math.floor(state.ship.fuel) * SCORE.winFuelBonus;
  state.finalScore = state.score.points + timeBonus + fuelBonus;
  state.winTimeBonus = timeBonus;
  state.winFuelBonus = fuelBonus;
  // The discovery lands first: the banner burns for 2.2 s while the ship
  // drifts on, and only then does the end screen appear.
  state.phase = 'celebration';
  state.celebrateUntil = state.time + 2.2;
  playWin(state.audio);
  setThrust(state.audio, false, 0);
  showBanner('THE WAY HOME IS CHARTED', 'Five lights burn again over the Virelia Reach.', 2.2);
}

function loseGame() {
  state.phase = 'lost';
  setThrust(state.audio, false, 0);
  showEndScreen(false, 0, 0);
}

// ---- one fixed step of the simulation ----

function step(dt) {
  if (state.phase === 'lost' || state.phase === 'won' || state.phase === 'title') return;
  state.time += dt;
  const world = state.world;
  world.time = state.time;

  // Ambient life: the comet sweeps, the rocks tumble on their orbits.
  world.comet.angle += world.comet.speed * dt;
  for (const rock of world.asteroids) {
    rock.angle += (rock.drift / rock.orbit) * dt;
    rock.x = SCALE.starX + Math.cos(rock.angle) * rock.orbit;
    rock.y = SCALE.starY + Math.sin(rock.angle) * rock.orbit;
    rock.rot += rock.spin * dt;
  }
  for (const beacon of world.beacons) {
    if (beacon.lit) beacon.beamAngle += beacon.beamSpeed * dt;
  }

  // During the win celebration the ship drifts on with no input, the
  // beams keep sweeping, and the end screen waits its turn.
  if (state.phase === 'celebration') {
    const idle = { left: false, right: false, thrust: false, brake: false, relight: false };
    updateShip(state.ship, idle, world, dt, () => {});
    setThrust(state.audio, false, 0);
    if (state.time >= state.celebrateUntil) {
      state.phase = 'won';
      showEndScreen(true, state.winTimeBonus, state.winFuelBonus);
    }
    return;
  }

  if (state.scanRequest) {
    state.scanRequest = false;
    fireScan(state.scan, state.ship, (n) => onEvent(n));
  }

  updateShip(state.ship, state.input, world, dt, (n) => onEvent(n));
  updateScan(state.scan, state.ship, world, state.log, state.time,
    (n) => onEvent(n), state.score, dt);
  const lit = updateRelight(state.relight, state.input, state.ship, world,
    state.log, state.time, (n) => onEvent(n), state.score, dt);
  void lit;

  if (state.ship.hull <= 0) {
    loseGame();
    return;
  }
  if (state.ship.docked && state.ship.fuel > 99) {
    // A quiet note the first time the tank fills at home.
    if (!state.dockNoted) {
      state.dockNoted = true;
      logLine(state.log, state.time, 'Tank full at Haven Ring.', 'info');
    }
  } else if (!state.ship.docked) {
    state.dockNoted = false;
  }
  setThrust(state.audio, state.ship.thrusting,
    shipSpeed(state.ship) / SCALE.maxSpeed);
}

// ---- rendering: the world, the chart lanes, the HUD ----

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Resizing clears the canvas: redraw the current frame at once, or a
  // staged shot (single render, no loop) would come out blank.
  render();
}
window.addEventListener('resize', resize);
resize();

// The chart lanes: dotted gold lines from each lit beacon to the next
// known one, so the chart the player is building is visible in the sky.
function drawChartLanes(viewW, viewH) {
  const beacons = state.world.beacons;
  ctx.save();
  ctx.setLineDash([2, 10]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < beacons.length - 1; i++) {
    if (!beacons[i].lit || beacons[i + 1].hidden) continue;
    const a = worldToScreen(state.cam, beacons[i].x, beacons[i].y, viewW, viewH);
    const b = worldToScreen(state.cam, beacons[i + 1].x, beacons[i + 1].y, viewW, viewH);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function render() {
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  const t = state.time;
  const cam = state.cam;

  // The camera follows the ship with a soft spring, and shakes on a hit.
  if (!shotMode) {
    const k = 1 - Math.exp(-4 * 0.016);
    cam.x += (state.ship.x - cam.x) * k;
    cam.y += (state.ship.y - cam.y) * k;
  }
  const shx = state.ship.shake > 0 ? (Math.random() - 0.5) * state.ship.shake : 0;
  const shy = state.ship.shake > 0 ? (Math.random() - 0.5) * state.ship.shake : 0;
  const drawCam = { x: cam.x + shx, y: cam.y + shy, zoom: cam.zoom };

  ctx.clearRect(0, 0, viewW, viewH);
  drawSky(ctx, state.world, drawCam, viewW, viewH, t);
  drawStar(ctx, drawCam, viewW, viewH, t);
  drawChartLanes(viewW, viewH);
  for (const planet of state.world.planets) drawPlanet(ctx, planet, drawCam, viewW, viewH, t);
  drawStation(ctx, state.world.station, drawCam, viewW, viewH, t);
  drawAsteroids(ctx, state.world, drawCam, viewW, viewH, t);
  drawComet(ctx, state.world, drawCam, viewW, viewH, t);
  for (const beacon of state.world.beacons) {
    if (!beacon.hidden) drawBeacon(ctx, beacon, drawCam, viewW, viewH, t);
  }
  drawScanRing(ctx, state.scan, state.ship, drawCam, viewW, viewH);
  drawShip(ctx, state.ship, drawCam, viewW, viewH, t);
  drawRelight(ctx, state.relight, state.ship, drawCam, viewW, viewH, t);
  drawNavArrow(ctx, state.ship, currentBeacon(state.world), drawCam, viewW, viewH);

  updateHud();
  drawMinimap(minimapCanvas, state.world, state.ship);
}

function fmtTime(time) {
  const mm = String(Math.floor(time / 60)).padStart(2, '0');
  const ss = String(Math.floor(time % 60)).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

function updateHud() {
  const ship = state.ship;
  document.getElementById('fuel-fill').style.width = `${ship.fuel.toFixed(0)}%`;
  document.getElementById('fuel-num').textContent =
    `${Math.floor(ship.fuel)} / 100${ship.docked ? ' ⛽ DOCKED' : ship.scooping ? ' ☀ SCOOPING' : ''}`;
  document.getElementById('hull-fill').style.width = `${ship.hull.toFixed(0)}%`;
  document.getElementById('hull-num').textContent = `${Math.floor(ship.hull)} / 100`;
  document.getElementById('time-num').textContent = fmtTime(state.time);
  document.getElementById('speed-num').textContent = `${Math.round(shipSpeed(ship))} u/s`;
  const lit = litCount(state.world);
  document.getElementById('frags').textContent =
    [0, 1, 2, 3, 4].map((i) => (i < lit ? '★' : '☆')).join(' ');
  const beacon = currentBeacon(state.world);
  document.getElementById('objective').textContent =
    state.phase === 'won' || state.phase === 'celebration'
      ? OBJECTIVE_TEXT.won
      : state.phase === 'lost'
        ? OBJECTIVE_TEXT.lost
        : beacon
          ? OBJECTIVE_TEXT.next(`Beacon ${['I', 'II', 'III', 'IV', 'V'][beacon.index]} — ${beacon.name}`)
          : OBJECTIVE_TEXT.start;
  document.getElementById('score').textContent =
    `SCORE ${state.score.points}${state.phase === 'won' ? `  ·  FINAL ${state.finalScore}` : ''}`;

  // The log panel: newest first, seven lines at most. Rebuild only when
  // the log actually changed, not every frame.
  const logSig = state.log.map((l) => l.time + l.text).join('|');
  if (logSig !== logRenderedSig) {
    logRenderedSig = logSig;
    logEl.innerHTML = '';
    for (const line of state.log) {
      const li = document.createElement('li');
      li.className = line.kind;
      const span = document.createElement('span');
      span.className = 't';
      span.textContent = line.time;
      li.appendChild(span);
      li.appendChild(document.createTextNode(line.text));
      logEl.appendChild(li);
    }
  }

  if (state.banner && state.time < state.bannerUntil) {
    bannerEl.innerHTML = '';
    bannerEl.appendChild(document.createTextNode(state.banner.title));
    if (state.banner.sub) {
      const small = document.createElement('small');
      small.textContent = state.banner.sub;
      bannerEl.appendChild(small);
    }
    bannerEl.style.opacity = '1';
  } else {
    bannerEl.style.opacity = '0';
  }
  statusEl.textContent = state.phase === 'play'
    ? `Fuel ${Math.floor(ship.fuel)}, hull ${Math.floor(ship.hull)}, ${lit} of 5 beacons lit.`
    : '';
}

// ---- overlays: title, win, lose ----

function showTitleScreen() {
  overlay.style.display = 'flex';
  overlay.innerHTML = '';
  const h1 = document.createElement('h1');
  h1.textContent = 'BEACONLIGHT';
  const sub = document.createElement('div');
  sub.className = 'sub';
  sub.textContent = 'Keeper of the Last Chart';
  const brief = document.createElement('div');
  brief.className = 'brief';
  brief.textContent = 'Five beacons went dark across the Virelia Reach, and with them the way '
    + 'home. Fly the survey skiff Kestrel, relight each beacon, and let the chart '
    + 'draw itself — one light at a time. Fuel burns when you thrust. The star '
    + 'pulls. The rocks do not forgive.';
  const keys = document.createElement('div');
  keys.className = 'keys';
  keys.innerHTML = '<b>W A S D / arrows</b> steer &amp; thrust &nbsp;·&nbsp; <b>S</b> brake<br>'
    + '<b>SPACE</b> scan &nbsp;·&nbsp; hold <b>E</b> beside a beacon to relight it';
  const btn = document.createElement('button');
  btn.textContent = 'LAUNCH';
  btn.addEventListener('click', startGame);
  overlay.appendChild(h1);
  overlay.appendChild(sub);
  overlay.appendChild(brief);
  overlay.appendChild(keys);
  overlay.appendChild(btn);
  btn.focus();
}

function showEndScreen(won, timeBonus, fuelBonus) {
  overlay.style.display = 'flex';
  overlay.innerHTML = '';
  const h1 = document.createElement('h1');
  h1.textContent = won ? 'THE WAY HOME IS CHARTED' : 'SHIP LOST';
  h1.style.fontSize = '34px';
  const sub = document.createElement('div');
  sub.className = 'sub';
  sub.textContent = won
    ? 'Five lights burn again over the Virelia Reach.'
    : 'The Kestrel is gone. The beacons stay dark.';
  const stats = document.createElement('div');
  stats.className = 'stats';
  if (won) {
    stats.innerHTML = `Discovery ${state.score.points} &nbsp;·&nbsp; Time bonus ${timeBonus} &nbsp;·&nbsp; Fuel bonus ${fuelBonus}<br>`
      + `<b>FINAL SCORE ${state.finalScore}</b> &nbsp;·&nbsp; ${fmtTime(state.time)} &nbsp;·&nbsp; Fuel left ${Math.floor(state.ship.fuel)}`;
  } else {
    stats.innerHTML = `Beacons relit ${litCount(state.world)} of 5 &nbsp;·&nbsp; Score ${state.score.points} &nbsp;·&nbsp; ${fmtTime(state.time)}`;
  }
  const btn = document.createElement('button');
  btn.textContent = won ? 'FLY AGAIN' : 'TRY AGAIN';
  btn.addEventListener('click', () => {
    state = newGame(seed);
    overlay.style.display = 'none';
    state.phase = 'play';
  });
  overlay.appendChild(h1);
  overlay.appendChild(sub);
  overlay.appendChild(stats);
  overlay.appendChild(btn);
  btn.focus();
}

function startGame() {
  unlockAudio(state.audio);
  overlay.style.display = 'none';
  state.phase = 'play';
  state.started = true;
}

// ---- input wiring ----

bindInput(state.input, canvas, () => {
  if (state.phase === 'play') state.scanRequest = true;
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const muted = toggleMute(state.audio);
    showBanner(muted ? 'SOUND OFF' : 'SOUND ON', '', 0.9);
  }
  if (e.code === 'KeyR' && (state.phase === 'won' || state.phase === 'lost')) {
    state = newGame(seed);
    overlay.style.display = 'none';
    state.phase = 'play';
  }
  if (e.code === 'Enter' && state.phase === 'title') startGame();
  if (e.code === 'Space' || e.code === 'KeyE') unlockAudio(state.audio);
});
canvas.addEventListener('pointerdown', () => unlockAudio(state.audio));

// ---- the loop ----

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  step(dt);
  render();
  if (!shotMode) requestAnimationFrame(loop);
}

// ---- shot mode: simulate, pose, render once, signal ready ----

if (shotMode) {
  // The title overlay must not dim a staged shot: it is empty here, but
  // its background would darken the whole frame.
  overlay.style.display = 'none';
  state.phase = 'play';
  runShotSim(state, step, shotName);
  state.cam = shotCamera(state, shotName);
  render();
  window.__shotReady = true;
  window.__gameState = state;
} else {
  showTitleScreen();
  window.__gameState = state;
  requestAnimationFrame(loop);
}
