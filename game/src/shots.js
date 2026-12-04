// The screenshot scenes behind ?shot=start|play|combo|end. Each one plays the real rules
// forward from a fresh world, steered by an autopilot that forges the best word the tray
// can spell, so every frame is what a short game really looks like and the same seed
// always gives the same frame. The start scene shows the word FORGE already built;
// the combo scene forges four words in a row to reach full heat; the end scene plays
// carelessly — mostly duds — until the clock runs out.
import { STEP } from './config.js';
import { isWord } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Forge the best word the tray can spell right now; false when none exists. */
function forgeBest(world) {
  const found = world.findBestWord();
  if (found === null) return false;
  for (const ch of found.word) world.typeLetter(ch);
  world.submit();
  return true;
}

/** Type three tray letters that do not spell a word, then submit: a real dud. */
function forgeDud(world) {
  const letters = world.state.tray.filter((tile) => !tile.used).map((tile) => tile.letter);
  for (let a = 0; a < letters.length; a += 1) {
    for (let b = 0; b < letters.length; b += 1) {
      for (let c = 0; c < letters.length; c += 1) {
        if (a === b || b === c || a === c) continue;
        const word = letters[a] + letters[b] + letters[c];
        if (!isWord(word)) {
          world.typeLetter(letters[a]);
          world.typeLetter(letters[b]);
          world.typeLetter(letters[c]);
          world.submit();
          return true;
        }
      }
    }
  }
  return false;
}

function advance(world, seconds, act) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.status !== 'playing') break;
    if (act) act(i);
    world.tick(STEP);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Any other name is the start scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    // A tray that spells FORGE, with FORGE already built: the title screen's example.
    const letters = ['F', 'O', 'R', 'G', 'E', 'A', 'T', 'S', 'N'];
    world.state.tray.forEach((tile, i) => {
      tile.letter = letters[i];
      tile.gold = false;
      tile.used = false;
    });
    for (const ch of 'FORGE') world.typeLetter(ch);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    let forged = 0;
    advance(world, 22, (i) => {
      if (i % 120 === 0 && forged < 2 && forgeBest(world)) forged += 1;
    });
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'combo') {
    let forged = 0;
    advance(world, 38, (i) => {
      if (i % 100 === 0 && forged < 4 && forgeBest(world)) forged += 1;
    });
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: play carelessly — a dud most of the time — until the clock runs out.
  let tries = 0;
  advance(world, 400, (i) => {
    if (i % 90 !== 0) return;
    tries += 1;
    if (tries % 4 === 0) forgeBest(world);
    else if (!forgeDud(world)) forgeBest(world);
  });
  return { screen: world.state.status === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
