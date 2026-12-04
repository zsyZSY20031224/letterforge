// The game's rules and state, with no drawing and no browser in it: the letter tray, the
// word being built, forging, forge heat, order quotas, the timer and the final tally.
// step() advances the clock; the other methods are the player's moves. Nothing here
// allocates after createWorld returns, and nothing here knows about screens or sound.
import {
  DUD_PENALTY_SECONDS,
  GOLD_LETTERS,
  HEAT_MAX,
  LETTER_VALUES,
  LETTER_WEIGHTS,
  MAX_WORD,
  MIN_VOWELS,
  MIN_WORD,
  ORDER_BONUS_SECONDS,
  QUOTA_START,
  QUOTA_STEP,
  ROUND_SECONDS,
  TRAY_SIZE,
} from './config.js';
import { findBestWord, isWord, wordBasePoints } from './words.js';

export const EVENT_FORGED = 1;
export const EVENT_DUD = 2;
export const EVENT_ORDER = 4;
export const EVENT_OVER = 8;

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
const WEIGHTED_BAG = [];
for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
  for (let i = 0; i < weight; i += 1) WEIGHTED_BAG.push(letter);
}

export function createWorld(random) {
  const tray = [];
  for (let index = 0; index < TRAY_SIZE; index += 1) {
    tray.push({ letter: 'A', value: 1, gold: false, used: false });
  }
  const found = [];
  const state = {
    tray,
    current: [],
    found,
    score: 0,
    heat: 1,
    streak: 0,
    order: 1,
    quota: QUOTA_START,
    quotaBase: 0,
    timeLeft: ROUND_SECONDS,
    status: 'playing',
    message: '',
    messageKind: '',
    stats: { forged: 0, bestWord: '', bestPoints: 0, duds: 0, attempts: 0 },
  };

  function dealLetter() {
    return WEIGHTED_BAG[Math.floor(random() * WEIGHTED_BAG.length)];
  }

  function dealTray() {
    for (const tile of tray) {
      tile.letter = dealLetter();
      tile.value = LETTER_VALUES[tile.letter];
      tile.gold = GOLD_LETTERS.has(tile.letter);
      tile.used = false;
    }
    let vowels = tray.filter((tile) => VOWELS.has(tile.letter)).length;
    let index = 0;
    while (vowels < MIN_VOWELS && index < tray.length) {
      const tile = tray[index];
      if (!VOWELS.has(tile.letter)) {
        const vowel = ['A', 'E', 'I', 'O', 'U'][Math.floor(random() * 5)];
        tile.letter = vowel;
        tile.value = LETTER_VALUES[vowel];
        tile.gold = false;
        vowels += 1;
      }
      index += 1;
    }
    state.current = [];
  }

  function reset() {
    dealTray();
    found.length = 0;
    state.score = 0;
    state.heat = 1;
    state.streak = 0;
    state.order = 1;
    state.quota = QUOTA_START;
    state.quotaBase = 0;
    state.timeLeft = ROUND_SECONDS;
    state.status = 'playing';
    state.message = 'Forge words from the tray. ENTER forges a word.';
    state.messageKind = '';
    state.stats.forged = 0;
    state.stats.bestWord = '';
    state.stats.bestPoints = 0;
    state.stats.duds = 0;
    state.stats.attempts = 0;
  }

  function currentWord() {
    return state.current.map((index) => tray[index].letter).join('');
  }

  /** Type one letter: take the first unused tile showing it. */
  function typeLetter(ch) {
    if (state.status !== 'playing' || state.current.length >= MAX_WORD) return false;
    for (let index = 0; index < tray.length; index += 1) {
      const tile = tray[index];
      if (!tile.used && tile.letter === ch) {
        tile.used = true;
        state.current.push(index);
        return true;
      }
    }
    return false;
  }

  /** Take back the last typed letter. */
  function backspace() {
    const index = state.current.pop();
    if (index !== undefined) tray[index].used = false;
  }

  /** Clear the word being built and free its tiles. */
  function clearCurrent() {
    for (const index of state.current) tray[index].used = false;
    state.current = [];
  }

  /** Shuffle the letters among the unused tiles. */
  function shuffle() {
    const free = tray.filter((tile) => !tile.used);
    const letters = free.map((tile) => tile.letter);
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    free.forEach((tile, i) => {
      tile.letter = letters[i];
      tile.value = LETTER_VALUES[tile.letter];
      tile.gold = GOLD_LETTERS.has(tile.letter);
    });
  }

  /** Replace the tiles a forged word used with fresh letters. */
  function refill() {
    for (const index of state.current) {
      const tile = tray[index];
      tile.letter = dealLetter();
      tile.value = LETTER_VALUES[tile.letter];
      tile.gold = GOLD_LETTERS.has(tile.letter);
      tile.used = false;
    }
    state.current = [];
  }

  /**
   * Forge the word being built. Returns an event flag: forged, dud, order complete,
   * or nothing when the word is too short or already forged.
   */
  function submit() {
    if (state.status !== 'playing') return 0;
    const word = currentWord();
    if (word.length < MIN_WORD) {
      state.message = `TOO SHORT — words need ${MIN_WORD}+ letters.`;
      state.messageKind = 'bad';
      return 0;
    }
    if (found.some((entry) => entry.word === word)) {
      state.message = `${word} IS ALREADY FORGED — find a new word.`;
      state.messageKind = 'bad';
      return 0;
    }
    state.stats.attempts += 1;
    if (!isWord(word)) {
      state.heat = 1;
      state.streak = 0;
      state.stats.duds += 1;
      state.timeLeft = Math.max(0, state.timeLeft - DUD_PENALTY_SECONDS);
      state.message = `${word} IS NOT A WORD — forge cools, −${DUD_PENALTY_SECONDS}s.`;
      state.messageKind = 'bad';
      clearCurrent();
      if (state.timeLeft <= 0) {
        state.status = 'over';
        return EVENT_DUD | EVENT_OVER;
      }
      return EVENT_DUD;
    }
    const points = wordBasePoints(word) * state.heat;
    state.score += points;
    state.stats.forged += 1;
    if (points > state.stats.bestPoints) {
      state.stats.bestPoints = points;
      state.stats.bestWord = word;
    }
    found.push({ word, points });
    state.streak += 1;
    const heatBefore = state.heat;
    state.heat = Math.min(HEAT_MAX, state.heat + 1);
    state.message = `+${points} ${word}!` + (heatBefore < HEAT_MAX ? ` Heat rises to ×${state.heat}.` : ' Forge at full heat ×3!');
    state.messageKind = 'good';
    refill();
    if (state.score >= state.quota) {
      state.quotaBase = state.quota;
      state.order += 1;
      state.quota += QUOTA_STEP;
      state.timeLeft += ORDER_BONUS_SECONDS;
      state.message = `ORDER ${state.order - 1} COMPLETE! +${ORDER_BONUS_SECONDS}s — new quota ${state.quota}.`;
      return EVENT_FORGED | EVENT_ORDER;
    }
    return EVENT_FORGED;
  }

  /** Advance the clock by dt seconds. */
  function tick(dt) {
    if (state.status !== 'playing') return 0;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.status = 'over';
      return EVENT_OVER;
    }
    return 0;
  }

  reset();
  return { state, reset, typeLetter, backspace, clearCurrent, shuffle, submit, tick, currentWord, findBestWord: () => findBestWord(tray) };
}
