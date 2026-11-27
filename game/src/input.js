// Gobble Run — keyboard and mouse input. Arrows/WASD move and jump, Space jumps
// too, S/Down slides, H or clicking a haystack hides, P pauses, M mutes, R restarts,
// Enter confirms. Clicking the upper half of the field jumps; the lower half slides.
// Actions are edge-triggered (taken once per press); direction is held state.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;
export const ACTION_HIDE = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let jumpQueued = false;
  let slideHeld = false;

  function press(code) {
    if (code === 'Space' || code === 'Enter' || code === 'ArrowUp' || code === 'KeyW') {
      jumpQueued = true;
      if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
    }
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    if (code === 'KeyR') actions |= ACTION_RESTART;
    if (code === 'KeyM') actions |= ACTION_MUTE;
    if (code === 'KeyH') actions |= ACTION_HIDE;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    press(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    const x = (event.clientX - rect.left) / rect.width;
    // A click on the left edge is a hide attempt (the haystack side); anywhere
    // upper jumps, anywhere lower slides.
    if (x < 0.08) { actions |= ACTION_HIDE; return; }
    if (y < 0.55) { jumpQueued = true; actions |= ACTION_CONFIRM; }
    else slideHeld = true;
  });
  canvas.addEventListener('pointerup', () => { slideHeld = false; });

  return {
    /** Held movement for this frame: { jump, slide, hide }. */
    read() {
      const down = keys.has('ArrowDown') || keys.has('KeyS') || slideHeld;
      const jump = jumpQueued;
      jumpQueued = false;
      return { jump, slide: down, hide: false };
    },
    /** One-shot hide request (H key or left-edge click). */
    takeHide() {
      const hide = (actions & ACTION_HIDE) !== 0;
      actions &= ~ACTION_HIDE;
      return hide;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
