#!/usr/bin/env node
// End-to-end check with Playwright (WEBAPP_BASELINE.md §12-9, 12-11): serves public/ on a local port with
// the CSP of public/_headers, and at phone, small phone, computer, and landscape sizes:
//  - home (start, key, difficulty), the key list (all 15 keys), the key pages, the first-time tutorial (trace C D E), real chains traced with the
//    mouse, pause, the clock (Playwright's fake clock), the result screen, bests per key and difficulty
//  - difficulty: Normal has no fakes, Hard has fakes on the letters the key changes
//  - the play screen fits the window (no page scroll), the board is square, no staff under the board
//  - the result shows the longest chain on a staff (from middle C up)
//  - G major: F♯ is real, F is a fake that shakes; the key band lists the real sharps
//  - a wild (★): it links as any note, and its chain clears its row and column too
//  - practice: no countdown, no clock, no score, nothing recorded; Start over stays in practice
//  - settings (note names, colours), the Japanese page, the guide pages and the about / privacy pages
// Fails on any console error or CSP violation.
//   NODE_PATH=$(npm root -g) node scripts/test/e2e.mjs [--shots <dir>]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TIME, N } from "../../public/notechain/config.mjs";
import * as G from "../../public/notechain/game.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = fileURLToPath(new URL("../../public/", import.meta.url));
const shotsAt = process.argv.indexOf("--shots");
const SHOTS = shotsAt > 0 ? process.argv[shotsAt + 1] : null;
const csp = (await readFile(join(ROOT, "_headers"), "utf8")).match(/Content-Security-Policy: (.*)/)[1];
const TYPES = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".md": "text/markdown", ".png": "image/png", ".xml": "application/xml" };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try {
    const body = await readFile(join(ROOT, p));
    res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream", "content-security-policy": csp });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

const browser = await chromium.launch();
let failures = 0;
const ok = (cond, msg) => { if (!cond) { failures++; console.error("FAIL:", msg); } else console.log("ok:", msg); };

async function newPage(viewport, path = "/notechain/", init = null) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: "block", locale: "en-US" });
  // /more-apps.js (the third related link) belongs to the domain root (ktkwmr/ktkwmr.com), not to this app: an empty stand-in
  await ctx.route("**/more-apps.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await ctx.route("https://static.cloudflareinsights.com/**", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.install();
  if (init) await page.addInitScript(init);
  await page.goto(BASE + path);
  return { page, ctx, errors };
}
const tick = (page, ms) => page.clock.runFor(ms);
// Home → key list → the key's page → play
async function playKey(page, n) {
  await page.click("#homeKey"); await page.click(`.st[data-n="${n}"]`); await page.click("#kpPlay");
  await tick(page, 3400); await page.waitForTimeout(300); // after the 3-2-1

}
const txt = (page, id) => page.evaluate((i) => document.getElementById(i).textContent, id);

// The board as the page shows it: [{ r, c, label }] (positions from each tile's transform)
async function readBoard(page) {
  return page.evaluate(() => {
    const cs = document.getElementById("board").clientWidth / 6;
    return [...document.querySelectorAll("#board .tile:not(.pop)")].map((el) => {
      const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform);
      return { c: Math.round(+m[1] / cs), r: Math.round(+m[2] / cs), label: el.textContent };
    });
  });
}
// The longest chain (up to 6) of real tiles; real = the label the key gives that letter
function findChain(tiles, names, accs) {
  const g = Array.from({ length: 6 }, () => Array(6).fill(null));
  for (const t of tiles) {
    const letter = names.findIndex((n) => t.label.startsWith(n) && (t.label.length === n.length || "♯♭".includes(t.label[n.length])));
    const a = t.label.endsWith("♯") ? 1 : t.label.endsWith("♭") ? -1 : 0;
    g[t.r][t.c] = { l: letter, ok: accs[letter] === a };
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
  return { chain: best, grid: g };
}
async function trace(page, cells) {
  const box = await page.locator("#board").boundingBox(), s = box.width / 6;
  const at = ([r, c]) => [box.x + (c + 0.5) * s, box.y + (r + 0.5) * s];
  await page.mouse.move(...at(cells[0])); await page.mouse.down();
  for (const rc of cells.slice(1)) await page.mouse.move(...at(rc), { steps: 5 });
  await page.mouse.up();
}
// Wait for the falling tiles (CSS transitions run in real time) and the clear's timers (fake clock)
async function settle(page) { await tick(page, 2600); await page.waitForTimeout(500); }

const CDE = ["C", "D", "E", "F", "G", "A", "B"], DRM = ["ド", "レ", "ミ", "ファ", "ソ", "ラ", "シ"];
const C_MAJOR = [0, 0, 0, 0, 0, 0, 0], G_MAJOR = [0, 0, 0, 1, 0, 0, 0];

async function fits(page, label) {
  const m = await page.evaluate(() => {
    const play = document.getElementById("scrPlay").getBoundingClientRect(), b = document.getElementById("board").getBoundingClientRect();
    return { bottom: play.bottom, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth, bw: b.width, bh: b.height, bb: b.bottom, overflow: getComputedStyle(document.documentElement).overflow };
  });
  ok(m.bottom <= m.ih + 0.5 && m.bb <= m.ih && m.sw <= m.iw, `${label}: the play screen fits the window (bottom ${Math.round(m.bottom)} ≤ ${m.ih})`);
  ok(Math.abs(m.bw - m.bh) < 1 && m.bw > 200, `${label}: the board is square (${Math.round(m.bw)}px)`);
  ok(m.overflow === "hidden", `${label}: the page does not scroll while playing`);
  ok(!(await page.$("#chainStaff")), `${label}: no staff under the board`);
}

// ---------- 1. First visit, every size: tutorial, chains, pause, end, bests ----------
for (const vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }, { width: 1280, height: 800 }, { width: 844, height: 390 }]) {
  const L = `${vp.width}×${vp.height}`;
  const { page, ctx, errors } = await newPage(vp);
  await page.waitForSelector("#startBtn");
  ok(await txt(page, "homeName") === "C major" && await page.isVisible("#startBtn"), `${L}: home shows C major and Start`);
  ok(await page.getAttribute('#diffSeg [data-v="normal"]', "aria-pressed") === "true", `${L}: Normal is the default difficulty`);
  await page.click("#homeKey");
  ok(await page.locator(".st").count() === 15 && await page.locator(".st:disabled").count() === 0, `${L}: all 15 keys can be chosen`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/keys-${vp.width}.png` });
  await page.click("#keysBack");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/map-${vp.width}.png` });
  await page.click("#startBtn");
  await tick(page, 400); await page.waitForTimeout(300);
  await fits(page, L);
  ok(!(await page.locator("#tip").isHidden()), `${L}: the tutorial tip shows`);
  ok(await page.locator(".tile.guide").count() === 3, `${L}: three tiles glow`);
  await tick(page, 3000);
  ok(await txt(page, "timeNum") === String(TIME), `${L}: the clock waits during the tutorial`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/tutorial-${vp.width}.png` });
  ok((await txt(page, "tip")).includes("Diagonals link too"), `${L}: the tutorial says diagonals link`);
  await trace(page, [[3, 1], [3, 2], [2, 3]]);
  // The tutorial stops to explain that the same notes next to the chain clear too, with the ones touching
  // those (C, C, D, E: four of them); the C diagonal to the chain and the C and E far away stay
  await tick(page, 1000);
  ok((await txt(page, "tip")).includes("beside it") && await page.locator(".tile.twin").count() === 4, `${L}: the tutorial stops to explain that the same notes next to the chain (and touching those) clear`);
  ok((await txt(page, "tip")).includes("Tap to continue"), `${L}: the tip says to tap`);
  await tick(page, 10000);
  ok((await txt(page, "tip")).includes("beside it") && await page.locator(".tile.twin").count() === 4 && await page.locator(".spark").count() === 0, `${L}: …and waits for a tap (the other C tiles still glow)`);
  await page.click("#board");
  await tick(page, 4000); await page.waitForTimeout(500);
  // …then one more stop for the Shuffle button, before the countdown
  ok((await txt(page, "tip")).includes("Shuffle") && await page.locator("#shuffleBtn.hint").count() === 1 && await page.locator("#countOv").isHidden(), `${L}: the tutorial points out the Shuffle button`);
  ok((await txt(page, "tip")).includes("Tap to continue"), `${L}: the Shuffle tip says to tap`);
  await tick(page, 10000);
  ok((await txt(page, "tip")).includes("Shuffle") && await page.locator("#countOv").isHidden(), `${L}: the Shuffle tip stays until a tap`);
  await page.click("#board");
  await tick(page, 100);
  ok(parseInt(await txt(page, "score")) === 0, `${L}: the tutorial's chain adds no points`);
  ok(await page.locator(".tile.pop, .tile.twin, .spark").count() === 0, `${L}: the clear is over (no tiles left popping, no sparkles)`);
  ok(await page.evaluate(() => localStorage.getItem("notechain.tutorial")) === "true", `${L}: the tutorial is saved as done`);
  ok(!(await page.locator("#countOv").isHidden()) && await txt(page, "timeNum") === String(TIME), `${L}: after the tutorial, a 3-2-1 countdown (clock still)`);
  await tick(page, 5000);
  ok(await page.locator("#countOv").isHidden() && +(await txt(page, "timeNum")) < TIME, `${L}: the clock runs after the countdown`);
  ok(await page.locator("#tip").isHidden(), `${L}: no tip once the game starts`);
  // Real chains
  let before = parseInt(await txt(page, "score"));
  for (let i = 0; i < 4; i++) {
    const { chain } = findChain(await readBoard(page), CDE, C_MAJOR);
    if (chain.length < 3) { await settle(page); continue; }
    // Each chain tile takes the tiles of its own note above, below, left, or right of it (not diagonally), with the ones of that note beside those
    // (C major: no fakes)
    const seen = await readBoard(page), at = (r, c) => seen.find((x) => x.r === r && x.c === c).label;
    const firstNote = at(...chain[0]), onChain = new Set(chain.map(([r, c]) => r * 6 + c));
    const group = new Set(onChain);
    for (const [r0, c0] of chain) {
      const note = at(r0, c0), todo = [[r0, c0]];
      while (todo.length) {
        const [r, c] = todo.pop();
        for (const x of seen) if (Math.abs(x.r - r) + Math.abs(x.c - c) === 1 && x.label === note && !group.has(x.r * 6 + x.c)) { group.add(x.r * 6 + x.c); todo.push([x.r, x.c]); }
      }
    }
    const expTwins = group.size - onChain.size;
    await trace(page, chain);
    ok(await page.locator(".tile.twin").count() === expTwins, `${L}: the ${expTwins} tiles of the same notes next to the chain light up`);
    if (i === 0) {
      ok(await page.locator(".spark").count() >= chain.length, `${L}: clearing sends sparkles to the score`);
      ok(parseInt(await txt(page, "score")) === before, `${L}: the score shown waits for the sparkles`);
    }
    if (expTwins) { await tick(page, 1500); ok(await page.locator(".float.small").count() === expTwins, `${L}: "+10" on each of the ${expTwins} tiles of the same notes`); }
    await settle(page);
    const now = parseInt(await txt(page, "score"));
    const exp = 10 * chain.length * (chain.length - 1) + 10 * expTwins;
    ok(now - before === exp, `${L}: a chain of ${chain.length} from ${firstNote} and ${expTwins} more of the same notes: +${now - before} (expected +${exp})`);
    before = now;
  }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/play-${vp.width}.png` });
  // A chain of 2 does not clear
  const { chain: two } = findChain(await readBoard(page), CDE, C_MAJOR);
  await trace(page, two.slice(0, 2)); await settle(page);
  ok(parseInt(await txt(page, "score")) === before, `${L}: two tiles do not clear`);
  // Shuffle: a new board
  const before2 = (await readBoard(page)).map((x) => `${x.r}${x.c}${x.label}`).sort().join();
  await page.click("#shuffleBtn"); await page.waitForTimeout(100);
  ok((await readBoard(page)).map((x) => `${x.r}${x.c}${x.label}`).sort().join() !== before2, `${L}: the shuffle button shuffles the board`);
  ok(parseInt(await txt(page, "score")) === before, `${L}: shuffling does not change the score`);
  await settle(page);
  // Pause
  await page.click("#pauseBtn");
  const t0 = await txt(page, "timeNum");
  await tick(page, 5000);
  ok(await txt(page, "timeNum") === t0 && !(await page.locator("#pauseOv").isHidden()), `${L}: pause stops the clock`);
  await page.click("#resumeBtn"); await tick(page, 2100);
  ok(+(await txt(page, "timeNum")) < +t0, `${L}: resume starts it again`);
  // Hidden tab: the game pauses
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  ok(!(await page.locator("#pauseOv").isHidden()), `${L}: switching tabs pauses the game`);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: false, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await page.click("#resumeBtn");
  // To the end
  for (let i = 0; i < TIME * 4 + 20 && await page.locator("#timeupOv").isHidden(); i++) await tick(page, 250);
  ok(!(await page.locator("#timeupOv").isHidden()) && (await txt(page, "timeupText")) === "Time up!" && await page.locator("#scrResult").isHidden(), `${L}: "Time up!" covers the play screen before the result`);
  // One line, in both languages (it wrapped on a 390-wide iPhone in Japanese)
  ok(await page.evaluate(() => {
    // Layout sizes (offset*), not the box on screen: the words are still scaling in
    const b = document.getElementById("timeupText"), was = b.textContent, one = [];
    for (const w of [was, "タイムアップ！"]) { b.textContent = w; const f = parseFloat(getComputedStyle(b).fontSize); one.push(b.offsetHeight < f * 1.6 && b.offsetWidth <= b.parentElement.clientWidth); }
    b.textContent = was; return one.every(Boolean);
  }), `${L}: "Time up!" fits on one line (en and ja)`);
  await tick(page, 30 * 1000); await page.waitForTimeout(200); await tick(page, 1000);
  ok(!(await page.locator("#scrResult").isHidden()), `${L}: the result shows when time is up`);
  const score = parseInt(await txt(page, "endScore"));
  ok(score === before, `${L}: result score ${score}`);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("notechain.records") || "{}"));
  ok(saved["normal:0"] && saved["normal:0"].best === score && saved["normal:0"].plays === 1, `${L}: the best score and the play count are saved (normal:0)`);
  ok(await txt(page, "endTitle") === "New Record!", `${L}: the first game is a new record`);
  ok(await page.locator("#endStaff svg").count() === 1 && (await page.getAttribute("#endStaff svg title", "textContent") ?? (await page.locator("#endStaff svg title").textContent())).startsWith("Longest chain: "), `${L}: the longest chain is drawn on a staff`);
  ok((await txt(page, "endKey")) === "C major · Normal", `${L}: the result names the key and difficulty (no game count)`);
  ok(await page.evaluate(() => getComputedStyle(document.documentElement).overflow) !== "hidden", `${L}: the page scrolls again on the result`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/result-${vp.width}.png` });
  // Share: no share sheet here, so the picture is saved (and the link copied when allowed)
  const dl = page.waitForEvent("download", { timeout: 5000 }).catch(() => null);
  await page.click("#shareBtn");
  const file = await dl;
  ok(file && file.suggestedFilename() === "notechain.png" && /^Image saved/.test(await txt(page, "shareMsg")), `${L}: share saves a picture of the result`);
  if (SHOTS && file && vp.width === 390) await file.saveAs(`${SHOTS}/share.png`);
  // Home from the result
  ok(await page.isVisible("#toHomeBtn") && await page.isVisible("#toMapBtn"), `${L}: the result has Choose a key and Home`);
  await page.click("#toHomeBtn");
  ok(await page.isVisible("#startBtn") && await page.locator("#scrResult").isHidden(), `${L}: Home on the result goes home`);
  await page.click("#startBtn"); await tick(page, 3400); await page.waitForTimeout(200);
  await tick(page, (TIME + 30) * 1000); await page.waitForTimeout(200); await tick(page, 1000);
  // Play again: the HUD shows the best to beat
  await page.click("#againBtn"); await tick(page, 300);
  ok((await page.locator("#score em").textContent()).includes(String(score || "—")), `${L}: play again shows the best to beat`);
  await page.click("#mapBtn");
  ok(await txt(page, "homeBest") === (score ? `Best ${score}` : "No record yet"), `${L}: home shows the best`);
  ok(errors.length === 0, `${L}: no console errors or CSP violations ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 2. Difficulty, G major and fakes, settings ----------
{
  const { page, ctx, errors } = await newPage({ width: 390, height: 844 }, "/notechain/", () => {
    if (!localStorage.getItem("notechain.tutorial")) { localStorage.setItem("notechain.records", JSON.stringify({ "normal:0": { best: 980, plays: 3 } })); localStorage.setItem("notechain.tutorial", "true"); }
  });
  await page.waitForSelector("#startBtn");
  ok(await txt(page, "homeBest") === "Best 980", "Normal: the saved best (980)");
  // Normal: G major has no fakes
  await page.click("#homeKey"); await page.click('.st[data-n="1"]'); await page.click("#kpPlay");
  await tick(page, 400);
  ok(!(await page.locator("#countOv").isHidden()) && await txt(page, "countNum") === "3", "start: the countdown shows 3");
  await tick(page, 1000);
  ok(await txt(page, "countNum") === "2" && await txt(page, "timeNum") === String(TIME), "countdown: 2, the clock waits");
  const box0 = await page.locator("#board").boundingBox();
  await page.mouse.click(box0.x + 20, box0.y + 20);
  ok(!(await page.locator(".tile.on").count()), "countdown: the board does not take input");
  await tick(page, 2000); await page.waitForTimeout(300);
  ok(await page.locator("#countOv").isHidden(), "countdown: gone after 3 seconds");
  await tick(page, 1100);
  ok(+(await txt(page, "timeNum")) < TIME, "the clock runs after the countdown");
  ok(!(await page.$("#keyReal")), "no fake hint on the play screen");
  let plain = false;
  for (let i = 0; i < 4; i++) {
    plain = plain || (await readBoard(page)).some((t) => t.label === "F");
    await page.click("#restartBtn"); await tick(page, 3300); await page.waitForTimeout(300);
  }
  ok(!plain, "Normal G major: no plain F (fake) on the board");
  await page.click("#mapBtn");
  await page.click('#diffSeg [data-v="hard"]');
  ok(await txt(page, "homeName") === "G major" && await txt(page, "homeBest") === "No record yet", "Hard: its own bests; home keeps the last key");
  await page.click("#startBtn");
  await tick(page, 3400); await page.waitForTimeout(300);
  ok((await txt(page, "keyName")) === "G major", "Hard G major: key name");
  ok(await page.locator("#keySig svg path").count() >= 3, "G major: the key band draws the clef, the sharp, and the tonic");
  // Find a fake F next to a real E or G (fits the order): it shakes
  let shook = false;
  for (let i = 0; i < 12 && !shook; i++) {
    const tiles = await readBoard(page);
    const { grid } = findChain(tiles, CDE, G_MAJOR);
    outer: for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
      if (grid[r][c].ok || grid[r][c].l !== 3) continue;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const R = r + dr, C = c + dc;
        if ((dr || dc) && R >= 0 && R < 6 && C >= 0 && C < 6 && grid[R][C].ok && (grid[R][C].l === 2 || grid[R][C].l === 4)) {
          const box = await page.locator("#board").boundingBox(), s = box.width / 6;
          await page.mouse.move(box.x + (C + 0.5) * s, box.y + (R + 0.5) * s); await page.mouse.down();
          await page.mouse.move(box.x + (c + 0.5) * s, box.y + (r + 0.5) * s, { steps: 5 });
          shook = (await page.locator(".tile.bad").count()) === 1;
          await page.mouse.up();
          break outer;
        }
      }
    }
    if (!shook) { await page.click("#restartBtn"); await tick(page, 3300); await page.waitForTimeout(300); }
  }
  ok(shook, "G major: tracing into a fake F shakes it");
  const labels = (await readBoard(page)).map((t) => t.label);
  ok(labels.every((l) => !/♭/.test(l)), "G major: no flats on the board");
  // Settings: German names (F♯ is Fis, B is H), then Do Re Mi (fixed Do), colours off
  await page.click("#settingsBtn"); await page.click("#menuSettings");
  ok(await page.inputValue("#namesSel") === "letter", "English: C D E by default");
  await page.selectOption("#namesSel", "german");
  const labelsDe = (await readBoard(page)).map((t) => t.label);
  ok(labelsDe.every((l) => /^(C|D|E|F|Fis|G|A|H)$/.test(l)) && labelsDe.some((l) => l === "Fis" || l === "H"), "German names on the tiles (Fis, H)");
  await page.selectOption("#namesSel", "solfege"); await page.click('#colorsSeg [data-v="off"]');
  await page.click("#settingsClose");
  const labels2 = (await readBoard(page)).map((t) => t.label);
  ok(labels2.every((l) => /^(Do|Re|Mi|Fa|Sol|La|Si)[♯]?$/.test(l)), "Do Re Mi names on the tiles");
  const colours = await page.$$eval("#board .tile", (els) => new Set(els.map((e) => e.style.getPropertyValue("--c"))).size);
  ok(colours === 1, "colours off: every tile has the same colour");
  ok((await txt(page, "keyName")) === "Sol major", "key name follows the names (Sol major)");
  await page.click("#pauseOv #resumeBtn").catch(() => {});
  await page.reload(); await page.waitForSelector("#startBtn"); await page.click("#homeKey");
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("notechain.settings")).names) === "solfege", "settings are kept after a reload");
  ok((await page.locator(".st.last").getAttribute("data-n")) === "1", "the last key played is marked");
  ok(await page.getAttribute('#diffSeg [data-v="hard"]', "aria-pressed") === "true", "the difficulty is kept after a reload");
  ok(errors.length === 0, `stages and settings: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 2b. A wild (★): links as any note; its chain clears its row and column ----------
{
  const { page, ctx, errors } = await newPage({ width: 390, height: 844 }, "/notechain/", () => {
    localStorage.setItem("notechain.tutorial", "true");
    // The notes played (the main oscillator of each tone)
    window.__tones = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...x) { if (this.type === "triangle") window.__tones.push(this.frequency.value); return start.apply(this, x); };
    // A seeded Math.random (mulberry32): the same boards on every run
    let a = 7;
    Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  });
  await page.waitForSelector("#startBtn");
  await page.click("#startBtn"); await tick(page, 3400); await page.waitForTimeout(300);
  ok(await page.locator(".tile.wild").count() === 0, "wild: none on a new board");
  // The board as rules: C major, ★ for the wild
  const asGrid = (tiles) => {
    const g = Array.from({ length: N }, () => Array(N).fill(null));
    for (const t of tiles) g[t.r][t.c] = t.label === "★" ? G.makeWild(t.r * N + t.c) : { id: t.r * N + t.c, l: CDE.indexOf(t.label), a: 0, ok: true };
    return g;
  };
  // A chain of 3 through the wild (as 2nd or 3rd tile; 2nd if there is one)
  const wildChain = (g) => {
    let third = null;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      if (g[r][c].wild) continue;
      const a = { r, c, t: g[r][c] };
      for (const [r2, c2] of G.neighbors(r, c)) {
        const b = { r: r2, c: c2, t: g[r2][c2] };
        if (!G.fits([a], 0, b)) continue;
        for (const [r3, c3] of G.neighbors(r2, c2)) {
          const e = { r: r3, c: c3, t: g[r3][c3] }, p = [a, b, e];
          if (!G.fits([a, b], G.pathDir([a, b]), e)) continue;
          if (b.t.wild) return p;
          if (e.t.wild) third = third || p;
        }
      }
    }
    return third;
  };
  let wildSeen = 0, chain = null, grid = null;
  for (let i = 0; i < 40 && !chain; i++) {
    grid = asGrid(await readBoard(page));
    if (grid.flat().some((t) => t.wild)) { wildSeen = Math.max(wildSeen, grid.flat().filter((t) => t.wild).length); chain = wildChain(grid); if (chain) break; }
    const { chain: ch } = findChain(await readBoard(page), CDE, C_MAJOR);
    if (ch.length >= 3) await trace(page, ch.slice(0, 3)); else await page.click("#shuffleBtn");
    await settle(page);
    if (+(await txt(page, "timeNum")) < 20) { await page.click("#restartBtn"); await tick(page, 3400); await page.waitForTimeout(300); }
  }
  ok(wildSeen === 1, "wild: a ★ comes in after clears (one at most)");
  ok(!!chain, "wild: a chain through the ★ is found");
  if (chain) {
    const w = chain.find((p) => p.t.wild), onChain = new Set(chain.map((p) => p.t));
    const cross = G.crossOf(grid, w, onChain);
    const first = chain[0].t, twins = G.sameNote(grid, chain, G.pathNotes(chain, G.accOf(0)), new Set([...onChain, ...cross]));
    const before = parseInt(await txt(page, "score"));
    // The wild cannot start a chain
    const box = await page.locator("#board").boundingBox(), s = box.width / N;
    await page.mouse.move(box.x + (w.c + 0.5) * s, box.y + (w.r + 0.5) * s); await page.mouse.down();
    ok(await page.locator(".tile.on").count() === 0, "wild: a chain cannot start on the ★");
    await page.mouse.up();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/wild-before.png` });
    // A wild as the second tile: the notes above and below the first sound together (a harmony)
    if (chain[1].t.wild) {
      const at = (p) => [box.x + (p.c + 0.5) * s, box.y + (p.r + 0.5) * s];
      await page.mouse.move(...at(chain[0])); await page.mouse.down();
      const n0 = await page.evaluate(() => window.__tones.length);
      await page.mouse.move(...at(chain[1]), { steps: 5 });
      const two = await page.evaluate((n) => window.__tones.slice(n), n0);
      const f0 = G.startStep(chain[0].t.l), want = [f0 - 1, f0 + 1].map((st) => G.freq(st, 0));
      ok(two.length === 2 && want.every((f) => two.some((x) => Math.abs(x - f) < 0.5)), `wild: as the 2nd tile, both the note below and the note above sound (${two.map(Math.round).join(", ")} Hz)`);
      await page.mouse.move(...at(chain[0]), { steps: 5 }); await page.mouse.up(); // back off the wild, then let go
      await tick(page, 100);
    } else console.log("note: the chain found has the wild as its 3rd tile (no harmony check)");
    await trace(page, chain.map((p) => [p.r, p.c]));
    ok(await page.locator(".tile.pop").count() === 3 + cross.size, `wild: the chain and its row and column (${cross.size} more) clear`);
    ok(await page.locator(".beam").count() === 2, "wild: a beam across the row and the column");
    ok(await page.locator(".float.small").count() === cross.size, `wild: "+10" on each of the ${cross.size} tiles of the cross`);
    if (SHOTS) { await page.waitForTimeout(150); await page.screenshot({ path: `${SHOTS}/wild.png` }); }
    await settle(page);
    const exp = 60 + 10 * cross.size + 10 * twins.size;
    ok(parseInt(await txt(page, "score")) - before === exp, `wild: +${parseInt(await txt(page, "score")) - before} (chain 60, cross ${cross.size}, same note ${twins.size}: expected +${exp})`);
  }
  ok(errors.length === 0, `wild: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 2c. Practice: no clock, no score, no countdown, nothing recorded ----------
for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  const L = `practice ${vp.width}×${vp.height}`;
  const { page, ctx, errors } = await newPage(vp, "/notechain/", () => {
    if (!localStorage.getItem("notechain.tutorial")) { localStorage.setItem("notechain.records", JSON.stringify({ "normal:0": { best: 500, plays: 2 } })); localStorage.setItem("notechain.tutorial", "true"); }
  });
  await page.waitForSelector("#practiceBtn");
  const pb = await page.locator("#practiceBtn").boundingBox(), sb = await page.locator("#startBtn").boundingBox();
  ok(pb.y > sb.y + sb.height - 1 && pb.height < sb.height, `${L}: Practice sits under Start, smaller`);
  ok(await page.evaluate(() => getComputedStyle(document.getElementById("practiceBtn")).backgroundColor !== getComputedStyle(document.getElementById("startBtn")).backgroundColor), `${L}: Practice is quieter than Start (no fill)`);
  await page.click("#practiceBtn"); await tick(page, 100); await page.waitForTimeout(200);
  await fits(page, L);
  ok(await page.locator("#countOv").isHidden(), `${L}: no countdown`);
  ok(await page.isVisible(".pmode") && !(await page.isVisible("#score")) && !(await page.isVisible("#timeNum")) && !(await page.isVisible("#bar")) && !(await page.isVisible("#pauseBtn")), `${L}: "Practice" instead of the score, time, bar and pause`);
  ok(await page.isVisible("#shuffleBtn") && await page.isVisible("#restartBtn") && await page.isVisible("#mapBtn"), `${L}: Shuffle, Start over and Home are there`);
  ok(await page.evaluate(() => document.querySelectorAll("#board .tile").length) === 36, `${L}: a full board`);
  if (SHOTS && vp.width === 390) await page.screenshot({ path: `${SHOTS}/practice-${vp.width}.png` });
  // Traces at once, and a chain clears with no "+…"
  let cleared = 0;
  for (let i = 0; i < 4; i++) {
    const { chain } = findChain(await readBoard(page), CDE, C_MAJOR);
    if (chain.length < 3) { await page.click("#shuffleBtn"); await settle(page); continue; }
    await trace(page, chain.slice(0, Math.min(chain.length, 5)));
    ok(await page.locator(".tile.pop").count() >= 3, `${L}: a chain clears right away`);
    await tick(page, 1500);
    ok(await page.locator(".float").count() === 0, `${L}: no points float up`);
    await settle(page); cleared++;
  }
  ok(cleared > 0, `${L}: chains were traced`);
  // Long past the time limit: no "Time up!", no result
  await tick(page, (TIME + 30) * 1000); await page.waitForTimeout(200);
  ok(await page.locator("#timeupOv").isHidden() && await page.locator("#scrResult").isHidden() && !(await page.locator("#scrPlay").isHidden()), `${L}: no time limit`);
  // Switching tabs does not pause (nothing to stop)
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  ok(await page.locator("#pauseOv").isHidden(), `${L}: switching tabs does not pause`);
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: false, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  // Start over stays in practice
  await page.click("#restartBtn"); await tick(page, 100);
  ok(await page.locator("#countOv").isHidden() && await page.isVisible(".pmode"), `${L}: Start over stays in practice`);
  await page.click("#mapBtn");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("notechain.records") || "{}"));
  ok(JSON.stringify(saved) === JSON.stringify({ "normal:0": { best: 500, plays: 2 } }) && await txt(page, "homeBest") === "Best 500", `${L}: nothing is recorded`);
  // Start after practice: a timed game again
  await page.click("#startBtn"); await tick(page, 100);
  ok(!(await page.locator("#countOv").isHidden()) && await page.isVisible("#score") && await page.isVisible("#pauseBtn"), `${L}: Start after practice is a timed game (countdown, score)`);
  ok(errors.length === 0, `${L}: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}
// First visit straight into practice: the tutorial, then no countdown
{
  const { page, ctx, errors } = await newPage({ width: 390, height: 844 });
  await page.waitForSelector("#practiceBtn");
  await page.click("#practiceBtn"); await tick(page, 400); await page.waitForTimeout(300);
  ok(!(await page.locator("#tip").isHidden()) && await page.locator(".tile.guide").count() === 3, "practice, first visit: the tutorial shows");
  await trace(page, [[3, 1], [3, 2], [2, 3]]);
  await tick(page, 3000); await page.click("#board");
  await tick(page, 4000); await page.waitForTimeout(500);
  ok((await txt(page, "tip")).includes("Shuffle"), "practice, first visit: the Shuffle tip");
  await tick(page, 3000); await page.click("#board"); await tick(page, 100);
  ok(await page.locator("#countOv").isHidden() && await page.locator("#tip").isHidden(), "practice, first visit: no countdown after the tutorial");
  const { chain } = findChain(await readBoard(page), CDE, C_MAJOR);
  if (chain.length >= 3) { await trace(page, chain.slice(0, 3)); ok(await page.locator(".tile.pop").count() >= 3, "practice, first visit: chains clear after the tutorial"); await settle(page); }
  ok(errors.length === 0, `practice, first visit: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 2d. The "How to play" pictures follow the game's rule ----------
{
  const { page, ctx, errors } = await newPage({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector("#startBtn"); await tick(page, 300);
  // Card 3 stands still on the moment the tiles beside the chain glow: they must be what sameNote picks
  const card = await page.evaluate(() => {
    const bd = document.querySelectorAll(".hw-board")[2], cols = +getComputedStyle(bd).getPropertyValue("--cols");
    return { cols, tiles: [...bd.querySelectorAll(".hwt")].map((el) => ({ label: el.textContent, on: el.classList.contains("on"), twin: el.classList.contains("twin") })) };
  });
  const rows = card.tiles.length / card.cols;
  const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: card.cols }, (_, c) => { const x = card.tiles[r * card.cols + c]; return { l: CDE.indexOf(x.label), a: 0, ok: true }; }));
  // The chain: the lit tiles, in scale order (the pictures use C D E)
  const path = card.tiles.map((x, i) => ({ x, i })).filter(({ x }) => x.on).sort((p, q) => CDE.indexOf(p.x.label) - CDE.indexOf(q.x.label)).map(({ i }) => ({ r: Math.floor(i / card.cols), c: i % card.cols, t: grid[Math.floor(i / card.cols)][i % card.cols] }));
  // sameNote only looks at the cells beside each chain tile, so the small board stands in for the 6×6 one
  const pad = Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (r < rows && c < card.cols ? grid[r][c] : { l: 6, a: 0, ok: false })));
  const want = G.sameNote(pad, path, path.map((p) => ({ l: p.t.l, a: 0 })), new Set(path.map((p) => p.t)));
  const got = new Set(card.tiles.map((x, i) => (x.twin ? grid[Math.floor(i / card.cols)][i % card.cols] : null)).filter(Boolean));
  ok(path.length >= 3 && got.size > 0 && got.size === want.size && [...got].every((t) => want.has(t)), `how to play: the "Clear" picture glows exactly the tiles the game would clear (${got.size})`);
  ok(errors.length === 0, `how to play: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

// ---------- 3. Japanese page, F♯ major with E♯, info pages ----------
{
  const { page, ctx, errors } = await newPage({ width: 390, height: 844 }, "/notechain/ja/", () => {
    localStorage.setItem("notechain.records", JSON.stringify({ "veryhard:6": { best: 700, plays: 2 }, "bad:1": { best: 5 }, "hard:0": "x" }));
    localStorage.setItem("notechain.difficulty", JSON.stringify("veryhard"));
    localStorage.setItem("notechain.tutorial", "true");
    localStorage.setItem("notechain.settings", JSON.stringify({ names: "doremi", colors: true, sound: true })); // the setting before there were several systems
  });
  await page.waitForSelector("#startBtn");
  ok(await page.inputValue("#namesSel") === "katakana", "ja: the old “doremi” setting is read as ドレミ");
  ok(await txt(page, "homeName") === "ハ長調" && await txt(page, "startBtn") === "スタート", "ja: home");
  await page.click("#homeKey");
  ok((await page.locator("h1").textContent()).startsWith("音楽パズルゲーム"), "ja: the description is Japanese in the HTML");
  ok((await page.locator('.st[data-n="6"] .bs').textContent()) === "700" && (await page.locator('#diffSeg [aria-pressed="true"]').textContent()) === "ベリーハード", "ja: the saved best, ベリーハード");
  await page.click('.st[data-n="6"]');
  // The key's page
  ok(await txt(page, "kpName") === "嬰ヘ長調" && await txt(page, "kpFrom") === "ロ長調のミをミ♯にすると、嬰ヘ長調", "ja key page: name and how it differs from B major");
  ok((await page.$$eval("#kpScale button", (b) => b.map((x) => x.textContent))).join(" ") === "ファ♯ ソ♯ ラ♯ シ ド♯ レ♯ ミ♯ ファ♯", "ja key page: the scale from the tonic");
  ok((await txt(page, "kpFun")).includes("変ト長調"), "ja key page: the same sound as G♭ major");
  await page.click("#kpNext");
  ok(await txt(page, "kpName") === "嬰ハ長調" && (await txt(page, "kpFun")).includes("ミ♯"), "ja key page: next key");
  await page.click("#kpListen"); await tick(page, 600);
  ok(await page.locator("#kpScale button.on").count() === 1, "ja key page: listening lights the notes one by one");
  await page.click("#kpPrev");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/ja-key6.png` });
  await page.click("#kpPlay");
  await tick(page, 3400); await page.waitForTimeout(300);
  ok((await txt(page, "keyName")) === "嬰ヘ長調", "ja: 嬰ヘ長調");
  ok((await txt(page, "keyTonic")) === "主音：ファ♯（ファ♯から始まる音階）", "ja: the tonic line");
  const labels = new Set((await readBoard(page)).map((t) => t.label));
  ok([...labels].every((l) => DRM.some((n) => l === n || l === n + "♯")), `ja: the tiles use ドレミ (${[...labels].join(" ")})`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/ja-fsharp.png` });
  ok(errors.length === 0, `ja: no console errors ${errors.join(" | ")}`);
  for (const slug of ["about", "privacy", "guide", "faq", "major-scales", "circle-of-fifths"]) for (const lang of ["", "ja/"]) {
    const p = `/notechain/${lang}${slug}/`;
    await page.goto(BASE + p);
    const m = await page.evaluate(() => ({ h1: document.querySelectorAll("h1").length, sw: document.documentElement.scrollWidth, iw: innerWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length }));
    ok(m.h1 === 1 && m.sw <= m.iw && m.broken === 0, `${p} opens (one h1, no sideways scroll, no broken image)`);
  }
  ok(errors.length === 0, `guide and info pages: no console errors ${errors.join(" | ")}`);
  await ctx.close();
}

await browser.close();
server.close();
if (failures) { console.error(`${failures} check(s) failed`); process.exit(1); }
console.log("All checks passed.");
