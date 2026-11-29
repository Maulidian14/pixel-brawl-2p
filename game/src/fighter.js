// Pixel Brawl — one fighter: physics, facing, and the state machine that
// turns button presses into moves. Hit resolution lives in combat.js; this
// file only decides what the fighter IS doing, never what it does to the
// other fighter.
import { GROUND_Y, GRAVITY, JUMP_VEL, MAX_HP, MAX_METER, SPECIAL_COST } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

export function createFighter(def, x, facing) {
  const f = {
    def, x, y: GROUND_Y, vx: 0, vy: 0,
    facing, hp: MAX_HP, meter: 0,
    state: STATE_IDLE, stateT: 0,
    attackId: null, attackHitDone: false,
    roundsWon: 0, comboHits: 0, comboTimer: 0,
    burnT: 0, burnTick: 0, slowT: 0, flashT: 0,
    onGround: true,
  };

  f.resetForRound = function (startX) {
    f.x = startX; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
    f.hp = MAX_HP; f.state = STATE_IDLE; f.stateT = 0;
    f.attackId = null; f.attackHitDone = false;
    f.comboHits = 0; f.comboTimer = 0;
    f.burnT = 0; f.burnTick = 0; f.slowT = 0; f.flashT = 0;
    f.onGround = true;
    f.facing = startX < 640 ? 1 : -1;
  };

  f.resetMatch = function (startX) {
    f.resetForRound(startX);
    f.meter = 0; f.roundsWon = 0;
  };

  f.isBusy = function () {
    return [STATE_ATTACK, STATE_HIT, STATE_BLOCKSTUN, STATE_KO, STATE_WIN].includes(f.state);
  };
  f.isBlocking = function () { return f.state === STATE_BLOCK; };
  f.isAlive = function () { return f.hp > 0; };

  f.startAttack = function (moveId) {
    f.state = STATE_ATTACK; f.stateT = 0;
    f.attackId = moveId; f.attackHitDone = false;
    f.projectileSpawned = false;
    f.vx = 0;
  };

  f.takeHit = function (damage, push, hitstun, fromX) {
    f.hp = Math.max(0, f.hp - damage);
    f.flashT = 4;
    const dir = f.x >= fromX ? 1 : -1;
    f.vx = push * dir;
    if (f.hp <= 0) {
      f.state = STATE_KO; f.stateT = 0; f.vy = -6; f.onGround = false;
    } else {
      f.state = STATE_HIT; f.stateT = 0;
      f.hitstunFrames = hitstun;
    }
  };

  f.takeBlock = function (chip, push, blockstun, fromX) {
    f.hp = Math.max(0, f.hp - chip);
    f.flashT = 3;
    const dir = f.x >= fromX ? 1 : -1;
    f.vx = push * 0.6 * dir;
    f.state = STATE_BLOCKSTUN; f.stateT = 0;
    f.blockstunFrames = blockstun;
    if (f.hp <= 0) { f.state = STATE_KO; f.stateT = 0; }
  };

  f.addMeter = function (amount) {
    f.meter = Math.min(MAX_METER, Math.max(0, f.meter + amount));
  };

  // One fixed step. `input` is {held, pressed} for this fighter, `foe` the
  // other fighter (only used to face them and to know which way is forward).
  // `canAct` is false during intros, round-end and KO slow-mo.
  f.update = function (input, foe, canAct) {
    f.stateT += 1;
    if (f.flashT > 0) f.flashT -= 1;
    if (f.slowT > 0) f.slowT -= 1;
    if (f.comboTimer > 0) { f.comboTimer -= 1; if (f.comboTimer === 0) f.comboHits = 0; }
    if (f.burnT > 0) {
      f.burnT -= 1; f.burnTick += 1;
      if (f.burnTick >= 30) { f.burnTick = 0; f.hp = Math.max(0, f.hp - 1); if (f.hp <= 0 && f.state !== STATE_KO) { f.state = STATE_KO; f.stateT = 0; } }
    }

    if (f.state === STATE_KO || f.state === STATE_WIN) {
      f.applyPhysics();
      return;
    }

    // Attack runs its course: at the end, back to idle.
    if (f.state === STATE_ATTACK) {
      const mv = f.def.moves[f.attackId];
      const total = mv.startup + mv.active + mv.recovery;
      // A little forward drift on heavy/special sells the lunge.
      if (f.attackId !== 'jab' && f.stateT <= mv.startup) f.x += f.facing * 1.2;
      if (f.stateT >= total) { f.state = STATE_IDLE; f.stateT = 0; f.attackId = null; }
      f.applyPhysics();
      return;
    }
    if (f.state === STATE_HIT) {
      if (f.stateT >= (f.hitstunFrames || 12)) { f.state = STATE_IDLE; f.stateT = 0; }
      f.applyPhysics();
      return;
    }
    if (f.state === STATE_BLOCKSTUN) {
      if (f.stateT >= (f.blockstunFrames || 10)) { f.state = STATE_IDLE; f.stateT = 0; }
      f.applyPhysics();
      return;
    }

    // Free states: idle / walk / jump / block. Face the foe when grounded.
    if (f.onGround && foe) f.facing = foe.x >= f.x ? 1 : -1;

    if (!canAct) { f.applyPhysics(); return; }

    const speed = f.def.speed * (f.slowT > 0 ? 0.55 : 1);
    if (input.held.block && f.onGround) {
      f.state = STATE_BLOCK; f.stateT = 0; f.vx = 0;
    } else if (input.pressed.jump && f.onGround) {
      f.vy = JUMP_VEL; f.onGround = false; f.state = STATE_JUMP; f.stateT = 0;
    } else if (input.pressed.special && f.meter >= SPECIAL_COST && f.onGround) {
      f.meter -= SPECIAL_COST;
      f.startAttack('special');
    } else if (input.pressed.heavy) {
      f.startAttack('heavy');
    } else if (input.pressed.jab) {
      f.startAttack('jab');
    } else if (f.onGround) {
      let dir = 0;
      if (input.held.left) dir -= 1;
      if (input.held.right) dir += 1;
      if (dir !== 0) {
        if (f.state !== STATE_WALK) { f.state = STATE_WALK; f.stateT = 0; }
        f.vx = dir * speed;
      } else {
        if (f.state !== STATE_IDLE) { f.state = STATE_IDLE; f.stateT = 0; }
        f.vx = 0;
      }
    } else {
      // Air control: a little steering while jumping.
      let dir = 0;
      if (input.held.left) dir -= 1;
      if (input.held.right) dir += 1;
      f.vx = dir * speed * 0.7;
    }
    f.applyPhysics();
  };

  f.applyPhysics = function () {
    if (!f.onGround) {
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === STATE_JUMP) { f.state = STATE_IDLE; f.stateT = 0; } }
    }
    f.x += f.vx;
    // Friction on the ground when not walking.
    if (f.onGround && f.state !== STATE_WALK) f.vx *= 0.7;
    if (Math.abs(f.vx) < 0.1) f.vx = 0;
    // Stay in the arena; fighters never leave the screen.
    const half = f.def.body.w / 2;
    f.x = Math.max(40 + half, Math.min(1240 - half, f.x));
  };

  return f;
}
