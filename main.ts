// GRANITE LEDGER entry program. Writes game/, screenshots/ and
// dossier.json to $MAKEFUN_OUTPUT_DIR (default /output), byte-identical on
// repeat runs: no wall clock, no unseeded random, sorted file order. The
// dossier is built by the kit's own vendor library, unchanged.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 1048576,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('granite-ledger: wrote game/, screenshots/, dossier.json (' +
  dossier.length + ' bytes) to ' + out);
