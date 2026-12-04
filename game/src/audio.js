// BEACONLIGHT — audio.js
// All sound is synthesised in WebAudio: no audio files to ship, no
// network. The context is created on the first user gesture, so the
// autoplay policy never blocks the game. Shot mode never starts it.

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    thrustNodes: null,
    muted: false,
  };
}

function ensure(audio) {
  if (audio.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio(audio) {
  if (ensure(audio) && audio.ctx.state === 'suspended') {
    audio.ctx.resume();
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

function blip(audio, freq, dur, type, gain, when) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime + (when || 0);
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.18, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playScanPing(audio) {
  blip(audio, 1180, 0.5, 'sine', 0.16);
  blip(audio, 1760, 0.4, 'sine', 0.08, 0.08);
}

export function playPing(audio) {
  blip(audio, 880, 0.25, 'sine', 0.12);
}

export function playRelight(audio) {
  // The discovery sting: three notes climbing, then a warm fifth.
  blip(audio, 523, 0.5, 'triangle', 0.2);
  blip(audio, 659, 0.5, 'triangle', 0.2, 0.12);
  blip(audio, 784, 0.7, 'triangle', 0.22, 0.24);
  blip(audio, 1046, 0.9, 'sine', 0.14, 0.36);
}

export function playWin(audio) {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((f, i) => blip(audio, f, 0.9, 'triangle', 0.18, i * 0.14));
}

export function playHit(audio) {
  if (!audio.ctx || audio.muted) return;
  const t0 = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(120, t0);
  osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.18);
  g.gain.setValueAtTime(0.3, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + 0.25);
}

export function playChannel(audio) {
  blip(audio, 1568, 0.12, 'sine', 0.04);
}

// Thrust hum: two detuned saws through a lowpass, pitch tracking speed.
// One voice, started once, retuned every frame — never re-created.
export function setThrust(audio, on, speedRatio) {
  if (!audio.ctx || audio.muted) {
    if (audio.thrustNodes) stopThrust(audio);
    return;
  }
  if (on && !audio.thrustNodes) {
    const osc1 = audio.ctx.createOscillator();
    const osc2 = audio.ctx.createOscillator();
    const filter = audio.ctx.createBiquadFilter();
    const g = audio.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.value = 70;
    osc2.frequency.value = 71.5;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    g.gain.value = 0.05;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(audio.master);
    osc1.start();
    osc2.start();
    audio.thrustNodes = { osc1, osc2, filter, g };
  }
  if (!on && audio.thrustNodes) {
    stopThrust(audio);
    return;
  }
  if (audio.thrustNodes) {
    const f = 70 + speedRatio * 90;
    audio.thrustNodes.osc1.frequency.setTargetAtTime(f, audio.ctx.currentTime, 0.08);
    audio.thrustNodes.osc2.frequency.setTargetAtTime(f * 1.02, audio.ctx.currentTime, 0.08);
    audio.thrustNodes.filter.frequency.setTargetAtTime(380 + speedRatio * 500, audio.ctx.currentTime, 0.08);
  }
}

function stopThrust(audio) {
  const n = audio.thrustNodes;
  if (!n) return;
  try {
    n.g.gain.setTargetAtTime(0.0001, audio.ctx.currentTime, 0.05);
    n.osc1.stop(audio.ctx.currentTime + 0.2);
    n.osc2.stop(audio.ctx.currentTime + 0.2);
  } catch {
    // Already stopped: nothing to release.
  }
  audio.thrustNodes = null;
}
