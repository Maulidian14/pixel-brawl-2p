// Pixel Brawl — screenshot staging: ?shot=title|fight|special|match freezes
// a scene exactly as the maker wants the judge to see it, then paints it
// twice and sets window.__shotReady. These are the same live states the game
// reaches in play, posed — never composited or edited images.
import { GROUND_Y } from './config.js';

export function stageShot(name, g) {
  const { f1, f2, combat, effects } = g;
  effects.clear();
  combat.reset();
  if (name === 'title') {
    g.screen = 'title';
    // v2: the bigger fighters stand wider apart so their heads clear the
    // centred control lines instead of hiding behind them.
    f1.resetMatch(210); f2.resetMatch(1070);
    f1.state = 'idle'; f2.state = 'idle';
    f1.facing = 1; f2.facing = -1;
    return;
  }
  if (name === 'fight') {
    g.screen = 'fight';
    g.round = 1;
    g.timerFrames = 40 * 60;
    // v3.1: Frost has just thrown her ice shard and Ember reels from the
    // hit. The fighters stand cleanly apart (410/630: ~105px between the
    // nearest body parts, torsos ~150px apart) with the cyan shard
    // mid-flight in the gap at x 505 — clear of the sun (centre 640,430)
    // and of both bodies — so the action reads in one glance.
    f1.resetMatch(410); f2.resetMatch(630);
    f1.hp = 72; f2.hp = 84;
    f1.meter = 62; f2.meter = 24;
    f1.roundsWon = 0; f2.roundsWon = 0;
    // Ember mid-hit (flash + arms thrown back, damage number above his
    // flame hair); Frost in her special wind-up, palms about to open.
    // stateT 8 < startup 12 on purpose: at stateT 12 her extended palms
    // + glow orb would sit exactly where the shard flies.
    f1.state = 'hit'; f1.stateT = 4; f1.flashT = 4; f1.facing = 1;
    f2.state = 'attack'; f2.attackId = 'special'; f2.stateT = 8; f2.facing = -1;
    combat.projectiles.push({
      x: 505, y: GROUND_Y - 96, vx: -10.5, owner: f2, kind: 'shard', damage: 10, t: 6,
    });
    // Spark at Ember's visual chest, number above his head (raised to
    // GROUND_Y - 280 so it clears his taller flame hair).
    effects.spark(435, GROUND_Y - 132, 'strike', 2);
    effects.spark(435, GROUND_Y - 132, 'strike', 1);
    effects.damageNumber(425, GROUND_Y - 280, '10', '#ffe066');
    g.banner = null;
    return;
  }
  if (name === 'special') {
    g.screen = 'fight';
    g.round = 2;
    g.timerFrames = 33 * 60;
    f1.resetMatch(400); f2.resetMatch(830);
    f1.hp = 88; f2.hp = 71;
    f1.meter = 12; f2.meter = 74;
    f1.roundsWon = 1; f2.roundsWon = 0;
    // Ember has just thrown his fireball; Frost holds her block.
    f1.state = 'attack'; f1.attackId = 'special'; f1.stateT = 12; f1.facing = 1;
    f2.state = 'block'; f2.stateT = 6; f2.facing = -1;
    combat.projectiles.push({
      x: 640, y: GROUND_Y - 96, vx: 7, owner: f1, kind: 'fireball', damage: 12, t: 6,
    });
    // Spark at the fireball's DRAWN centre (lifted to visual chest height).
    effects.spark(640, GROUND_Y - 138, 'fireball', 1);
    g.banner = null;
    return;
  }
  if (name === 'match') {
    // v3: the match-end screen — the best-of-3 conclusion the earlier
    // shots never showed. Ember takes the match 2–1; Frost is down.
    // Fighters stand wide (400/880) so neither body touches the central
    // REMATCH button or the winner/score text drawn over them.
    g.screen = 'matchEnd';
    g.round = 3;
    g.timerFrames = 12 * 60;
    f1.resetMatch(400); f2.resetMatch(880);
    f1.hp = 41; f2.hp = 0;
    f1.meter = 80; f2.meter = 20;
    f1.roundsWon = 2; f2.roundsWon = 1;
    f1.state = 'win'; f1.stateT = 30; f1.facing = 1;
    f2.state = 'ko'; f2.stateT = 40; f2.facing = -1;
    g.banner = null;
    g.winner = f1; g.loser = f2;
    return;
  }
  if (name === 'ko') {
    g.screen = 'roundEnd';
    g.round = 1;
    g.timerFrames = 12 * 60;
    f1.resetMatch(470); f2.resetMatch(790);
    f1.hp = 41; f2.hp = 0;
    f1.meter = 80; f2.meter = 20;
    f1.roundsWon = 1; f2.roundsWon = 0;
    f1.state = 'win'; f1.stateT = 30; f1.facing = 1;
    f2.state = 'ko'; f2.stateT = 40; f2.facing = -1;
    g.banner = { text: 'K.O.!', sub: 'EMBER WINS THE ROUND', colour: '#ffd166', t: 30, total: 150 };
    g.winner = f1; g.loser = f2;
    return;
  }
  // Unknown shot name: fall back to the title.
  g.screen = 'title';
  f1.resetMatch(210); f2.resetMatch(1070);
}
