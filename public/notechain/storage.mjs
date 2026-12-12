// Settings and records in localStorage, under keys that start with "notechain.". Every read and write
// is wrapped in try/catch: with storage blocked or full, the game still works and simply does not
// remember. Values read back are checked before use.
//
//   notechain.settings  { names: "doremi" | "cde", colors: bool, sound: bool }
//   notechain.stage     the last stage played (−7 … 7)
//   notechain.best      { "<stage>": best score }
//   notechain.tutorial  true once the first-time tutorial is done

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

export function loadBest() {
  const out = {}, d = get("best");
  if (isObj(d)) for (const [k, v] of Object.entries(d)) {
    const n = Number(k);
    if (Number.isInteger(n) && n >= -7 && n <= 7 && Number.isFinite(v) && v > 0) out[n] = Math.floor(v);
  }
  return out;
}
export const saveBest = (best) => set("best", best);

export const tutorialDone = () => get("tutorial") === true;
export const setTutorialDone = () => set("tutorial", true);

// "Reset all records": bests, last stage, and the tutorial; keeps the settings
export function resetRecords() {
  try { ["best", "stage", "tutorial"].forEach((k) => localStorage.removeItem(P + k)); } catch (e) {}
}
