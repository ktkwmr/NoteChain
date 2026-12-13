#!/usr/bin/env node
// Generates the Japanese page (public/notechain/ja/index.html)
// from public/notechain/index.html, so only index.html is edited by hand.
//
// - <head>: lang, title, description, canonical, Open Graph, and JSON-LD are
//   replaced with the versions below. <base href="/notechain/">
//   is added so relative URLs (icons, manifest, sw.js, THIRD_PARTY_LICENSES.md)
//   still point to the files in public/notechain/.
// - <body>: the text of data-i18n / data-i18n-html / data-i18n-attr elements
//   is replaced with the strings of that language from the I18N object in index.html,
//   so search engines see the page's own language without running JavaScript.
// - <html data-page-lang="ja"> makes the app show that language regardless of the
//   browser language (?lang=en still switches to English).
//
// Every replacement must match exactly once; otherwise the script fails, so a
// change in index.html that breaks it is noticed instead of silently ignored.
// Every language in I18N must have the same keys as I18N.en.
//
// Usage: node scripts/build-ja.mjs [--check]
//   --check  do not write; exit 1 if a generated page is out of date.
// Runs automatically before `wrangler deploy` / `wrangler dev` (build.command in wrangler.jsonc).

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const SRC = fileURLToPath(new URL("../public/notechain/index.html", import.meta.url));
const CHECK = process.argv.includes("--check");

const BASE_URL = "https://ktkwmr.com/notechain/";
const OG_LOCALE = { en: "en_US", ja: "ja_JP" };

// The text for search results and social media shares, for each generated page
const PAGES = {
  ja: {
    TITLE: "音楽パズルゲーム｜ドレミの順になぞって消す、調と音階が身につく – NoteChain",
    DESCRIPTION: "音名のタイルをドレミの順になぞってつなげて消す、無料の音楽パズルゲーム。ハ長調から♯・♭7つまでの15の調と3つの難易度から選んで、自己ベストを目指します。調に合わないニセモノの音が同じ色で混ざり、遊ぶうちに♯・♭の順番と各調の音階が身につきます。音なしでも遊べます。スマホでも PC でも、登録不要。",
    OG_DESCRIPTION: "音名タイルをドレミの順になぞって消すパズル。調に合わないニセモノに注意。15の長調・3つの難易度で自己ベストを目指そう。無料・登録不要。",
    OG_IMAGE_ALT: "NoteChain：色とりどりの音名タイルの盤面と、なぞったド レ ミ ファ♯ ソ",
    LD_DESCRIPTION: "音名タイルをドレミの順になぞって消す音楽パズルゲーム。ハ長調から♯・♭7つまでの15の長調。音なしでも遊べます。",
  },
};

const escapeAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escapeText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Windows checkouts may have CRLF line endings (Git's core.autocrlf); the patterns below expect LF
const toLf = (s) => s.replace(/\r\n/g, "\n");
const src = toLf(await readFile(SRC, "utf8"));
const headEnd = src.indexOf("</head>");
if (headEnd < 0) throw new Error("</head> not found in index.html");

// Read the I18N object literal from the app script
const m = src.match(/const I18N = (\{[\s\S]*?\n {6}\});/);
if (!m) throw new Error("I18N object not found in index.html");
const I18N = vm.runInNewContext("(" + m[1] + ")");
const enKeys = Object.keys(I18N.en);
for (const l of Object.keys(I18N)) {
  const keys = Object.keys(I18N[l]);
  const missing = enKeys.filter((k) => !keys.includes(k));
  const extra = keys.filter((k) => !enKeys.includes(k));
  if (missing.length || extra.length) throw new Error(`I18N.${l}: missing ${JSON.stringify(missing)}, not in I18N.en ${JSON.stringify(extra)}`);
}
for (const l of Object.keys(PAGES)) if (!I18N[l]) throw new Error(`I18N.${l} is missing`);

function build(lang, P) {
  const url = BASE_URL + lang + "/";
  // <head> only: the scripts in <body> also contain tags like <title>
  let head = src.slice(0, headEnd);
  function replaceOnce(pattern, replacement, label) {
    const count = (head.match(new RegExp(pattern.source, "g")) || []).length;
    if (count !== 1) throw new Error(`${label}: expected 1 match in the <head> of index.html, found ${count}`);
    head = head.replace(pattern, replacement);
  }

  // ---------- <head> ----------
  replaceOnce(/<html lang="en">/, `<html lang="${lang}" data-page-lang="${lang}">`, "html lang");
  replaceOnce(/(<meta charset="UTF-8" \/>\n)/, '$1  <base href="/notechain/" />\n', "base");
  replaceOnce(/<title>[^<]*<\/title>/, `<title>${escapeText(P.TITLE)}</title>`, "title");
  replaceOnce(/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(P.DESCRIPTION)}$2`, "description");
  replaceOnce(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`, "canonical");
  replaceOnce(/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(P.TITLE)}$2`, "og:title");
  replaceOnce(/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeAttr(P.OG_DESCRIPTION)}$2`, "og:description");
  // og:locale and its alternates: this page's locale first, then the others
  const others = Object.keys(OG_LOCALE).filter((l) => l !== lang);
  replaceOnce(
    /<meta property="og:locale" content="[^"]*" \/>\n(?: {2}<meta property="og:locale:alternate" content="[^"]*" \/>\n)+/,
    `<meta property="og:locale" content="${OG_LOCALE[lang]}" />\n` +
      others.map((l) => `  <meta property="og:locale:alternate" content="${OG_LOCALE[l]}" />\n`).join(""),
    "og:locale"
  );
  replaceOnce(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`, "og:url");
  replaceOnce(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${escapeAttr(P.OG_IMAGE_ALT)}$2`, "og:image:alt");
  replaceOnce(/("url": ")https:\/\/ktkwmr\.com\/notechain\/(")/, `$1${url}$2`, "JSON-LD url");
  replaceOnce(/("description": ")[^"]*(")/, `$1${P.LD_DESCRIPTION}$2`, "JSON-LD description");
  replaceOnce(/"inLanguage": "en"/, `"inLanguage": "${lang}"`, "JSON-LD inLanguage");

  let html = head + src.slice(headEnd);

  // ---------- <body> ----------
  const str = (key) => {
    if (!(key in I18N[lang])) throw new Error(`I18N.${lang} has no key "${key}"`);
    return I18N[lang][key];
  };

  // Only the app markup is translated (not the script, which also contains these attribute names)
  const bodyStart = html.indexOf("<body>");
  const scriptStart = html.indexOf("<script>", bodyStart);
  let body = html.slice(bodyStart, scriptStart);
  const expected = (body.match(/\sdata-i18n(?:-html|-attr)?="/g) || []).length;
  let done = 0;

  // data-i18n: plain text content
  body = body.replace(/(<(\w+)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (all, open, tag, key, text, close) => {
    done++;
    return open + escapeText(str(key)) + close;
  });
  // data-i18n-html: fixed HTML content (ends at the first closing tag of the same name)
  body = body.replace(/(<(\w+)\b[^>]*\sdata-i18n-html="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (all, open, tag, key, inner, close) => {
    done++;
    return open + str(key) + close;
  });
  // data-i18n-attr: attribute values ("attr:key;attr:key")
  body = body.replace(/<\w+\b[^>]*\sdata-i18n-attr="([^"]+)"[^>]*>/g, (tag, spec) => {
    done++;
    for (const pair of spec.split(";")) {
      const [attr, key] = pair.split(":");
      const re = new RegExp(`(\\s${attr}=")[^"]*(")`);
      if (!re.test(tag)) throw new Error(`data-i18n-attr: ${attr}="…" not found in ${tag}`);
      tag = tag.replace(re, `$1${escapeAttr(str(key))}$2`);
    }
    return tag;
  });
  if (done !== expected) throw new Error(`Translated ${done} of ${expected} data-i18n elements; check the markup in index.html`);
  html = html.slice(0, bodyStart) + body + html.slice(scriptStart);

  return html.replace(/^<!DOCTYPE html>\n/, "<!DOCTYPE html>\n<!-- Generated from ../index.html by scripts/build-ja.mjs. Do not edit. -->\n");
}

// ---------- write ----------
let stale = 0;
for (const [lang, P] of Object.entries(PAGES)) {
  const out = fileURLToPath(new URL(`../public/notechain/${lang}/index.html`, import.meta.url));
  const html = build(lang, P);
  let current = null;
  try { current = toLf(await readFile(out, "utf8")); } catch {}
  if (current === html) {
    console.log(`${lang}/index.html is up to date.`);
  } else if (CHECK) {
    console.error(`${lang}/index.html is out of date. Run: node scripts/build-ja.mjs`);
    stale++;
  } else {
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, html);
    console.log("Wrote " + out);
  }
}
if (stale) process.exit(1);
