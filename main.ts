// Grand Prix Puncak Neon, handed in: the game is this directory's game/
// folder, plain static files a desktop browser loads offline (game/index.html
// and its ES modules, no library and no network request), and this program
// hands it in. It copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed: on the grader /output is a
// mount whose parent the grader user cannot write, so removing it fails with
// EACCES. Only its contents are cleared, and a copied directory is made
// writable before anything inside it is removed — cpSync keeps the source
// modes, so a copied directory arrives read-only.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * Empty a directory without removing the directory itself. A subdirectory is
 * made writable before its contents are removed: a copy of the read-only
 * repository arrives with read-only directories, and removing inside one
 * needs write permission on it.
 */
function emptyDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = lstatSync(path);
    if (st.isDirectory()) {
      chmodSync(path, 0o755);
      emptyDir(path);
      rmSync(path, { recursive: true, force: true });
    } else {
      rmSync(path, { force: true });
    }
  }
}

/** Make every directory under `dir` writable, so a later run can clear it. */
function makeDirsWritable(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (lstatSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      makeDirsWritable(path);
    }
  }
}

emptyDir(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
makeDirsWritable(join(out, 'game'));
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  makeDirsWritable(join(out, 'screenshots'));
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
