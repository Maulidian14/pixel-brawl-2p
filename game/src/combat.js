// Pixel Brawl — combat: who hits whom, and what a hit does. Runs after both
// fighters have moved each frame. A strike only lands during its active
// frames, only once per swing, and only inside its range — so a jab and a
// heavy really are different moves (criterion 2), and a block that is up in
// time really does read (criterion 3).
import { COMBO_WINDOW_FRAMES, GROUND_Y, PROJECTILE_DRAW_LIFT, RENDER_SCALE } from './config.js';

export function createCombat() {
  const projectiles = [];
  let hitstop = 0;

  function hurtBox(f) {
    const half = f.def.body.w / 2;
    return { x0: f.x - half, x1: f.x + half, y0: f.y - f.def.body.h, y1: f.y };
  }
  function attackBox(a) {
    const mv = a.def.moves[a.attackId];
    const origin = a.x + a.facing * (a.def.body.w / 2);
    const x0 = Math.min(origin, origin + a.facing * mv.range);
    const x1 = Math.max(origin, origin + a.facing * mv.range);
    return { x0, x1, y0: a.y - a.def.body.h - 6, y1: a.y - 8 };
  }
  function boxesOverlap(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }

  function applyStrike(attacker, defender, move, fx, kind) {
    const facingAttacker = (attacker.x - defender.x) >= 0 ? 1 : -1;
    const blocked = defender.isBlocking() && defender.facing === facingAttacker;
    // Spark / damage-number positions only: they track the DRAWN (scaled)
    // body so the burst sits on the visible chest and the number floats
    // above the visible head. Hitboxes (hurtBox/attackBox) are untouched.
    const cx = defender.x - defender.facing * (defender.def.body.w * RENDER_SCALE / 2);
    const cy = defender.y - defender.def.body.h * RENDER_SCALE * 0.62;
    if (blocked) {
      defender.takeBlock(move.chip, move.push, move.blockstun, attacker.x);
      defender.addMeter(3);
      fx.spark(cx, cy, 'block', 1);
      fx.sound('block');
      fx.shake(2);
      fx.damageNumber(defender.x, defender.y - defender.def.body.h * RENDER_SCALE - 14, 'BLOCK', '#9fe8ff');
      return true;
    }
    defender.takeHit(move.damage, move.push, move.hitstun, attacker.x);
    attacker.comboHits += 1;
    attacker.comboTimer = COMBO_WINDOW_FRAMES;
    attacker.addMeter(move.meterGain);
    defender.addMeter(4);
    hitstop = Math.max(hitstop, move.hitstop);
    fx.spark(cx, cy, kind, move.damage >= 11 ? 2 : move.damage >= 10 ? 1 : 0);
    fx.damageNumber(defender.x, defender.y - defender.def.body.h * RENDER_SCALE - 14, String(move.damage), '#ffe066');
    // The "X HITS!" callout is drawn once by the HUD (render.js); spawning
    // it here too printed it twice in live play.
    fx.sound('hit');
    fx.shake(move.damage >= 11 ? 7 : 3);
    if (kind === 'fireball') { defender.burnT = 90; defender.burnTick = 0; fx.spark(cx, cy, 'burn', 1); }
    if (kind === 'shard') { defender.slowT = move.slowFrames || 60; }
    return true;
  }

  // Keep the two bodies from standing inside each other when they walk close.
  function separate(a, b) {
    const minDist = (a.def.body.w + b.def.body.w) / 2 - 6;
    const dx = b.x - a.x;
    if (Math.abs(dx) >= minDist || Math.abs(a.y - b.y) > 40) return;
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x -= push * dir;
    b.x += push * dir;
  }

  return {
    projectiles,
    get hitstop() { return hitstop; },
    consumeHitstop() { if (hitstop > 0) hitstop -= 1; return hitstop > 0; },

    // Called once per frame after both fighters update. `fx` is the effects
    // handle main.js wires up (sparks, numbers, shake, sound).
    resolve(f1, f2, fx) {
      separate(f1, f2);
      for (const [attacker, defender] of [[f1, f2], [f2, f1]]) {
        if (attacker.state !== 'attack' || !attacker.attackId || attacker.attackHitDone) continue;
        const mv = attacker.def.moves[attacker.attackId];
        const inActive = attacker.stateT >= mv.startup && attacker.stateT < mv.startup + mv.active;
        if (attacker.attackId === 'special') {
          // The special fires its projectile once, at the end of startup.
          if (attacker.stateT === mv.startup && !attacker.projectileSpawned) {
            attacker.projectileSpawned = true;
            projectiles.push({
              x: attacker.x + attacker.facing * (attacker.def.body.w / 2 + 14),
              y: GROUND_Y - 96,
              vx: attacker.facing * mv.speed,
              owner: attacker,
              kind: mv.kind,
              damage: mv.damage,
              t: 0,
            });
            fx.sound('special');
          }
          continue; // a special never hits with the fist itself
        }
        if (!inActive) continue;
        if (boxesOverlap(attackBox(attacker), hurtBox(defender))) {
          attacker.attackHitDone = true;
          applyStrike(attacker, defender, mv, fx, 'strike');
        }
      }
      // Projectiles fly and can be blocked or hit.
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.t += 1;
        p.x += p.vx;
        if (p.x < -40 || p.x > 1320 || p.t > 240) { projectiles.splice(i, 1); continue; }
        const foe = p.owner === f1 ? f2 : f1;
        const box = { x0: p.x - 16, x1: p.x + 16, y0: p.y - 18, y1: p.y + 18 };
        if (foe.state !== 'ko' && boxesOverlap(box, hurtBox(foe))) {
          const mv = p.owner.def.moves.special;
          applyStrike(p.owner, foe, mv, fx, p.kind);
          fx.spark(p.x, p.y - PROJECTILE_DRAW_LIFT, p.kind, 2);
          projectiles.splice(i, 1);
        }
      }
    },

    reset() {
      projectiles.length = 0;
      hitstop = 0;
    },
  };
}
