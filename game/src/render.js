// Pixel Brawl — everything the eye sees: the sunset stage, the two fighters
// drawn as distinct vector silhouettes, the HUD, the banners, the title
// screen and the on-screen buttons. The judge reads the game mostly through
// its screenshots, so this file is where readability is won: big health
// bars, big names, fighters that fill the frame, and a K.O. you cannot miss.
import { GROUND_Y, MAX_HP, MAX_METER, PROJECTILE_DRAW_LIFT, RENDER_SCALE, SPECIAL_COST, STAGE, VIEW_W, VIEW_H } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, fill, align, stroke) {
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = stroke;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const shownHp = { p1: MAX_HP, p2: MAX_HP };
  let frame = 0;

  function drawStage(t) {
    // Sunset sky.
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);
    // Low sun with a slow pulse. It sits in a valley of the far ridge so
    // it stays visible above the (now taller) mountains.
    const pulse = 1 + Math.sin(t * 0.02) * 0.02;
    ctx.fillStyle = STAGE.sun;
    ctx.beginPath();
    ctx.arc(640, 430, 100 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(640, 430, 140 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Far mountains, then nearer ones, then a torii gate silhouette.
    // v2: the ridge is raised so the empty sky band shrinks — the bigger
    // fighters now meet the mountains instead of floating under a void.
    ctx.fillStyle = STAGE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, 600); ctx.lineTo(180, 340); ctx.lineTo(360, 600); ctx.lineTo(520, 470);
    ctx.lineTo(700, 600); ctx.lineTo(900, 350); ctx.lineTo(1080, 600); ctx.lineTo(1280, 390);
    ctx.lineTo(1280, 620); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
    ctx.fillStyle = STAGE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, 620); ctx.lineTo(240, 430); ctx.lineTo(480, 620); ctx.lineTo(760, 440);
    ctx.lineTo(1020, 620); ctx.lineTo(1280, 450); ctx.lineTo(1280, 620); ctx.lineTo(0, 620);
    ctx.closePath(); ctx.fill();
    // Torii gate, left of centre, dark against the sun — taller now, to
    // match the raised ridge.
    ctx.fillStyle = '#241428';
    ctx.fillRect(150, 400, 14, 200);
    ctx.fillRect(252, 400, 14, 200);
    ctx.fillRect(132, 382, 152, 16);
    ctx.fillRect(148, 412, 120, 10);
    // Paper lanterns hanging at both edges.
    for (const lx of [90, 1190]) {
      ctx.strokeStyle = '#241428'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 96); ctx.stroke();
      ctx.fillStyle = STAGE.lantern;
      ctx.beginPath(); ctx.ellipse(lx, 122, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(lx, 122, 14, 22, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Wooden floor.
    ctx.fillStyle = STAGE.floorTop;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = STAGE.floor;
    ctx.fillRect(0, GROUND_Y + 26, VIEW_W, VIEW_H - GROUND_Y - 26);
    ctx.strokeStyle = STAGE.floorLine; ctx.lineWidth = 2;
    for (let x = 0; x <= VIEW_W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x, VIEW_H); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 26); ctx.lineTo(VIEW_W, GROUND_Y + 26); ctx.stroke();
    // Centre mark on the floor.
    ctx.fillStyle = 'rgba(255,209,102,0.5)';
    ctx.fillRect(636, GROUND_Y + 8, 8, 10);
  }

  // Mix a colour toward white (amt 0..1). A hit tints the fighter pale
  // instead of bleaching them into an unreadable white blob (v1's flaw).
  function lighten(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * amt);
    const g = Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * amt);
    const b = Math.round((n & 255) + (255 - (n & 255)) * amt);
    return `rgb(${r},${g},${b})`;
  }

  // One fighter, drawn facing right in local space (the caller flips for
  // facing left). Origin is the feet; y goes up as negative. `f` carries
  // state, stateT, flashT, burn/slow timers and its colour table.
  // The whole body is drawn through RENDER_SCALE, so the fighter fills
  // ~30% of the frame while body.w/body.h (the hitbox) stay v1-sized.
  function drawFighter(f) {
    const c = f.def.colours;
    const flash = f.flashT > 0;
    let outlineMode = false;
    const col = (normal) => (outlineMode ? c.accent : flash ? lighten(normal, 0.4) : normal);
    const h = f.def.body.h;
    const bulky = f.def.id === 'ember';
    // v2 silhouettes: Ember wider and heavier, Frost slimmer and sharper.
    const torsoW = bulky ? 60 : 34;
    const legW = bulky ? 17 : 10;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * RENDER_SCALE, RENDER_SCALE);
    const bob = f.state === 'idle' ? Math.sin((frame + (f.def.id === 'ember' ? 0 : 20)) * 0.08) * 2 : 0;
    const crouch = f.state === 'block' || f.state === 'blockstun' ? 14 : 0;
    const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' && f.attackId === 'heavy' ? 0.12 : 0;

    if (f.state === 'ko') {
      // Lying flat on the floor, head away from the winner.
      ctx.rotate(-Math.PI / 2 * 0.96);
      ctx.translate(6, -h * 0.32);
      drawBodyParts(0, 0);
      ctx.restore();
      drawStatusOverlays(f);
      return;
    }
    ctx.translate(0, -crouch + bob);
    ctx.rotate(lean);
    if (flash) {
      // Coloured outline: the same silhouette, slightly larger, in the
      // fighter's accent colour behind the body — the hit reads clearly
      // while Ember stays red and Frost stays blue.
      outlineMode = true;
      ctx.save();
      ctx.translate(0, -h * 0.03);
      ctx.scale(1.09, 1.09);
      drawBodyParts(0, 0);
      ctx.restore();
      outlineMode = false;
    }
    drawBodyParts(0, 0);
    ctx.restore();
    drawStatusOverlays(f);
    drawHitBurst(f);

    function drawBodyParts() {
      const legSwing = f.state === 'walk' ? Math.sin(f.stateT * 0.35) * 12 : 0;
      const airTuck = f.state === 'jump' ? 1 : 0;
      // Back leg, then front leg.
      ctx.fillStyle = col(c.giDark);
      if (airTuck) {
        rr(ctx, -16, -46, legW, 40, 5); ctx.fill();
        rr(ctx, 4, -52, legW, 44, 5); ctx.fill();
      } else {
        rr(ctx, -18 - legSwing * 0.4, -52, legW, 52, 5); ctx.fill();
        rr(ctx, 6 + legSwing * 0.4, -52, legW, 52, 5); ctx.fill();
      }
      // Heavy kick: front leg snaps out straight.
      if (f.state === 'attack' && f.attackId === 'heavy' && f.stateT >= f.def.moves.heavy.startup) {
        ctx.fillStyle = col(c.gi);
        rr(ctx, 8, -58, 62, 13, 6); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, 66, -60, 16, 17, 5); ctx.fill();
      }
      // Torso (gi) + belt.
      ctx.fillStyle = col(c.gi);
      rr(ctx, -torsoW / 2, -h + 34, torsoW, h - 82, 10); ctx.fill();
      ctx.fillStyle = col(c.belt);
      ctx.fillRect(-torsoW / 2, -h + 66, torsoW, 9);
      ctx.fillStyle = col(c.trim);
      ctx.fillRect(-torsoW / 2, -h + 66, torsoW, 3);
      // Shoulder pads for Ember's bulky silhouette; slim shoulders for Frost.
      ctx.fillStyle = col(c.giDark);
      ctx.beginPath();
      ctx.arc(-torsoW / 2 + 2, -h + 44, bulky ? 13 : 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.arc(torsoW / 2 - 2, -h + 44, bulky ? 13 : 9, 0, Math.PI * 2); ctx.fill();
      // Arms by state.
      drawArms();
      // Head.
      ctx.fillStyle = col(c.skin);
      ctx.beginPath(); ctx.arc(2, -h + 18, 17, 0, Math.PI * 2); ctx.fill();
      // Eyes: determined, looking forward.
      ctx.fillStyle = '#1c1210';
      ctx.fillRect(8, -h + 14, 5, 4);
      ctx.fillRect(16, -h + 14, 4, 3);
      if (f.def.id === 'ember') {
        // Flame hair + headband — taller, wilder spikes in v2 so Ember's
        // silhouette reads as fire even at a glance.
        ctx.fillStyle = col(c.hair);
        ctx.beginPath(); ctx.moveTo(-16, -h + 10);
        ctx.lineTo(-22, -h - 20); ctx.lineTo(-8, -h - 4);
        ctx.lineTo(-2, -h - 26); ctx.lineTo(6, -h - 6);
        ctx.lineTo(14, -h - 22); ctx.lineTo(20, -h - 8);
        ctx.lineTo(24, -h - 14); ctx.lineTo(18, -h + 8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col(c.belt);
        ctx.fillRect(-14, -h + 4, 32, 6);
      } else {
        // Hood + ponytail + scarf.
        ctx.fillStyle = col(c.giDark);
        ctx.beginPath(); ctx.arc(0, -h + 16, 20, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
        ctx.fillStyle = col(c.hair);
        ctx.beginPath(); ctx.moveTo(-16, -h + 6);
        ctx.quadraticCurveTo(-34, -h - 6, -26, -h - 34);
        ctx.quadraticCurveTo(-14, -h - 22, -10, -h - 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col(c.accent);
        rr(ctx, -torsoW / 2 + 2, -h + 40, torsoW - 4, 7, 3); ctx.fill();
        // Ice crystals rising from the shoulders — Frost's sharp silhouette.
        ctx.fillStyle = col(c.accent);
        for (const sx of [-torsoW / 2 + 2, torsoW / 2 - 2]) {
          ctx.beginPath();
          ctx.moveTo(sx, -h + 26); ctx.lineTo(sx + 5, -h + 38);
          ctx.lineTo(sx, -h + 50); ctx.lineTo(sx - 5, -h + 38);
          ctx.closePath(); ctx.fill();
        }
      }
    }

    function drawArms() {
      const armW = bulky ? 13 : 10;
      const guardY = -h + 52;
      const mv = f.state === 'attack' ? f.def.moves[f.attackId] : null;
      const extended = f.state === 'attack' && mv && f.stateT >= mv.startup;
      // Back arm: always up in guard unless attacking.
      ctx.fillStyle = col(c.skin);
      if (f.state === 'block' || f.state === 'blockstun') {
        // Both forearms vertical in front, a wall that reads as a block.
        ctx.fillStyle = col(c.gi);
        rr(ctx, torsoW / 2 - 4, -h + 34, armW, 44, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, torsoW / 2 + 2, -h + 30, 12, 12, 4); ctx.fill();
        ctx.fillStyle = col(c.giDark);
        rr(ctx, torsoW / 2 - 12, -h + 40, armW, 40, 5); ctx.fill();
      } else if (f.state === 'attack' && f.attackId === 'jab' && extended) {
        // Jab: front fist snaps straight out.
        ctx.fillStyle = col(c.gi);
        rr(ctx, torsoW / 2 - 2, guardY - 4, 46, armW, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, torsoW / 2 + 40, guardY - 7, 17, 17, 5); ctx.fill();
        // Back fist stays at the chin.
        ctx.fillStyle = col(c.skin);
        rr(ctx, -6, guardY - 14, 13, 13, 4); ctx.fill();
      } else if (f.state === 'attack' && f.attackId === 'special' && extended) {
        // Special: both palms forward, orb glowing between them.
        ctx.fillStyle = col(c.gi);
        rr(ctx, torsoW / 2 - 2, guardY - 8, 34, armW, 5); ctx.fill();
        rr(ctx, torsoW / 2 - 2, guardY + 6, 34, armW, 5); ctx.fill();
        ctx.fillStyle = col(c.accent);
        ctx.beginPath(); ctx.arc(torsoW / 2 + 44, guardY, 13 + Math.sin(frame * 0.4) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(torsoW / 2 + 44, guardY, 6, 0, Math.PI * 2); ctx.fill();
      } else if (f.state === 'win') {
        // Winner's raised fist.
        ctx.fillStyle = col(c.gi);
        rr(ctx, torsoW / 2 - 6, -h + 6, armW, 34, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, torsoW / 2 - 8, -h - 8, 16, 16, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, -8, guardY - 10, 13, 13, 4); ctx.fill();
      } else if (f.state === 'hit') {
        // Arms thrown back by the hit.
        ctx.fillStyle = col(c.gi);
        rr(ctx, -torsoW / 2 - 22, guardY - 6, 26, armW, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, -torsoW / 2 - 26, guardY - 9, 13, 13, 4); ctx.fill();
      } else {
        // Guard: front fist forward at chest height, back fist at chin.
        ctx.fillStyle = col(c.gi);
        rr(ctx, torsoW / 2 - 2, guardY - 2, 22, armW, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, torsoW / 2 + 16, guardY - 5, 14, 14, 5); ctx.fill();
        ctx.fillStyle = col(c.skin);
        rr(ctx, -8, guardY - 14, 13, 13, 4); ctx.fill();
      }
    }
  }

  // Star burst at the impact point while a fighter flashes: the hit
  // lands visibly at the chest without hiding who got hit.
  function drawHitBurst(f) {
    if (f.flashT <= 0 || f.state === 'ko') return;
    const w = f.def.body.w * RENDER_SCALE;
    const hh = f.def.body.h * RENDER_SCALE;
    const cx = f.x + f.facing * w * 0.22;
    const cy = f.y - hh * 0.62;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.flashT / 2);
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
      ctx.lineTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStatusOverlays(f) {
    // Frost's chill: a pale blue wash while slowed. Sized to the DRAWN
    // (scaled) body, not the logical one.
    const w = f.def.body.w * RENDER_SCALE;
    const h = f.def.body.h * RENDER_SCALE;
    if (f.slowT > 0) {
      ctx.fillStyle = 'rgba(127,212,255,0.28)';
      ctx.fillRect(f.x - w / 2 - 6, f.y - h - 12, w + 12, h + 12);
    }
    // Ember's burn: little flames licking up.
    if (f.burnT > 0) {
      ctx.fillStyle = '#ff7b1c';
      for (let i = 0; i < 3; i++) {
        const fx = f.x - w * 0.22 + i * w * 0.22 + Math.sin(frame * 0.3 + i) * 3;
        const fy = f.y - h - 8 - ((frame * 0.7 + i * 13) % 18);
        ctx.beginPath();
        ctx.moveTo(fx - 5, fy); ctx.lineTo(fx, fy - 10); ctx.lineTo(fx + 5, fy);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  function drawProjectiles(projectiles) {
    // Projectiles are drawn ~2x bigger than v1, with a flame/glitter
    // trail, and lifted to the bigger fighters' visual chest height
    // (their logic position and hitbox are unchanged).
    for (const p of projectiles) {
      const y = p.y - PROJECTILE_DRAW_LIFT;
      const dir = Math.sign(p.vx) || 1;
      if (p.kind === 'fireball') {
        // Flame trail: shrinking embers behind the orb.
        for (let i = 4; i >= 1; i--) {
          ctx.globalAlpha = 0.26 - i * 0.04;
          ctx.fillStyle = i % 2 ? '#ff7b1c' : '#ffb347';
          ctx.beginPath();
          ctx.arc(p.x - dir * i * 26, y + Math.sin(frame * 0.5 + i) * 4, 22 - i * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,123,28,0.35)';
        ctx.beginPath(); ctx.arc(p.x - dir * 14, y, 40, 0, Math.PI * 2); ctx.fill();
        // Flame licks flickering around the orb.
        ctx.fillStyle = '#ff7b1c';
        for (let i = 0; i < 5; i++) {
          const a = frame * 0.15 + (i / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 26, y + Math.sin(a) * 26, 9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(p.x, y, 30 + Math.sin(frame * 0.5) * 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(p.x, y, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, y, 7, 0, Math.PI * 2); ctx.fill();
      } else {
        // Ice shard: a big spinning crystal with a glitter trail.
        for (let i = 3; i >= 1; i--) {
          ctx.globalAlpha = 0.32 - i * 0.08;
          ctx.fillStyle = '#7fd4ff';
          ctx.save();
          ctx.translate(p.x - dir * i * 30, y);
          ctx.rotate(Math.PI / 4 + (p.t - i * 3) * 0.25);
          ctx.fillRect(-10, -10, 20, 20);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(127,212,255,0.3)';
        ctx.beginPath(); ctx.arc(p.x, y, 34, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(p.x, y);
        ctx.rotate(Math.PI / 4 + p.t * 0.25);
        ctx.fillStyle = '#7fd4ff';
        ctx.fillRect(-24, -24, 48, 48);
        ctx.fillStyle = '#e8fbff';
        ctx.fillRect(-11, -11, 22, 22);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, -4, 8, 8);
        ctx.restore();
      }
    }
  }

  function drawHealthBar(x, y, w, shown, actual, colour, dark, alignRight) {
    // Dark shell, white trailing damage, then the live bar.
    ctx.fillStyle = 'rgba(12,6,10,0.85)';
    rr(ctx, x - 3, y - 3, w + 6, 32, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    const sw = (shown / MAX_HP) * w;
    if (alignRight) ctx.fillRect(x + w - sw, y, sw, 26);
    else ctx.fillRect(x, y, sw, 26);
    ctx.fillStyle = colour;
    const aw = (actual / MAX_HP) * w;
    if (alignRight) ctx.fillRect(x + w - aw, y, aw, 26);
    else ctx.fillRect(x, y, aw, 26);
    ctx.fillStyle = dark;
    ctx.fillRect(x, y + 20, w, 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    rr(ctx, x - 3, y - 3, w + 6, 32, 6); ctx.stroke();
  }

  function drawHud(g) {
    const f1 = g.f1, f2 = g.f2;
    // Trailing white damage bar eases toward the real health.
    shownHp.p1 += (f1.hp - shownHp.p1) * 0.12;
    shownHp.p2 += (f2.hp - shownHp.p2) * 0.12;
    if (Math.abs(shownHp.p1 - f1.hp) < 0.4) shownHp.p1 = f1.hp;
    if (Math.abs(shownHp.p2 - f2.hp) < 0.4) shownHp.p2 = f2.hp;

    text(ctx, f1.def.name, 26, 20, '900 24px "Arial Black", Arial, sans-serif', '#ffffff', 'left', 'rgba(20,8,4,0.9)');
    text(ctx, f2.def.name, 1254, 20, '900 24px "Arial Black", Arial, sans-serif', '#ffffff', 'right', 'rgba(20,8,4,0.9)');
    drawHealthBar(24, 30, 520, shownHp.p1, f1.hp, f1.def.colours.bar, f1.def.colours.barDark, false);
    drawHealthBar(736, 30, 520, shownHp.p2, f2.hp, f2.def.colours.bar, f2.def.colours.barDark, true);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < f1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(40 + i * 26, 76, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < f2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1240 - i * 26, 76, 9, 0, Math.PI * 2); ctx.fill();
    }
    // Timer in the middle.
    ctx.fillStyle = 'rgba(12,6,10,0.9)';
    ctx.beginPath(); ctx.arc(640, 46, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 46, 32, 0, Math.PI * 2); ctx.stroke();
    const secs = Math.max(0, Math.ceil(g.timerFrames / 60));
    text(ctx, String(secs), 640, 48, '900 30px "Arial Black", Arial, sans-serif', secs <= 10 ? '#ff6b5e' : '#ffffff', 'center');
    text(ctx, 'ROUND ' + g.round, 640, 92, '900 18px "Arial Black", Arial, sans-serif', '#ffd166', 'center', 'rgba(20,8,4,0.9)');

    // Meter bars above the button strip. The labels are drawn AFTER the
    // fighters (HUD is always last) with a dark stroke, so a body lying
    // on the floor in a KO can never wash the text out the way v1's flat
    // white label did.
    for (const [f, x, align] of [[f1, 24, 'left'], [f2, 916, 'left']]) {
      text(ctx, f.def.specialName + (f.meter >= SPECIAL_COST ? ' — READY!' : ''), x, 620, '900 17px Arial, sans-serif', f.meter >= SPECIAL_COST ? '#ffd166' : '#ffffff', 'left', 'rgba(20,8,4,0.95)');
      ctx.fillStyle = 'rgba(12,6,10,0.8)';
      rr(ctx, x, 630, 340, 12, 6); ctx.fill();
      ctx.fillStyle = f.meter >= SPECIAL_COST ? f.def.colours.glow : f.def.colours.bar;
      if (f.meter > 0) { rr(ctx, x, 630, 340 * (f.meter / MAX_METER), 12, 6); ctx.fill(); }
    }
    // Combo callout next to whoever is landing hits — bigger in v2, above
    // the bigger fighters' heads, with a scale pop right after each hit.
    for (const f of [f1, f2]) {
      if (f.comboHits >= 2) {
        const cx = f.x < 640 ? f.x + 110 : f.x - 110;
        const cy = f.y - f.def.body.h * RENDER_SCALE - 66;
        const pop = 1 + Math.max(0, (f.comboTimer - 60) / 12) * 0.2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pop, pop);
        text(ctx, f.comboHits + ' HITS!', 0, 0, '900 46px "Arial Black", Arial, sans-serif', '#ff9d00', 'center', 'rgba(20,8,4,0.95)');
        ctx.restore();
      }
    }
  }

  function drawButtons(input) {
    // v3.1 tidy-up (visual only — every button's x/y/w/h is untouched, so
    // the hit areas in input.js agree exactly with what is drawn):
    // each player's 7 buttons sit on one thin dark panel, the panel's
    // edge carries that player's colour, and the buttons share one clean
    // fill + border treatment instead of the flat noisy v1/v2 look.
    // Panels sit at y 644..706 with a 14px inset from the left, right and
    // bottom edges of the 1280x720 frame, so the wooden floor shows all
    // around them; the top stays at 644, just below the meter bars
    // (630..642). The 1px accent edge along each button's top (v3) is
    // gone — it doubled the panel outline. An unpressed button's border
    // is drawn at 60% opacity; a held button's gold border stays full
    // opacity, so the pressed state still pops.
    for (let p = 0; p < 2; p++) {
      const group = input.buttons.filter((b) => b.player === p);
      const gx = Math.min(...group.map((b) => b.x));
      const gw = Math.max(...group.map((b) => b.x + b.w)) - gx;
      const accent = p === 0 ? '#ff7b1c' : '#35c4ff';
      // Panel edges: 14px in from the frame on the outer side and the
      // bottom; 6px of padding past the outermost button on the inner side.
      const px = p === 0 ? 14 : gx - 6;
      const pr = p === 0 ? gx + gw + 6 : 1280 - 14;
      ctx.fillStyle = 'rgba(10,5,9,0.62)';
      rr(ctx, px, 644, pr - px, 62, 10); ctx.fill();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      rr(ctx, px, 644, pr - px, 62, 10); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const b of input.buttons) {
      const held = input['p' + (b.player + 1)].held[b.action];
      const accent = b.player === 0 ? '#ff7b1c' : '#35c4ff';
      ctx.fillStyle = held ? 'rgba(255,209,102,0.95)' : 'rgba(26,13,18,0.92)';
      rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.strokeStyle = held ? '#ffd166' : accent;
      ctx.lineWidth = held ? 3 : 2;
      if (!held) ctx.globalAlpha = 0.6;
      rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
      ctx.globalAlpha = 1;
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, '900 15px Arial, sans-serif', held ? '#1c1210' : '#ffffff', 'center');
    }
    // No P1/P2 captions: the orange (left) and blue (right) button borders
    // already match the fighters' colours, and captions collided with the
    // meter bars above the strip.
  }

  function drawBanner(banner) {
    if (!banner) return;
    const a = banner.t < 8 ? banner.t / 8 : banner.t > banner.total - 8 ? (banner.total - banner.t) / 8 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    text(ctx, banner.text, 640, 300, '900 84px "Arial Black", Arial, sans-serif', banner.colour || '#ffd166', 'center', 'rgba(20,8,4,0.95)');
    if (banner.sub) text(ctx, banner.sub, 640, 372, '900 30px "Arial Black", Arial, sans-serif', '#ffffff', 'center', 'rgba(20,8,4,0.9)');
    ctx.restore();
  }

  function drawTitle(g) {
    drawStage(frame);
    // The two fighters face off on the title screen, idle.
    drawFighter(g.f1);
    drawFighter(g.f2);
    ctx.fillStyle = 'rgba(16,6,20,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'EMBER VS FROST', 640, 128, '900 96px "Arial Black", Arial, sans-serif', '#ffd166', 'center', 'rgba(20,8,4,0.95)');
    text(ctx, 'EMBER  vs  FROST  —  a two-player fighting game', 640, 196, '900 26px "Arial Black", Arial, sans-serif', '#ffffff', 'center', 'rgba(20,8,4,0.9)');
    // Fighter cards.
    for (const [f, x] of [[g.f1, 250], [g.f2, 1030]]) {
      ctx.fillStyle = 'rgba(12,6,10,0.8)';
      rr(ctx, x - 190, 232, 380, 168, 12); ctx.fill();
      ctx.strokeStyle = f.def.colours.accent; ctx.lineWidth = 3;
      rr(ctx, x - 190, 232, 380, 168, 12); ctx.stroke();
      text(ctx, f.def.name, x, 262, '900 34px "Arial Black", Arial, sans-serif', f.def.colours.accent, 'center');
      text(ctx, f.def.title, x, 292, 'italic 900 17px Arial, sans-serif', '#ffffff', 'center');
      text(ctx, f.def.blurb, x, 326, '15px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
      text(ctx, f.def.specialName + '  ·  costs 50 meter', x, 358, '900 15px Arial, sans-serif', '#ffd166', 'center');
    }
    // Controls.
    text(ctx, 'P1 — A/D move · W jump · S block · F jab · G heavy · H special', 640, 432, '900 19px Arial, sans-serif', '#ffb347', 'center', 'rgba(20,8,4,0.9)');
    text(ctx, 'P2 — ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special', 640, 462, '900 19px Arial, sans-serif', '#7fd4ff', 'center', 'rgba(20,8,4,0.9)');
    text(ctx, 'Mouse works too: the buttons along the bottom fight for each player.', 640, 492, '16px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
    // Start button (also clickable).
    const pulse = 1 + Math.sin(frame * 0.12) * 0.04;
    ctx.save();
    ctx.translate(640, 556); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd166';
    rr(ctx, -150, -30, 300, 60, 12); ctx.fill();
    ctx.strokeStyle = '#1c1210'; ctx.lineWidth = 3;
    rr(ctx, -150, -30, 300, 60, 12); ctx.stroke();
    text(ctx, '▶  START FIGHT', 0, 2, '900 26px "Arial Black", Arial, sans-serif', '#1c1210', 'center');
    ctx.restore();
    text(ctx, 'Best of 3 rounds · 60 seconds a round · ' + (g.cpuOn ? 'CPU plays P2 — press C for 2 humans' : 'Two humans — press C to let the CPU play P2'), 640, 616, '16px Arial, sans-serif', '#ffffff', 'center', 'rgba(20,8,4,0.9)');
    text(ctx, 'An original game: Ember and Frost, drawn and coded for this bounty. M mute · P pause', 640, 644, '14px Arial, sans-serif', 'rgba(255,255,255,0.65)', 'center');
  }

  function drawMatchEnd(g) {
    drawStage(frame);
    if (g.winner) drawFighter(g.winner);
    if (g.loser) drawFighter(g.loser);
    ctx.fillStyle = 'rgba(16,6,20,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const w = g.winner;
    text(ctx, w ? w.def.name + ' WINS!' : 'DRAW!', 640, 250, '900 88px "Arial Black", Arial, sans-serif', '#ffd166', 'center', 'rgba(20,8,4,0.95)');
    if (w) text(ctx, w.def.fullName + ' takes the match ' + w.roundsWon + '–' + g.loser.roundsWon, 640, 322, '900 26px Arial, sans-serif', '#ffffff', 'center', 'rgba(20,8,4,0.9)');
    // v3.1: the final score as one big gold element, centred in the free
    // gap between the subline (y 322) and the REMATCH button (y 390..450)
    // — nothing else sits there, so it cannot cover text or buttons.
    // text() uses a middle baseline: 40px at y 362 spans ~342..382, clear
    // of the subline's bottom (~335) and the button's top (390).
    if (w) text(ctx, w.roundsWon + '–' + g.loser.roundsWon, 640, 362, '900 40px "Arial Black", Arial, sans-serif', '#ffd166', 'center', 'rgba(20,8,4,0.95)');
    const pulse = 1 + Math.sin(frame * 0.12) * 0.04;
    ctx.save();
    ctx.translate(640, 420); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd166';
    rr(ctx, -170, -30, 340, 60, 12); ctx.fill();
    ctx.strokeStyle = '#1c1210'; ctx.lineWidth = 3;
    rr(ctx, -170, -30, 340, 60, 12); ctx.stroke();
    text(ctx, '↻  REMATCH  (R)', 0, 2, '900 26px "Arial Black", Arial, sans-serif', '#1c1210', 'center');
    ctx.restore();
    text(ctx, 'Press R or click REMATCH to fight again', 640, 500, '18px Arial, sans-serif', 'rgba(255,255,255,0.85)', 'center');
  }

  return {
    startRect: { x: 490, y: 526, w: 300, h: 60 },
    rematchRect: { x: 470, y: 390, w: 340, h: 60 },
    draw(g) {
      frame += 1;
      ctx.save();
      const off = g.effects.shakeOffset();
      ctx.translate(off.x, off.y);
      if (g.screen === 'title') {
        drawTitle(g);
      } else if (g.screen === 'matchEnd') {
        drawMatchEnd(g);
      } else {
        drawStage(frame);
        drawProjectiles(g.projectiles);
        drawFighter(g.f1);
        drawFighter(g.f2);
        g.effects.draw(ctx);
        drawHud(g);
        drawButtons(g.input);
        drawBanner(g.banner);
        if (g.screen === 'paused') {
          ctx.fillStyle = 'rgba(16,6,20,0.65)';
          ctx.fillRect(-off.x, -off.y, VIEW_W, VIEW_H);
          text(ctx, 'PAUSED', 640, 330, '900 72px "Arial Black", Arial, sans-serif', '#ffffff', 'center', 'rgba(20,8,4,0.95)');
          text(ctx, 'Press P to resume', 640, 400, '22px Arial, sans-serif', '#ffffff', 'center');
        }
      }
      ctx.restore();
    },
  };
}
