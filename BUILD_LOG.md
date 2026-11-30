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

## Submission — HANDOFF TO PARENT (not submitted by the builder)
- Repo + commit are FINAL and pushed (see above). The builder did NOT bundle, check or submit: the kit RULES.txt and the turkey-v10 pattern (AUDIT-R3.md: "JANGAN: submit, bundle, atau `makefun check` sendiri — parent yang bundle/check/submit") say a Muse subagent does not bundle/submit — its usage rows are written only once its run completes, and the run's prompt provenance sits with the parent.
- Builder agent_id: `09ae5283-c323-45af-af23-240c53e6368a` — usage rows still need attaching (see commands below).
- `bundle --dry-run` findings (29 Nov ~19:40 WIB): 5 Muse app sessions found (builder 09ae5283, 57 turns; parent b804bf79, 4 turns; 96da0db0 + e223f352, sessions that wrote ~/memory/2026-11-29.md; earliest fff3257d, 10 turns). System prompt uploaded (~/workspace/system/system_prompt.md); instructions collected (~/AGENTS.md). Missing for the run record: the prompt, MCP servers, provider + effort. 0 usage rows attached without --muse-usage (expected — attach via the SELECT below).
- WARNING for the parent: session fff3257d's first record is 2026-11-29T11:57:40Z, BEFORE the 12:00Z opening — including it fails thinking_in_window. Bundle with --no-discover + --session for exactly the sessions that built the entry (builder + parent), so the pre-opening session stays out.
- Parent commands (kit at ~/workspace/makefun/fighting-kit/best-two-player-fighting-game-20261129-1200-kit):
  1. Usage rows (muse.db): SELECT u.agent_id AS agent_id, u.message_id AS message_id, u.created_at AS created_at, u.input_tokens AS input_tokens, u.output_tokens AS output_tokens, a.model AS model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('09ae5283-c323-45af-af23-240c53e6368a','b804bf79-c10f-47ea-bb24-bb42b154cf97','96da0db0-d349-4450-beb8-0bc233d356e6','e223f352-4f1a-4ba2-a792-1ba9232e7feb','fff3257d-f7fa-4054-bcf8-96ddbcd4fa3c') ORDER BY u.created_at DESC LIMIT 500 — write rows unchanged, one JSON object per line, to a file (e.g. ~/workspace/makefun/fighting-tools/muse-usage.jsonl).
  2. Bundle: node cli/makefun.mjs bundle --repo ~/workspace/makefun/fighting-01 --out ~/workspace/makefun/fighting-tools/transcripts.tar.gz --muse-usage <usage file> --provider meta --model muse-spark-1.3 --effort default --mcp none --redact "Maulidian Arif Rofiat" --prompt-file <file with the user's own words that started this run> --prompt-origin handed-off --prompt-via "coordinator session b804bf79 spawned the builder after the user's 29 Nov 17:23 WIB approval to build Rubik's then Fighting sequentially" --notes "Pixel Brawl fighting game, built by the builder subagent in-session"
  3. Check: node cli/makefun.mjs check --kit . --repo ~/workspace/makefun/fighting-01 --transcripts ~/workspace/makefun/fighting-tools/transcripts.tar.gz — must be clean before submitting.
  4. Submit: node cli/makefun.mjs submit --competition best-two-player-fighting-game-20261129-1200 --repo-url https://github.com/Maulidian14/pixel-brawl-2p --commit 2c3adb1bf1a843f59aae46f50020346eb06df0a8 --title "Pixel Brawl — Ember vs Frost" --bundle ~/workspace/makefun/fighting-tools/transcripts.tar.gz --keypair ~/workspace/makefun/gta6-01/makefun-keypair.json — then verify with `status --submission <id>`.
- R1 cutoff: 30 Nov 2026 01:00 WIB. This is submit #1 of max 3; ≥1 slot saved for the Final.

## Submission — DONE by coordinator (parent session b804bf79), 29 Nov ~19:59 WIB
- Submitted: 29 Nov 2026 19:38:40 UTC (02:38? no — 12:38:40 UTC = 19:38:40 WIB), well before R1 cutoff 30 Nov 01:00 WIB.
- Submission ID: 01a22750-8ce4-70de-97f9-d9117922890f (submit #1 of max 3; 2 slots saved, ≥1 for Final).
- Title: "Pixel Brawl — Ember vs Frost". Repo: https://github.com/Maulidian14/pixel-brawl-2p @ 227963a60af2b78a90c58a563615f317c9f4986a (public, MIT, created after open).
- Bundle: ~/workspace/makefun/fighting-tools/transcripts.tar.gz (310,259 B, sha256 fdf11fdda5ef2fe873fbfcf2657ca59ed8d1e7808df65fcb6f3d4027071b8fef) — 2 sessions (builder 09ae5283, 65 turns; coordinator b804bf79, 17 turns), 2 usage rows attached, prompt-origin scheduled. Pre-opening session fff3257d EXCLUDED (--no-discover + explicit --session files).
- Local check: 16 passed, 0 failed, 6 skipped (thinking_own_work 99.3%, reproduces, revised, in_window, fresh, priced all pass).
- Server status (verified 19:59 WIB): "scored, outcome not decided yet", stage checked; all server checks pass (account_wallet, repo_owner, repo_public, license_osi, repo_created_after_open, commit_in_repo, duplicate_snapshot, security_audit, repo_readme, transcripts, thinking_committed — bundle sha256 matches signed entry message). Cover screenshot visually verified by coordinator: real fight render, health bars, timer 47, "2 HITS!" + damage 13, hit flash.
- R1 judging after cutoff 30 Nov 01:00 WIB; result due 15 Dec 2026. Claim code: chat only, NOT in this file.
- Note: submit used --repo-url (GitHub repo public + verified) per builder handoff and turkey precedent; the local check's source-bundle note describes the no-GitHub-repo fallback only.

## v2 build — 30 Nov 2026 ~09:50–10:00 WIB (submit #2 of max 3, R3 cutoff 13:00 WIB)
- R2 result (live, cek koordinator 30 Nov ~08:45 WIB): #2.830/5.396, skor 51,3333% (sama persis dengan R1; rank turun karena field membesar). Proxy Gemini v1: 52/100 (kriteria 1=65, 2=45, 3=35, 4=25, 5=90). Audit lengkap: FIGHTING-V2-AUDIT.md.
- Semua perubahan v2 adalah RENDER-ONLY: hitbox/range/damage/kecepatan (body.w/body.h, MOVES) TIDAK disentuh. Konstanta baru `RENDER_SCALE = 1.5` dan `PROJECTILE_DRAW_LIFT = 42` di config.js.
- Perubahan per file:
  - `game/src/config.js` — `RENDER_SCALE`, `PROJECTILE_DRAW_LIFT`.
  - `game/src/render.js` — fighter digambar 1,5x (kepala ~30% tinggi frame); stage dipadatkan (pegunungan naik, matahari di lembah, torii lebih tinggi); hit-flash putih total → warna dicerahkan 40% + outline siluet warna aksen + star burst di dada; fireball/shard ~2x + trail api/es + digambar di tinggi dada visual; label meter 17px + stroke gelap (tetap di atas fighter); combo callout 46px + pop scale di atas kepala; Ember torso 60 + rambut api lebih tinggi/liar; Frost torso 34 + kristal es di bahu; overlay burn/slow diskalakan ke tubuh gambar.
  - `game/src/combat.js` — posisi spark/damage-number mengikuti tubuh gambar (kosmetik saja); duplikat floating "X HITS!" dihapus (callout HUD satu-satunya); spark kena projectile ikut lift visual.
  - `game/src/particles.js` — damage number 26px → 40px + pop 1,45x di frame awal.
  - `game/src/shots.js` — posisi staging spark/number disesuaikan ke tinggi visual; posisi title 210/1070 (kepala tidak lagi tertutup teks kontrol).
  - `game/src/main.js` — posisi awal title 210/1070 (alasan sama).
  - `screenshots/` — 4 shot diregenerate (lihat bawah).
  - `FIGHTING-V2-AUDIT.md` — audit R2 + data banding proxy judge (koordinator).
- Playtest headless (`~/workspace/makefun/fighting-tools/playtest.mjs all`): 24/24 LOLOS di run final (30 Nov ~10:00 WIB). Satu FAIL flaky di run pertama ("fireball seen: false" — jendela polling CDP terlewat, meter tetap terpakai 100→50); run ulang play-only 20/20, lalu run final all 24/24 bersih, tanpa page exception.
- Screenshots baru (1280×720 JPEG, ≤256 KiB): 1-fight.jpg 81.904 B, 2-title.jpg 99.192 B, 3-special.jpg 76.598 B, 4-ko.jpg 84.299 B. Diverifikasi visual: fighter besar, Frost tetap biru saat kena hit, fireball besar di dada, "2 HITS!"/"13" besar, label "ICE SHARD" terbaca di atas tubuh rebah.
- `main.ts` lokal: exit 0, `out/dossier.json` 531.096 B. Total game+screenshots 413.796 B (< 1,5 MiB).
- Catatan untuk koordinator: audit menyebut 2 hal di luar cakupan tugas v2 ini — (a) shot matchEnd best-of-3 tidak ada di screenshot (minor), (b) "14 tombol bawah berisik" — keduanya TIDAK diubah; butuh keputusan koordinator bila mau disentuh di Final.
- Builder TIDAK bundle/check/submit (tugas koordinator).


## v3 build — 30 Nov 2026 ~13:15–14:20 WIB (submit #3 of max 3, TERAKHIR, Final cutoff 19:00 WIB)
- R3 result (live, cek koordinator 30 Nov 13:08 WIB): v2 #725/6.709, skor 53,9096% (naik dari R2 #2.830/51,33%; +2.105 rank, +2,58 poin). Proyeksi proxy 62–72 TERBUKTI ketinggian — juri live lebih ketat.
- Semua perubahan v3 RENDER-ONLY: hitbox/range/damage/kecepatan (MOVES, body.w/body.h) TIDAK disentuh. Semua perbaikan v2 dipertahankan.
- Perubahan per file:
  - `game/src/shots.js` — shot baru `match`: layar matchEnd (drawMatchEnd yang sudah ada) dengan Ember menang match 2–1, Frost KO rebah, tombol REMATCH (R). Fighter diposisikan lebar (400/880) supaya tubuh tidak menutupi tombol REMATCH/tengah atau teks pemenang/skor. Shot `ko` tetap ada di kode (dipakai live playtest) tapi tidak lagi jadi screenshot ke-4.
  - `game/src/render.js` — drawButtons dirapikan (visual saja): tiap kelompok 7 tombol duduk di satu panel gelap tipis (y 644–710, di bawah meter 630–642) dengan tepi warna pemain (oranye P1 / biru P2, alpha 0,55); fill tombol jadi `rgba(26,13,18,0.92)` yang lebih konsisten; garis aksen tipis di tepi atas tiap tombol; border held tetap emas. Geometri tombol (x/y/w/h) TIDAK berubah — hit area input identik.
  - `game/src/main.js` — komentar daftar shot diperbarui (ko → match).
  - `~/workspace/makefun/fighting-tools/playtest.mjs` — daftar shot `['ko','4-ko.jpg']` → `['match','4-match.jpg']`.
  - `screenshots/` — 4-ko.jpg DIHAPUS (main.ts menolak >4 screenshot); 4 shot baru: 1-fight.jpg 82.194 B, 2-title.jpg 99.192 B (tidak berubah isinya), 3-special.jpg 76.685 B, 4-match.jpg 56.558 B. Diverifikasi visual satu per satu: 4-match tajam — "EMBER WINS!" besar, "Ember the Forge-Brawler takes the match 2–1" terbaca, tombol "↻ REMATCH (R)" kuning jelas, Ember pose menang kiri, Frost rebah kanan, tidak ada teks tertutup tubuh.
- Playtest penuh (`playtest.mjs all`): 22/22 LOLOS di run pertama (30 Nov ~14:15 WIB), 0 failed, tanpa page exception — termasuk match end live + rematch + 4 shot staging.
- `main.ts` lokal: exit 0, `out/dossier.json` 496.664 B. Total game+screenshots 388.495 B (~0,37 MiB, < 1,5 MiB).
- Builder TIDAK bundle/check/submit (tugas koordinator).

## v3.1 build — 30 Nov 2026 ~13:45–14:00 WIB (revisi mikro audit Opus, submit Final TERAKHIR, cutoff 19:00 WIB)
- R3 result (live, cek koordinator 30 Nov 13:08 WIB): v2 #725/6.709, skor 53,9096%.
- Semua perubahan v3.1 RENDER-ONLY + teks README: hitbox/range/damage/kecepatan (MOVES, body.w/body.h) TIDAK disentuh. Semua perbaikan v2/v3 dipertahankan.
- Perubahan per file:
  - `README.md` — judul baris 1: `# Pixel Brawl — Ember vs Frost` → `# Ember vs Frost — Best of 3, 60 Seconds a Round` (judul submit baru). Baris 12: `chilling shard` → `ice shard`. Baris 32 sudah menyebut "ice shard" (konsisten dengan HUD "ICE SHARD"); frasa harfiah "fast chill" TIDAK ada di README. Nama repo (pixel-brawl-2p) dan teks canvas "PIXEL BRAWL" TIDAK diubah. Catatan: blurb Frost di `game/src/config.js` ("Fast feet, fast jab, chilling shard.") SENGAJA tidak diubah — teks itu digambar di layar title, mengubahnya akan merusak byte-identik shot 2 yang disyaratkan.
  - `game/src/render.js` — drawButtons de-noise: garis aksen 1px di atas tiap tombol DIHAPUS; panel inset 14px dari tepi kiri/kanan/bawah frame (P1 x 14..610, P2 x 670..1266, y 644..706, tinggi 62 — lantai kayu terlihat di sekeliling panel); border tombol tak-ditekan digambar globalAlpha 0,6; border emas saat ditekan tetap full opacity (lineWidth 3). Geometri tombol (x/y/w/h) TIDAK berubah. drawMatchEnd: skor akhir "2–1" emas besar (40px Arial Black, y 362, tengah) di celah antara subline (y 322) dan tombol REMATCH (y 390) — DILAKUKAN, bukan di-skip; revisi pertama (46px di y 374) tumpang tindih dengan tepi atas REMATCH karena text() memakai middle baseline, diperbaiki ke 40px/y 362 (rentang ~342..382, bersih dari subline ~335 dan tombol 390) dan diverifikasi visual.
  - `game/src/shots.js` — staging `fight` baru (hero shot ice shard): Frost (630) baru melempar ICE SHARD (proyektil `kind: 'shard'` cyan di x 505, y GROUND_Y-96), Ember (410) dalam pose hit + flash, spark di dada + damage number "10" di atas rambut api (y GROUND_Y-280), timer 40 detik, Round 1, HP 72 vs 84, meter 62 vs 24. Celah antar badan terdekat ~105px (torso ~150px) — lebih lebar dari target ~60px karena kristal shard (~68px lebar) butuh ruang kosong di kedua sisinya; Frost stateT 8 (< startup 12) disengaja supaya lengan/orb special-nya yang terulur tidak menutupi jalur shard. Staging `title`/`special`/`match` TIDAK diubah.
  - `screenshots/` — 4 shot diregenerate: 1-fight.jpg 78.114 B (shard cyan jelas di udara, celah bersih, timer 40), 2-title.jpg 99.192 B (sha256 e3d88f1d… — BYTE-IDENTIK dengan v3, staging title tak tersentuh), 3-special.jpg 74.213 B (Round 2, fireball, timer 33), 4-match.jpg 57.695 B ("2–1" emas besar bersih di atas REMATCH). Urutan galeri: 1 Aksi Ice Shard → 2 Title → 3 Aksi Round 2 → 4 Menang 2–1. Diverifikasi visual satu per satu.
- Playtest penuh (`playtest.mjs all`): 22/22 LOLOS (30 Nov ~14:00 WIB), 0 failed, tanpa page exception — termasuk match end live + rematch + 4 shot staging.
- `main.ts` lokal: exit 0, `out/dossier.json` 490.881 B. Total game+screenshots 384.443 B (~0,37 MiB, < 1,5 MiB); tiap screenshot ≤256 KiB.
- Builder TIDAK bundle/check/submit (tugas koordinator).

## v3.2 build — 30 Nov 2026 ~14:05–14:10 WIB (revisi mikro terakhir, submit Final TERAKHIR, cutoff 19:00 WIB)
- Keputusan pengguna 30 Nov 14:01 WIB: perbaiki teks canvas title "PIXEL BRAWL" → "EMBER VS FROST" + re-shoot Shot 2 saja. Paket final mode siap-kirim; SUBMIT DIKUNCI jam 17:45 WIB (maks 18:15).
- SATU-SATUNYA perubahan kode (RENDER-ONLY): `game/src/render.js:534` (drawTitle) — teks `'PIXEL BRAWL'` → `'EMBER VS FROST'`. Spesifikasi dipertahankan persis: `900 96px "Arial Black"`, centered x=640, y=128, fill `#ffd166`, stroke `rgba(20,8,4,0.95)`. TIDAK disentuh: `game/src/config.js` (blurb Frost "chilling shard" SENGAJA dibiarkan), CSS panel tombol, staging shot 1/3/4, README, judul submit, gameplay (MOVES, body.w/h, hitbox, damage, speed). Tidak ada fitur baru.
- Screenshots: HANYA `2-title.jpg` yang berubah (103.516 B, sha256 `87b175c934f72637c96bce6e1c405264996c2066825767623ba82cb278484523`). Shot 1/3/4 BYTE-IDENTIK dengan v3.1 (verifikasi sha256 setelah restore dari git — lihat bawah). Playtest `all` sempat me-regenerate 1-fight + 3-special beda beberapa byte (timer/damage, pola yang sama seperti v3.1); keduanya dikembalikan dari commit e2658e3 SETELAH playtest terakhir, lalu sha256 diverifikasi ulang.
- Verifikasi visual 2-title.jpg (dibaca langsung oleh builder): "EMBER VS FROST" ter-render bersih huruf emas besar, membentang ~x 215–1065 di canvas 1280 — muat dengan margin lebar di kedua sisi, TIDAK overflow, TIDAK terpotong, TIDAK menabrak subtitle (y 196, celah bersih), kartu fighter, atau lampion gantung di pojok. Catatan (bukan cacat): nama "Ember vs Frost" kini muncul dua kali di layar title — sekali besar di judul, sekali di subtitle "EMBER vs FROST — a two-player fighting game" — itu konsekuensi langsung dari perubahan yang diminta pengguna.
- Playtest penuh (`playtest.mjs all`): 22/22 LOLOS (30 Nov ~14:05 WIB), 0 failed, tanpa page exception — termasuk match end live + rematch + 4 shot staging.
- `main.ts` lokal: exit 0, `out/dossier.json` 496.652 B. Total game+screenshots 388.770 B (~0,37 MiB, < 1,5 MiB); tiap screenshot ≤256 KiB.
- sha256 screenshot (sebelum v3.1 → sesudah v3.2):
  - 1-fight.jpg: `5ef9125b…07203c` → `5ef9125b…07203c` (TETAP)
  - 2-title.jpg: `e3d88f1d…c5de32` → `87b175c9…84523` (BERUBAH — re-shoot)
  - 3-special.jpg: `f99ae614…7e1a17ea` → `f99ae614…7e1a17ea` (TETAP)
  - 4-match.jpg: `10155eed…6607f3` → `10155eed…6607f3` (TETAP)
- Builder TIDAK bundle/check/submit (tugas koordinator).

## v3.3 build — 30 Nov 2026 ~14:15–14:25 WIB (revisi mikro terakhir, submit Final TERAKHIR, cutoff 19:00 WIB)
- Keputusan pengguna 30 Nov 14:11 WIB: perbaiki blurb kartu Frost "chilling shard" → "ice shard" + re-shoot Shot 2 saja. Paket final mode siap-kirim; SUBMIT DIKUNCI jam 17:45 WIB (maks 18:15).
- SATU-SATUNYA perubahan kode (teks saja): `game/src/config.js:88` — blurb Frost `'Fast feet, fast jab, chilling shard.'` → `'Fast feet, fast jab, ice shard.'` Teks baru lebih pendek, jadi tidak ada risiko overflow. TIDAK disentuh: gameplay (MOVES, body.w/h, hitbox, damage, speed), CSS panel tombol, staging shot 1/3/4, README, judul submit, teks canvas judul ("EMBER VS FROST" tetap), file lain apa pun. Tidak ada fitur baru.
- Screenshots: HANYA `2-title.jpg` yang berubah (103.251 B, sha256 `94bf75a20d544a86180dda57f513e6c2c8607db2e77d43a7d92456329631cdd7`). Shot 1/3/4 BYTE-IDENTIK dengan v3.2 (verifikasi sha256 setelah restore dari git — lihat bawah). Playtest `all` sempat me-regenerate 1-fight + 3-special beda beberapa byte (timer/damage, pola yang sama seperti v3.1/v3.2); keduanya dikembalikan dari commit 3f8f3ec SETELAH playtest terakhir, lalu sha256 diverifikasi ulang. Catatan: perintah tugas menulis `git checkout -- screenshots/` — itu TIDAK dipakai apa adanya karena akan ikut mengembalikan shot 2 baru; yang di-restore hanya `screenshots/1-fight.jpg` + `screenshots/3-special.jpg`.
- Verifikasi visual 2-title.jpg (dibaca langsung oleh builder): blurb baru "Fast feet, fast jab, ice shard." ter-render bersih satu baris di tengah kartu Frost (border biru, kanan), TIDAK overflow, TIDAK terpotong, TIDAK menabrak baris "ICE SHARD · costs 50 meter" di bawahnya. Judul "EMBER VS FROST" tetap, subtitle tetap.
- Playtest penuh (`playtest.mjs all`): 22/22 LOLOS di run pertama (30 Nov ~14:20 WIB), 0 failed, tanpa page exception — termasuk match end live + rematch + 4 shot staging.
- sha256 screenshot (v3.2 → v3.3):
  - 1-fight.jpg: `5ef9125b…07203c` → `5ef9125b…07203c` (TETAP)
  - 2-title.jpg: `87b175c9…84523` → `94bf75a2…31cdd7` (BERUBAH — re-shoot)
  - 3-special.jpg: `f99ae614…7e1a17ea` → `f99ae614…7e1a17ea` (TETAP)
  - 4-match.jpg: `10155eed…6607f3` → `10155eed…6607f3` (TETAP)
- Builder TIDAK bundle/check/submit (tugas koordinator).
