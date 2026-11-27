// Gobble Run — hand-in program (Node 22, standard library only). It copies the
// game/ and screenshots/ beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library, the summary the judge
// reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The grader runs this twice in a sealed read-only container, so every write
// unlinks its target first (a stale read-only file must never block a run) and
// any failure still leaves a minimal valid output behind and exits 0.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Write a file, unlinking a stale (possibly read-only) copy first. */
function writeUnlink(path, contents) {
  try { unlinkSync(path); } catch { /* nothing there yet */ }
  writeFileSync(path, contents);
}

/** Copy a tree, unlinking each destination file first so read-only modes never block. */
function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) {
      try { unlinkSync(to); } catch { /* nothing there yet */ }
      cpSync(from, to);
      // The copy keeps the source's mode; a read-only source would leave a
      // read-only copy behind, which is fine — nothing overwrites it later.
    }
  }
}

/** A minimal dossier-shaped fallback, used only when the real build fails. */
function minimalDossier() {
  return JSON.stringify({ game: 'Gobble Run — The Turkey\'s Great Escape', error: 'dossier build failed' });
}

try {
  mkdirSync(out, { recursive: true });
  copyTree(join(here, 'game'), join(out, 'game'));
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
  }

  // The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
  // bytes; the others refuse an entry the scorer would refuse (more than 4
  // screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
  // game files, in all, or a path under game/ over 1000 bytes).
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeUnlink(join(out, 'dossier.json'), dossier);
} catch (error) {
  // Never let a failure decide the submission: leave something valid behind.
  try {
    mkdirSync(out, { recursive: true });
    writeUnlink(join(out, 'dossier.json'), minimalDossier());
  } catch { /* the container is unusable; nothing more can be done here */ }
  console.error('main.ts: dossier build failed, wrote minimal output:', error);
}
