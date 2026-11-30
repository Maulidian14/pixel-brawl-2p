// Pixel Brawl — Ember vs Frost: every tuning number lives here, so a balance
// change is one edit and never a hunt through the loop. Units are canvas
// pixels and 60 fps frames. All art is drawn in code; no assets are loaded.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;
// Render-only scale (v2): fighters are DRAWN 1.5x bigger so they fill the
// frame (~30% of its height instead of ~15%). Combat never reads this —
// hitboxes, ranges and speeds still use body.w/body.h, so the fight plays
// exactly like v1; only the picture got bigger.
export const RENDER_SCALE = 1.5;
// Projectiles fly at chest height in logic (GROUND_Y - 96); the drawn
// fireball/shard is lifted by this many px so it sits at the bigger
// fighters' visual chest instead of their knees. Draw offset only.
export const PROJECTILE_DRAW_LIFT = 42;
export const GRAVITY = 0.7;
export const JUMP_VEL = -13.5;
export const WALK_SPEED = { ember: 3.4, frost: 4.3 };
export const ROUND_TIME_FRAMES = 60 * 60; // 60 seconds a round
export const ROUNDS_TO_WIN = 2; // best of three
export const MAX_HP = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const COMBO_WINDOW_FRAMES = 72; // hits chain while this lasts

// One move: how long before it can hit, how long it stays out, how long
// you are stuck after it, and what it does. Jab is quick and short; heavy
// is slow, long and hard; special spends meter on a projectile.
export const MOVES = {
  jab: {
    startup: 4, active: 3, recovery: 8,
    damage: 5, range: 66, reach: 40, push: 2.5,
    hitstop: 3, hitstun: 12, meterGain: 7, chip: 1, blockstun: 9,
  },
  heavy: {
    startup: 10, active: 4, recovery: 17,
    damage: 11, range: 96, reach: 56, push: 6,
    hitstop: 6, hitstun: 20, meterGain: 11, chip: 2, blockstun: 13,
  },
  special: {
    startup: 12, active: 2, recovery: 20,
    damage: 12, range: 0, reach: 0, push: 5,
    hitstop: 8, hitstun: 24, meterGain: 0, chip: 2, blockstun: 14,
  },
};

// Per-fighter flavour on top of the shared move table: Ember hits harder
// and reaches further, Frost is quicker on her feet and on her jab.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    fullName: 'Ember the Forge-Brawler',
    title: 'Forge-Brawler',
    body: { w: 88, h: 152 },
    speed: WALK_SPEED.ember,
    colours: {
      skin: '#e8a06a', skinDark: '#c97e4a', gi: '#c33d21', giDark: '#8f2a16',
      belt: '#f5c542', trim: '#ffd166', hair: '#ff7b1c', accent: '#ff9d00',
      glow: '#ffb347', bar: '#ff5a1f', barDark: '#a83208',
    },
    moves: {
      jab: { ...MOVES.jab, damage: 5, range: 68 },
      heavy: { ...MOVES.heavy, damage: 13, range: 102 },
      special: { ...MOVES.special, damage: 12, speed: 7.0, kind: 'fireball' },
    },
    specialName: 'FIREBALL',
    blurb: 'Slow feet, heavy fists, long reach.',
  },
  frost: {
    id: 'frost',
    name: 'FROST',
    fullName: 'Frost the Gale-Striker',
    title: 'Gale-Striker',
    body: { w: 70, h: 142 },
    speed: WALK_SPEED.frost,
    colours: {
      skin: '#f2c9a0', skinDark: '#d69e72', gi: '#1f7fd0', giDark: '#145a94',
      belt: '#9fe8ff', trim: '#bfefff', hair: '#7fd4ff', accent: '#35c4ff',
      glow: '#8fe3ff', bar: '#2fa8ff', barDark: '#0a5ea8',
    },
    moves: {
      jab: { ...MOVES.jab, startup: 3, recovery: 6, damage: 4, range: 62 },
      heavy: { ...MOVES.heavy, damage: 10, range: 86 },
      special: { ...MOVES.special, damage: 10, speed: 10.5, kind: 'shard', slowFrames: 60 },
    },
    specialName: 'ICE SHARD',
    blurb: 'Fast feet, fast jab, chilling shard.',
  },
};

export const STAGE = {
  name: 'Sunset Dojo Rooftop',
  skyTop: '#2b1a4e',
  skyMid: '#c94b6d',
  skyLow: '#ff9d5c',
  sun: '#ffd166',
  mountainFar: '#4a2a5e',
  mountainNear: '#33203f',
  floorTop: '#7a4a2b',
  floor: '#5d3620',
  floorLine: '#3d2212',
  lantern: '#ff5a3c',
};
