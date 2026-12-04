// BEACONLIGHT — input.js
// Keyboard + mouse, feeding one input state the ship and the scan both
// read. Desktop keys and the HUD buttons write the same state, so one
// movement system serves both.

export function makeInput() {
  return {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    relight: false,
    scanPressed: false,
    navX: null,
    navY: null,
  };
}

export function bindInput(input, canvas, onScan, onRelightKey) {
  const keys = {};
  const down = (e) => {
    keys[e.code] = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.thrust = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = true;
    if (e.code === 'KeyE') {
      input.relight = true;
      if (onRelightKey) onRelightKey(true);
    }
    if (e.code === 'Space') {
      if (!e.repeat) onScan();
      e.preventDefault();
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  };
  const up = (e) => {
    keys[e.code] = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.thrust = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
    if (e.code === 'KeyE') {
      input.relight = false;
      if (onRelightKey) onRelightKey(false);
    }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);

  // Mouse: click sets a nav marker the ship's nose can steer toward
  // (hold right mouse to steer), left click on a beacon starts a relight
  // channel when close. The canvas never steals the HUD buttons.
  const onMouseDown = (e) => {
    if (e.button === 2) {
      const rect = canvas.getBoundingClientRect();
      input.navX = e.clientX - rect.left;
      input.navY = e.clientY - rect.top;
    }
  };
  const onMouseUp = (e) => {
    if (e.button === 2) {
      input.navX = null;
      input.navY = null;
    }
  };
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  };
}

// Touch-and-hold buttons on the HUD write the same input state.
export function bindHoldButton(el, set) {
  const on = (e) => { e.preventDefault(); set(true); };
  const off = (e) => { e.preventDefault(); set(false); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
}
