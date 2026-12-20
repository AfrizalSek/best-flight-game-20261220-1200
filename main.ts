// ASHWING — hand-in program for make.fun best-flight-game-20261220-1200.
//
// What this program does, in order:
//   1. Checks the game tree against the bounty's caps (entry count, bytes, path length)
//      and confirms game/index.html is present and within its own size cap.
//   2. Checks the screenshots: 3 or 4 images, legal names, each within the byte cap,
//      each really a PNG or a JPEG by its opening bytes, and cross-checks them
//      against shots.json so the renders on disk are the shots the game planned.
//   3. Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
//      when set, else /output, else ./out beside this file) and verifies every
//      copied file byte for byte against its source by sha256.
//   4. Builds the dossier with the kit library's buildDossier over the copied
//      output, refuses it if it passes the gate's 1.5 MiB dossier cap, and
//      writes dossier.json.
//
// Determinism: every walk is sorted by name, nothing time-stamped is written,
// and stale output from an earlier run is cleared first, so two runs over the
// same repository write the same bytes. Node 22 standard library only.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, readGameTree } from './vendor/makefun-game.ts';

// The bounty's caps, as its gate states them.
const TEXT_CAP_BYTES = 163840;
const SHOT_MAX_COUNT = 4;
const SHOT_MAX_BYTES = 262144;
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 50331648;
const GAME_PATH_MAX_BYTES = 1000;
const INDEX_HTML_MAX_BYTES = 1048576;
const DOSSIER_GATE_MAX_BYTES = 1572864;

interface CopiedFile {
  path: string;
  bytes: number;
  sha256: string;
}

function log(line: string): void {
  console.log(`[ashwing] ${line}`);
}

function fail(message: string): never {
  throw new Error(message);
}

function sha256Of(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir(root: string): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv !== '') return resolve(fromEnv);
  try {
    mkdirSync('/output', { recursive: true });
    return '/output';
  } catch {
    return join(root, 'out');
  }
}

/** Every directory and file under base, relative POSIX paths, name-sorted; refuses links and special files. */
function walkTree(base: string): { dirs: string[]; files: string[] } {
  const dirs: string[] = [];
  const files: string[] = [];
  const visit = (rel: string): void => {
    const abs = rel === '' ? base : join(base, rel);
    const entries = readdirSync(abs, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isSymbolicLink()) fail(`hand-in tree holds a symlink: ${child}`);
      if (entry.isDirectory()) {
        dirs.push(child);
        visit(child);
      } else if (entry.isFile()) {
        files.push(child);
      } else {
        fail(`hand-in tree holds a special file: ${child}`);
      }
    }
  };
  visit('');
  return { dirs, files };
}

/** Copies a tree file by file and returns a sha256 record of everything written. */
function copyTree(srcBase: string, dstBase: string): CopiedFile[] {
  const { dirs, files } = walkTree(srcBase);
  mkdirSync(dstBase, { recursive: true });
  for (const dir of dirs) mkdirSync(join(dstBase, dir), { recursive: true });
  const copied: CopiedFile[] = [];
  for (const file of files) {
    const bytes = readFileSync(join(srcBase, file));
    writeFileSync(join(dstBase, file), bytes);
    copied.push({ path: file, bytes: bytes.length, sha256: sha256Of(bytes) });
  }
  return copied;
}

/** Reads every copied file back and demands the same length and digest as its source. */
function verifyCopies(dstBase: string, copied: CopiedFile[]): void {
  for (const record of copied) {
    const back = readFileSync(join(dstBase, record.path));
    if (back.length !== record.bytes || sha256Of(back) !== record.sha256) {
      fail(`copied file does not match its source: ${record.path}`);
    }
  }
}

function checkGame(gameDir: string): void {
  const tree = readGameTree(gameDir, {
    game_max_files: GAME_MAX_FILES,
    game_max_bytes: GAME_MAX_BYTES,
    game_path_max_bytes: GAME_PATH_MAX_BYTES,
  });
  const byClass = { source: 0, vendored: 0, asset: 0 };
  for (const file of tree.files) byClass[file.cls]++;
  log(`game tree: ${tree.count} entries, ${tree.totalBytes} bytes (source ${byClass.source}, vendored ${byClass.vendored}, asset ${byClass.asset})`);
  const index = tree.files.find((file) => file.path === 'index.html');
  if (index === undefined) fail('game/index.html is missing');
  if (index.bytes > INDEX_HTML_MAX_BYTES) fail(`game/index.html is ${index.bytes} bytes, over the ${INDEX_HTML_MAX_BYTES} cap`);
  log(`game/index.html: ${index.bytes} bytes`);
}

const SHOT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

function checkScreenshots(shotsDir: string, root: string): string[] {
  const names = readdirSync(shotsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  if (names.length < 3 || names.length > SHOT_MAX_COUNT) {
    fail(`screenshots/ holds ${names.length} images; the bounty takes 3 or 4`);
  }
  for (const name of names) {
    if (!SHOT_NAME.test(name)) fail(`screenshots/${name}: name must be letters, digits and . _ -, not starting with . or -`);
    const bytes = readFileSync(join(shotsDir, name));
    if (bytes.length > SHOT_MAX_BYTES) fail(`screenshots/${name} is ${bytes.length} bytes, over the ${SHOT_MAX_BYTES} cap`);
    const isPng = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) fail(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  const planPath = join(root, 'shots.json');
  if (existsSync(planPath)) {
    const planned = JSON.parse(readFileSync(planPath, 'utf8')) as Array<{ name: string }>;
    for (const shot of planned) {
      if (!names.includes(shot.name)) fail(`shots.json plans ${shot.name}, but screenshots/ does not hold it`);
    }
    log(`shots.json plan matches the ${planned.length} renders on disk`);
  }
  return names;
}

function main(): void {
  const root = repoRoot();
  const out = outputDir(root);
  const gameSrc = join(root, 'game');
  const shotsSrc = join(root, 'screenshots');
  if (out === root || out.startsWith(gameSrc + sep) || out.startsWith(shotsSrc + sep)) {
    fail(`output directory ${out} would overwrite the hand-in sources`);
  }
  log('ASHWING hand-in starting');
  log(`repository: ${root}`);
  log(`output: ${out}`);

  checkGame(gameSrc);
  const shotNames = checkScreenshots(shotsSrc, root);
  log(`screenshots: ${shotNames.join(', ')} (cover ${shotNames[0]})`);

  mkdirSync(out, { recursive: true });
  for (const stale of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(out, stale), { recursive: true, force: true });
  }
  const gameCopies = copyTree(gameSrc, join(out, 'game'));
  const shotCopies = copyTree(shotsSrc, join(out, 'screenshots'));
  verifyCopies(join(out, 'game'), gameCopies);
  verifyCopies(join(out, 'screenshots'), shotCopies);
  log(`copied ${gameCopies.length} game files and ${shotCopies.length} screenshots; every copy verified byte for byte`);

  const dossier = buildDossier(out, {
    text_max_bytes: TEXT_CAP_BYTES,
    screenshots: { max: SHOT_MAX_COUNT, max_bytes: SHOT_MAX_BYTES },
    game_max_files: GAME_MAX_FILES,
    game_max_bytes: GAME_MAX_BYTES,
    game_path_max_bytes: GAME_PATH_MAX_BYTES,
  });
  if (dossier.length > DOSSIER_GATE_MAX_BYTES) {
    fail(`dossier is ${dossier.length} bytes, over the gate's ${DOSSIER_GATE_MAX_BYTES} cap`);
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  log(`dossier.json: ${dossier.length} bytes (gate cap ${DOSSIER_GATE_MAX_BYTES}), sha256 ${sha256Of(dossier)}`);
  log('hand-in complete');
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`[ashwing] dossier refused${err.limit !== null ? ` (limit ${err.limit})` : ''}: ${err.message}`);
  } else {
    console.error(`[ashwing] hand-in failed: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exit(1);
}
