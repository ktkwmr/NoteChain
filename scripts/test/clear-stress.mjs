#!/usr/bin/env node
// Stress check of clearing and scoring (Playwright, Playwright's fake clock). Traces many chains with the
// mouse and, for every one, checks against a model of the board read from the page:
//  - the score goes up by exactly 10·n·(n−1) + 30 × (fakes next to a chain of 5+) + 10 × (other real
//    tiles of the first note, on the board as it was when the chain was traced)
//  - exactly those tiles leave the board (the chain, the swept fakes, the tiles of the first note);
//    every other tile stays, the board is full again (36 tiles, one per cell), nothing is left popping
//  - random boards: 15 keys × 3 difficulties, chains of every length found, up and down
//  - set boards (fillBoard is swapped for a set layout in the test server only): an octave and longer,
//    B → C and C → B, a chain whose first note comes back in the chain, fakes of the first note
//    (they stay), a fake next to two tiles of a chain (counted once), tiles of the first note above
//    the chain (they fall first and clear after), backing up while tracing
//  - a clear when time runs out (its points count in the result), Restart / Home / pause during a clear
//    (no points leak into the next game, the board stays whole)
//   NODE_PATH=$(npm root -g) node scripts/test/clear-stress.mjs [--seed n] [--rounds n]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as C from "../../public/notechain/config.mjs";
import * as G from "../../public/notechain/game.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = fileURLToPath(new URL("../../public/", import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const SEED = arg("--seed", 1), ROUNDS = arg("--rounds", 5), ONLY = arg("--only", 0);
const run = (k) => !ONLY || ONLY === k;
const csp = (await readFile(join(ROOT, "_headers"), "utf8")).match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
// The test server: game.mjs gets a hook so a test can set the next boards (globalThis.__boards)
const HOOK = `export function fillBoard(acc, rng, nextId, fake) {
  if (globalThis.__boards && globalThis.__boards.length) {
    const spec = globalThis.__boards.shift();
    return spec.map((row, r) => row.split(/\\s+/).map((s) => { const l = "CDEFGAB".indexOf(s[0]), a = s[1] === "#" ? 1 : s[1] === "b" ? -1 : 0; return { id: nextId(), l, a, ok: acc[l] === a, from: r - spec.length }; }));
  }`;
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try {
    let body = await readFile(join(ROOT, p));
    if (p.endsWith("/game.mjs")) {
      const src = body.toString(), sig = "export function fillBoard(acc, rng, nextId, fake) {";
      if (!src.includes(sig)) throw new Error("fillBoard signature changed: update the hook");
      body = src.replace(sig, HOOK);
    }
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream", "content-security-policy": csp });
    res.end(body);
  } catch (e) { res.writeHead(404); res.end("not found"); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
let failures = 0, checks = 0, shuffled = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failures++; console.error("FAIL:", msg); } else if (process.env.VERBOSE) console.log("ok:", msg); };

async function newPage(seed) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", locale: "en-US" });
  await ctx.route("https://static.cloudflareinsights.com/**", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.install();
  await page.addInitScript((s) => {
    localStorage.setItem("notechain.tutorial", "true");
    let seed = s; // mulberry32: the same boards on every run
    Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, seed);
  await page.goto(BASE + "/notechain/");
  await page.waitForSelector("#startBtn");
  return { page, ctx, errors };
}
const tick = (page, ms) => page.clock.runFor(ms);
const txt = (page, id) => page.evaluate((i) => document.getElementById(i).textContent, id);
const hudScore = async (page) => parseInt(await txt(page, "score"));
async function settle(page) { await tick(page, 3000); await page.waitForTimeout(450); }
async function setDiff(page, d) { await page.click("#mapBtn").catch(() => {}); await page.click(`#diffSeg [data-v="${d}"]`); }
async function playKey(page, n, boards) {
  if (boards) await page.evaluate((b) => { globalThis.__boards = b; }, boards);
  await page.click("#homeKey"); await page.click(`.st[data-n="${n}"]`); await page.click("#kpPlay");
  await tick(page, 3400); await page.waitForTimeout(300);
}
async function restart(page, boards) {
  if (boards) await page.evaluate((b) => { globalThis.__boards = b; }, boards);
  await page.click("#restartBtn"); await tick(page, 3400); await page.waitForTimeout(300);
}

// The board as the page shows it, as a model: g[r][c] = { l, a, ok, label }. Each tile element is
// marked with its cell (data-k) so we can tell later which ones left the board.
async function readBoard(page, acc) {
  const tiles = await page.evaluate(() => {
    const cs = document.getElementById("board").clientWidth / 6;
    return [...document.querySelectorAll("#board .tile")].map((el) => {
      const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform);
      const c = Math.round(+m[1] / cs), r = Math.round(+m[2] / cs);
      el.dataset.k = r + "," + c;
      return { r, c, label: el.textContent, pop: el.classList.contains("pop") || el.classList.contains("twin") };
    });
  });
  const g = Array.from({ length: 6 }, () => Array(6).fill(null));
  let dup = false;
  for (const t of tiles) {
    const l = G.LETTERS.indexOf(t.label[0]), a = t.label.endsWith("♯") ? 1 : t.label.endsWith("♭") ? -1 : 0;
    if (g[t.r][t.c]) dup = true;
    g[t.r][t.c] = { l, a, ok: acc[l] === a, label: t.label, pop: t.pop };
  }
  return { g, n: tiles.length, dup, full: g.every((row) => row.every(Boolean)) };
}
function boardWhole(b, label) {
  ok(b.n === 36 && b.full && !b.dup && b.g.flat().every((t) => t && !t.pop && t.l >= 0), `${label}: the board is whole (36 tiles, one per cell, none popping)`);
}
// Every chain on the model (real tiles, one direction), up to `cap`
function allChains(g, cap = 4000) {
  const out = [];
  const dfs = (path, dir) => {
    if (out.length >= cap) return;
    if (path.length >= 3) out.push({ cells: path.slice(), dir });
    const [r, c] = path[path.length - 1];
    for (const [R, Cc] of G.neighbors(r, c, 6)) {
      if (path.some(([a, b]) => a === R && b === Cc) || !g[R][Cc].ok) continue;
      const s = G.stepBetween(g[r][c], g[R][Cc]);
      if (!s || (dir && s !== dir)) continue;
      path.push([R, Cc]); dfs(path, dir || s); path.pop();
    }
  };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (g[r][c].ok) dfs([[r, c]], 0);
  return out;
}
// What a chain should do, from the model: points and the cells that leave the board
function expect(g, cells) {
  const n = cells.length, onChain = new Set(cells.map(([r, c]) => r + "," + c)), gone = new Set(onChain);
  let swept = 0;
  if (n >= C.SWEEP_FROM) for (const [r, c] of cells) for (const [R, Cc] of G.neighbors(r, c, 6)) {
    const k = R + "," + Cc;
    if (!g[R][Cc].ok && !gone.has(k)) { gone.add(k); swept++; }
  }
  const f = g[cells[0][0]][cells[0][1]];
  let twins = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const t = g[r][c], k = r + "," + c;
    if (t.ok && t.l === f.l && t.a === f.a && !gone.has(k)) { gone.add(k); twins++; }
  }
  return { points: G.chainPoints(n) + swept * C.SWEEP_POINTS + twins * C.MATCH_POINTS, gone, swept, twins, first: f.label };
}
async function trace(page, cells, { back = false } = {}) {
  const box = await page.locator("#board").boundingBox(), s = box.width / 6;
  const at = ([r, c]) => [box.x + (c + 0.5) * s, box.y + (r + 0.5) * s];
  await page.mouse.move(...at(cells[0])); await page.mouse.down();
  for (let i = 1; i < cells.length; i++) {
    await page.mouse.move(...at(cells[i]), { steps: 5 });
    // Back up one tile and come again (undo, then redo)
    if (back && i === 2) { await page.mouse.move(...at(cells[1]), { steps: 5 }); await page.mouse.move(...at(cells[2]), { steps: 5 }); }
  }
  await page.mouse.up();
}
async function survivors(page) { return page.evaluate(() => [...document.querySelectorAll("#board .tile[data-k]")].map((el) => el.dataset.k)); }

// One chain: trace, wait for the whole clear, check points and the tiles that left
async function chainAndCheck(page, acc, cells, label, opts = {}) {
  const b = await readBoard(page, acc);
  boardWhole(b, label + " (before)");
  const e = expect(b.g, cells), before = await hudScore(page);
  await trace(page, cells, opts);
  await tick(page, 50);
  if (opts.countTwins) ok(await page.locator(".tile.twin").count() === e.twins, `${label}: ${e.twins} tiles of ${e.first} glow`);
  await settle(page);
  const after = await hudScore(page);
  const desc = `${label}: ${cells.length} from ${e.first} (${e.swept} fakes swept, ${e.twins} more ${e.first})`;
  ok(after - before === e.points, `${desc}: +${after - before}, expected +${e.points}`);
  const left = new Set(await survivors(page));
  // No chain left after the clear: the board is shuffled (all new tiles), so which ones left cannot be told
  if (left.size === 0 && (await page.locator(".float", { hasText: "Shuffle" }).count()) > 0) {
    shuffled++; boardWhole(await readBoard(page, acc), label + " (shuffled after)"); return e;
  }
  const wrongGone = [...b.g.keys()].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => r + "," + c)).filter((k) => left.has(k) === e.gone.has(k));
  ok(wrongGone.length === 0, `${desc}: exactly the expected tiles left the board ${wrongGone.length ? "(wrong: " + wrongGone.join(" ") + ")" : ""}`);
  boardWhole(await readBoard(page, acc), label + " (after)");
  return e;
}

const rnd = (() => { let s = SEED * 7919; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const pick = (a) => a[Math.floor(rnd() * a.length)];

// ---------- 1. Random boards: every key and difficulty ----------
if (run(1)) {
  const { page, ctx, errors } = await newPage(SEED);
  const lengths = new Map(), dirs = { 1: 0, "-1": 0 };
  let swept = 0, twins = 0, chainsDone = 0;
  for (const d of C.DIFFICULTIES) {
    await setDiff(page, d);
    for (const n of G.STAGES) {
      const acc = G.accOf(n);
      await playKey(page, n);
      for (let i = 0; i < ROUNDS; i++) {
        if (+(await txt(page, "timeNum")) < 8) await restart(page);
        const { g } = await readBoard(page, acc);
        const chains = allChains(g);
        if (!chains.length) { ok(false, `${d} ${n}: the board has no chain (it should have been shuffled)`); break; }
        // Prefer the longer ones half the time, so long chains (and sweeps) come up
        const maxLen = Math.max(...chains.map((x) => x.cells.length));
        const want = rnd() < 0.5 ? maxLen : 3 + Math.floor(rnd() * (maxLen - 2));
        const ch = pick(chains.filter((x) => x.cells.length === want));
        const e = await chainAndCheck(page, acc, ch.cells, `${d} key ${n} #${i}`, { back: ch.cells.length >= 4 && rnd() < 0.3 });
        lengths.set(ch.cells.length, (lengths.get(ch.cells.length) || 0) + 1); dirs[ch.dir]++;
        swept += e.swept; twins += e.twins; chainsDone++;
      }
      await page.click("#mapBtn");
    }
  }
  console.log(`random boards: ${chainsDone} chains; lengths ${[...lengths].sort((a, b) => a[0] - b[0]).map(([k, v]) => k + "×" + v).join(" ")}; up ${dirs[1]}, down ${dirs[-1]}; ${swept} fakes swept; ${twins} tiles of the first note`);
  ok(errors.length === 0, `random boards: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 2. Set boards ----------
if (run(2)) {
  const { page, ctx, errors } = await newPage(SEED + 1);
  await setDiff(page, "normal");
  // C major: an octave C … C (8), the first note in the chain again, more C above the chain (they fall first)
  const OCT = [
    "C  E  G  C  E  G",
    "E  G  C  E  G  E",
    "C  D  E  F  G  A",
    "G  E  G  E  C  B",
    "E  G  E  G  E  C",
    "G  C  G  E  G  E",
  ];
  let acc = G.accOf(0);
  await playKey(page, 0, [OCT]);
  await chainAndCheck(page, acc, [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5]], "octave C D E F G A B C", { countTwins: true });
  // Longer than an octave, going down, across B → C … C → B
  const LONG = [
    "D  F  A  D  F  A",
    "F  A  D  F  A  F",
    "E  D  C  B  A  G",
    "A  F  A  F  A  F",
    "D  A  D  F  D  F",
    "A  F  A  D  A  D",
  ];
  await restart(page, [LONG]);
  await chainAndCheck(page, acc, [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [3, 5]], "down E D C B A G F (C → B)", { countTwins: true });
  // B → C going up, short
  const WRAP = [
    "D  F  D  F  D  F",
    "F  A  F  A  F  A",
    "D  F  A  B  C  D",
    "F  D  F  D  F  A",
    "D  F  D  F  D  F",
    "E  F  G  A  F  D",
  ];
  await restart(page, [WRAP]);
  await chainAndCheck(page, acc, [[2, 2], [2, 3], [2, 4], [2, 5]], "up A B C D (B → C)", { countTwins: true });
  // Backing up while tracing, then on
  await restart(page, [WRAP]);
  await chainAndCheck(page, acc, [[2, 2], [2, 3], [2, 4], [2, 5]], "A B C D with a step back", { back: true });
  await page.click("#mapBtn");

  // G major on Very hard: fakes. F is the fake of F♯.
  await setDiff(page, "veryhard");
  acc = G.accOf(1);
  // Chain from F♯ (5 tiles: sweeps the fakes next to it); a fake F next to two chain tiles counts once;
  // plain F elsewhere stays (not the same note); other F♯ clear
  const FAKES = [
    "F# A  C  E  F# B",
    "B  F  B  D  C  D",
    "E  F# G  A  B  E",
    "C  E  F  D  E  C",
    "F# A  C  E  A  A",
    "B  D  F# B  C  F#",
  ];
  await playKey(page, 1, [FAKES]);
  const e1 = await chainAndCheck(page, acc, [[2, 1], [2, 2], [2, 3], [2, 4], [3, 5]], "G major F♯ G A B C with fakes", { countTwins: true });
  ok(e1.swept === 2 && e1.twins === 5, `G major: 2 fakes swept (F at 1,1 counted once; F at 3,2) and 5 more F♯ (got ${e1.swept}, ${e1.twins})`);
  // A chain of 4 next to a fake: no sweep
  const FOUR = [
    "A  C  E  A  C  E",
    "C  E  A  C  E  A",
    "E  F  G  A  B  C",
    "A  C  E  F  C  E",
    "C  E  A  C  E  A",
    "E  A  C  E  A  C",
  ];
  await restart(page, [FOUR]);
  const e2 = await chainAndCheck(page, acc, [[2, 2], [2, 3], [2, 4], [2, 5]], "G major G A B C next to fakes (4: no sweep)");
  ok(e2.swept === 0, "a chain of 4 sweeps no fakes");
  // A fake that would fit shakes and does not link: tracing E F(fake) G clears nothing
  const before = await hudScore(page);
  await trace(page, [[2, 0], [2, 1], [2, 2]]); await settle(page);
  ok(await hudScore(page) === before, "a fake in the middle of a chain stops it (nothing clears)");
  boardWhole(await readBoard(page, acc), "after a chain through a fake");
  await page.click("#mapBtn");

  // B♭ major (flats) and C♯ major (every letter sharp), Hard
  await setDiff(page, "hard");
  acc = G.accOf(-2);
  const FLAT = [
    "Bb D  F  Bb D  F",
    "D  F  Bb D  F  Bb",
    "F  G  A  Bb C  D",
    "Bb D  B  D  F  Bb",
    "D  F  Bb D  F  D",
    "F  Bb D  F  Bb F",
  ];
  await playKey(page, -2, [FLAT]);
  await chainAndCheck(page, acc, [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5]], "B♭ major G A B♭ C D (fake B swept)", { countTwins: true });
  await page.click("#mapBtn");
  acc = G.accOf(7);
  const SHARP7 = [
    "C# E# G# C# E# G#",
    "E# G# C# E# G# C#",
    "C# D# E# F# G# A#",
    "G# E# G# E# C# B#",
    "E# G# E# G# E# C#",
    "G# C# G# E# G# E#",
  ];
  await playKey(page, 7, [SHARP7]);
  await chainAndCheck(page, acc, [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [3, 5], [4, 5]], "C♯ major octave C♯ … C♯ (B♯ → C♯)", { countTwins: true });
  ok(errors.length === 0, `set boards: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 3. Clears and the game's end, Restart, Home, pause ----------
if (run(3)) {
  const { page, ctx, errors } = await newPage(SEED + 2);
  const acc = G.accOf(0);
  const MANY_C = [
    "C  E  G  C  E  G",
    "E  G  C  E  G  C",
    "C  D  E  G  C  E",
    "G  C  G  E  G  C",
    "E  G  E  C  E  G",
    "G  C  G  E  C  E",
  ];
  const ch = [[2, 0], [2, 1], [2, 2]];
  // Time runs out during the clear: all of its points (with the C that clear after) are in the result.
  // The fake clock stands still from here (only runFor moves it), so tracing takes no game time.
  await playKey(page, 0, [MANY_C]);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  // Up to the moment the clock shows 1, then 0.4 s more: about 0.6 s left
  await tick(page, (C.TIME - 3) * 1000);
  while (+(await txt(page, "timeNum")) > 1) await tick(page, 50);
  await tick(page, 400);
  ok(+(await txt(page, "timeNum")) === 1, `time up during a clear: under a second left before the chain (${await txt(page, "timeNum")})`);
  let b = await readBoard(page, acc);
  const e = expect(b.g, ch);
  await trace(page, ch);
  await tick(page, 800);
  ok(+(await txt(page, "timeNum")) === 0 && (await page.locator(".float", { hasText: "Time up" }).count()) === 1, "time up during a clear: “Time up!” shows at once");
  ok(!(await page.locator("#scrPlay").isHidden()), "time up during a clear: the clear goes on first");
  await tick(page, 6000); await page.waitForTimeout(300); await tick(page, 2000);
  ok(!(await page.locator("#scrResult").isHidden()), "time up during a clear: then the result");
  ok(+(await txt(page, "endScore")) === e.points, `time up during a clear: the result has its points (${await txt(page, "endScore")}, expected ${e.points})`);
  const rec = await page.evaluate(() => JSON.parse(localStorage.getItem("notechain.records"))["normal:0"]);
  ok(rec && rec.best === e.points && rec.plays === 1, "time up during a clear: the best is saved with them");

  // Time runs out during the second step (the other C are about to clear): still counted
  await page.evaluate((x) => { globalThis.__boards = [x]; }, MANY_C);
  await page.click("#againBtn"); await tick(page, 3400); await page.waitForTimeout(300);
  await tick(page, (C.TIME - 1.2) * 1000);
  await trace(page, ch);
  await tick(page, 8000); await page.waitForTimeout(300); await tick(page, 2000);
  ok(+(await txt(page, "endScore")) === e.points, `time up between the chain and the other C: ${await txt(page, "endScore")}, expected ${e.points}`);

  // Restart during a clear: nothing from the old game reaches the new one
  await page.evaluate((x) => { globalThis.__boards = [x]; }, MANY_C);
  await page.click("#againBtn"); await tick(page, 3400); await page.waitForTimeout(300);
  await trace(page, ch); await tick(page, 100);
  await restart(page);
  await settle(page); await settle(page);
  ok(await hudScore(page) === 0, `Restart during a clear: the new game starts at 0 and stays there (${await hudScore(page)})`);
  boardWhole(await readBoard(page, acc), "Restart during a clear");
  ok(await page.locator(".tile.twin, .tile.pop").count() === 0, "Restart during a clear: nothing glows or pops");
  // …and in the middle of the second step
  await restart(page, [MANY_C]);
  await trace(page, ch); await tick(page, 900);
  ok(await page.locator(".tile.twin").count() > 0, "the second step has started");
  await restart(page);
  await settle(page);
  ok(await hudScore(page) === 0, "Restart during the second step: 0");
  boardWhole(await readBoard(page, acc), "Restart during the second step");
  // The new game plays normally
  {
    const { g } = await readBoard(page, acc); const cs = allChains(g);
    if (cs.length) await chainAndCheck(page, acc, cs[0].cells, "a chain after a Restart");
  }

  // Home during a clear, then Start
  await restart(page, [MANY_C]);
  await trace(page, ch); await tick(page, 300);
  await page.click("#mapBtn");
  await tick(page, 3000);
  await page.click("#startBtn"); await tick(page, 3400); await page.waitForTimeout(300);
  await settle(page);
  ok(await hudScore(page) === 0, "Home during a clear, then Start: 0");
  boardWhole(await readBoard(page, acc), "Home during a clear, then Start");

  // Pause during a clear: the clear finishes, its points count once, the clock waits
  await restart(page, [MANY_C]);
  b = await readBoard(page, acc);
  const e3 = expect(b.g, ch);
  await trace(page, ch); await tick(page, 100);
  await page.click("#pauseBtn");
  const t0 = await txt(page, "timeNum");
  await settle(page);
  ok(await txt(page, "timeNum") === t0, "pause during a clear: the clock waits");
  await page.click("#resumeBtn"); await settle(page);
  ok(await hudScore(page) === e3.points, `pause during a clear: +${await hudScore(page)}, expected +${e3.points}`);
  boardWhole(await readBoard(page, acc), "pause during a clear");

  // Tracing during a clear does nothing (the board waits)
  await restart(page, [MANY_C]);
  await trace(page, ch); await tick(page, 300);
  const s1 = await hudScore(page);
  await trace(page, [[3, 3], [2, 4], [1, 5]]); // C?… whatever is there: it must not start
  ok(await page.locator(".tile.on").count() === 0, "tracing during a clear: nothing lights up");
  await settle(page);
  ok(await hudScore(page) === e.points, `tracing during a clear: only the first chain counts (${await hudScore(page)})`);
  ok(errors.length === 0, `end, Restart, Home, pause: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 4. Reduced motion: no sparkles, the same points ----------
if (run(4)) {
  const { page, ctx, errors } = await newPage(SEED + 3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const acc = G.accOf(-5);
  await setDiff(page, "veryhard");
  await playKey(page, -5);
  for (let i = 0; i < 6; i++) {
    const { g } = await readBoard(page, acc); const cs = allChains(g);
    await chainAndCheck(page, acc, pick(cs).cells, `reduced motion #${i}`);
    ok(await page.locator(".spark").count() === 0, `reduced motion #${i}: no sparkles`);
  }
  ok(errors.length === 0, `reduced motion: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

await browser.close();
server.close();
console.log(`${checks - failures}/${checks} checks passed (${shuffled} clears left no chain, so the board was shuffled)`);
if (failures) { console.error(`${failures} failed`); process.exit(1); }
