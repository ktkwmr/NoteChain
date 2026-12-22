// Game constants. The share of fake tiles and the time limit are still being tuned: change them here only.
// There is no "clear": every key is open, and you play to beat your own best score (per key and difficulty).

export const N = 6; // the board is N × N
export const TIME = 60; // seconds per game

// Difficulty: the share of fakes ("unclearable" tiles that do not link) among the tiles of the letters
// the key signature changes (the letter without its ♯ / ♭: F in G major). Other letters are never fakes.
// C major changes no letter: there the share is of every tile, and a fake has a ♯ or ♭ (F♯, B♭ …).
export const DIFFICULTIES = ["normal", "hard", "veryhard"];
export const DEFAULT_DIFFICULTY = "normal";
export const FAKE = { normal: 0, hard: 0.15, veryhard: 0.32 };

// Tracing
export const MIN_CHAIN = 3; // tiles needed to clear
export const HIT_RADIUS = 0.44; // pointermove only picks a cell within this share of a cell from its centre

// Scoring
export const POINTS = (n) => 10 * n * (n - 1); // 3 → 60, 4 → 120, 5 → 200, 6 → 300
export const OCTAVE = 8; // a chain this long (or longer) shows "Octave!" and clears every other tile on the board (since 2026-12-16)
export const SWEEP_FROM = 5; // a chain this long also clears the fake tiles next to it
export const SWEEP_POINTS = 30; // per fake tile cleared that way
export const MATCH_POINTS = 10; // per tile cleared after the chain because a chain tile of its note touches it (or its group)

export const ALL_POINTS = 10; // per tile cleared by an octave (every other tile on the board: fakes and a wild too)

export const CROSS_POINTS = 10; // per tile of a wild's row and column cleared with its chain

// New tiles
export const WILD_CHANCE = 0.03; // a new tile (after a clear) is a wild (★: any note; clears its row and column) with this chance, while the board has none; never on a new or shuffled board
export const REFILL_LOST = 0.7; // a new tile (after a clear) brings back one of the letters just cleared with this chance (each cleared letter once), so the notes stay balanced; otherwise refillLetter decides
export const REFILL_EVEN = 1; // a new tile's letter has the weight 1 / (tiles of that letter on the board + this): smaller = stronger pull towards the notes the board lacks

// Animation (ms)
export const POP_MS = 220;
export const FALL_MS = 400; // the fall overshoots a little and the tile squashes as it lands
export const SPARK_MS = 700; // sparkles fly from the cleared tiles to the score; the score shown goes up when they arrive
export const TWIN_MS = 400; // then sparkles fly from the score to the tiles of the same notes beside the chain, which clear when they arrive
export const FLOAT_MS = 1800; // messages over the board ("+60", "Octave!", "New Record!" …): fully visible for about two thirds of it, then they fade
export const TUT_TAP_ARM_MS = 400; // the tutorial's tips (every other tile of the first note clears; Shuffle) wait for a tap; taps this soon after it shows are ignored
export const TIMEUP_MS = 2000; // "Time up!" stays this long before the result
