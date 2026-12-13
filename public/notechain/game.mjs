// The rules of NoteChain, without any DOM: keys (stages), tiles, which tiles link, and scoring.
// Random numbers come in as a function (rng) so the tests can repeat a board.
//
// Letters are 0–6 = C D E F G A B. A tile is { id, l (letter), a (−1 flat, 0, +1 sharp), ok }.
// ok = false is a fake, a note that is not in the key:
//  - a letter the key signature changes, without the change (in G major, F is a fake and F♯ is real)
//  - from the "normal" difficulty, another letter with a ♯ or ♭ the key does not have (F♯ in C major)

import * as C from "./config.mjs";

export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
export const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B
export const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // B E A D G C F
const SHARP_TONIC = [0, 4, 1, 5, 2, 6, 3, 0]; // C G D A E B F♯ C♯
const FLAT_TONIC = [0, 3, 6, 2, 5, 1, 4, 0]; // C F B♭ E♭ A♭ D♭ G♭ C♭
const SEMI = [0, 2, 4, 5, 7, 9, 11];

// Keys ("stages"): 0 = C major, 1…7 = sharps, −1…−7 = flats. All of them can be played at any time.
export const SHARP_ROUTE = [1, 2, 3, 4, 5, 6, 7];
export const FLAT_ROUTE = [-1, -2, -3, -4, -5, -6, -7];
export const STAGES = [0, ...SHARP_ROUTE, ...FLAT_ROUTE];
export const isStage = (n) => Number.isInteger(n) && n >= -7 && n <= 7;

// The accidental of each letter in the key of stage n
export function accOf(n) {
  const a = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < Math.abs(n); i++) a[n > 0 ? SHARP_ORDER[i] : FLAT_ORDER[i]] = n > 0 ? 1 : -1;
  return a;
}
export function tonic(n) {
  const l = n >= 0 ? SHARP_TONIC[n] : FLAT_TONIC[-n];
  return { l, a: accOf(n)[l] };
}
// The changed letters in the order the key signature adds them (F♯ C♯ … / B♭ E♭ …)
export function changed(n) {
  const acc = accOf(n);
  return (n > 0 ? SHARP_ORDER : FLAT_ORDER).slice(0, Math.abs(n)).map((l) => ({ l, a: acc[l] }));
}

// The accidental of a fake on a letter the key does not change: the "black key" spelling for the
// side of the key (sharps in sharp keys, flats in flat keys; in C major either), never E♯ B♯ C♭ F♭
export function otherFakeAcc(n, l, rng) {
  const up = l !== 2 && l !== 6, down = l !== 0 && l !== 3; // E, B have no ♯ here; C, F no ♭
  if (n > 0) return up ? 1 : -1;
  if (n < 0) return down ? -1 : 1;
  return up && down ? (rng() < 0.5 ? 1 : -1) : up ? 1 : -1;
}
export function makeTile(stage, acc, rng, id, fake = C.FAKE[C.DEFAULT_DIFFICULTY]) {
  const l = Math.floor(rng() * 7), ka = acc[l];
  if (ka !== 0) return rng() < fake.changed ? { id, l, a: 0, ok: false } : { id, l, a: ka, ok: true };
  if (fake.other > 0 && rng() < fake.other) return { id, l, a: otherFakeAcc(stage, l, rng), ok: false };
  return { id, l, a: 0, ok: true };
}

export function neighbors(r, c, n = C.N) {
  const o = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const R = r + dr, Cc = c + dc;
    if (R >= 0 && R < n && Cc >= 0 && Cc < n) o.push([R, Cc]);
  }
  return o;
}
// +1 when b is the next letter up from a (B → C too), −1 when it is the next one down, else 0
export function stepBetween(a, b) {
  const d = (b.l - a.l + 7) % 7;
  return d === 1 ? 1 : d === 6 ? -1 : 0;
}
export const adjacent = (p, q) => Math.max(Math.abs(p.r - q.r), Math.abs(p.c - q.c)) === 1;

// Can the cell p = { r, c, t } come next in path (dir 0 = not decided yet)? Letters only: whether
// the tile is real is checked separately (a fake that would fit gets the buzz).
export function fits(path, dir, p) {
  if (!path.length || path.some((q) => q.t === p.t)) return false;
  const L = path[path.length - 1];
  if (!adjacent(L, p)) return false;
  const s = stepBetween(L.t, p.t);
  return dir === 0 ? s !== 0 : s === dir;
}

// Is there a chain of 3 real tiles anywhere on the board?
export function hasMove(grid) {
  const n = grid.length;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const a = grid[r][c];
    if (!a.ok) continue;
    for (const [r2, c2] of neighbors(r, c, n)) {
      const b = grid[r2][c2];
      if (!b.ok) continue;
      const d = stepBetween(a, b);
      if (!d) continue;
      for (const [r3, c3] of neighbors(r2, c2, n)) {
        if (r3 === r && c3 === c) continue;
        const e = grid[r3][c3];
        if (e.ok && stepBetween(b, e) === d) return true;
      }
    }
  }
  return false;
}

// A full board with at least one move. from: the row each tile falls from (for the animation)
export function fillBoard(stage, acc, rng, nextId, fake) {
  let grid;
  do {
    grid = [];
    for (let r = 0; r < C.N; r++) {
      const row = [];
      for (let c = 0; c < C.N; c++) { const t = makeTile(stage, acc, rng, nextId(), fake); t.from = r - C.N; row.push(t); }
      grid.push(row);
    }
  } while (!hasMove(grid));
  return grid;
}

// Clears the tiles in kill (a Set of tiles): the tiles above fall, new ones come in from the top.
// Changes grid in place; new tiles get .from (the row they start from).
export function collapse(grid, kill, stage, acc, rng, nextId, fake) {
  const n = grid.length;
  for (let c = 0; c < n; c++) {
    const keep = [];
    for (let r = n - 1; r >= 0; r--) if (!kill.has(grid[r][c])) keep.push(grid[r][c]);
    const m = n - keep.length;
    for (let r = n - 1, i = 0; r >= 0; r--, i++) {
      if (i < keep.length) grid[r][c] = keep[i];
      else { const t = makeTile(stage, acc, rng, nextId(), fake); t.from = r - m; grid[r][c] = t; }
    }
  }
  return grid;
}

// Fake tiles next to a chain (cleared with a chain of SWEEP_FROM or more)
export function sweptFakes(grid, path) {
  const out = new Set(), inPath = new Set(path.map((p) => p.t));
  if (path.length < C.SWEEP_FROM) return out;
  for (const p of path) for (const [r, c] of neighbors(p.r, p.c, grid.length)) {
    const t = grid[r][c];
    if (!t.ok && !inPath.has(t)) out.add(t);
  }
  return out;
}

// Points for a chain of n tiles (doubled from an octave) and the seconds it adds
export const chainPoints = (n) => C.POINTS(n) * (n >= C.OCTAVE ? 2 : 1);
export const timeBonus = (n) => (n >= C.TIME_BONUS_FROM ? n - 3 : 0);
// Records are kept per key and difficulty
export const recordKey = (difficulty, stage) => difficulty + ":" + stage;

// Pitch. A "step" is a diatonic position: 7 × octave + letter (C4 = 28, the same as on the staff).
// The first tile of a chain starts between G3 and F4, so a chain that goes up and one that goes down
// both stay in a comfortable range (the direction is only known at the second tile).
export const startStep = (l) => (l <= 3 ? 28 + l : 21 + l);
export function chainSteps(path, dir) {
  const s = [];
  path.forEach((p, i) => s.push(i === 0 ? startStep(p.t.l) : s[i - 1] + (dir || 1)));
  return s;
}
export function freq(step, a) {
  const o = Math.floor(step / 7), l = ((step % 7) + 7) % 7;
  const midi = 12 * (o + 1) + SEMI[l] + a;
  return 440 * Math.pow(2, (midi - 69) / 12);
}
export const letterOf = (step) => ((step % 7) + 7) % 7;
