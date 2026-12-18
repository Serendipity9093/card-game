// Nine Lanterns — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (open game/index.html
// in a desktop browser; it plays offline). This program copies game/
// and screenshots/ into the output directory and writes dossier.json
// with the vendored make.fun library, which is the summary the judge
// reads. The copy is byte-for-byte and the dossier is deterministic:
// two runs over the same tree write identical bytes.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: screenshots at most 4 and 256 KiB each, the game
// tree bounded, and 160 KiB of source text in the dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  mkdirSync(join(out, name), { recursive: true });
  cpSync(from, join(out, name), { recursive: true });
}

// Fail loudly here, where the output is visible, rather than in the
// grader: the page must exist and the screenshots must be 3 or 4
// JPEGs inside the size cap the dossier enforces.
function guardEntry(): void {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing');
  }
  const shots = readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`screenshots/ holds ${shots.length} files, want 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(here, 'screenshots', name)).size;
    if (bytes > 262144) throw new Error(`screenshots/${name} is ${bytes} bytes, over the 262144 cap`);
    const head = readFileSync(join(here, 'screenshots', name)).subarray(0, 3);
    if (!(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      throw new Error(`screenshots/${name} is not a JPEG`);
    }
  }
}

guardEntry();
mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).sort();
  const shotBytes = shots.reduce((n, name) => n + statSync(join(out, 'screenshots', name)).size, 0);
  console.log(`Nine Lanterns handed in: ${shots.length} screenshots (${shotBytes} bytes), dossier ${dossier.length} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
