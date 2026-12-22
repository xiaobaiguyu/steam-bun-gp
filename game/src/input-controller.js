// input-controller.js — keyboard and mouse, both first-class: WASD/arrows
// drive, Shift or Space drifts, E fires the item; the mouse steers by
// leaning to a side and a click uses the item (or starts the race).

export function createInputController(canvas, hooks) {
  const input = {
    up: false, down: false, left: false, right: false,
    drift: false, mouseSteer: 0, mouseActive: false,
  };
  const keys = new Set();

  function refreshKeys() {
    input.up = keys.has('KeyW') || keys.has('ArrowUp');
    input.down = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space');
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    refreshKeys();
    if (event.code === 'KeyE' || event.code === 'KeyF') hooks.onUseItem();
    if (event.code === 'Enter') hooks.onStart();
    if (event.code === 'KeyR') hooks.onRestart();
    if (event.code === 'KeyM') hooks.onToggleMute();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refreshKeys();
  });
  window.addEventListener('blur', () => { keys.clear(); refreshKeys(); input.mouseSteer = 0; });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width; // 0..1
    input.mouseActive = true;
    // Dead zone in the middle; lean harder toward the edges.
    const lean = (relX - 0.5) * 2;
    input.mouseSteer = Math.abs(lean) < 0.14 ? 0 : Math.max(-1, Math.min(1, lean * 1.25));
  });
  canvas.addEventListener('mouseleave', () => { input.mouseSteer = 0; input.mouseActive = false; });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    hooks.onPointer();
  });
  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    hooks.onPointer();
  }, { passive: false });

  return input;
}
