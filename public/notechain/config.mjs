// Game constants. The share of fake tiles and the time limit are still being tuned: change them here only.
// There is no "clear": every key is open, and you play to beat your own best score (per key and difficulty).

export const N = 6; // the board is N × N
export const TIME = 90; // seconds per game

// Difficulty: how many fake tiles ("unclearable" tiles that do not link).
//  changed: share of fakes among the letters the key signature changes (the letter without its ♯ / ♭:
//           F in G major)
//  other:   share of fakes among the other letters (the letter with a ♯ / ♭ the key does not have:
//           F♯ or B♭ in C major), so C major gets fakes too
export const DIFFICULTIES = ["easy", "normal", "hard"];
export const DEFAULT_DIFFICULTY = "normal";
export const FAKE = {
  easy: { changed: 0.15, other: 0 },
  normal: { changed: 0.32, other: 0.06 },
  hard: { changed: 0.45, other: 0.16 },
};

// Tracing
export const MIN_CHAIN = 3; // tiles needed to clear
export const HIT_RADIUS = 0.44; // pointermove only picks a cell within this share of a cell from its centre

// Scoring
export const POINTS = (n) => 10 * n * (n - 1); // 3 → 60, 4 → 120, 5 → 200, 6 → 300
export const OCTAVE = 8; // a chain this long (or longer) scores double
export const SWEEP_FROM = 5; // a chain this long also clears the fake tiles next to it
export const SWEEP_POINTS = 30; // per fake tile cleared that way
export const TIME_BONUS_FROM = 4; // a chain of n ≥ 4 adds n − 3 seconds

// Animation (ms)
export const POP_MS = 180;
export const FALL_MS = 260;
