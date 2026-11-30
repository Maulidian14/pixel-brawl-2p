// Pixel Brawl — Ember vs Frost: boot and the one loop. Input is read every
// frame, the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. The game moves between screens: title, intro, fight,
// roundEnd, matchEnd (plus paused). A ?shot=title|fight|special|match query
// stages that scene frozen for a screenshot instead of running the loop,
// and ?demo=1 starts a CPU-vs-human match at once.
// ?shot=… stages a scene frozen for screenshots; ?demo=1 starts at once.
import { FIGHTERS, GROUND_Y, ROUNDS_TO_WIN, ROUND_TIME_FRAMES, VIEW_H, VIEW_W } from './config.js';
import { createFighter } from './fighter.js';
import { createCombat } from './combat.js';
import { createEffects } from './particles.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createCpu } from './cpu.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfxBell, sfxBlock, sfxHit, sfxJump, sfxKO, sfxRoundWin, sfxSelect, sfxSpecial, sfxSwing, toggleMute } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const effects = createEffects();
const combat = createCombat();
const renderer = createRenderer(canvas);
const cpu = createCpu();
const cpuInput = { held: {}, pressed: {} };
for (const a of ['left', 'right', 'jump', 'block', 'jab', 'heavy', 'special']) {
  cpuInput.held[a] = false;
  cpuInput.pressed[a] = false;
}

const f1 = createFighter(FIGHTERS.ember, 210, 1);
const f2 = createFighter(FIGHTERS.frost, 1070, -1);

const g = {
  screen: 'title',
  f1, f2, combat, effects, input,
  projectiles: combat.projectiles,
  timerFrames: ROUND_TIME_FRAMES,
  round: 1,
  banner: null,
  winner: null, loser: null,
  cpuOn: demo || params.get('cpu') === '1',
  pausedFrom: null,
};
let screenT = 0; // frames spent on the current screen
let prevState = { f1: 'idle', f2: 'idle' };

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startMatch() {
  f1.resetMatch(420);
  f2.resetMatch(860);
  combat.reset();
  effects.clear();
  cpu.reset();
  g.round = 1;
  g.timerFrames = ROUND_TIME_FRAMES;
  g.winner = null; g.loser = null;
  g.screen = 'intro';
  screenT = 0;
  g.banner = { text: 'ROUND 1', sub: 'EMBER  vs  FROST', colour: '#ffd166', t: 0, total: 80 };
  setStatus('Round 1. Ember versus Frost. Fight!');
}

function startRound() {
  f1.resetForRound(420);
  f2.resetForRound(860);
  combat.reset();
  effects.clear();
  g.timerFrames = ROUND_TIME_FRAMES;
  g.screen = 'intro';
  screenT = 0;
  g.banner = { text: 'ROUND ' + g.round, sub: '', colour: '#ffd166', t: 0, total: 80 };
}

function endRoundByKO(winner, loser) {
  winner.roundsWon += 1;
  winner.state = 'win'; winner.stateT = 0;
  loser.state = 'ko'; loser.stateT = 0;
  g.winner = winner; g.loser = loser;
  g.screen = 'roundEnd';
  screenT = 0;
  g.banner = { text: 'K.O.!', sub: winner.def.name + ' WINS THE ROUND', colour: '#ffd166', t: 0, total: 150 };
  sfxKO();
  setStatus('Knockout. ' + winner.def.name + ' wins the round.');
}

function endRoundByTime() {
  const draw = f1.hp === f2.hp;
  const winner = draw ? null : (f1.hp > f2.hp ? f1 : f2);
  const loser = draw ? null : (winner === f1 ? f2 : f1);
  if (winner) {
    winner.roundsWon += 1;
    winner.state = 'win'; winner.stateT = 0;
    loser.state = 'idle'; loser.stateT = 0;
    sfxRoundWin();
  }
  g.winner = winner; g.loser = loser;
  g.screen = 'roundEnd';
  screenT = 0;
  g.banner = draw
    ? { text: 'DRAW', sub: 'THE ROUND IS REPLAYED', colour: '#ffffff', t: 0, total: 150 }
    : { text: 'TIME UP!', sub: winner.def.name + ' WINS THE ROUND', colour: '#ffd166', t: 0, total: 150 };
  setStatus(draw ? 'Draw. The round is replayed.' : 'Time up. ' + winner.def.name + ' wins the round.');
}

function endMatch() {
  g.screen = 'matchEnd';
  screenT = 0;
  sfxRoundWin();
  setStatus(g.winner.def.name + ' wins the match. Press R for a rematch.');
}

function canAct() {
  return g.screen === 'fight';
}

// One fixed step of the world (called only outside hitstop).
function stepWorld() {
  const in2 = g.cpuOn ? cpuInput : input.p2;
  if (g.cpuOn) cpu.drive(cpuInput, f2, f1, canAct());
  const prevF1Air = !f1.onGround;
  const prevF2Air = !f2.onGround;
  f1.update(input.p1, f2, canAct());
  f2.update(in2, f1, canAct());
  // Landing dust and swing/jump sounds from state changes. (Hit and block
  // sounds come from combat.resolve, which knows what actually landed.)
  for (const [f, prev, wasAir] of [[f1, prevState.f1, prevF1Air], [f2, prevState.f2, prevF2Air]]) {
    if (wasAir && f.onGround) effects.puff(f.x, GROUND_Y, 5);
    if (f.state === 'attack' && prev !== 'attack') sfxSwing();
    if (!f.onGround && !wasAir) sfxJump();
  }
  prevState.f1 = f1.state;
  prevState.f2 = f2.state;
  combat.resolve(f1, f2, {
    spark: (x, y, kind, s) => effects.spark(x, y, kind, s),
    damageNumber: (x, y, t, c) => effects.damageNumber(x, y, t, c),
    shake: (m) => effects.shake(m),
    sound: (name) => {
      if (name === 'hit') sfxHit(1);
      else if (name === 'block') sfxBlock();
      else if (name === 'special') sfxSpecial();
    },
  });
  if (g.screen === 'fight') {
    g.timerFrames -= 1;
    if (f1.hp <= 0 || f2.hp <= 0) {
      const winner = f1.hp > 0 ? f1 : f2.hp > 0 ? f2 : null;
      if (winner) endRoundByKO(winner, winner === f1 ? f2 : f1);
      else { // Double KO: replay the round, nobody scores.
        g.winner = null; g.loser = null;
        g.screen = 'roundEnd'; screenT = 0;
        g.banner = { text: 'DOUBLE K.O.!', sub: 'THE ROUND IS REPLAYED', colour: '#ffffff', t: 0, total: 150 };
        sfxKO();
      }
    } else if (g.timerFrames <= 0) {
      endRoundByTime();
    }
  }
}

function step() {
  screenT += 1;
  if (g.banner) g.banner.t += 1;
  // Global keys, available on every screen.
  if (input.isKeyHeld('KeyM') && !step._mHeld) { ensureAudio(); toggleMute(); }
  step._mHeld = input.isKeyHeld('KeyM');

  if (g.screen === 'title') {
    // CPU toggle first: C must not also count as "any key to start".
    if (input.isKeyHeld('KeyC') && !step._cHeld) {
      g.cpuOn = !g.cpuOn;
      setStatus(g.cpuOn ? 'CPU plays player 2.' : 'Two human players.');
    }
    step._cHeld = input.isKeyHeld('KeyC');
    if (input.isKeyHeld('Enter') || input.isKeyHeld('Space') || input.consumeClickIn(renderer.startRect) || input.consumeAnyKey()) {
      ensureAudio(); sfxSelect(); startMatch();
    }
  } else if (g.screen === 'intro') {
    if (screenT === 40) { g.banner = { text: 'FIGHT!', sub: '', colour: '#ff5a3c', t: 0, total: 45 }; sfxBell(); }
    if (screenT >= 80) { g.screen = 'fight'; screenT = 0; g.banner = null; }
  } else if (g.screen === 'fight') {
    if (input.isKeyHeld('KeyP') && !step._pHeld) { g.pausedFrom = 'fight'; g.screen = 'paused'; screenT = 0; }
    step._pHeld = input.isKeyHeld('KeyP');
    if (combat.hitstop > 0) {
      combat.consumeHitstop();
    } else {
      stepWorld();
    }
  } else if (g.screen === 'paused') {
    if (input.isKeyHeld('KeyP') && !step._pHeld) { g.screen = g.pausedFrom || 'fight'; screenT = 0; }
    step._pHeld = input.isKeyHeld('KeyP');
  } else if (g.screen === 'roundEnd') {
    // Let the KO settle, then the next round — or the match result.
    if (combat.hitstop > 0) { combat.consumeHitstop(); }
    else {
      f1.update(input.p1, f2, false);
      f2.update(g.cpuOn ? cpuInput : input.p2, f1, false);
    }
    if (screenT >= 150) {
      const champ = f1.roundsWon >= ROUNDS_TO_WIN ? f1 : f2.roundsWon >= ROUNDS_TO_WIN ? f2 : null;
      if (champ) {
        g.winner = champ; g.loser = champ === f1 ? f2 : f1;
        endMatch();
      } else if (g.banner && (g.banner.text === 'DRAW' || g.banner.text === 'DOUBLE K.O.!')) {
        startRound(); // no score: the same round number replays
      } else {
        g.round += 1;
        startRound();
      }
    }
  } else if (g.screen === 'matchEnd') {
    if (input.isKeyHeld('KeyR') || input.isKeyHeld('Enter') || input.consumeClickIn(renderer.rematchRect)) {
      ensureAudio(); sfxSelect(); startMatch();
    }
  }

  effects.update();
  renderer.draw(g);
  // Attack presses clear each frame; the CPU's too.
  input.endFrame();
  for (const a of Object.keys(cpuInput.pressed)) cpuInput.pressed[a] = false;
}

// Screenshot staging: freeze the scene, paint twice, signal readiness.
if (shot) {
  stageShot(shot, g);
  let painted = 0;
  (function paint() {
    renderer.draw(g);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  if (demo) startMatch();
  let last = 0;
  let acc = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    let dt = ts - last;
    last = ts;
    if (dt > 250) dt = 250; // a hidden tab drops time, never replays it
    acc += dt;
    while (acc >= 1000 / 60) { step(); acc -= 1000 / 60; }
  }
  requestAnimationFrame(loop);
}

// Handle for headless playtests: read-only state, never a cheat.
window.__game = {
  get screen() { return g.screen; },
  get round() { return g.round; },
  get timerFrames() { return g.timerFrames; },
  get cpuOn() { return g.cpuOn; },
  f1, f2,
  get projectiles() { return combat.projectiles.length; },
  get hitstop() { return combat.hitstop; },
};
