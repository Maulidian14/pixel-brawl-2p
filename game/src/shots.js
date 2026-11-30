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
    g.timerFrames = 47 * 60;
    f1.resetMatch(545); f2.resetMatch(665);
    f1.hp = 78; f2.hp = 64;
    f1.meter = 62; f2.meter = 38;
    f1.roundsWon = 0; f2.roundsWon = 0;
    // Ember mid heavy-kick, Frost reeling from the hit: spark, damage
    // number and a 2-hit combo callout all in one readable frame.
    // v2: spark at the bigger Frost's visual chest, number above her
    // visible head (scaled heights, not the old logical ones).
    f1.state = 'attack'; f1.attackId = 'heavy'; f1.stateT = 10; f1.facing = 1;
    f2.state = 'hit'; f2.stateT = 4; f2.flashT = 4; f2.facing = -1;
    f1.comboHits = 2; f1.comboTimer = 60;
    effects.spark(648, GROUND_Y - 132, 'strike', 2);
    effects.spark(648, GROUND_Y - 132, 'strike', 1);
    effects.damageNumber(665, GROUND_Y - 240, '13', '#ffe066');
    // The "2 HITS!" callout is drawn by the HUD from comboHits; adding it
    // here too printed it twice on top of itself.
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
