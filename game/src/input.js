// Keyboard and pointer input. Letters and one-shot presses are queued and taken once by
// the loop, so a press between two frames is never lost and never counted twice.
// Pointer positions are queued raw; the caller asks the renderer what was hit.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_SHUFFLE = 8;
export const ACTION_BACKSPACE = 16;

const PAUSE = new Set(['KeyP', 'Escape']);
const CONFIRM = new Set(['Space', 'Enter']);

export function createInput(target) {
  let actions = 0;
  const letters = [];
  const pointers = [];

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_SUBMIT;
    } else if (event.code === 'Backspace') {
      if (!event.repeat) actions |= ACTION_BACKSPACE;
    } else if (event.code === 'KeyS') {
      if (!event.repeat) actions |= ACTION_SHUFFLE;
    } else if (/^Key[A-Z]$/.test(event.code)) {
      if (!event.repeat) letters.push(event.code.slice(3));
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held is tracked here.
  target.addEventListener('pointerdown', (event) => {
    pointers.push({ x: event.clientX, y: event.clientY });
  });

  return {
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Letters typed since the last call, in order. */
    takeLetters() {
      return letters.splice(0, letters.length);
    },
    /** Pointer presses since the last call, in client pixels. */
    takePointers() {
      return pointers.splice(0, pointers.length);
    },
  };
}
