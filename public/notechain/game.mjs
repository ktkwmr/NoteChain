// The rules of NoteChain, without any DOM: keys (stages), tiles, which tiles link, and scoring.
// Random numbers come in as a function (rng) so the tests can repeat a board.
//
// Letters are 0–6 = C D E F G A B. A tile is { id, l (letter), a (−1 flat, 0, +1 sharp), ok }.
// ok = false is a fake: a letter the key signature changes, without the change (in G major, F is a
// fake and F♯ is real). How many depends on the difficulty (C.FAKE).
// C major changes no letter, so its fakes are the other way round: a letter with a ♯ or ♭ the key does
// not have (F♯, B♭ …; never E♯, B♯, C♭ or F♭), out of every tile (since 2026-12-16).
// A wild tile ({ id, l: -1, a: 0, ok: true, wild: true }) stands for whatever note a chain needs next. It
// cannot start a chain, and when its chain clears, its whole row and column clear too (fakes included).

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

// A new tile: a letter at random (or `letter`); a letter the key changes is a fake with the chance `fake`
// (in C major: any letter, with a ♯ or ♭ it does not have; see cMajorFake)
export function makeTile(acc, rng, id, fake = C.FAKE[C.DEFAULT_DIFFICULTY], letter) {
  const l = letter ?? Math.floor(rng() * 7), ka = acc[l];
  if (ka !== 0 && rng() < fake) return { id, l, a: 0, ok: false };
  if (acc.every((a) => a === 0) && fake > 0 && rng() < fake) return { id, l, a: cMajorFake(l, rng), ok: false };
  return { id, l, a: ka, ok: true };
}

// The ♯ or ♭ of a C major fake: C and F take a sharp, E and B a flat (no E♯, B♯, C♭, F♭), D G A either
export function cMajorFake(l, rng) {
  if (l === 0 || l === 3) return 1;
  if (l === 2 || l === 6) return -1;
  return rng() < 0.5 ? 1 : -1;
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
const interval = (a, b) => (b - a + 7) % 7; // letters up from a to b

// The direction of a path: set by the second tile, or, when the second is a wild, by the third
// (two letters up or down from the first). 0 = not decided yet.
export function pathDir(path) {
  if (path.length < 2) return 0;
  if (!path[1].t.wild) return stepBetween(path[0].t, path[1].t);
  if (path.length < 3) return 0;
  const d = interval(path[0].t.l, path[2].t.l);
  return d === 2 ? 1 : d === 5 ? -1 : 0;
}
// The letter each cell of a path stands for: a wild takes the next letter in the direction
// (null while the direction is not decided)
export function pathLetters(path, dir = pathDir(path)) {
  const out = [];
  path.forEach((p, i) => out.push(!p.t.wild ? p.t.l : i && dir && out[i - 1] != null ? (out[i - 1] + dir + 7) % 7 : null));
  return out;
}
// The notes of a path ({ l, a }): a wild takes the key's accidental (acc)
export const pathNotes = (path, acc, dir = pathDir(path)) => pathLetters(path, dir).map((l, i) => (path[i].t.wild ? { l, a: l == null ? 0 : acc[l] } : { l, a: path[i].t.a }));

// Can the cell p = { r, c, t } come next in path (dir 0 = not decided yet)? Letters only: whether
// the tile is real is checked separately (a fake that would fit gets the buzz). A wild fits anywhere
// but first (and a path holds one wild at most).
export function fits(path, dir, p) {
  if (!path.length || path.some((q) => q.t === p.t)) return false;
  const L = path[path.length - 1];
  if (!adjacent(L, p)) return false;
  if (p.t.wild) return !path.some((q) => q.t.wild);
  const ls = pathLetters(path, dir), last = ls[ls.length - 1];
  // After a first tile and a wild: two letters up or down from the first (this sets the direction)
  if (last == null) { const d = interval(ls[ls.length - 2], p.t.l); return d === 2 || d === 5; }
  const s = stepBetween({ l: last }, p.t);
  return dir === 0 ? s !== 0 : s === dir;
}

// Is there a chain of 3 real tiles (a wild counts, but not as the first) anywhere on the board?
export function hasMove(grid) {
  const n = grid.length, at = (r, c) => ({ r, c, t: grid[r][c] });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const a = at(r, c);
    if (!a.t.ok || a.t.wild) continue;
    for (const [r2, c2] of neighbors(r, c, n)) {
      const b = at(r2, c2);
      if (!b.t.ok || !fits([a], 0, b)) continue;
      const two = [a, b], d = pathDir(two);
      for (const [r3, c3] of neighbors(r2, c2, n)) {
        const e = at(r3, c3);
        if (e.t.ok && fits(two, d, e)) return true;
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

// The letter of a new tile, weighted towards the letters the board has few of (fakes count as their
// letter), so no note piles up: weight 1 / (count + C.REFILL_EVEN)
export function refillLetter(counts, rng) {
  const w = counts.map((k) => 1 / (k + C.REFILL_EVEN)), sum = w.reduce((x, y) => x + y, 0);
  let u = rng() * sum;
  for (let l = 0; l < 7; l++) { u -= w[l]; if (u < 0) return l; }
  return 6;
}
export const makeWild = (id) => ({ id, l: -1, a: 0, ok: true, wild: true });
export const hasWild = (grid) => grid.some((row) => row.some((t) => t.wild));

// Clears the tiles in kill (a Set of tiles): the tiles above fall, new ones come in from the top.
// Changes grid in place; new tiles get .from (the row they start from). A new tile is a wild with the
// chance `wild` (C.WILD_CHANCE in a game, 0 in the tutorial) while the board has none.
// The new tiles mostly bring back the letters just cleared (each of them once, with the chance
// C.REFILL_LOST a tile; fakes count as their letter), so a clear does not leave the board short of a note
// (since 2026-12-19); the rest are drawn by refillLetter.
export function collapse(grid, kill, acc, rng, nextId, fake, wild = 0) {
  const n = grid.length, counts = [0, 0, 0, 0, 0, 0, 0];
  const lost = [...kill].filter((t) => !t.wild).map((t) => t.l);
  let wilds = 0;
  for (const row of grid) for (const t of row) if (!kill.has(t)) { if (t.wild) wilds++; else counts[t.l]++; }
  for (let c = 0; c < n; c++) {
    const keep = [];
    for (let r = n - 1; r >= 0; r--) if (!kill.has(grid[r][c])) keep.push(grid[r][c]);
    const m = n - keep.length;
    for (let r = n - 1, i = 0; r >= 0; r--, i++) {
      if (i < keep.length) { grid[r][c] = keep[i]; continue; }
      let t;
      if (!wilds && wild > 0 && rng() < wild) { t = makeWild(nextId()); wilds++; }
      else {
        const l = lost.length && rng() < C.REFILL_LOST ? lost.splice(Math.floor(rng() * lost.length), 1)[0] : refillLetter(counts, rng);
        t = makeTile(acc, rng, nextId(), fake, l); counts[t.l]++;
      }
      t.from = r - m; grid[r][c] = t;
    }
  }
  return grid;
}

// The row and column of a wild (the cell { r, c }), except the tiles in `except`: they clear with its chain
export function crossOf(grid, cell, except = new Set()) {
  const out = new Set();
  for (let i = 0; i < grid.length; i++) for (const t of [grid[cell.r][i], grid[i][cell.c]]) if (!except.has(t)) out.add(t);
  return out;
}

// Every tile except those in `except` (a chain of OCTAVE or more clears the board)
export function allTiles(grid, except = new Set()) {
  const out = new Set();
  for (const row of grid) for (const t of row) if (!except.has(t)) out.add(t);
  return out;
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

// The cells above, below, left, and right of (r, c) on the board (no diagonals)
export function sides(r, c, n = C.N) {
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([R, Cc]) => R >= 0 && R < n && Cc >= 0 && Cc < n);
}

// After a chain clears, each tile of the chain takes with it the real tiles of its own note (letter and ♯ / ♭)
// right above, below, left, or right of it (not diagonally: since 2026-12-19), and the tiles of that note
// touching those the same way, and so on (a whole group):
// C D E clears the C beside the C, the D beside the D, the E beside the E. `notes` are the chain's notes
// ([{ l, a }], as pathNotes gives them, so a wild counts as the note it stands for). A fake never counts
// (in G major, F♯ takes F♯ along, not a plain F). Tiles in `except` (already clearing) still link a group
// but are not returned. Tiles further away stay, so the board keeps enough of every note for the next chain
// (since 2026-12-19; before that, every tile of the chain's first note on the board cleared).
export function sameNote(grid, path, notes, except = new Set()) {
  const n = grid.length, out = new Set(), seen = new Set(path.map((p) => p.t));
  path.forEach((p, i) => {
    const note = notes[i];
    if (!note || note.l == null) return;
    const todo = [[p.r, p.c]];
    while (todo.length) {
      const [r, c] = todo.pop();
      for (const [R, Cc] of sides(r, c, n)) {
        const t = grid[R][Cc];
        if (seen.has(t) || !t.ok || t.wild || t.l !== note.l || t.a !== note.a) continue;
        seen.add(t); todo.push([R, Cc]);
        if (!except.has(t)) out.add(t);
      }
    }
  });
  return out;
}

// Points for a chain of n tiles (an octave is not doubled any more)
export const chainPoints = (n) => C.POINTS(n);
// Records are kept per key and difficulty
export const recordKey = (difficulty, stage) => difficulty + ":" + stage;

// Pitch. A "step" is a diatonic position: 7 × octave + letter (C4 = 28, the same as on the staff).
// The first tile of a chain starts between A3 and G4 (so G is a high G), so a chain that goes up and one that goes down
// both stay in a comfortable range (the direction is only known at the second tile).
export const startStep = (l) => (l <= 4 ? 28 + l : 21 + l);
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
