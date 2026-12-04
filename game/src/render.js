// BEACONLIGHT — render.js (part 1: sky, star, planets, beacons, station)
// Everything the player sees is drawn here from the world data — no
// image files, no network. Planets are painted with radial gradients and
// procedural detail, so each one reads as a place in a single frame.

import { PALETTE, SCALE } from './config.js';

export function makeCamera() {
  return { x: SCALE.starX, y: SCALE.starY, zoom: 1 };
}

export function worldToScreen(cam, wx, wy, viewW, viewH) {
  return {
    x: (wx - cam.x) * cam.zoom + viewW / 2,
    y: (wy - cam.y) * cam.zoom + viewH / 2,
  };
}

function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

export function drawSky(ctx, world, cam, viewW, viewH, t) {
  // The nebula backdrop is one pre-painted canvas; the camera pans over it.
  const sx = cam.x - viewW / 2 / cam.zoom;
  const sy = cam.y - viewH / 2 / cam.zoom;
  ctx.drawImage(
    world.nebula,
    sx, sy, viewW / cam.zoom, viewH / cam.zoom,
    0, 0, viewW, viewH,
  );

  // Three star layers, drifting at different parallax depths, twinkling.
  for (const star of world.stars) {
    const depth = [0.25, 0.5, 0.85][star.layer];
    const sx2 = (star.x - cam.x) * cam.zoom * depth + viewW / 2;
    const sy2 = (star.y - cam.y) * cam.zoom * depth + viewH / 2;
    const twinkle = 0.75 + Math.sin(t * 2 + star.tw) * 0.25;
    ctx.globalAlpha = star.a * twinkle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx2 - star.r / 2, sy2 - star.r / 2, star.r, star.r);
  }
  ctx.globalAlpha = 1;
}

export function drawStar(ctx, cam, viewW, viewH, t) {
  const p = worldToScreen(cam, SCALE.starX, SCALE.starY, viewW, viewH);
  const r = SCALE.starRadius * cam.zoom;
  glow(ctx, p.x, p.y, r * 3.2, PALETTE.starHalo, 0.55);
  glow(ctx, p.x, p.y, r * 1.8, PALETTE.starGlow, 0.8);
  const g = ctx.createRadialGradient(
    p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r,
  );
  g.addColorStop(0, '#fffbe8');
  g.addColorStop(0.55, PALETTE.starCore);
  g.addColorStop(1, PALETTE.starGlow);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Solar flares: two slow arcs that breathe with time.
  ctx.strokeStyle = 'rgba(255, 180, 80, 0.5)';
  ctx.lineWidth = 2.5 * cam.zoom;
  for (const side of [0, 1]) {
    const a0 = t * 0.22 + side * Math.PI;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.25, a0, a0 + 0.9);
    ctx.stroke();
  }
}

// A planet painted as a place: lit side warm, dark side cold, and one
// kind of surface detail per world (bands, caps, clouds, rivers, craters).
export function drawPlanet(ctx, planet, cam, viewW, viewH, t) {
  const p = worldToScreen(cam, planet.x, planet.y, viewW, viewH);
  const r = planet.radius * cam.zoom;
  if (p.x < -r * 2 || p.x > viewW + r * 2 || p.y < -r * 2 || p.y > viewH + r * 2) return;
  const sunA = Math.atan2(SCALE.starY - planet.y, SCALE.starX - planet.x);
  const lx = p.x + Math.cos(sunA) * r * 0.45;
  const ly = p.y + Math.sin(sunA) * r * 0.45;
  const g = ctx.createRadialGradient(lx, ly, r * 0.1, p.x, p.y, r * 1.05);
  g.addColorStop(0, planet.hi);
  g.addColorStop(0.45, planet.mid);
  g.addColorStop(1, planet.base);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  if (planet.detail === 'bands') {
    for (let i = -4; i <= 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,233,176,0.28)' : 'rgba(90,60,20,0.30)';
      const y = p.y + i * r * 0.22 + Math.sin(t * 0.1 + i) * 2;
      ctx.fillRect(p.x - r, y - r * 0.07, r * 2, r * 0.14);
    }
  } else if (planet.detail === 'caps') {
    ctx.fillStyle = 'rgba(230,246,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - r * 0.82, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + r * 0.85, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.4 + i * r * 0.3, p.y - r * 0.2 + (i % 2) * r * 0.4, r * 0.22, r * 0.06, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.detail === 'clouds') {
    ctx.fillStyle = 'rgba(255,255,255,0.30)';
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + t * 0.02;
      ctx.beginPath();
      ctx.ellipse(
        p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a * 1.3) * r * 0.5,
        r * 0.3, r * 0.1, a * 0.4, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,60,30,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x - r * 0.2, p.y + r * 0.3, r * 0.5, r * 0.28, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.detail === 'rivers') {
    ctx.strokeStyle = 'rgba(255,180,60,0.85)';
    ctx.lineWidth = Math.max(1.5, r * 0.045);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const y0 = p.y - r * 0.6 + i * r * 0.55;
      ctx.moveTo(p.x - r * 0.8, y0);
      ctx.bezierCurveTo(
        p.x - r * 0.3, y0 + r * 0.25, p.x + r * 0.2, y0 - r * 0.25,
        p.x + r * 0.85, y0 + r * 0.1,
      );
      ctx.stroke();
    }
  } else if (planet.detail === 'craters') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const craters = [[-0.3, -0.2, 0.16], [0.25, 0.1, 0.22], [0.05, -0.45, 0.12], [-0.45, 0.35, 0.13], [0.4, -0.35, 0.1]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath();
      ctx.arc(p.x + cx * r, p.y + cy * r, cr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The crack that broke it: a bright scar across the face.
    ctx.strokeStyle = 'rgba(220,225,240,0.7)';
    ctx.lineWidth = Math.max(1, r * 0.02);
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.7, p.y + r * 0.5);
    ctx.lineTo(p.x - r * 0.1, p.y - r * 0.1);
    ctx.lineTo(p.x + r * 0.5, p.y - r * 0.55);
    ctx.stroke();
  }
  // Night side: cold shadow falling away from the star.
  const sh = ctx.createRadialGradient(
    p.x - Math.cos(sunA) * r, p.y - Math.sin(sunA) * r, r * 0.2,
    p.x - Math.cos(sunA) * r * 0.4, p.y - Math.sin(sunA) * r * 0.4, r * 1.2,
  );
  sh.addColorStop(0, 'rgba(2,4,16,0.55)');
  sh.addColorStop(1, 'rgba(2,4,16,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();

  // Thin atmosphere rim on the lit side.
  ctx.strokeStyle = planet.hi + '66';
  ctx.lineWidth = Math.max(1, 2 * cam.zoom);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r + 1, sunA - 1.1, sunA + 1.1);
  ctx.stroke();

  if (planet.detail === 'bands') drawRings(ctx, p, r);
  drawPlanetLabel(ctx, planet, p, r);
}

function drawRings(ctx, p, r) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.32);
  ctx.strokeStyle = 'rgba(255,220,150,0.55)';
  ctx.lineWidth = r * 0.10;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.9, r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,160,90,0.4)';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.65, r * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPlanetLabel(ctx, planet, p, r) {
  if (r < 26) return;
  ctx.font = `600 ${Math.max(11, Math.round(13 * (r / 90)))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(216,236,245,0.9)';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(planet.name.toUpperCase(), p.x, p.y + r + 20);
  ctx.shadowBlur = 0;
}

// A beacon: a spire station with a dish. Dead ones are dark silhouettes
// with a faint red ember; lit ones throw a sweeping beam across the sky.
export function drawBeacon(ctx, beacon, cam, viewW, viewH, t) {
  const p = worldToScreen(cam, beacon.x, beacon.y, viewW, viewH);
  const r = SCALE.beaconRadius * cam.zoom;
  if (p.x < -r * 4 || p.x > viewW + r * 4 || p.y < -r * 4 || p.y > viewH + r * 4) return;
  if (beacon.lit) {
    const bx = p.x + Math.cos(beacon.beamAngle) * r * 7;
    const by = p.y + Math.sin(beacon.beamAngle) * r * 7;
    const bg = ctx.createLinearGradient(p.x, p.y, bx, by);
    bg.addColorStop(0, 'rgba(255,215,106,0.55)');
    bg.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    const perp = beacon.beamAngle + Math.PI / 2;
    ctx.lineTo(bx + Math.cos(perp) * r * 0.5, by + Math.sin(perp) * r * 0.5);
    ctx.lineTo(bx - Math.cos(perp) * r * 0.5, by - Math.sin(perp) * r * 0.5);
    ctx.closePath();
    ctx.fill();
    glow(ctx, p.x, p.y, r * 3, PALETTE.beamLit, 0.5 + Math.sin(t * 3) * 0.12);
  } else if (!beacon.hidden) {
    glow(ctx, p.x, p.y, r * 1.6, '#ff5a3c', 0.25 + Math.sin(t * 2) * 0.1);
  }
  // Spire: a slim tower on a small ring platform, drawn as a silhouette
  // with a lit tip when the beacon is alive.
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = beacon.lit ? '#3a4a5e' : '#232838';
  ctx.strokeStyle = beacon.lit ? PALETTE.beamLit : '#4a5266';
  ctx.lineWidth = Math.max(1, 1.5 * cam.zoom);
  ctx.beginPath();
  ctx.ellipse(0, r * 0.55, r * 0.9, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.28, r * 0.5);
  ctx.lineTo(0, -r * 1.5);
  ctx.lineTo(r * 0.28, r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = beacon.lit ? PALETTE.beamLit : '#ff5a3c';
  ctx.beginPath();
  ctx.arc(0, -r * 1.5, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (beacon.lit) {
    glow(ctx, 0, -r * 1.5, r * 1.4, PALETTE.beamLit, 0.9);
  }
  ctx.restore();

  if (!beacon.hidden && r > 14) {
    ctx.font = `600 ${Math.max(11, Math.round(12 * (r / 26)))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = beacon.lit ? PALETTE.beamLit : 'rgba(216,236,245,0.75)';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    const label = beacon.lit ? `✓ ${beacon.name}` : beacon.name;
    ctx.fillText(label.toUpperCase(), p.x, p.y + r * 1.9);
    ctx.shadowBlur = 0;
  }
}

// Haven Ring: home station, a ring with spokes and warm windows.
export function drawStation(ctx, station, cam, viewW, viewH, t) {
  const p = worldToScreen(cam, station.x, station.y, viewW, viewH);
  const r = SCALE.stationRadius * cam.zoom;
  if (p.x < -r * 3 || p.x > viewW + r * 3 || p.y < -r * 3 || p.y > viewH + r * 3) return;
  glow(ctx, p.x, p.y, r * 2.2, '#7de3a8', 0.22);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(t * 0.08);
  ctx.strokeStyle = '#9fb4c4';
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffc46b';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.max(1.5, r * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (r > 20) {
    ctx.font = `600 ${Math.max(11, Math.round(12 * (r / 46)))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(216,236,245,0.85)';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText('HAVEN RING — REFUEL', p.x, p.y + r + 20);
    ctx.shadowBlur = 0;
  }
}

// ---- render.js part 2: asteroids, comet, ship, effects, minimap ----

import { PALETTE as PAL2, SCALE as SC2 } from './config.js';

// Tumbling rocks: grey polygons with crags, lit on the star side.
export function drawAsteroids(ctx, world, cam, viewW, viewH, t) {
  void t;
  for (const rock of world.asteroids) {
    const p = worldToScreen(cam, rock.x, rock.y, viewW, viewH);
    const r = rock.radius * cam.zoom;
    if (p.x < -r * 2 || p.x > viewW + r * 2 || p.y < -r * 2 || p.y > viewH + r * 2) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    for (let i = 0; i < rock.crags; i++) {
      const a = (i / rock.crags) * Math.PI * 2;
      const rr = r * (0.75 + ((i * 37) % 10) / 28);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#5a5e6a';
    ctx.fill();
    ctx.strokeStyle = '#2c2f38';
    ctx.lineWidth = Math.max(1, 1.2 * cam.zoom);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.25, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// The comet: a bright head with a long fading tail, crossing the system.
export function drawComet(ctx, world, cam, viewW, viewH, t) {
  void t;
  const c = world.comet;
  const x = SCALE.starX + Math.cos(c.angle) * c.radius;
  const y = SCALE.starY + Math.sin(c.angle) * c.radius;
  const p = worldToScreen(cam, x, y, viewW, viewH);
  const tx = p.x - Math.cos(c.angle + Math.PI / 2) * c.tail * cam.zoom;
  const ty = p.y - Math.sin(c.angle + Math.PI / 2) * c.tail * cam.zoom;
  const g = ctx.createLinearGradient(p.x, p.y, tx, ty);
  g.addColorStop(0, 'rgba(190,230,255,0.8)');
  g.addColorStop(1, 'rgba(190,230,255,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = Math.max(2, 5 * cam.zoom);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, Math.max(2, 4 * cam.zoom), 0, Math.PI * 2);
  ctx.fill();
}

// The Kestrel: a dart hull with twin solar wings, a glass cockpit, and a
// thrust flame you can see. The silhouette is the game's signature.
export function drawShip(ctx, ship, cam, viewW, viewH, t) {
  const p = worldToScreen(cam, ship.x, ship.y, viewW, viewH);
  // The hero reads 1.35x over true scale: a survey skiff must stay
  // legible next to planets a hundred times its size.
  const s = cam.zoom * 1.35;
  const blink = ship.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (ship.thrusting) {
    const flame = 26 * s * (0.9 + Math.sin(t * 47) * 0.12);
    const fx = -Math.cos(ship.angle);
    const fy = -Math.sin(ship.angle);
    const fg = ctx.createLinearGradient(0, 0, fx * flame, fy * flame);
    fg.addColorStop(0, PAL2.flameCore);
    fg.addColorStop(0.5, PAL2.flameMid);
    fg.addColorStop(1, 'rgba(255,90,31,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ship.angle + 2.6) * 8 * s, Math.sin(ship.angle + 2.6) * 8 * s);
    ctx.lineTo(fx * flame, fy * flame);
    ctx.lineTo(Math.cos(ship.angle - 2.6) * 8 * s, Math.sin(ship.angle - 2.6) * 8 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Twin solar wings.
  ctx.fillStyle = '#2a4a6b';
  ctx.fillRect(-6 * s, -24 * s, 20 * s, 7 * s);
  ctx.fillRect(-6 * s, 17 * s, 20 * s, 7 * s);
  ctx.fillStyle = '#4d8fb5';
  ctx.fillRect(-4 * s, -23 * s, 16 * s, 2 * s);
  ctx.fillRect(-4 * s, 18 * s, 16 * s, 2 * s);
  // Dart hull.
  ctx.fillStyle = PAL2.shipHull;
  ctx.beginPath();
  ctx.moveTo(20 * s, 0);
  ctx.lineTo(-12 * s, -10 * s);
  ctx.lineTo(-8 * s, 0);
  ctx.lineTo(-12 * s, 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a6a7a';
  ctx.lineWidth = Math.max(1, 1.2 * s);
  ctx.stroke();
  // Trim stripe.
  ctx.strokeStyle = PAL2.shipTrim;
  ctx.lineWidth = Math.max(1, 2 * s);
  ctx.beginPath();
  ctx.moveTo(14 * s, 0);
  ctx.lineTo(-8 * s, 0);
  ctx.stroke();
  // Glass cockpit with a glint.
  ctx.fillStyle = PAL2.shipGlass;
  ctx.beginPath();
  ctx.ellipse(8 * s, 0, 6 * s, 3.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(10 * s, -1 * s, 2.5 * s, 1.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Engine glow halo, drawn unrotated.
  if (ship.thrusting) {
    const gx = p.x - Math.cos(ship.angle) * 14 * s;
    const gy = p.y - Math.sin(ship.angle) * 14 * s;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 22 * s);
    g.addColorStop(0, 'rgba(255,180,80,0.7)');
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 22 * s, gy - 22 * s, 44 * s, 44 * s);
  }
}

// The scan ring: an expanding circle that answers with pings.
export function drawScanRing(ctx, scan, ship, cam, viewW, viewH) {
  if (!scan.active) return;
  const p = worldToScreen(cam, ship.x, ship.y, viewW, viewH);
  const r = scan.radius * cam.zoom;
  ctx.strokeStyle = PAL2.scanRing;
  ctx.globalAlpha = Math.max(0, 1 - scan.radius / scan.max);
  ctx.lineWidth = Math.max(1.5, 2.5 * cam.zoom);
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// The relight channel: a beam from ship to beacon plus a progress ring.
export function drawRelight(ctx, relight, ship, cam, viewW, viewH, t) {
  if (!relight.target) return;
  const a = worldToScreen(cam, ship.x, ship.y, viewW, viewH);
  const b = worldToScreen(cam, relight.target.x, relight.target.y, viewW, viewH);
  const s = cam.zoom;
  if (relight.active) {
    ctx.strokeStyle = 'rgba(255,215,106,0.9)';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 60 * s);
    g.addColorStop(0, 'rgba(255,215,106,0.8)');
    g.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - 60 * s, b.y - 60 * s, 120 * s, 120 * s);
    // Progress ring around the beacon.
    ctx.strokeStyle = PAL2.beamLit;
    ctx.lineWidth = Math.max(3, 5 * s);
    ctx.beginPath();
    ctx.arc(b.x, b.y, 44 * s, -Math.PI / 2, -Math.PI / 2 + relight.progress * Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 44 * s, 0, Math.PI * 2);
    ctx.stroke();
    void t;
  } else {
    // A faint tether hint when the player is in range but not holding E.
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < SC2.relightRange * s * 1.15) {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255,215,106,0.45)';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

// The nav arrow: a screen-edge arrow pointing at the current beacon,
// so the player always knows where the next light is.
export function drawNavArrow(ctx, ship, beacon, cam, viewW, viewH) {
  if (!beacon) return;
  const b = worldToScreen(cam, beacon.x, beacon.y, viewW, viewH);
  const cx = viewW / 2;
  const cy = viewH / 2;
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  const edge = Math.min(viewW, viewH) / 2 - 60;
  if (d < edge) return;
  const ang = Math.atan2(dy, dx);
  const ax = Math.min(Math.max(cx + Math.cos(ang) * edge, 90), viewW - 90);
  const ay = Math.min(Math.max(cy + Math.sin(ang) * edge, 30), viewH - 40);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = PAL2.beamLit;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL2.beamLit;
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  const distU = Math.round(Math.hypot(beacon.x - ship.x, beacon.y - ship.y));
  ctx.fillText(`${beacon.name.toUpperCase()} · ${distU}u`, ax, ay + 26);
  ctx.shadowBlur = 0;
}

// The round minimap, drawn from the same world data as the main view:
// star, planets, beacons, station, ship arrow — north up, truthful.
export function drawMinimap(canvas, world, ship) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(4, 8, 24, 0.9)';
  ctx.fillRect(0, 0, W, H);
  const sx = (W - 16) / 5200;
  const sy = (H - 16) / 3600;
  const s = Math.min(sx, sy);
  const ox = (W - 5200 * s) / 2;
  const oy = (H - 3600 * s) / 2;
  const px = (x) => ox + x * s;
  const py = (y) => oy + y * s;
  // Orbits as faint circles.
  ctx.strokeStyle = 'rgba(159,216,232,0.18)';
  ctx.lineWidth = 1;
  for (const planet of world.planets) {
    ctx.beginPath();
    ctx.arc(px(SCALE.starX), py(SCALE.starY), planet.orbit * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Star.
  ctx.fillStyle = PAL2.starGlow;
  ctx.beginPath();
  ctx.arc(px(SCALE.starX), py(SCALE.starY), 5, 0, Math.PI * 2);
  ctx.fill();
  // Planets.
  for (const planet of world.planets) {
    ctx.fillStyle = planet.mid;
    ctx.beginPath();
    ctx.arc(px(planet.x), py(planet.y), Math.max(2.5, planet.radius * s * 1.6), 0, Math.PI * 2);
    ctx.fill();
  }
  // Beacons: lit gold, known-but-dark amber outline, hidden not drawn.
  for (const beacon of world.beacons) {
    if (beacon.hidden) continue;
    ctx.beginPath();
    ctx.arc(px(beacon.x), py(beacon.y), 3.5, 0, Math.PI * 2);
    if (beacon.lit) {
      ctx.fillStyle = PAL2.beamLit;
      ctx.fill();
    } else {
      ctx.strokeStyle = PAL2.beamLit;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  // Station.
  ctx.fillStyle = '#7de3a8';
  ctx.beginPath();
  ctx.arc(px(world.station.x), py(world.station.y), 3, 0, Math.PI * 2);
  ctx.fill();
  // Ship arrow, rotated to its real heading.
  ctx.save();
  ctx.translate(px(ship.x), py(ship.y));
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // Round border.
  ctx.strokeStyle = PAL2.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2);
  ctx.stroke();
}

