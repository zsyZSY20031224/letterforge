// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts 90 seconds; finishing an order adds 20 seconds. */
export const ROUND_SECONDS = 90;
export const ORDER_BONUS_SECONDS = 20;

/** First order quota, and how much the quota grows after each completed order. */
export const QUOTA_START = 150;
export const QUOTA_STEP = 60;

/** Letters in one tray. */
export const TRAY_SIZE = 9;

/** A word must be at least this long, and the tray can never spell longer than this. */
export const MIN_WORD = 3;
export const MAX_WORD = 8;

/** A wrong word cools the forge and costs this many seconds. */
export const DUD_PENALTY_SECONDS = 3;

/** Heat multiplier steps: a streak of valid words climbs 1 -> 2 -> 3. */
export const HEAT_MAX = 3;

/** Points for a word of 6, 7 or 8 letters, on top of its letter values. */
export const LENGTH_BONUS = { 6: 5, 7: 10, 8: 15 };

/** Letter values. Gold letters (J, Q, X, Z) score double and are drawn gold. */
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2, B: 2, C: 2, M: 2, P: 2, F: 2, H: 2, V: 2, W: 2, Y: 2,
  K: 3, J: 4, X: 4, Q: 5, Z: 5,
};
export const GOLD_LETTERS = new Set(['J', 'Q', 'X', 'Z']);

/** How often each letter turns up when a tray is dealt (weights, not counts). */
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 3, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

/** How many vowels a fresh tray is guaranteed to hold. */
export const MIN_VOWELS = 3;

export const PALETTE = {
  backdrop: '#171310',
  panel: '#241d18',
  panelEdge: '#4a3a28',
  ember: '#ff7a1a',
  emberSoft: '#ffb347',
  gold: '#f2c94c',
  goldDark: '#8a6d1d',
  teal: '#3ec6b8',
  cream: '#f5ead6',
  muted: '#a89880',
  dim: '#6e5f4c',
  good: '#7dd87d',
  bad: '#e5534b',
  tile: '#2e2620',
  tileEdge: '#5a4632',
  tileUsed: '#1c1713',
  bar: '#33291f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letterforge.best';
