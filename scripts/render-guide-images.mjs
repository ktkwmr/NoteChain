#!/usr/bin/env node
// Screenshots of the app for the guide (WEBAPP_BASELINE.md §10-4), at phone width, in English and Japanese:
// the tutorial, a chain being traced, the result, home, the key list, a key's page, and Hard G major
// with its fakes. Output: public/notechain/img/guide/<lang>-<name>.png. Run again after the app's look changes.
//   NODE_PATH=$(npm root -g) node scripts/render-guide-images.mjs
// Math.random is a seeded generator in the page and the clock is Playwright's fake clock, so the boards
// (and the pictures) are the same on every run.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TIME } from "../public/notechain/config.mjs";
import { accOf } from "../public/notechain/game.mjs";
import { SYSTEMS } from "../public/notechain/names.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = fileURLToPath(new URL("../public/", import.meta.url));
const OUT = join(ROOT, "notechain/img/guide");
const TYPES = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".md": "text/markdown", ".png": "image/png" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try {
    const body = await readFile(join(ROOT, p));
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;
const PATHS = { en: "/notechain/", ja: "/notechain/ja/" };
const LOCALES = { en: "en-US", ja: "ja-JP" };
const NAMES = { en: SYSTEMS.letter.names, ja: SYSTEMS.katakana.names };
const SEED = 20261214;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

const tick = (page, ms) => page.clock.runFor(ms);
const settle = async (page) => { await tick(page, 2600); await page.waitForTimeout(500); };
// The board as the page shows it: [{ r, c, label }]
const readBoard = (page) => page.evaluate(() => {
  const cs = document.getElementById("board").clientWidth / 6;
  return [...document.querySelectorAll("#board .tile:not(.pop)")].map((el) => {
    const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform);
    return { c: Math.round(+m[1] / cs), r: Math.round(+m[2] / cs), label: el.textContent };
  });
});
// The longest chain (up to 6) of real tiles of the key `stage`
function findChain(tiles, names, stage) {
  const accs = accOf(stage), g = Array.from({ length: 6 }, () => Array(6).fill(null));
  for (const t of tiles) {
    const l = names.findIndex((n) => t.label.startsWith(n) && (t.label.length === n.length || "♯♭".includes(t.label[n.length])));
    const a = t.label.endsWith("♯") ? 1 : t.label.endsWith("♭") ? -1 : 0;
    g[t.r][t.c] = { l, ok: accs[l] === a };
  }
  let best = [];
  const dfs = (path, dir) => {
    if (path.length > best.length) best = path.slice();
    if (best.length >= 6) return;
    const [r, c] = path[path.length - 1];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const R = r + dr, Cc = c + dc;
      if ((!dr && !dc) || R < 0 || R > 5 || Cc < 0 || Cc > 5 || path.some(([a, b]) => a === R && b === Cc) || !g[R][Cc].ok) continue;
      const d = (g[R][Cc].l - g[r][c].l + 7) % 7, s = d === 1 ? 1 : d === 6 ? -1 : 0;
      if (!s || (dir && s !== dir)) continue;
      path.push([R, Cc]); dfs(path, dir || s); path.pop();
    }
  };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (g[r][c].ok) dfs([[r, c]], 0);
  return best;
}
async function cellAt(page) {
  const box = await page.locator("#board").boundingBox(), s = box.width / 6;
  return ([r, c]) => [box.x + (c + 0.5) * s, box.y + (r + 0.5) * s];
}
async function trace(page, cells, { release = true } = {}) {
  const at = await cellAt(page);
  await page.mouse.move(...at(cells[0])); await page.mouse.down();
  for (const rc of cells.slice(1)) await page.mouse.move(...at(rc), { steps: 5 });
  if (release) await page.mouse.up();
}
// A screenshot of the game panel (#app), at most `max` CSS pixels tall
async function shot(page, lang, name, max = 760, { keepMouse = false } = {}) {
  if (!keepMouse) await page.mouse.move(1, 1); // no hover look on a button
  await page.waitForTimeout(300);
  const box = await page.locator("#app").boundingBox();
  await page.screenshot({ path: join(OUT, `${lang}-${name}.png`), clip: { x: box.x, y: Math.max(0, box.y), width: box.width, height: Math.min(box.height, max) } });
  console.log(`Wrote public/notechain/img/guide/${lang}-${name}.png`);
}

for (const lang of Object.keys(PATHS)) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: "block", locale: LOCALES[lang] });
  await ctx.route("https://static.cloudflareinsights.com/**", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  const page = await ctx.newPage();
  // A seeded Math.random (mulberry32): the same boards on every run
  await page.addInitScript((seed) => {
    let a = seed >>> 0;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }, SEED);
  await page.clock.install();
  await page.goto(BASE + PATHS[lang]);
  await page.waitForSelector("#startBtn");

  // 1. The first game starts with the tutorial (C major): trace C D E
  await page.click("#startBtn");
  await tick(page, 400); await page.waitForTimeout(300);
  await shot(page, lang, "tutorial");
  await trace(page, [[3, 1], [3, 2], [2, 3]]);
  await tick(page, 1000); await page.waitForTimeout(800); // the tiles above fall (CSS, real time)
  await shot(page, lang, "tutorial-same");
  await page.click("#board"); // the tip waits for a tap
  await tick(page, 4000); await page.waitForTimeout(500);
  await page.click("#board"); // the Shuffle tip too
  await tick(page, 100);
  await tick(page, 3400); await page.waitForTimeout(300); // the countdown

  // 2. A few real chains; the fourth is shown while it is being traced
  for (let i = 0; i < 6; i++) {
    const chain = findChain(await readBoard(page), NAMES[lang], 0);
    if (chain.length < 3) { await settle(page); continue; }
    if (i === 3) {
      await trace(page, chain, { release: false });
      await shot(page, lang, "trace", 760, { keepMouse: true });
      await page.mouse.up();
    } else await trace(page, chain);
    await settle(page);
  }
  // 3. To the end of the game: the result
  await tick(page, (TIME + 30) * 1000); await page.waitForTimeout(200); await tick(page, 1000);
  await page.waitForSelector("#scrResult:not([hidden])");
  await tick(page, 2000);
  await shot(page, lang, "result", 820);

  // 4. Home, the key list, and the page of G major (Hard: the key page shows the Hard bests too)
  await page.click("#toHomeBtn");
  await shot(page, lang, "home", 600);
  await page.click('#diffSeg [data-v="hard"]');
  await page.click("#homeKey");
  await shot(page, lang, "keys", 820);
  await page.click('.st[data-n="1"]');
  await shot(page, lang, "key", 820);

  // 5. Hard, G major: fakes (plain F) among the tiles
  await page.click("#kpPlay");
  await tick(page, 3400); await page.waitForTimeout(300); await tick(page, 2500); await page.waitForTimeout(300);
  // A board with at least two fakes, for the picture
  for (let i = 0; i < 20; i++) {
    const fakes = (await readBoard(page)).filter((t) => t.label === NAMES[lang][3]).length;
    if (fakes >= 2) break;
    await page.click("#restartBtn"); await tick(page, 3400); await page.waitForTimeout(300); await tick(page, 2500); await page.waitForTimeout(300);
  }
  await shot(page, lang, "fakes");
  await ctx.close();
}
await browser.close();
server.close();
