# Ember vs Frost — Best of 3, 60 Seconds a Round

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maulidian14/pixel-brawl-2p/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Maulidian14/pixel-brawl-2p/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that runs offline in a desktop
browser from static files. Built for the [make.fun best two-player fighting
game bounty](https://make.fun/c/best-two-player-fighting-game-20261129-1200).

**Ember the Forge-Brawler** (slow feet, heavy fists, long reach) faces
**Frost the Gale-Striker** (fast feet, fast jab, ice shard) on a sunset
dojo rooftop. Best of 3 rounds, 60 seconds a round.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step.

| | Move | Jump | Block | Jab | Heavy | Special (50 meter) |
|---|---|---|---|---|---|---|
| **P1 — Ember** | A / D | W | S | F | G | H |
| **P2 — Frost** | ← / → | ↑ | ↓ | , | . | / |

Mouse works too: the buttons along the bottom fight for each player.
`Enter` starts, `P` pauses, `M` mutes, `C` on the title screen lets the CPU
play P2, `R` rematches after the match ends.

## What is in the game

- **Real fighting:** walk, jump, block, jab, heavy kick and a meter special
  (Ember's fireball burns, Frost's ice shard chills and slows). Each move has
  its own reach, startup and recovery, so reads and spacing matter.
- **Feel:** hitstop on every landed hit, screen shake on heavies, hit sparks,
  floating damage numbers, combo callouts, landing dust, and a K.O. banner.
- **Complete:** title screen, round intros, 60-second timer, best-of-3 rounds,
  timeout and double-K.O. rules, match result screen and rematch.
- **Original:** both fighters, the stage, the sounds (synthesised WebAudio)
  and the names are drawn and coded for this entry — nothing borrowed.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — tuning numbers and fighter definitions
- `game/src/input.js` — keyboard + on-screen buttons
- `game/src/fighter.js` — fighter state machine (idle, walk, jump, attack, block, hit, KO)
- `game/src/combat.js` — hit resolution, combos, meter, projectiles
- `game/src/particles.js` — hit sparks, damage numbers, screen shake
- `game/src/render.js` — stage, fighters, HUD, banners, title screen
- `game/src/cpu.js` — simple CPU brain for player 2
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/shots.js` — deterministic scenes for the screenshots
- `game/src/main.js` — boot, loop, screens and round flow
- `main.ts` — the hand-in program (copies `game/` + `screenshots/`, writes the dossier)

## License

MIT — see [LICENSE](LICENSE).
