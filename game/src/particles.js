// Pixel Brawl — effects: hit sparks, floating damage numbers, dust, and the
// screen shake that sells a heavy hit. Nothing here touches game state; it
// only paints what combat reports.
export function createEffects() {
  const sparks = [];
  const numbers = [];
  const dust = [];
  let shakeMag = 0;
  let shakeT = 0;

  return {
    spark(x, y, kind, strength) {
      const count = kind === 'block' ? 6 : 8 + strength * 6;
      const colours = {
        strike: ['#ffe066', '#ffb347', '#ffffff'],
        fireball: ['#ff7b1c', '#ffb347', '#ffe066'],
        burn: ['#ff5a1f', '#ff9d00'],
        shard: ['#7fd4ff', '#bfefff', '#ffffff'],
        block: ['#9fe8ff', '#ffffff'],
      }[kind] || ['#ffffff'];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2 + Math.random() * (3 + strength * 2);
        sparks.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
          life: 10 + Math.random() * 10, maxLife: 20,
          size: 2 + Math.random() * 3,
          colour: colours[i % colours.length],
        });
      }
    },
    damageNumber(x, y, text, colour) {
      numbers.push({ x: x + (Math.random() * 10 - 5), y, text, colour, life: 42, vy: -1.4 });
    },
    puff(x, y, n) {
      for (let i = 0; i < (n || 4); i++) {
        dust.push({
          x: x + (Math.random() * 24 - 12), y: y - Math.random() * 4,
          vx: (Math.random() - 0.5) * 1.4, vy: -0.4 - Math.random() * 0.6,
          life: 18 + Math.random() * 10, size: 4 + Math.random() * 5,
        });
      }
    },
    shake(mag) {
      shakeMag = Math.max(shakeMag, mag);
      shakeT = 8;
    },
    update() {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.18; s.life -= 1;
        if (s.life <= 0) sparks.splice(i, 1);
      }
      for (let i = numbers.length - 1; i >= 0; i--) {
        const n = numbers[i];
        n.y += n.vy; n.life -= 1;
        if (n.life <= 0) numbers.splice(i, 1);
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.x += d.vx; d.y += d.vy; d.life -= 1;
        if (d.life <= 0) dust.splice(i, 1);
      }
      if (shakeT > 0) { shakeT -= 1; if (shakeT === 0) shakeMag = 0; }
    },
    // Offset to apply to the whole scene this frame (0 when calm).
    shakeOffset() {
      if (shakeT <= 0) return { x: 0, y: 0 };
      return {
        x: (Math.random() * 2 - 1) * shakeMag,
        y: (Math.random() * 2 - 1) * shakeMag * 0.6,
      };
    },
    draw(ctx) {
      for (const d of dust) {
        ctx.globalAlpha = Math.max(0, d.life / 26) * 0.35;
        ctx.fillStyle = '#d8c8b0';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.colour;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
        // Cross flare on the biggest sparks.
        if (s.size > 4) {
          ctx.fillRect(s.x - s.size, s.y - 1, s.size * 2, 2);
          ctx.fillRect(s.x - 1, s.y - s.size, 2, s.size * 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      for (const n of numbers) {
        // v2: numbers are ~1.5x bigger (40px) and pop in at 1.45x scale on
        // the first frames, so the damage reads clearly in a screenshot.
        ctx.globalAlpha = Math.min(1, n.life / 18);
        const age = 42 - n.life;
        const s = age < 8 ? 1.45 - (age / 8) * 0.45 : 1;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.scale(s, s);
        ctx.font = '900 40px "Arial Black", Arial, sans-serif';
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(20,8,4,0.85)';
        ctx.strokeText(n.text, 0, 0);
        ctx.fillStyle = n.colour;
        ctx.fillText(n.text, 0, 0);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
    clear() { sparks.length = 0; numbers.length = 0; dust.length = 0; shakeMag = 0; shakeT = 0; },
  };
}
