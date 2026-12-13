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

test("fakes per difficulty: the changed letters without the change, and stray ♯ / ♭ on the others", () => {
  const rng = seeded(1);
  let id = 0;
  const harder = [];
  for (const d of C.DIFFICULTIES) {
    const F = C.FAKE[d];
    let total = 0;
    for (const n of G.STAGES) {
      const acc = G.accOf(n);
      let changedTiles = 0, changedFakes = 0, otherTiles = 0, otherFakes = 0;
      for (let i = 0; i < 20000; i++) {
        const t = G.makeTile(n, acc, rng, id++, F);
        if (t.ok) { assert.equal(t.a, acc[t.l]); }
        else if (acc[t.l] !== 0) { assert.equal(t.a, 0); changedFakes++; }
        else {
          // A ♯ / ♭ the key does not have, never E♯ B♯ C♭ F♭; in a sharp key a sharp where it can be
          assert.notEqual(t.a, 0);
          assert.ok(!(t.a === 1 && (t.l === 2 || t.l === 6)) && !(t.a === -1 && (t.l === 0 || t.l === 3)), NAME(t.l, t.a));
          if (n > 0 && t.l !== 2 && t.l !== 6) assert.equal(t.a, 1);
          if (n < 0 && t.l !== 0 && t.l !== 3) assert.equal(t.a, -1);
          otherFakes++;
        }
        if (acc[t.l] !== 0) changedTiles++; else otherTiles++;
      }
      if (changedTiles) assert.ok(Math.abs(changedFakes / changedTiles - F.changed) < 0.02, `${d} ${n}: ${changedFakes / changedTiles}`);
      if (otherTiles) assert.ok(Math.abs(otherFakes / otherTiles - F.other) < 0.02, `${d} ${n} other: ${otherFakes / otherTiles}`);
      total += changedFakes + otherFakes;
    }
    harder.push(total);
  }
  // Easy: no fakes in C major; each step up has more fakes
  assert.equal(C.FAKE.easy.other, 0);
  assert.ok(C.FAKE.normal.other > 0, "Normal has fakes in C major too");
  assert.ok(harder[0] < harder[1] && harder[1] < harder[2], String(harder));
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
  G.collapse(grid, kill, 0, G.accOf(0), rng, () => id++, { changed: 0, other: 0 });
  assert.deepEqual([grid[2][0], grid[3][0], grid[4][0], grid[5][0]], above);
  assert.ok(grid[0][0].id >= 100 && grid[1][0].id >= 100);
  assert.equal(grid[0][0].from, -2);
  assert.equal(grid[3][1].id, 19);
});

test("fillBoard always has a move", () => {
  const rng = seeded(3); let id = 0;
  for (const d of C.DIFFICULTIES) for (const n of G.STAGES) for (let i = 0; i < 20; i++) assert.ok(G.hasMove(G.fillBoard(n, G.accOf(n), rng, () => id++, C.FAKE[d])));
});

test("scoring: 10·n·(n−1), double from an octave, time bonus, sweep of fakes from 5", () => {
  assert.deepEqual([3, 4, 5, 6, 7].map(G.chainPoints), [60, 120, 200, 300, 420]);
  assert.equal(G.chainPoints(8), 1120);
  assert.deepEqual([3, 4, 5, 8].map(G.timeBonus), [0, 1, 2, 5]);
  const grid = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => tile(0)));
  grid[0][4] = tile(3, false); grid[5][5] = tile(3, false);
  const path4 = [0, 1, 2, 3].map((c) => ({ r: 1, c, t: grid[1][c] }));
  assert.equal(G.sweptFakes(grid, path4).size, 0);
  const path5 = [0, 1, 2, 3, 4].map((c) => ({ r: 1, c, t: grid[1][c] }));
  assert.deepEqual([...G.sweptFakes(grid, path5)], [grid[0][4]]);
});

test("records are kept per difficulty and key", () => {
  assert.equal(G.recordKey("hard", -3), "hard:-3");
  assert.notEqual(G.recordKey("easy", 1), G.recordKey("normal", 1));
});

test("pitch: the first note does not depend on the direction; a chain goes up or down by step", () => {
  const p = [cell(0, 0, 4), cell(0, 1, 3), cell(0, 2, 2)]; // G F E going down
  const down = G.chainSteps(p, -1), up = G.chainSteps([p[0]], 1);
  assert.equal(down[0], up[0]);
  assert.deepEqual(down, [G.startStep(4), G.startStep(4) - 1, G.startStep(4) - 2]);
  for (let l = 0; l < 7; l++) { const s = G.startStep(l); assert.ok(s >= 25 && s <= 31); } // G3 … F4
  assert.ok(Math.abs(G.freq(33, 0) - 440) < 1e-9); // A4
  assert.ok(Math.abs(G.freq(34, 1) - G.freq(35, 0)) < 1e-9); // B♯4 = C5
  assert.ok(Math.abs(G.freq(28, -1) - G.freq(27, 0)) < 1e-9); // C♭4 = B3
});
