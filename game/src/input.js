// Keyboard and mouse: WASD/arrows to move, Shift to hurry, F to mount or
// dismount the ox-cart, E to use a landmark service, L for the valley log.
// Clicking the world sets a walk/drive target the character steers toward.

export function createInput(canvas, toWorld) {
  const keys = new Set();
  const input = {
    keys,
    clickTarget: null,
    onInteract: null,
    onMount: null,
    onToggleLog: null,
    vector(player) {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x === 0 && y === 0 && input.clickTarget) {
        const dx = input.clickTarget.x - player.x;
        const dy = input.clickTarget.y - player.y;
        if (Math.hypot(dx, dy) < 26) input.clickTarget = null;
        else { x = dx; y = dy; }
      } else if (x !== 0 || y !== 0) {
        input.clickTarget = null;
      }
      return { x, y, hurry: keys.has('shift') };
    },
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (k === 'e' && input.onInteract) input.onInteract();
    if ((k === 'f' || k === ' ') && input.onMount) input.onMount();
    if (k === 'l' && input.onToggleLog) input.onToggleLog();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    input.clickTarget = toWorld(e.clientX, e.clientY);
  });
  return input;
}
