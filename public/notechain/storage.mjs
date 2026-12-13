// Settings and records in localStorage, under keys that start with "notechain.". Every read and write
// is wrapped in try/catch: with storage blocked or full, the game still works and simply does not
// remember. Values read back are checked before use.
//
//   notechain.settings  { names: "doremi" | "cde", colors: bool, sound: bool }
//   notechain.stage       the last key played (−7 … 7)
//   notechain.difficulty  the last difficulty chosen ("easy" | "normal" | "hard")
//   notechain.records     { "<difficulty>:<stage>": { best, plays } }
//   notechain.tutorial    true once the first-time tutorial is done
// (notechain.best, { "<stage>": best score } from the first version with stage clears, is read once
// as the "normal" records and then removed.)

const P = "notechain.";

function get(key) {
  try { const v = localStorage.getItem(P + key); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; }
}
function set(key, value) {
  try { localStorage.setItem(P + key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);

export function defaultSettings(lang) {
  return { names: lang === "ja" ? "doremi" : "cde", colors: true, sound: true };
}
export function loadSettings(lang) {
  const s = defaultSettings(lang), d = get("settings");
  if (isObj(d)) {
    if (d.names === "doremi" || d.names === "cde") s.names = d.names;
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

const DIFFS = ["easy", "normal", "hard"];
export function loadDifficulty() {
  const d = get("difficulty");
  return DIFFS.includes(d) ? d : "normal";
}
export const saveDifficulty = (d) => set("difficulty", d);

const KEY_RE = /^(easy|normal|hard):(-?[0-7])$/;
export function loadRecords() {
  const out = {}, d = get("records");
  if (isObj(d)) for (const [k, v] of Object.entries(d)) {
    if (!KEY_RE.test(k) || !isObj(v)) continue;
    const best = Number.isFinite(v.best) && v.best > 0 ? Math.floor(v.best) : 0;
    const plays = Number.isInteger(v.plays) && v.plays > 0 ? v.plays : 0;
    if (best || plays) out[k] = { best, plays };
  }
  // The first version's bests (per key, no difficulty) become the "normal" records
  const old = get("best");
  if (isObj(old)) {
    for (const [k, v] of Object.entries(old)) {
      const n = Number(k), key = "normal:" + n;
      if (Number.isInteger(n) && n >= -7 && n <= 7 && Number.isFinite(v) && v > 0 && !(out[key] && out[key].best >= v)) out[key] = { best: Math.floor(v), plays: (out[key] && out[key].plays) || 1 };
    }
    if (set("records", out)) { try { localStorage.removeItem(P + "best"); } catch (e) {} }
  }
  return out;
}
export const saveRecords = (records) => set("records", records);

export const tutorialDone = () => get("tutorial") === true;
export const setTutorialDone = () => set("tutorial", true);

// "Reset all records": bests and play counts, the last key, and the tutorial; keeps the settings and difficulty
export function resetRecords() {
  try { ["records", "best", "stage", "tutorial"].forEach((k) => localStorage.removeItem(P + k)); } catch (e) {}
}
