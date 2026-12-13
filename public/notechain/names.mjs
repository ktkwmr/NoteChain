// How note names are written on the tiles, the scale, and the key names (no DOM).
// The same fixed systems as Note Namer (ktkwmr/NoteNamer, note-names.mjs): C is always Do, so the
// ♯ / ♭ of the key stays on the tile. Note Namer's movable systems (movable Do, jianpu 1 2 3,
// sargam) are left out on purpose: they name the note by its place in the key, so every key would
// look like C major and the ♯ / ♭ to read would disappear.
//
// Letters are 0–6 = C D E F G A B; a is −1 (flat), 0, +1 (sharp).

export const SYSTEMS = {
  katakana: { names: ["ド", "レ", "ミ", "ファ", "ソ", "ラ", "シ"] },
  letter: { names: ["C", "D", "E", "F", "G", "A", "B"] },
  solfege: { names: ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"] },
  korean: { names: ["도", "레", "미", "파", "솔", "라", "시"] },
  // German names its own sharps and flats (Fis, Es, B = B♭) and calls B "H"
  german: { names: ["C", "D", "E", "F", "G", "A", "H"], german: true },
  cyrillic: { names: ["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си"] },
};
export const SYSTEM_IDS = Object.keys(SYSTEMS);
export const isSystem = (s) => Object.prototype.hasOwnProperty.call(SYSTEMS, s);

// Japanese: ドレミ; otherwise C D E
export const defaultSystem = (lang) => (lang === "ja" ? "katakana" : "letter");
// The setting before there were several systems: "doremi" (ドレミ in Japanese, Do Re Mi otherwise) or "cde"
export function fromLegacy(v, lang) {
  if (v === "cde") return "letter";
  if (v === "doremi") return lang === "ja" ? "katakana" : "solfege";
  return undefined;
}

const GERMAN_SHARP = ["Cis", "Dis", "Eis", "Fis", "Gis", "Ais", "His"];
const GERMAN_FLAT = ["Ces", "Des", "Es", "Fes", "Ges", "As", "B"];
const ACC = { "-1": "♭", "0": "", "1": "♯" };

// { base, acc }: the name and the ♯ / ♭ drawn after it (empty in German, where it is part of the name)
export function nameParts(l, a, system) {
  const sys = SYSTEMS[system] || SYSTEMS.letter;
  if (sys.german) return { base: a === 1 ? GERMAN_SHARP[l] : a === -1 ? GERMAN_FLAT[l] : sys.names[l], acc: "" };
  return { base: sys.names[l], acc: ACC[a] || "" };
}
export function noteName(l, a, system) {
  const p = nameParts(l, a, system);
  return p.base + p.acc;
}
