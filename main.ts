// Blacktide — the hand-in program for the make.fun pirate game bounty.
// Node 22, standard library only. It copies this entry's game/ and
// screenshots/ into the output directory and writes dossier.json with
// the kit's vendored library, so the sealed scorer can check the entry.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The
// program is deterministic: two runs over the same entry write the same
// bytes, and re-running into the same directory first clears it, so a
// stale screenshot from an earlier run can never survive into the next.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear a previous run's output tree, so the dossier always describes
// exactly what this run wrote. Refuse to clear anything that is not a
// plain output directory: never the repository root, never home.
function clearTree(dir: string): void {
  const resolved = join(dir);
  if (resolved === '/' || resolved === process.env.HOME) {
    throw new Error(`main.ts: refusing to clear ${resolved}`);
  }
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

clearTree(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

console.log(`Blacktide entry written to ${out}`);
