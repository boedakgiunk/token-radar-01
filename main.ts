// Token Radar, radar-9 entry.
// ==========================
//
// This is the program the grader runs, twice, on Node 22,
// using only the standard library.
//
// What it does, in order:
//   1. It reads the sealed snapshot, from /input/snapshot.json
//      by default, or from the file or directory named by
//      --input. Outside the grader, MAKEFUN_OUTPUT_DIR
//      stands in for /output.
//   2. It scores every pre-token protocol with the model in
//      lib/model.ts. That model is the radar-9 model: a fitted
//      size curve (log10 market cap on log10 TVL, OLS on the
//      95 dated traded peers), multiplied by fitted token odds
//      (a logit on log age and the category's shrunk token
//      share), with a best-deposit farm verdict against a 4%
//      T-bill, a ledger of all 758 protocols, ranges from the
//      size curve's own leave-one-out residuals, and a held-out
//      table of every term that was tested, kept or not. The
//      board is 192 rows: the 40 watchlist slugs, 133 early
//      protocols below the floor, and 19 off-list pre-token
//      protocols above the floor.
//   3. It writes the ranked board to /output/board.json and
//      the dashboard data to /output/data.js.
//   4. It copies this repository's dashboard/ and
//      screenshots/ into /output, unchanged.
//   5. It writes /output/dossier.json last, with the
//      vendored make.fun library, so the judge can read
//      the entry from one file. Before that it stamps the
//      dashboard data with this file's own sha256, so the
//      page can show which program built it.
//
// The dashboard itself is a static page. It needs no
// framework and no network: dashboard/index.html,
// dashboard/app.css and dashboard/app.js read
// /output/data.js, which this program writes from the
// same board it writes to board.json. So the page and
// the board can never disagree about a rank.
//
// Two limits live here, not in the vendored library:
// the scorer's dossier size cap and the screenshot
// pixel limits. This program checks both after it
// writes the dossier, and refuses the entry itself
// instead of letting the scorer do it silently.
//
// To run it locally:
//   mkdir -p out
//   MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import {
  closeSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  boardIssue,
  buildRadar,
  dataScript,
  parseSnapshot,
} from './lib/model.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  PLAIN_NAME,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-board.ts';

// ---------------------------------------------------------------------------
// Caps copied from the scorer's gate, because the grader hands this
// program no reference/ directory. Keep them equal to gate.json.
// ---------------------------------------------------------------------------

const TEXT_CAP_BYTES = 65_536;
const SHOT_CAP = { max: 4, max_bytes: 524_288 };
const DOSSIER_CAP_BYTES = 1_572_864;
const SHOT_PIXELS = { max_long_side: 1440, min_short_side: 800 };
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
const DASHBOARD_CAP = { max_files: 400, max_bytes: 4_194_304 };

// The directory this file lives in, so dashboard/ and
// screenshots/ are found relative to the repository root.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

// Read --name <value> from the command line, in either
// --name value or --name=value form, or return the fallback.
function flagValue(name: string, fallback: string): string {
  const args = process.argv;
  const at = args.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < args.length) {
    return args[at + 1]!;
  }
  const joined = args.find((a) => a.startsWith(`--${name}=`));
  if (joined === undefined) {
    return fallback;
  }
  return joined.slice(name.length + 3);
}

// Format a count the way the refusal messages do.
function fmtCount(v: number): string {
  return v.toLocaleString('en-US');
}

// True when path exists and is a directory; false for
// a missing path, a file, or anything else.
function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

// Copy one directory's plain files into `to`, skipping
// names that start with a dot, and return the names copied.
function copyPlainFiles(from: string, to: string): string[] {
  if (!existsSync(from)) {
    return [];
  }
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) {
      continue;
    }
    const source = join(from, name);
    if (!statSync(source).isFile()) {
      continue;
    }
    copyFileSync(source, join(to, name));
    copied.push(name);
  }
  return copied;
}

// ---------------------------------------------------------------------------
// Main run
// ---------------------------------------------------------------------------

const inputArg = flagValue('input', '/input');
const inputFile = inputArg.endsWith('.json')
  ? inputArg
  : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(
    `token radar: no snapshot at ${inputFile}: pass --input <snapshot.json|directory> or mount the sealed /input\n`,
  );
  process.exit(2);
}

const outDir = flagValue('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(
    `token radar: the model wrote a board the gate refuses: ${issue}\n`,
  );
  process.exit(1);
}

// The checksum is this program: the dashboard shows it so the page and the program
// that built it can be checked against each other.
radar.main_checksum = createHash('sha256').update(readFileSync(join(repoRoot, 'main.ts'))).digest('hex');

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outDir, 'data.js'), dataScript(radar));

copyPlainFiles(join(repoRoot, 'dashboard'), join(outDir, 'dashboard'));
const shots = copyPlainFiles(
  join(repoRoot, 'screenshots'),
  join(outDir, 'screenshots'),
);
if (shots.length < 3) {
  const plural = shots.length === 1 ? '' : 's';
  process.stderr.write(
    `token radar: screenshots/ holds ${shots.length} image${plural}: hand in 3, the board, a detail view and a filtered view\n`,
  );
  process.exit(1);
}
for (const name of shots) {
  if (SHOT_NAME.test(name)) {
    continue;
  }
  process.stderr.write(
    `token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`,
  );
  process.exit(1);
}

// The dossier is written last: the scorer rebuilds it from
// this /output and compares the bytes, so nothing after
// this point may change /output.
const caps: DossierCaps = {
  text_max_bytes: TEXT_CAP_BYTES,
  screenshots: SHOT_CAP,
  dashboard: DASHBOARD_CAP,
};
try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) {
    throw err;
  }
  // buildDossier stops at its first refusal. Print every
  // one instead, each with the path and the cap it is over,
  // and exit 1. A local run is where you read this: the
  // grader keeps a run's output from you.
  process.stderr.write(
    `token radar: ${describeDossierRefusal(outDir, caps, err)}\n`,
  );
  process.exit(1);
}

// The scorer also refuses a dossier over its size cap and
// a screenshot past its pixel limits. Name each one here,
// where you can read it, and exit 1 as the scorer would.
const gateProblems = listGateRefusals(outDir);
if (gateProblems.length > 0) {
  process.stderr.write(`token radar: ${gateProblems.join('\n')}\n`);
  process.exit(1);
}

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ` +
    `${snapshot.watchlist.length} on the watchlist, ` +
    `${board.length} rows scored ` +
    `(${radar.early_size} early, ${radar.off_list_size} off-list, ${radar.live_size} live set aside)\n` +
    `token radar: wrote ${join(outDir, 'board.json')}, ` +
    `${join(outDir, 'data.js')}, ` +
    `${join(outDir, 'dashboard')} (3 files), ` +
    `${join(outDir, 'screenshots')} (${shots.length} images) ` +
    `and ${join(outDir, 'dossier.json')}\n`,
);

// ---------------------------------------------------------------------------
// Dossier refusals, in full
// ---------------------------------------------------------------------------

// Every refusal buildDossier would make of `dir` under
// `caps`, one line each. buildDossier itself stops at the
// first; this walks the same ground and lists them all, so
// a local run shows everything that needs fixing at once.
// It reads only directory listings and each screenshot's
// first 8 bytes.
function listDossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const dashDir = join(dir, 'dashboard');
  const files: { path: string; bytes: number }[] = [];
  let walked = false;

  if (!isDir(dashDir)) {
    found.push(
      'dossier: dashboard/ is missing or not a directory (the page and its source are what the judge reads)',
    );
  } else {
    walked = true;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const current = rel === '' ? dashDir : join(dashDir, rel);
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (entry.isDirectory()) {
          if (entry.name.startsWith('.')) {
            found.push(
              `dossier: dashboard/${path}/ is a dot-directory (no name under dashboard/ starts with .)`,
            );
            walked = false;
          } else {
            stack.push(path);
          }
        } else if (entry.isFile()) {
          if (!PLAIN_NAME.test(entry.name)) {
            found.push(
              `dossier: dashboard/${path}: a file's name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
            );
            walked = false;
          }
          files.push({
            path,
            bytes: lstatSync(join(dashDir, path)).size,
          });
        } else {
          found.push(
            `dossier: dashboard/${path} is a symbolic link or special file (dashboard/ holds plain files and directories only)`,
          );
          walked = false;
        }
      }
    }
    files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    const maxFiles = caps.dashboard?.max_files ?? Infinity;
    const maxBytes = caps.dashboard?.max_bytes ?? Infinity;
    if (files.length > maxFiles) {
      const names = files.slice(0, 10).map((f) => f.path);
      const more = files.length > 10 ? `, and ${fmtCount(files.length - 10)} more` : '';
      found.push(
        `dossier cap: dashboard/ has ${fmtCount(files.length)} files (max ${fmtCount(maxFiles)}): ${names.join(', ')}${more}`,
      );
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > maxBytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `dashboard/${f.path} (${fmtCount(f.bytes)} bytes)`);
      found.push(
        `dossier cap: dashboard/'s files come to ${fmtCount(total)} bytes (max ${fmtCount(maxBytes)}); the largest: ${largest.join(', ')}`,
      );
    }
  }

  // screenshots/: plain files whose names do not start
  // with a dot, in name order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(
    caps.screenshots?.max ?? DOSSIER_MAX_IMAGES,
    DOSSIER_MAX_IMAGES,
  );
  const maxShotBytes = Math.min(
    caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES,
    DOSSIER_MAX_BYTES,
  );
  if (!isDir(shotsDir)) {
    found.push(
      'dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)',
    );
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) {
      found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    }
    if (names.length > maxShots) {
      found.push(
        `dossier cap: screenshots/ has ${fmtCount(names.length)} files (max ${fmtCount(maxShots)}): ${names.join(', ')}`,
      );
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const path = join(shotsDir, name);
      if (!PLAIN_NAME.test(name)) {
        found.push(
          `dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
        );
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        found.push(
          `dossier cap: screenshots/${name} is ${fmtCount(bytes)} bytes (max ${fmtCount(maxShotBytes)})`,
        );
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        found.push(
          `dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`,
        );
      }
    }
  }

  // The text opens with the Dashboard block, a line per
  // file: it and the cut line must fit text_max_bytes.
  if (walked) {
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    const block = [
      '## Dashboard',
      '',
      `Files: ${files.length} (${totalBytes} bytes)`,
      ...files.map((f) => `- ${f.path} (${f.bytes} bytes)`),
      '',
      '## Source',
      '',
      '',
    ].join('\n');
    const cutLine = `[Cut at ${caps.text_max_bytes} bytes: 0 files and 0 bytes left out.]\n`;
    const blockBytes = Buffer.byteLength(block) + Buffer.byteLength(cutLine);
    if (blockBytes > caps.text_max_bytes) {
      found.push(
        `dossier cap: the text's Dashboard block, a line for each of dashboard/'s ${fmtCount(files.length)} files, and the cut line come to ${fmtCount(blockBytes)} bytes (text_max_bytes ${fmtCount(caps.text_max_bytes)})`,
      );
    }
  }
  return found;
}

// What main.ts prints on stderr when buildDossier
// refuses: every refusal listDossierRefusals finds, then
// buildDossier's own words.
function describeDossierRefusal(
  dir: string,
  caps: DossierCaps,
  err: Error,
): string {
  let found: string[] = [];
  try {
    found = listDossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own
    // words below still name what it refused.
  }
  if (found.length === 0) {
    return `no dossier.json written: ${err.message}`;
  }
  const count = found.length === 1 ? '1 reason' : `${found.length} reasons`;
  return [
    `no dossier.json written: buildDossier refuses this entry (${count}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Scorer limits past the caps buildDossier checks
// ---------------------------------------------------------------------------

// Each scorer limit the written entry in `dir` is past,
// under a line naming dossier.json, or none: the dossier's
// bytes over DOSSIER_CAP_BYTES, and each screenshot (in
// name order, as the scorer reads them) whose long side is
// over SHOT_PIXELS.max_long_side or whose short side is
// under min_short_side. Its size comes from the PNG's IHDR
// or the JPEG's frame header. Each screenshot is read
// whole: buildDossier has already held each to
// SHOT_CAP.max_bytes. The scorer checks each image's whole
// structure besides, so passing here is no promise.
function listGateRefusals(dir: string): string[] {
  const found: string[] = [];
  const dossier = join(dir, 'dossier.json');
  const dossierBytes = statSync(dossier).size;
  if (dossierBytes > DOSSIER_CAP_BYTES) {
    found.push(
      `gate cap: dossier.json is ${fmtCount(dossierBytes)} bytes (dossier_max_bytes ${fmtCount(DOSSIER_CAP_BYTES)}): its screenshots are in it as base64, so smaller screenshots fit`,
    );
  }
  const shotsDir = join(dir, 'screenshots');
  const names = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  for (const name of names) {
    const size = readPictureSize(readFileSync(join(shotsDir, name)));
    if (size === null) {
      found.push(
        `gate: screenshots/${name} has no pixel size where the scorer reads one (a PNG's IHDR, first; a JPEG's frame header, before its first scan)`,
      );
      continue;
    }
    const long = Math.max(size.width, size.height);
    const short = Math.min(size.width, size.height);
    if (long > SHOT_PIXELS.max_long_side) {
      found.push(
        `gate cap: screenshots/${name} is ${size.width}x${size.height} pixels: its long side, ${fmtCount(long)}, is over max_long_side ${fmtCount(SHOT_PIXELS.max_long_side)}`,
      );
    }
    if (short < SHOT_PIXELS.min_short_side) {
      found.push(
        `gate cap: screenshots/${name} is ${size.width}x${size.height} pixels: its short side, ${fmtCount(short)}, is under min_short_side ${fmtCount(SHOT_PIXELS.min_short_side)}`,
      );
    }
  }
  if (found.length === 0) {
    return [];
  }
  const count = found.length === 1 ? '1 reason' : `${found.length} reasons`;
  return [
    `wrote ${dossier}, but the scorer refuses this entry (${count}):`,
    ...found.map((line) => `  ${line}`),
  ];
}

// A PNG's or a JPEG's width and height in pixels from its
// first bytes, or null when they are neither.
function readPictureSize(b: Uint8Array): { width: number; height: number } | null {
  const readU16 = (at: number): number => (b[at]! << 8) | b[at + 1]!;
  const readU32 = (at: number): number =>
    ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (
    b.length >= 24 &&
    pngMagic.every((v, i) => b[i] === v) &&
    String.fromCharCode(...b.subarray(12, 16)) === 'IHDR'
  ) {
    return { width: readU32(16), height: readU32(20) };
  }
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) {
    return null;
  }
  // A JPEG: walk its segments to the first frame header
  // (SOF0 to SOF15, except DHT, JPG and DAC).
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1]!;
    if (marker === 0xff) {
      at += 1;
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      at += 2;
    } else if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc
    ) {
      return { width: readU16(at + 7), height: readU16(at + 5) };
    } else if (marker === 0xd9 || marker === 0xda) {
      return null;
    } else {
      at += 2 + readU16(at + 2);
    }
  }
  return null;
}
