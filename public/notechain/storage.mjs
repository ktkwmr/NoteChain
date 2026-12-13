// Settings and records in localStorage, under keys that start with "notechain.". Every read and write
// is wrapped in try/catch: with storage blocked or full, the game still works and simply does not
// remember. Values read back are checked before use.
//
//   notechain.settings  { names: a system of names.mjs ("katakana", "letter", "solfege" …), colors: bool, sound: bool }
//                       (the older "doremi" / "cde" are read as katakana or solfege / letter)
//   notechain.stage       the last key played (−7 … 7)
//   notechain.difficulty  the last difficulty chosen ("normal" | "hard" | "veryhard")
//   notechain.records     { "<difficulty>:<stage>": { best, plays } }
//   notechain.tutorial    true once the first-time tutorial is done

import { isSystem, defaultSystem, fromLegacy } from "./names.mjs";

const P = "notechain.";

function get(key) {
  try { const v = localStorage.getItem(P + key); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; }
}
function set(key, value) {
  try { localStorage.setItem(P + key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

export function defaultSettings(lang) {
  return { names: defaultSystem(lang), colors: true, sound: true };
}
export function loadSettings(lang) {
  const s = defaultSettings(lang), d = get("settings");
  if (isObj(d)) {
    if (isSystem(d.names)) s.names = d.names;
    else if (fromLegacy(d.names, lang)) s.names = fromLegacy(d.names, lang);
    if (typeof d.colors === "boolean") s.colors = d.colors;
    if (typeof d.sound === "boolean") s.sound = d.sound;
  }
  return s;
}
export const saveSettings = (s) => set("settings", s);

export function loadStage() {
  const n = get("stage");
  return Number.isInteger(n) && n >= -7 && n <= 7 ? n : 0;
}
export const saveStage = (n) => set("stage", n);

const DIFFS = ["normal", "hard", "veryhard"];
export function loadDifficulty() {
  const d = get("difficulty");
  return DIFFS.includes(d) ? d : "normal";
}
export const saveDifficulty = (d) => set("difficulty", d);

const KEY_RE = /^(normal|hard|veryhard):(-?[0-7])$/;
export function loadRecords() {
  const out = {}, d = get("records");
  if (isObj(d)) for (const [k, v] of Object.entries(d)) {
    if (!KEY_RE.test(k) || !isObj(v)) continue;
    const best = Number.isFinite(v.best) && v.best > 0 ? Math.floor(v.best) : 0;
    const plays = Number.isInteger(v.plays) && v.plays > 0 ? v.plays : 0;
    if (best || plays) out[k] = { best, plays };
  }
  return out;
}
export const saveRecords = (records) => set("records", records);

export const tutorialDone = () => get("tutorial") === true;
export const setTutorialDone = () => set("tutorial", true);

// "Reset all records": bests and play counts, the last key, and the tutorial; keeps the settings and difficulty
export function resetRecords() {
  try { ["records", "stage", "tutorial"].forEach((k) => localStorage.removeItem(P + k)); } catch (e) {}
}
