// Pixel Brawl — CPU brain for the second fighter, so one player can practise
// alone and the title screen can run an attract demo. Deliberately simple
// and readable: walk into range, pick a move, sometimes block, sometimes
// jump. It plays the same inputs a human would (held/pressed), so it can
// never do anything a player could not.
import { SPECIAL_COST } from './config.js';

export function createCpu() {
  let thinkT = 0;
  let plan = 'approach'; // approach | attack | retreat | block
  let planT = 0;

  return {
    reset() { thinkT = 0; plan = 'approach'; planT = 0; },
    // Fills `input` ({held, pressed}) for the CPU fighter this frame.
    drive(input, me, foe, canAct) {
      for (const k of Object.keys(input.held)) input.held[k] = false;
      if (!canAct || me.state === 'ko' || foe.state === 'ko') return;
      thinkT -= 1;
      planT -= 1;
      if (thinkT <= 0) {
        thinkT = 10 + Math.floor(Math.random() * 8);
        const dist = Math.abs(foe.x - me.x);
        const foeAttacking = foe.state === 'attack';
        const r = Math.random();
        if (foeAttacking && dist < 170 && r < 0.45) { plan = 'block'; planT = 14; }
        else if (dist > 120 && r < 0.75) { plan = 'approach'; planT = 24; }
        else if (dist <= 120) {
          plan = 'attack'; planT = 6;
          if (me.meter >= SPECIAL_COST && r < 0.3) input.pressed.special = true;
          else if (dist < 70 && r < 0.55) input.pressed.jab = true;
          else if (r < 0.6) input.pressed.heavy = true;
          else input.pressed.jab = true;
        }
        else if (r < 0.12) { plan = 'retreat'; planT = 16; }
        else if (r < 0.2 && me.onGround) { input.pressed.jump = true; plan = 'approach'; planT = 20; }
        else { plan = 'approach'; planT = 18; }
      }
      if (planT <= 0) plan = 'approach';
      const toward = foe.x > me.x ? 'right' : 'left';
      const away = toward === 'right' ? 'left' : 'right';
      if (plan === 'approach') input.held[toward] = true;
      else if (plan === 'retreat') input.held[away] = true;
      else if (plan === 'block') input.held.block = true;
    },
  };
}
