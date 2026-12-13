// Keyboard and pointer input. Held keys and buttons give a reel hold; one-shot presses
// (cast, hook, confirm, pause, spot pick) are queued as flags and taken once by the loop, so
// a press between two frames is never lost and never counted twice. The pointer's position
// over the canvas is kept in playfield coordinates for the cast aim.

export const ACTION_CAST = 1;
export const ACTION_HOOK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

const SPOT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
// Space does triple duty by phase: cast, hook, and (held) reel.
const REEL_KEYS = new Set(['Space']);

export function createInput(target) {
  let actions = 0;
  let spot = -1;
  let reelHeld = false;
  let pointer = { x: 640, y: 300 };

  function fieldPoint(event) {
    const rect = target.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  window.addEventListener('keydown', (event) => {
    if (SPOT_KEYS.has(event.code)) {
      if (!event.repeat) spot = Number(event.code.slice(-1)) - 1;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (REEL_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CAST | ACTION_HOOK | ACTION_CONFIRM;
      reelHeld = true;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (REEL_KEYS.has(event.code)) reelHeld = false;
  });
  window.addEventListener('blur', () => {
    reelHeld = false;
  });
  target.addEventListener('pointermove', (event) => {
    pointer = fieldPoint(event);
  });
  target.addEventListener('pointerdown', (event) => {
    pointer = fieldPoint(event);
    actions |= ACTION_CAST | ACTION_HOOK | ACTION_CONFIRM;
    reelHeld = true;
  });
  target.addEventListener('pointerup', () => {
    reelHeld = false;
  });
  target.addEventListener('pointerleave', () => {
    reelHeld = false;
  });

  return {
    /** Held: Space or the mouse button, for reeling in. */
    reel() {
      return reelHeld;
    },
    /** The pointer's playfield position, for the cast aim. */
    pointer() {
      return pointer;
    },
    /** One-shot presses since the last call, plus any spot pick, then cleared. */
    take() {
      const taken = { actions, spot };
      actions = 0;
      spot = -1;
      return taken;
    },
  };
}
