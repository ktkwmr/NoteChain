// Rules of the game (game.mjs): keys, fakes per difficulty, linking, scoring. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import * as G from "../public/notechain/game.mjs";
import * as C from "../public/notechain/config.mjs";

const NAME = (l, a) => G.LETTERS[l] + (a === 1 ? "#" : a === -1 ? "b" : "");
// Expected major scales, C D E F G A B order of letters
const SCALES = {
  0: "C D E F G A B", 1: "C D E F# G A B", 2: "C# D E F# G A B", 3: "C# D E F# G# A B", 4: "C# D# E F# G# A B",
  5: "C# D# E F# G# A# B", 6: "C# D# E# F# G# A# B", 7: "C# D# E# F# G# A# B#",
  "-1": "C D E F G A Bb", "-2": "C D Eb F G A Bb", "-3": "C D Eb F G Ab Bb", "-4": "C Db Eb F G Ab Bb",
  "-5": "C Db Eb F Gb Ab Bb", "-6": "Cb Db Eb F Gb Ab Bb", "-7": "Cb Db Eb Fb Gb Ab Bb",
};
const TONICS = { 0: "C", 1: "G", 2: "D", 3: "A", 4: "E", 5: "B", 6: "F#", 7: "C#", "-1": "F", "-2": "Bb", "-3": "Eb", "-4": "Ab", "-5": "Db", "-6": "Gb", "-7": "Cb" };

function seeded(seed) { // mulberry32
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test("15 stages, each with the right scale and tonic", () => {
  assert.equal(G.STAGES.length, 15);
  for (const n of G.STAGES) {
    const acc = G.accOf(n);
    assert.equal(acc.map((a, l) => NAME(l, a)).join(" "), SCALES[n], "stage " + n);
    const t = G.tonic(n);
    assert.equal(NAME(t.l, t.a), TONICS[n], "tonic of stage " + n);
  }
});

test("changed notes come in the order of the key signature", () => {
  assert.deepEqual(G.changed(7).map((x) => NAME(x.l, x.a)), ["F#", "C#", "G#", "D#", "A#", "E#", "B#"]);
  assert.deepEqual(G.changed(-7).map((x) => NAME(x.l, x.a)), ["Bb", "Eb", "Ab", "Db", "Gb", "Cb", "Fb"]);
  assert.deepEqual(G.changed(0), []);
});

test("fakes per difficulty: the changed letters without the change; in C major, a ♯ or ♭ the key does not have", () => {
  const rng = seeded(1);
  let id = 0;
  assert.deepEqual(C.DIFFICULTIES, ["normal", "hard", "veryhard"]);
  assert.equal(C.FAKE.normal, 0);
  for (const d of C.DIFFICULTIES) for (const n of G.STAGES) {
    const acc = G.accOf(n);
    let changedTiles = 0, fakes = 0;
    for (let i = 0; i < 20000; i++) {
      const t = G.makeTile(acc, rng, id++, C.FAKE[d]);
      if (t.ok) assert.equal(t.a, acc[t.l]);
      else if (n === 0) {
        assert.notEqual(t.a, 0, "C major fake without ♯ or ♭");
        assert.ok(!["E#", "B#", "Cb", "Fb"].includes(NAME(t.l, t.a)), NAME(t.l, t.a));
        fakes++;
      } else { assert.notEqual(acc[t.l], 0, "fake of an unchanged letter"); assert.equal(t.a, 0); fakes++; }
      if (n === 0 || acc[t.l] !== 0) changedTiles++;
    }
    if (C.FAKE[d] === 0) assert.equal(fakes, 0, `${d} ${n}`);
    else assert.ok(Math.abs(fakes / changedTiles - C.FAKE[d]) < 0.02, `${d} ${n}: ${fakes / changedTiles}`);
  }
  assert.ok(C.FAKE.normal < C.FAKE.hard && C.FAKE.hard < C.FAKE.veryhard);
});

const tile = (l, ok = true) => ({ l, a: 0, ok });
const cell = (r, c, l, ok) => ({ r, c, t: tile(l, ok) });

test("linking: next letter, 8 directions, B↔C, direction fixed by the second tile, no reuse", () => {
  const a = cell(2, 2, 0);
  assert.ok(G.fits([a], 0, cell(1, 1, 1))); // diagonal up
  assert.ok(G.fits([a], 0, cell(3, 2, 6))); // C → B (down)
  assert.ok(!G.fits([a], 0, cell(2, 3, 2))); // C → E
  assert.ok(!G.fits([a], 0, cell(2, 4, 1))); // not adjacent
  assert.ok(!G.fits([a], 0, cell(2, 2, 1))); // same place
  const b = cell(2, 3, 1);
  assert.ok(G.fits([a, b], 1, cell(2, 4, 2)));
  assert.ok(!G.fits([a, b], 1, cell(2, 4, 0))); // direction changed
  const b2 = cell(1, 3, 6), c2 = cell(0, 3, 0);
  assert.ok(G.fits([cell(2, 3, 5), b2], 1, c2)); // A B C, B → C up
  assert.ok(!G.fits([a, b], 1, a)); // reuse
  assert.equal(G.stepBetween(tile(6), tile(0)), 1);
  assert.equal(G.stepBetween(tile(0), tile(6)), -1);
});

test("hasMove finds a 3-chain of real tiles only", () => {
  const mk = (rows) => rows.map((r) => r.map((x) => (x < 0 ? tile(-x - 1, false) : tile(x))));
  // All the same letter: no move
  assert.ok(!G.hasMove(mk(Array.from({ length: 6 }, () => Array(6).fill(0)))));
  const g = Array.from({ length: 6 }, () => Array(6).fill(0));
  g[0][0] = 0; g[1][1] = 1; g[2][2] = 2; // C D E on the diagonal
  assert.ok(G.hasMove(mk(g)));
  g[1][1] = -2; // the D is a fake
  assert.ok(!G.hasMove(mk(g)));
});

test("collapse keeps the column order and refills from the top", () => {
  const rng = seeded(2);
  let id = 100;
  const grid = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => ({ id: r * 6 + c, l: 0, a: 0, ok: true })));
  const kill = new Set([grid[5][0], grid[2][0]]);
  const above = [grid[0][0], grid[1][0], grid[3][0], grid[4][0]];
  G.collapse(grid, kill, G.accOf(0), rng, () => id++, 0);
  assert.deepEqual([grid[2][0], grid[3][0], grid[4][0], grid[5][0]], above);
  assert.ok(grid[0][0].id >= 100 && grid[1][0].id >= 100);
  assert.equal(grid[0][0].from, -2);
  assert.equal(grid[3][1].id, 19);
});

test("collapse mostly brings back the letters just cleared", () => {
  const rng = seeded(7);
  let id = 1000, back = 0, total = 0;
  for (let k = 0; k < 400; k++) {
    // A board of D–B; clear the three C placed in it: the new tiles are C much more often than 1 in 7
    const grid = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => ({ id: id++, l: 1 + ((r + c) % 6), a: 0, ok: true })));
    for (const [r, c] of [[5, 0], [5, 1], [5, 2]]) grid[r][c] = { id: id++, l: 0, a: 0, ok: true };
    G.collapse(grid, new Set([grid[5][0], grid[5][1], grid[5][2]]), G.accOf(0), rng, () => id++, 0);
    for (let c = 0; c < 3; c++) { total++; if (grid[0][c].l === 0) back++; }
  }
  assert.ok(back / total > C.REFILL_LOST * 0.85, `cleared letters come back: ${back} / ${total}`);
});

test("fillBoard always has a move", () => {
  const rng = seeded(3); let id = 0;
  for (const d of C.DIFFICULTIES) for (const n of G.STAGES) for (let i = 0; i < 20; i++) assert.ok(G.hasMove(G.fillBoard(G.accOf(n), rng, () => id++, C.FAKE[d])));
});

test("scoring: 10·n·(n−1) (no double for an octave), sweep of fakes from 5", () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9].map(G.chainPoints), [60, 120, 200, 300, 420, 560, 720]);
  const grid = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => tile(0)));
  grid[0][4] = tile(3, false); grid[5][5] = tile(3, false);
  const path4 = [0, 1, 2, 3].map((c) => ({ r: 1, c, t: grid[1][c] }));
  assert.equal(G.sweptFakes(grid, path4).size, 0);
  const path5 = [0, 1, 2, 3, 4].map((c) => ({ r: 1, c, t: grid[1][c] }));
  assert.deepEqual([...G.sweptFakes(grid, path5)], [grid[0][4]]);
});

test("allTiles: every tile but the chain (an octave clears the board)", () => {
  const grid = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => tile(0)));
  const kill = new Set([grid[0][0], grid[1][1]]);
  const all = G.allTiles(grid, kill);
  assert.equal(all.size, 34);
  assert.ok(!all.has(grid[0][0]));
});

test("records are kept per difficulty and key", () => {
  assert.equal(G.recordKey("hard", -3), "hard:-3");
  assert.notEqual(G.recordKey("hard", 1), G.recordKey("normal", 1));
});

test("pitch: the first note does not depend on the direction; a chain goes up or down by step", () => {
  const p = [cell(0, 0, 4), cell(0, 1, 3), cell(0, 2, 2)]; // G F E going down
  const down = G.chainSteps(p, -1), up = G.chainSteps([p[0]], 1);
  assert.equal(down[0], up[0]);
  assert.deepEqual(down, [G.startStep(4), G.startStep(4) - 1, G.startStep(4) - 2]);
  for (let l = 0; l < 7; l++) { const s = G.startStep(l); assert.ok(s >= 26 && s <= 32); } // A3 … G4
  assert.ok(Math.abs(G.freq(33, 0) - 440) < 1e-9); // A4
  assert.ok(Math.abs(G.freq(34, 1) - G.freq(35, 0)) < 1e-9); // B♯4 = C5
  assert.ok(Math.abs(G.freq(28, -1) - G.freq(27, 0)) < 1e-9); // C♭4 = B3
});

test("note names: the fixed systems of Note Namer, German with its own sharps and flats", async () => {
  const NM = await import("../public/notechain/names.mjs");
  assert.deepEqual(NM.SYSTEM_IDS, ["katakana", "letter", "solfege", "korean", "german", "cyrillic"]);
  assert.equal(NM.noteName(3, 1, "katakana"), "ファ♯");
  assert.equal(NM.noteName(6, -1, "letter"), "B♭");
  assert.equal(NM.noteName(6, 0, "solfege"), "Si");
  assert.equal(NM.noteName(4, 0, "korean"), "솔");
  assert.equal(NM.noteName(4, 1, "cyrillic"), "Соль♯");
  // German: H for B, B for B♭, and the sharp or flat in the name (no separate sign)
  const de = (l, a) => NM.nameParts(l, a, "german");
  assert.deepEqual(de(6, 0), { base: "H", acc: "" });
  assert.deepEqual(de(6, -1), { base: "B", acc: "" });
  assert.deepEqual([de(3, 1).base, de(2, -1).base, de(5, -1).base, de(2, 1).base, de(0, -1).base], ["Fis", "Es", "As", "Eis", "Ces"]);
  // A fake (no ♯ / ♭) and the real tile never share a name, in any system
  for (const s of NM.SYSTEM_IDS) for (let l = 0; l < 7; l++) for (const a of [1, -1]) assert.notEqual(NM.noteName(l, 0, s), NM.noteName(l, a, s), s);
  assert.equal(NM.defaultSystem("ja"), "katakana");
  assert.equal(NM.defaultSystem("en"), "letter");
  assert.equal(NM.fromLegacy("doremi", "ja"), "katakana");
  assert.equal(NM.fromLegacy("doremi", "en"), "solfege");
  assert.equal(NM.fromLegacy("cde", "ja"), "letter");
  assert.equal(NM.fromLegacy("x", "ja"), undefined);
});

test("after a chain, each chain tile takes the real tiles of its own note beside it (not diagonally), with their whole groups", () => {
  const T = (l, a = 0, ok = true) => ({ l, a, ok });
  // row 0: chain F♯ G A (G major). An F♯ below the F♯, another F♯ right of that one, a fake F, a far F♯;
  // no G beside the G; an A only diagonal to the A
  const grid = [
    [T(3, 1), T(4), T(5), T(6)],
    [T(3, 1), T(3, 1), T(0), T(5)],
    [T(2), T(3, 0, false), T(4), T(1)],
    [T(1), T(2), T(0), T(3, 1)],
  ];
  const path = [[0, 0], [0, 1], [0, 2]].map(([r, c]) => ({ r, c, t: grid[r][c] }));
  const notes = path.map((p) => ({ l: p.t.l, a: p.t.a }));
  const chain = new Set(path.map((p) => p.t));
  const got = G.sameNote(grid, path, notes, chain);
  assert.deepEqual(got, new Set([grid[1][0], grid[1][1]]));
  assert.ok(!got.has(grid[3][3]), "a far tile of the note stays");
  assert.ok(!got.has(grid[2][1]), "a fake never clears as the same note");
  assert.ok(!got.has(grid[1][3]), "a tile of the note only diagonal to the chain stays");
  // A tile already clearing (in `except`) still links a group, but is not counted again
  assert.deepEqual(G.sameNote(grid, path, notes, new Set([...chain, grid[1][0]])), new Set([grid[1][1]]));
  // A wild counts as the note it stands for
  const wpath = [path[0], { r: 0, c: 1, t: G.makeWild(9) }, path[2]];
  grid[0][1] = wpath[1].t; grid[1][1] = T(4); grid[2][1] = T(4);
  const got2 = G.sameNote(grid, wpath, [notes[0], { l: 4, a: 0 }, notes[2]], new Set(wpath.map((p) => p.t)));
  // the G below the wild (as G) clears, with the G below that one and the G right of that
  // (and the F♯ below the first F♯, as before)
  assert.deepEqual(got2, new Set([grid[1][0], grid[1][1], grid[2][1], grid[2][2]]));
});

const W = () => G.makeWild(0);
const wcell = (r, c) => ({ r, c, t: W() });

test("a wild stands for the next note: not first, one per chain, and the third tile sets the direction after it", () => {
  const a = cell(2, 2, 0), w = wcell(2, 3);
  assert.ok(G.fits([a], 0, w));
  assert.equal(G.pathDir([a, w]), 0);
  assert.deepEqual(G.pathLetters([a, w]), [0, null]);
  // C ★ E: up (★ = D); C ★ A: down (★ = B); C ★ D or C ★ F: no
  assert.ok(G.fits([a, w], 0, cell(2, 4, 2)));
  assert.ok(G.fits([a, w], 0, cell(2, 4, 5)));
  assert.ok(!G.fits([a, w], 0, cell(2, 4, 1)));
  assert.ok(!G.fits([a, w], 0, cell(2, 4, 3)));
  const up = [a, w, cell(2, 4, 2)], down = [a, w, cell(2, 4, 5)];
  assert.equal(G.pathDir(up), 1);
  assert.equal(G.pathDir(down), -1);
  assert.deepEqual(G.pathLetters(up), [0, 1, 2]);
  assert.deepEqual(G.pathLetters(down), [0, 6, 5]);
  // The wild takes the key's accidental: G major, E ★ G → ★ = F♯
  const g = G.accOf(1);
  assert.deepEqual(G.pathNotes([cell(0, 0, 2), wcell(0, 1), cell(0, 2, 4)], g), [{ l: 2, a: 0 }, { l: 3, a: 1 }, { l: 4, a: 0 }]);
  // At the end: D E ★ → ★ = F, and the chain goes on from it
  const end = [cell(0, 0, 1), cell(0, 1, 2), wcell(0, 2)];
  assert.deepEqual(G.pathLetters(end), [1, 2, 3]);
  assert.ok(G.fits(end, 1, cell(0, 3, 4)));
  assert.ok(!G.fits(end, 1, cell(0, 3, 3)));
  // Only one wild in a chain
  assert.ok(!G.fits([a, w], 0, wcell(2, 4)));
});

test("hasMove counts a wild (not as the first tile)", () => {
  const mk = (rows) => rows.map((r) => r.map((x) => (x === "w" ? W() : tile(x))));
  const g = Array.from({ length: 6 }, () => Array(6).fill(0));
  g[0][0] = 0; g[0][1] = "w"; g[0][2] = 2; // C ★ E
  assert.ok(G.hasMove(mk(g)));
  g[0][2] = 0; g[0][1] = 1; g[1][1] = "w"; // C D ★
  assert.ok(G.hasMove(mk(g)));
  const alone = Array.from({ length: 6 }, () => Array(6).fill(0));
  alone[3][3] = "w"; // ★ among Cs: C ★ C does not link
  assert.ok(!G.hasMove(mk(alone)));
});

test("a wild's chain also clears its row and column (fakes too)", () => {
  const grid = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => ({ id: r * 6 + c, l: 0, a: 0, ok: c !== 5 })));
  const cross = G.crossOf(grid, { r: 2, c: 3 }, new Set([grid[2][2], grid[2][3]]));
  assert.equal(cross.size, 6 + 6 - 1 - 2);
  assert.ok(cross.has(grid[2][5]) && !grid[2][5].ok); // a fake in the row
  assert.ok(cross.has(grid[0][3]) && cross.has(grid[5][3]) && !cross.has(grid[2][2]));
});

test("refill: wilds only after a clear, at most one on the board; letters lean to the scarce ones", () => {
  const rng = seeded(5); let id = 0;
  const acc = G.accOf(2);
  for (let i = 0; i < 200; i++) assert.ok(!G.hasWild(G.fillBoard(acc, rng, () => id++, C.FAKE.hard)));
  let wilds = 0, made = 0;
  const grid = G.fillBoard(acc, rng, () => id++, C.FAKE.hard);
  for (let i = 0; i < 3000; i++) {
    const kill = new Set(grid[i % 6].filter((t) => !t.wild));
    made += kill.size;
    G.collapse(grid, kill, acc, rng, () => id++, C.FAKE.hard, C.WILD_CHANCE);
    const k = grid.flat().filter((t) => t.wild).length;
    assert.ok(k <= 1);
    if (k) { wilds++; const w = grid.flat().find((t) => t.wild); G.collapse(grid, new Set([w]), acc, rng, () => id++, C.FAKE.hard, 0); }
  }
  assert.ok(wilds > 50 && wilds / made < C.WILD_CHANCE * 1.2, `${wilds} wilds of ${made}`);
  assert.equal(G.collapse(grid, new Set(grid[0]), acc, rng, () => id++, 0, 0).flat().filter((t) => t.wild).length, 0);
  // A board with no G gets more G than any other letter
  const counts = [6, 6, 6, 6, 0, 6, 6], got = Array(7).fill(0);
  for (let i = 0; i < 20000; i++) got[G.refillLetter(counts, rng)]++;
  assert.ok(got[4] > 2 * Math.max(...got.filter((_, l) => l !== 4)), got.join(" "));
  // An even board stays even
  const even = Array(7).fill(0);
  for (let i = 0; i < 70000; i++) even[G.refillLetter([5, 5, 5, 5, 5, 5, 5], rng)]++;
  assert.ok(even.every((k) => Math.abs(k - 10000) < 500), even.join(" "));
});
