// Helpers shared by the guide pages. Values the app also uses (rules, time, points, difficulty, note names,
// button labels) are read from the app's own files, not copied (WEBAPP_BASELINE.md §10-8), so the guide
// follows a change:
//  - numbers from config.mjs, the keys and scales from game.mjs, note names from names.mjs
//  - the words on the buttons from the I18N object in index.html (read the same way as scripts/build-ja.mjs)
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as C from "../../public/notechain/config.mjs";
import { STAGES, accOf, tonic, changed } from "../../public/notechain/game.mjs";
import { noteName, SYSTEM_IDS } from "../../public/notechain/names.mjs";
import { renderChain } from "../../public/notechain/staff.mjs";
import { escapeHtml, wideTable } from "./layout.mjs";

export { C, STAGES, SYSTEM_IDS, wideTable, escapeHtml };

// ---------- the app's own words ----------
const src = readFileSync(new URL("../../public/notechain/index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const m = src.match(/const I18N = (\{[\s\S]*?\n {6}\});/);
if (!m) throw new Error("I18N object not found in index.html");
const I18N = vm.runInNewContext("(" + m[1] + ")");
// A label of the app, as the app shows it (without markup)
export const ui = (lang, key) => {
  const s = I18N[lang][key];
  if (s === undefined) throw new Error(`I18N.${lang}["${key}"] is missing`);
  return s;
};

// ---------- notes and keys ----------
const SEMI = [0, 2, 4, 5, 7, 9, 11];
// The default names of each language (the app's default: ja ドレミ, en C D E)
const SYS = { en: "letter", ja: "katakana" };
export const nm = (lang, l, a = 0) => noteName(l, a, SYS[lang]);
export const letter = (l, a = 0) => noteName(l, a, "letter");
const JA_LETTER = ["ハ", "ニ", "ホ", "ヘ", "ト", "イ", "ロ"];
const SIGN = { 1: "♯", "-1": "♭", 0: "" };
// Key names: en "F♯ major", ja "嬰ヘ長調"
export function keyName(lang, n, minor = false) {
  const t = minor ? relMinor(n) : tonic(n);
  if (lang === "ja") return (t.a === 1 ? "嬰" : t.a === -1 ? "変" : "") + JA_LETTER[t.l] + (minor ? "短調" : "長調");
  return `${letter(t.l, t.a)} ${minor ? "minor" : "major"}`;
}
// Short names for the circle: "F♯", and "F♯m" for minor
export const keyShort = (n, minor = false) => {
  const t = minor ? relMinor(n) : tonic(n);
  return letter(t.l, t.a) + (minor ? "m" : "");
};
// The relative minor: the sixth note of the major scale (same key signature)
export function relMinor(n) {
  const t = tonic(n), l = (t.l + 5) % 7;
  return { l, a: accOf(n)[l] };
}
// The scale of key n, tonic to tonic: [{ l, a }] × 8
export function scale(n) {
  const t = tonic(n), acc = accOf(n);
  return Array.from({ length: 8 }, (_, i) => { const l = (t.l + i) % 7; return { l, a: acc[l] }; });
}
export const pitchClass = ({ l, a }) => (SEMI[l] + a + 12) % 12;
// The steps between the notes of a scale, in semitones (2 = whole step, 1 = half step)
export const steps = (sc) => sc.slice(1).map((x, i) => (pitchClass(x) - pitchClass(sc[i]) + 12) % 12);
// Every scale must be whole, whole, half, whole, whole, whole, half: the build stops if one is not
const MAJOR = "2,2,1,2,2,2,1";
for (const n of STAGES) if (steps(scale(n)).join() !== MAJOR) throw new Error(`the scale of stage ${n} is not a major scale`);
// Keys that sound the same (B major and C♭ major …): [[sharpKey, flatKey]]
export const ENHARMONIC = STAGES.filter((n) => n > 0).flatMap((s) =>
  STAGES.filter((f) => f < 0 && pitchClass(tonic(f)) === pitchClass(tonic(s))).map((f) => [s, f]));
// Notes written with a sharp or flat that are a white key on the piano: E♯ B♯ C♭ F♭
export const oddNote = ({ l, a }) => (a === 1 && (l === 2 || l === 6)) || (a === -1 && (l === 0 || l === 3));
export { accOf, tonic, changed };

// Key signature as words: "2♯ (F♯ C♯)" / "♯2（ファ♯・ド♯）"
export function sigText(lang, n) {
  if (!n) return lang === "ja" ? "なし" : "none";
  const list = changed(n).map((x) => nm(lang, x.l, x.a));
  return lang === "ja" ? `${n > 0 ? "♯" : "♭"}${Math.abs(n)}（${list.join("・")}）` : `${Math.abs(n)} ${n > 0 ? "♯" : "♭"} (${list.join(" ")})`;
}

// A scale on the treble staff (the app's staff drawing, in black)
export function scaleFig(lang, n, caption) {
  const sc = scale(n), t = tonic(n);
  const svg = renderChain(sc, sc.map((_, i) => 28 + t.l + i), { title: caption });
  return `<figure class="staff">${svg}<figcaption>${caption}</figcaption></figure>`;
}

// ---------- page parts ----------
// A screenshot from scripts/render-guide-images.mjs, with its real size (no layout shift while it loads)
export function shot(lang, name, alt, caption = "") {
  const file = new URL(`../../public/notechain/img/guide/${lang}-${name}.png`, import.meta.url);
  const png = readFileSync(file);
  const w = png.readUInt32BE(16) / 2, h = png.readUInt32BE(20) / 2; // taken at deviceScaleFactor 2
  return `<figure class="shot phone">
<img src="/notechain/img/guide/${lang}-${name}.png" width="${w}" height="${h}" alt="${escapeHtml(alt)}" loading="lazy" />
${caption ? `<figcaption>${caption}</figcaption>` : ""}
</figure>`;
}

// FAQ: a definition list (the same questions go into the FAQPage JSON-LD in build-pages.mjs)
export const faqList = (faq) => `<dl class="faq">
${faq.map((qa) => `  <dt id="${qa.id}">${qa.q}</dt>\n  <dd>${qa.a}</dd>`).join("\n")}
</dl>`;

// "On this page"
export const toc = (title, items) => `<nav class="toc" aria-label="${escapeHtml(title)}"><b>${title}</b><ol>
${items.map(([id, text]) => `  <li><a href="#${id}">${text}</a></li>`).join("\n")}
</ol></nav>`;

// Articles of the other apps on ktkwmr.com that this site links to instead of repeating them
export const OTHER = {
  keySignatures: { en: "/noteflash/key-signatures/", ja: "/noteflash/ja/key-signatures/" },
  noteNames: { en: "/notenamer/note-name-chart/", ja: "/notenamer/ja/note-name-chart/" },
  sharpsFlats: { en: "/chordtransposer/sharps-and-flats/", ja: "/chordtransposer/ja/sharps-and-flats/" },
  keyChart: { en: "/chordtransposer/key-chart/", ja: "/chordtransposer/ja/key-chart/" },
};
