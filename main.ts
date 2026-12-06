// main.ts — Program hand-in Kapal Arunika (Node 22, standard library only).
//
// Menyalin game/ dan screenshots/ dari repo ini ke /output, lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts
// (salinan kit yang tidak diubah). Di luar container grader,
// MAKEFUN_OUTPUT_DIR menggantikan /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// main.ts berjalan dua kali di grader dan kedua run harus menulis byte
// yang sama: program ini deterministik (tidak ada waktu acak di output).

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps gate (reference/gate.json): hanya text_max_bytes yang membentuk byte
// dossier; sisanya menolak entri yang memang akan ditolak scorer.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true });
}

function countEntries(dir: string): number {
  let n = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      n++;
      if (e.isDirectory()) stack.push(join(d, e.name));
    }
  }
  return n;
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const gameEntries = countEntries(join(out, 'game'));
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  const dossierJson = JSON.parse(new TextDecoder().decode(dossier));
  console.log(`main.ts: dossier.json ditulis (${dossier.length} byte, teks ${dossierJson.text.length} byte); game/ ${gameEntries} entri; screenshots/ ${shots.length} gambar: ${shots.join(', ')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // Laporkan semua penolakan yang bisa dideteksi dari listing, lalu kata buildDossier.
  const problems: string[] = [];
  const shotsDir = join(out, 'screenshots');
  if (!existsSync(join(out, 'game', 'index.html'))) problems.push('game/index.html hilang');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ hilang');
  } else {
    for (const name of readdirSync(shotsDir)) {
      if (name.startsWith('.')) continue;
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} ${size} byte (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: nama tidak valid`);
    }
  }
  console.error('main.ts: dossier.json TIDAK ditulis — buildDossier menolak:');
  for (const p of problems) console.error(`  - ${p}`);
  console.error(`  (buildDossier: ${err.message})`);
  process.exitCode = 1;
}
