// Keyboard and mouse, folded into one small state the world reads each step: where the pointer
// is (in game coordinates), whether the cast/reel button is held, the lean keys, and a queue of
// one-shot actions (confirm, log, shop, spots, pause, help, mute) drained once a frame.

export const ACTION = {
  CONFIRM: 'confirm', RELEASE: 'release', LOG: 'log', SHOP: 'shop', PAUSE: 'pause',
  HELP: 'help', MUTE: 'mute', RESTART: 'restart', SPOT: 'spot', BUY: 'buy', SELECT: 'select',
};

const KEY_ACTIONS = {
  Enter: ACTION.CONFIRM, KeyR: ACTION.RELEASE, KeyL: ACTION.LOG, KeyB: ACTION.SHOP,
  KeyP: ACTION.PAUSE, Escape: ACTION.PAUSE, KeyH: ACTION.HELP, KeyM: ACTION.MUTE,
};

export function createInput(canvas, view) {
  const state = {
    pointer: { x: 820, y: 470, down: false, seen: false },
    hold: false,          // mouse button or Space: charge the cast, reel the fish
    lean: 0,              // -1 left, +1 right, from A/D or the arrow keys
    aimStep: 0,           // arrow-key aim nudges while waiting to cast
    actions: [],          // [{type, index}] one-shots for this frame
    anyInput: false,      // first gesture unlocks audio
  };
  const held = new Set();

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * view.width,
      y: ((event.clientY - rect.top) / rect.height) * view.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    state.pointer.x = p.x; state.pointer.y = p.y; state.pointer.seen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    state.pointer.x = p.x; state.pointer.y = p.y; state.pointer.seen = true;
    state.pointer.down = true;
    state.hold = true;
    state.anyInput = true;
    state.actions.push({ type: 'press', x: p.x, y: p.y });
    canvas.setPointerCapture?.(event.pointerId);
  });
  const releasePointer = () => { state.pointer.down = false; if (!held.has('Space')) state.hold = false; };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) { if (event.code === 'Space') event.preventDefault(); return; }
    state.anyInput = true;
    held.add(event.code);
    if (event.code === 'Space') { state.hold = true; state.actions.push({ type: 'press', x: state.pointer.x, y: state.pointer.y }); event.preventDefault(); }
    if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 5) state.actions.push({ type: ACTION.SPOT, index: n - 1 });
    }
    if (event.code === 'ArrowUp' || event.code === 'KeyW') state.actions.push({ type: ACTION.SELECT, index: -1 });
    if (event.code === 'ArrowDown' || event.code === 'KeyS') state.actions.push({ type: ACTION.SELECT, index: 1 });
    const action = KEY_ACTIONS[event.code];
    if (action) state.actions.push({ type: action });
    refreshLean();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space' && !state.pointer.down) state.hold = false;
    refreshLean();
  });

  function refreshLean() {
    const left = held.has('KeyA') || held.has('ArrowLeft');
    const right = held.has('KeyD') || held.has('ArrowRight');
    state.lean = (right ? 1 : 0) - (left ? 1 : 0);
    state.aimStep = state.lean;
  }

  return {
    state,
    /** Take this frame's one-shot actions, leaving the queue empty. */
    drain() {
      const out = state.actions;
      state.actions = [];
      return out;
    },
  };
}
