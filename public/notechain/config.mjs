// Game constants. The goal, the share of fake tiles, and the time limit are still being tuned
// (NOTECHAIN_SPEC §2): change them here only. The about / guide pages read them from this file too.

export const N = 6; // the board is N × N
export const TIME = 90; // seconds per game
export const GOAL = 600; // points to clear a stage (★1)
export const STAR = [1, 1.6, 2.5]; // ★1 / ★2 / ★3 at GOAL × these (600 / 960 / 1500)
export const FAKE = 0.32; // share of fake tiles among the letters the key signature changes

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
