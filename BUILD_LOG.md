# Pixel Brawl — Ember vs Frost — BUILD LOG

- Competition: best-two-player-fighting-game-20261129-1200 (make.fun)
- Game title: Pixel Brawl — Ember vs Frost
- Repo: Maulidian14/pixel-brawl-2p
- Build session started: 29 Nov 2026 ~19:18 WIB (12:18 UTC), after the competition opened 12:00 UTC
- R1 cutoff: 30 Nov 2026 01:00 WIB. This is submit #1 of max 3; ≥1 slot saved for the Final.
- Board at build time: EMPTY (0 submissions, checked 17:15 WIB 29 Nov) — no Top-3 to research; built directly to the judge brief + rubric in RULES.txt (criteria order: complete 2P game in screenshots → fun/depth → feel/polish → look/originality → source structure).

## What was built (all code written in this session, no downloaded game code/assets)
- `game/src/config.js` — tuning numbers + fighter definitions (Ember: heavy/long reach; Frost: fast jab/fast feet)
- `game/src/fighter.js` — fighter state machine (idle/walk/jump/attack/block/hit/blockstun/KO/win)
- `game/src/combat.js` — hit resolution (active-frame windows, per-move range), combos, meter, projectiles, hitstop
- `game/src/particles.js` — hit sparks, damage numbers, dust, screen shake
- `game/src/render.js` — sunset dojo stage, vector-drawn fighters, HUD, banners, title/match-end screens, on-screen buttons
- `game/src/input.js` — keyboard (P1 WASD+F/G/H, P2 arrows+,/./) + mouse/touch on-screen buttons, edge-triggered attacks
- `game/src/cpu.js` — simple CPU brain for P2 (toggle C on title)
- `game/src/audio.js` — synthesised WebAudio SFX, no audio files
- `game/src/shots.js` — deterministic ?shot=title|fight|special|ko staging for screenshots
- `game/src/main.js` — loop, screens (title/intro/fight/roundEnd/matchEnd/paused), best-of-3, 60s timer, timeout/draw/double-KO rules
- `main.ts` (hand-in program, written in-session), `serve.ts`, `README.md` (3 make.fun badges), `.makefun/owner.json`
- `vendor/makefun-game.ts` — kit copy, unchanged (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129)
- Kit anchor: `makefun anchor dc9a1e8f6bbe54c7779df33170eed7e55bbe7b51 round 34383808` (init run first, before any game file)

## Local validation (headless Chromium via CDP, ~/workspace/makefun/fighting-tools/playtest.mjs)
- 24/24 checks PASS on the final run (29 Nov ~19:30 WIB):
  - title screen shows; Enter starts match (intro → fight); round timer counts down (3599 → 3539)
  - both fighters walk toward each other (distance 73); P1 jab 100 → 95; P2 block reads, blocked jab chip 95 → 94
  - P2 jab 100 → 96; P1 special spends 50 meter and throws a fireball (seen in flight)
  - KO ends round 1 (roundsWon 1); round 2 begins; second KO; match end screen; winner P1 2 rounds; R rematch restarts at round 1
  - no page exceptions
  - all 4 staged shots stage correctly (?shot= sets window.__shotReady)
- Bugs found and fixed in-session:
  1. `g.projectiles` missing from the game state object → renderer threw every frame, `pressed` inputs were never cleared, every tap double-fired. Fixed by exposing `combat.projectiles` on the game object.
  2. `serve.ts` returned 404 for `/?shot=…` (query string kept in the path). Fixed path handling.
  3. Headless viewport was 1280×520, not 1280×720 — forced 1280×720 via CDP Emulation.setDeviceMetricsOverride.
  4. Duplicate "2 HITS!" text (HUD callout + staged damage number). Removed the staged duplicate.
  5. Title-card blurbs overflowed the cards. Shortened.
  6. P1/P2 captions collided with the meter bars. Removed (button border colours already identify sides).
- Screenshots (1280×720 JPEG, each ≤ 256 KiB):
  - `screenshots/1-fight.jpg` (72,571 B) — cover: mid-fight, heavy kick landing, hit flash, "13", "2 HITS!", health 78 vs 64, timer 47
  - `screenshots/2-title.jpg` (97,303 B) — title screen, fighter cards, controls, START button
  - `screenshots/3-special.jpg` (69,940 B) — fireball mid-flight, Frost blocking, round 2, timer 33
  - `screenshots/4-ko.jpg` (78,996 B) — K.O.! banner, "EMBER WINS THE ROUND", Frost down, Ember win pose
- `main.ts` local run: exit 0, `out/dossier.json` 493,262 bytes (< 1.5 MiB cap).

## Submission
- (filled in by the submitting agent: submission ID, status, commit)
