# Letterforge — a word-smithing game

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zsyZSY20031224/letterforge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zsyZSY20031224/letterforge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Built for the [make.fun bounty “Build a Word Game People Want to Play”](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

Forge words from a tray of nine letters before the clock runs out. Built for the
make.fun bounty “Build a Word Game People Want to Play”.

## How to play

- Click or type letters from the tray to build a word of 3–8 letters.
- Press ENTER (or the FORGE button) to forge it. Real words score letter points
  multiplied by the forge heat.
- Chain valid words to raise the heat ×1 → ×2 → ×3. A dud cools the forge and
  costs 3 seconds.
- Gold letters (J, Q, X, Z) score double.
- Reach the order quota to finish the order and earn +20 seconds; the next order
  asks for 60 more points.
- When the clock hits zero, the game ends. Press SPACE to play again.

## Play it locally

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no server code, no network requests: `game/` is plain static files
and `game/index.html` is the entry point.

## Screenshots

The game stages its own screenshot scenes with `?shot=start|play|combo|end&seed=1`;
each one plays the real rules forward from a fresh world, so every frame is what
a short game really looks like.

## Files

- `game/index.html` — entry point; `game/src/` holds the game, split by duty:
  `config.js` (tuning), `words.js` (dictionary and scoring), `random.js` (seeded
  RNG), `world.js` (rules and state), `input.js` (keyboard and pointer),
  `render.js` (all drawing), `shots.js` (screenshot scenes), `main.js` (loop).
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the make.fun dossier library, copied unchanged
  from the bounty starter kit.
- `screenshots/` — 3–4 PNG/JPEG shots; the first by name is the cover.
- `shots.json` — the four staged scenes and their URLs.

## License

MIT — see `LICENSE`.
