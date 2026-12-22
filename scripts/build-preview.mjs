#!/usr/bin/env node
// Builds a copy of the app that runs as a claude.ai Artifact, so a working version can be shown
// before the app is deployed (WEBAPP_BASELINE.md §12-12). Output: .preview/ (not committed).
//
// Changes from public/<slug>/index.html:
// - keeps the whole document (claude.ai now requires a page that starts with <!DOCTYPE html>; checked 2026-12-10),
//   sets <title> to the app name and adds the claude:search description
// - drops the Service Worker registration, the manifest link, and the analytics beacon
//   (the Artifact frame allows neither service workers nor scripts from other hosts)
// - copies the files the page loads with relative URLs (FILES below); publish them with the page as `files`
//
// Usage: node scripts/build-preview.mjs
// Then publish .preview/index.html as an Artifact, with each of FILES as a supporting file.
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SLUG = "notechain";
const NAME = "NoteChain";
// For the Artifact gallery's search: what the page is and does
const SEARCH = "A music puzzle game: trace neighbouring note tiles on a 6×6 board in scale order (C D E…, Do Re Mi, or other note names, up or down) to clear them, against a 60-second clock. Pick any of the 15 major keys and a difficulty and beat your best score; on Hard and Very hard, fake notes that look the same but lack the key's sharp or flat are mixed in. Each traced note plays as a tone, and the longest chain is shown on a staff after the game. Similar to match-and-trace puzzles like Boggle.";
// Files the page fetches or starts with a relative URL
const FILES = ["THIRD_PARTY_LICENSES.md", "icons/icon.svg", "config.mjs", "game.mjs", "staff.mjs", "audio.mjs", "storage.mjs", "names.mjs", "glyphs.mjs"];

const src = new URL(`../public/${SLUG}/`, import.meta.url);
const out = new URL("../.preview/", import.meta.url);
let html = (await readFile(new URL("index.html", src), "utf8")).replace(/\r\n/g, "\n");

function drop(re, label) {
  if (!re.test(html)) throw new Error(`build-preview: ${label} not found in index.html`);
  html = html.replace(re, "");
}
drop(/^\s*<link rel="manifest"[^>]*>\n/m, "manifest link");
drop(/^\s*<link rel="apple-touch-icon"[^>]*>\n/m, "apple-touch-icon link");
drop(/<script>\s*if \("serviceWorker" in navigator\)[\s\S]*?<\/script>\n/, "Service Worker registration");
drop(/<!-- Cloudflare Web Analytics[^\n]*\n<script[^>]*cloudflareinsights[^>]*><\/script>\n/, "analytics beacon");
html = html.replace(/<title>[^<]*<\/title>/, `<title>${NAME}</title>\n  <meta name="claude:search" content="${SEARCH}" />`);

await mkdir(out, { recursive: true });
await writeFile(new URL("index.html", out), html);
for (const f of FILES) {
  await mkdir(dirname(fileURLToPath(new URL(f, out))), { recursive: true });
  await copyFile(new URL(f, src), new URL(f, out));
}
console.log(`Wrote .preview/index.html and ${FILES.join(", ")}`);
