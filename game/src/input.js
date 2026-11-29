// Pixel Brawl — input: keyboard for both players plus on-screen buttons the
// mouse (or a finger) can hold, so the game is playable with keyboard AND
// mouse. Attack keys are edge-triggered: a press fires once, a hold does not
// auto-repeat, which is what makes inputs feel deliberate (criterion 3).
// Logical canvas size is 1280x720; pointer positions are scaled into it.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash',
};
const ACTIONS = ['left', 'right', 'jump', 'block', 'jab', 'heavy', 'special'];

function blankPlayerInput() {
  const held = {};
  const pressed = {};
  for (const a of ACTIONS) { held[a] = false; pressed[a] = false; }
  return { held, pressed };
}

export function createInput(canvas) {
  const p1 = blankPlayerInput();
  const p2 = blankPlayerInput();
  const players = [p1, p2];
  const keyMaps = [P1_KEYS, P2_KEYS];
  const heldKeys = new Set();
  const clicks = []; // logical points, consumed by the game each frame
  let pointerDown = false;
  let pointerPos = { x: -1, y: -1 };
  let anyKey = false;

  // Buttons the mouse can press. Layout lives here so input and render agree;
  // each row: [playerIndex, action, x, y, w, h, label]. The strip sits below
  // the arena floor (y 648..706) so it never covers the fighters.
  const BUTTONS = [];
  const labels = { left: '◀', right: '▶', jump: 'JUMP', block: 'BLOCK', jab: 'JAB', heavy: 'HEAVY', special: 'SPECIAL' };
  const bw = 74, bh = 54, gap = 8;
  let x = 16;
  for (const a of ['left', 'right', 'jump', 'block', 'jab', 'heavy', 'special']) {
    BUTTONS.push({ player: 0, action: a, x, y: 650, w: a === 'special' ? 96 : bw, h: bh, label: labels[a] });
    x += (a === 'special' ? 96 : bw) + gap;
  }
  x = 1280 - 16;
  for (const a of ['special', 'heavy', 'jab', 'block', 'jump', 'right', 'left']) {
    const w = a === 'special' ? 96 : bw;
    x -= w;
    BUTTONS.push({ player: 1, action: a, x, y: 650, w, h: bh, label: labels[a] });
    x -= gap;
  }

  function buttonAt(px, py) {
    for (const b of BUTTONS) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
    }
    return null;
  }
  function pressButton(b) {
    const pl = players[b.player];
    if (!pl.held[b.action]) pl.pressed[b.action] = true;
    pl.held[b.action] = true;
  }
  // Release only button-held actions (keyboard-held ones stay held).
  function releaseButtonActions() {
    for (let i = 0; i < 2; i++) {
      for (const b of BUTTONS.filter((bb) => bb.player === i)) {
        if (!heldKeys.has(keyMaps[i][b.action])) players[i].held[b.action] = false;
      }
    }
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  }

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    // C / M / P are toggles, not "any key to start" on the title screen.
    if (!['KeyC', 'KeyM', 'KeyP'].includes(e.code)) anyKey = true;
    heldKeys.add(e.code);
    for (let i = 0; i < 2; i++) {
      for (const a of ACTIONS) {
        if (keyMaps[i][a] === e.code) {
          if (!players[i].held[a]) players[i].pressed[a] = true;
          players[i].held[a] = true;
        }
      }
    }
  }
  function onKeyUp(e) {
    heldKeys.delete(e.code);
    for (let i = 0; i < 2; i++) {
      for (const a of ACTIONS) {
        if (keyMaps[i][a] === e.code) players[i].held[a] = false;
      }
    }
  }
  function onPointerDown(e) {
    const p = toLogical(e);
    pointerDown = true;
    pointerPos = p;
    const b = buttonAt(p.x, p.y);
    if (b) { pressButton(b); return; }
    clicks.push(p);
  }
  function onPointerMove(e) {
    pointerPos = toLogical(e);
    if (!pointerDown) return;
    releaseButtonActions();
    const b = buttonAt(pointerPos.x, pointerPos.y);
    if (b) pressButton(b);
  }
  function onPointerUp() {
    pointerDown = false;
    releaseButtonActions();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    p1, p2,
    buttons: BUTTONS,
    pointer: { get down() { return pointerDown; }, get x() { return pointerPos.x; }, get y() { return pointerPos.y; } },
    isKeyHeld(code) { return heldKeys.has(code); },
    consumeAnyKey() { const v = anyKey; anyKey = false; return v; },
    // Did a click land inside rect {x,y,w,h} this frame? Consumes it.
    consumeClickIn(rect) {
      for (let i = 0; i < clicks.length; i++) {
        const c = clicks[i];
        if (c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h) {
          clicks.splice(i, 1);
          return true;
        }
      }
      return false;
    },
    // Call once per frame after the game has read the inputs: attack presses
    // clear so a single press never fires twice.
    endFrame() {
      for (const pl of players) for (const a of ACTIONS) pl.pressed[a] = false;
      clicks.length = 0;
    },
  };
}
