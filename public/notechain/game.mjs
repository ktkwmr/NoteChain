// The rules of NoteChain, without any DOM: keys (stages), tiles, which tiles link, scoring, and
// unlocking. Random numbers come in as a function (rng) so the tests can repeat a board.
//
// Letters are 0–6 = C D E F G A B. A tile is { id, l (letter), a (−1 flat, 0, +1 sharp), ok }.
// ok = false is a fake: the letter the key signature changes, but without the change
// (in G major, F is a fake and F♯ is real).

import * as C from "./config.mjs";

export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
export const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B
export const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // B E A D G C F
const SHARP_TONIC = [0, 4, 1, 5, 2, 6, 3, 0]; // C G D A E B F♯ C♯
const FLAT_TONIC = [0, 3, 6, 2, 5, 1, 4, 0]; // C F B♭ E♭ A♭ D♭ G♭ C♭
const SEMI = [0, 2, 4, 5, 7, 9, 11];

// Stages: 0 = C major, 1…7 = sharps, −1…−7 = flats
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

export function makeTile(acc, rng, id) {
  const l = Math.floor(rng() * 7), ka = acc[l];
  if (ka !== 0 && rng() < C.FAKE) return { id, l, a: 0, ok: false };
  return { id, l, a: ka, ok: true };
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
export function fillBoard(acc, rng, nextId) {
  let grid;
  do {
    grid = [];
    for (let r = 0; r < C.N; r++) {
      const row = [];
      for (let c = 0; c < C.N; c++) { const t = makeTile(acc, rng, nextId()); t.from = r - C.N; row.push(t); }
      grid.push(row);
    }
  } while (!hasMove(grid));
  return grid;
}

// Clears the tiles in kill (a Set of tiles): the tiles above fall, new ones come in from the top.
// Changes grid in place; new tiles get .from (the row they start from).
export function collapse(grid, kill, acc, rng, nextId) {
  const n = grid.length;
  for (let c = 0; c < n; c++) {
    const keep = [];
    for (let r = n - 1; r >= 0; r--) if (!kill.has(grid[r][c])) keep.push(grid[r][c]);
    const m = n - keep.length;
    for (let r = n - 1, i = 0; r >= 0; r--, i++) {
      if (i < keep.length) grid[r][c] = keep[i];
      else { const t = makeTile(acc, rng, nextId()); t.from = r - m; grid[r][c] = t; }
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
export const starsOf = (score) => C.STAR.filter((m) => score >= C.GOAL * m).length;
export const starScore = (i) => Math.round(C.GOAL * C.STAR[i]);

// Unlocking: C major is open; each stage opens when the one before it on its route has reached GOAL
// (clearing C major opens both G major and F major)
export const prevStage = (n) => (n === 0 ? null : n - Math.sign(n));
export function unlocked(n, best) {
  if (n === 0) return true;
  return (best[prevStage(n)] || 0) >= C.GOAL;
}
// The stage after n on its route (from C major: G major; F major also opens), or null at the end
export function nextStage(n) {
  if (n === 0) return 1;
  const m = n + Math.sign(n);
  return Math.abs(m) <= 7 ? m : null;
}
// Stages a first clear of n opens
export const opens = (n) => (n === 0 ? [1, -1] : nextStage(n) === null ? [] : [nextStage(n)]);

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
