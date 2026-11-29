// Pixel Brawl — Ember vs Frost: the hand-in program (Node 22, standard
// library only). It copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game itself is plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library and no network request):
// two original fighters, health and meter bars, combos, specials, best-of-3
// rounds, and a round that ends with a winner.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
  // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function refusalReport(dir: string, root: string, caps: DossierCaps, first: DossierError): string {
  const lines: string[] = [];
  const seen = new Set<string>();
  const push = (line: string) => {
    if (!seen.has(line)) { seen.add(line); lines.push(line); }
  };
  push(`dossier: ${first.message}`);
  // Walk the tree the way buildDossier does, naming every refusal in full.
  const walk = (rel: string): void => {
    const abs = join(dir, rel);
    let st;
    try {
      st = lstatSync(abs);
    } catch {
      return;
    }
    if (st.isDirectory()) {
      for (const name of readdirSync(abs)) walk(rel ? `${rel}/${name}` : name);
      return;
    }
    if (!st.isFile()) {
      push(`dossier: ${rel} is not a regular file`);
      return;
    }
    if (rel === 'dossier.json') return;
    if (rel.startsWith(`${root}/`)) {
      const rest = rel.slice(root.length + 1);
      if (new TextEncoder().encode(rest).length > caps.game_path_max_bytes) {
        push(`dossier cap: ${rel} path is over ${caps.game_path_max_bytes} bytes`);
      }
      if (rest === 'index.html' && st.size > INDEX_HTML_MAX_BYTES) {
        push(`dossier cap: ${rel} is ${st.size} bytes, over ${INDEX_HTML_MAX_BYTES}`);
      }
    }
    if (rel.startsWith('screenshots/')) {
      if (st.size > caps.screenshots.max_bytes) push(`dossier cap: ${rel} is ${st.size} bytes, over ${caps.screenshots.max_bytes}`);
      const fd = openSync(abs, 'r');
      const head = new Uint8Array(8);
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) push(`dossier: ${rel} is not a PNG or JPEG`);
    }
  };
  walk('');
  const countFiles = (rel: string): number => {
    let n = 0;
    const abs = join(dir, rel);
    let st;
    try {
      st = lstatSync(abs);
    } catch {
      return 0;
    }
    if (st.isDirectory()) {
      n += 1;
      for (const name of readdirSync(abs)) n += countFiles(rel ? `${rel}/${name}` : name);
    } else {
      n += 1;
    }
    return n;
  };
  const gameFiles = countFiles(root);
  if (gameFiles > caps.game_max_files) push(`dossier cap: ${root}/ holds ${gameFiles} files and directories, over ${caps.game_max_files}`);
  let gameBytes = 0;
  const sumBytes = (rel: string): void => {
    const abs = join(dir, rel);
    let st;
    try {
      st = lstatSync(abs);
    } catch {
      return;
    }
    if (st.isDirectory()) {
      for (const name of readdirSync(abs)) sumBytes(rel ? `${rel}/${name}` : name);
    } else if (st.isFile()) {
      gameBytes += st.size;
    }
  };
  sumBytes(root);
  if (gameBytes > caps.game_max_bytes) push(`dossier cap: ${root}/ is ${gameBytes} bytes, over ${caps.game_max_bytes}`);
  let shotCount = 0;
  try {
    shotCount = readdirSync(join(dir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  } catch {
    shotCount = 0;
  }
  if (shotCount > caps.screenshots.max) push(`dossier cap: screenshots/ holds ${shotCount} images, over ${caps.screenshots.max}`);
  if (shotCount < 3) push(`dossier: screenshots/ holds ${shotCount} images, under 3`);
  return lines.join('\n');
}
