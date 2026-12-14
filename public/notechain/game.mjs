// The rules of NoteChain, without any DOM: keys (stages), tiles, which tiles link, and scoring.
// Random numbers come in as a function (rng) so the tests can repeat a board.
//
// Letters are 0–6 = C D E F G A B. A tile is { id, l (letter), a (−1 flat, 0, +1 sharp), ok }.
// ok = false is a fake: a letter the key signature changes, without the change (in G major, F is a
// fake and F♯ is real). C major changes no letter, so its fakes are F♯ and B♭ instead (the notes that
// G major and F major change). How many depends on the difficulty (C.FAKE).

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

// The fakes of C major: F♯ and B♭, the first sharp and the first flat (G major's and F major's change)
export const C_MAJOR_FAKES = [{ l: 3, a: 1 }, { l: 6, a: -1 }];
// For each letter, the accidental of its fake, or null when the letter is never a fake
export function fakeAcc(acc) {
  if (acc.every((a) => a === 0)) {
    const f = acc.map(() => null);
    for (const x of C_MAJOR_FAKES) f[x.l] = x.a;
    return f;
  }
  return acc.map((a) => (a !== 0 ? 0 : null));
}

// A new tile: a letter at random; a letter that can be a fake (fakeAcc) is one with the chance `fake`
export function makeTile(acc, rng, id, fake = C.FAKE[C.DEFAULT_DIFFICULTY]) {
  const l = Math.floor(rng() * 7), fa = fakeAcc(acc)[l];
  if (fa !== null && rng() < fake) return { id, l, a: fa, ok: false };
  return { id, l, a: acc[l], ok: true };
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
export function fillBoard(acc, rng, nextId, fake) {
  let grid;
  do {
    grid = [];
    for (let r = 0; r < C.N; r++) {
      const row = [];
      for (let c = 0; c < C.N; c++) { const t = makeTile(acc, rng, nextId(), fake); t.from = r - C.N; row.push(t); }
      grid.push(row);
    }
  } while (!hasMove(grid));
  return grid;
}

// Clears the tiles in kill (a Set of tiles): the tiles above fall, new ones come in from the top.
// Changes grid in place; new tiles get .from (the row they start from).
export function collapse(grid, kill, acc, rng, nextId, fake) {
  const n = grid.length;
  for (let c = 0; c < n; c++) {
    const keep = [];
    for (let r = n - 1; r >= 0; r--) if (!kill.has(grid[r][c])) keep.push(grid[r][c]);
    const m = n - keep.length;
    for (let r = n - 1, i = 0; r >= 0; r--, i++) {
      if (i < keep.length) grid[r][c] = keep[i];
      else { const t = makeTile(acc, rng, nextId(), fake); t.from = r - m; grid[r][c] = t; }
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

// The real tiles with the same note as `first` (letter and ♯ / ♭), except those in `except`: they clear
// after a chain that starts on that note. A fake never counts (in G major, a chain from F♯ leaves plain F).
export function sameNote(grid, first, except = new Set()) {
  const out = new Set();
  for (const row of grid) for (const t of row) if (t.ok && t.l === first.l && t.a === first.a && !except.has(t)) out.add(t);
  return out;
}

// Points for a chain of n tiles (an octave is not doubled any more)
export const chainPoints = (n) => C.POINTS(n);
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
