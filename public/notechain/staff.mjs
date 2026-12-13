// The two staves of the game, as SVG strings (no DOM, so it also runs in node):
//  - renderKey: treble clef, the key signature, and the tonic (C4 … B4)
//  - renderChain: the notes being traced, left to right, with ledger lines and accidentals
// The clef, note heads, and accidentals are Bravura's outlines (glyphs.mjs), not a font, so they look
// the same on every device.
//
// Units: a staff space is 10. A "step" is a diatonic position, 7 × octave + letter (C4 = 28); the
// bottom line of the treble staff is E4 = 30.

import { GLYPHS } from "./glyphs.mjs";

const SP = 10;
const K = SP / 250; // font units → staff units
const BOTTOM = 30; // E4
const HEAD_W = GLYPHS.noteheadBlack.w * K;
// Key signature positions (steps) on the treble staff
const SHARP_POS = [38, 35, 39, 36, 33, 37, 34]; // F5 C5 G5 D5 A4 E5 B4
const FLAT_POS = [34, 37, 33, 36, 32, 35, 31]; // B4 E5 A4 D5 G4 C5 F4

// Tile colours by letter: C red, D orange, E yellow, F green, G light blue, A blue, B purple; also
// used for the note heads
export const COLORS = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#66d9e8", "#5c7cfa", "#b197fc"];
export const PLAIN = "#f3e7d6"; // every tile when colours are off

const r = (v) => Math.round(v * 100) / 100;
const yOf = (top, d) => top + 4 * SP - (d - BOTTOM) * (SP / 2);
function glyph(name, x, y, extra = "") {
  return `<path d="${GLYPHS[name].d}" transform="translate(${r(x)} ${r(y)}) scale(${K} ${-K})"${extra}/>`;
}
function lines(x1, x2, top) {
  let s = "";
  for (let i = 0; i < 5; i++) s += `<line x1="${x1}" x2="${x2}" y1="${top + i * SP}" y2="${top + i * SP}" stroke="currentColor" stroke-opacity=".55" stroke-width="1.2"/>`;
  return s;
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Ledger lines for a note at step d (below the staff down to it, above it up to it)
function ledgers(x, d, top) {
  let s = "";
  const at = (ls) => `<line x1="${r(x - 4)}" x2="${r(x + HEAD_W + 4)}" y1="${yOf(top, ls)}" y2="${yOf(top, ls)}" stroke="currentColor" stroke-width="1.4"/>`;
  for (let ls = BOTTOM - 2; ls >= d; ls -= 2) s += at(ls);
  for (let ls = BOTTOM + 10; ls <= d; ls += 2) s += at(ls);
  return s;
}
// Treble clef: notes are written from middle C (C4, the C below the staff) upwards, so the octave of
// a group of notes is moved until its lowest note is C4 … B4
const upFromC4 = (lowest) => 7 * Math.ceil((28 - lowest) / 7);
function head(x, y, fill) {
  return glyph("noteheadBlack", x, y, ` fill="${fill}" stroke="#1d1320" stroke-width="22"`);
}

// Key: stage = −7 … 7; tonic = { l, a }; options: { colors, title }
export const KEY_W = 150, KEY_H = 76;
export function renderKey(stage, tonic, options = {}) {
  const top = 16;
  let s = lines(2, KEY_W - 2, top);
  s += `<g fill="currentColor">${glyph("gClef", 5, top + 3 * SP)}`;
  const n = Math.abs(stage), name = stage > 0 ? "accidentalSharp" : "accidentalFlat";
  let x = 36;
  for (let i = 0; i < n; i++) {
    const d = (stage > 0 ? SHARP_POS : FLAT_POS)[i];
    s += glyph(name, x, yOf(top, d), ' fill="#ffd43b"');
    x += 12;
  }
  s += "</g>";
  const ts = 28 + tonic.l; // C4 … B4
  const tx = x + 8;
  s += ledgers(tx, ts, top);
  s += head(tx, yOf(top, ts), options.colors ? COLORS[tonic.l] : "currentColor");
  const title = options.title ? `<title>${esc(options.title)}</title>` : "";
  return `<svg viewBox="0 0 ${KEY_W} ${KEY_H}" xmlns="http://www.w3.org/2000/svg" role="img">${title}${s}</svg>`;
}

// Chain: tiles [{ l, a }] and their steps; the notes are moved by whole octaves so the lowest one is
// C4 … B4 (written from middle C upwards). options: { colors, title, dim: draw the notes faded (the last chain, kept) }
export const CHAIN_W = 300, CHAIN_H = 76;
export function renderChain(tiles, steps, options = {}) {
  const top = 20;
  let s = lines(2, CHAIN_W - 2, top);
  s += `<g fill="currentColor">${glyph("gClef", 5, top + 3 * SP)}</g>`;
  if (tiles && tiles.length) {
    const k = upFromC4(Math.min(...steps));
    const x0 = 40, n = tiles.length, gap = Math.min(28, (CHAIN_W - x0 - 6) / n);
    s += `<g${options.dim ? ' opacity=".7"' : ""}>`;
    tiles.forEach((t, i) => {
      const d = steps[i] + k, y = yOf(top, d);
      const x = x0 + i * gap + (gap - HEAD_W) / 2 + (t.a ? 4 : 0);
      s += ledgers(x, d, top);
      if (t.a) s += `<g fill="currentColor">${glyph(t.a > 0 ? "accidentalSharp" : "accidentalFlat", x - 11, y)}</g>`;
      s += head(x, y, options.colors ? COLORS[t.l] : "currentColor");
    });
    s += "</g>";
  }
  const title = options.title ? `<title>${esc(options.title)}</title>` : "";
  return `<svg viewBox="0 0 ${CHAIN_W} ${CHAIN_H}" xmlns="http://www.w3.org/2000/svg" role="img">${title}${s}</svg>`;
}
