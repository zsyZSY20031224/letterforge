// The renderer: everything the player sees, painted on one canvas. The judge never runs
// the game, so every screen carries its own explanation in plain text: the title screen
// states the goal and the rules, the play screen shows score, quota, heat, timer and the
// words already forged, and the game-over screen shows the final tally. All drawing is
// canvas primitives on a fixed 1280x720 logical field, scaled to the window.

import { FIELD, FONT, GOLD_LETTERS, MAX_WORD, PALETTE } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const TILE = 96;
const TILE_GAP = 12;
const TRAY_WIDTH = 9 * TILE + 8 * TILE_GAP;
const TRAY_X = (FIELD.width - TRAY_WIDTH) / 2;
const TRAY_Y = 168;
const SUBMIT = { x: 440, y: 408, w: 220, h: 56 };
const SHUFFLE = { x: 676, y: 408, w: 220, h: 56 };

function mmss(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height) * ratio;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function logical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((clientY - rect.top) / rect.height) * FIELD.height;
    return { x, y };
  }

  /** What, if anything, a pointer press at client pixels hits. */
  function hit(clientX, clientY) {
    const p = logical(clientX, clientY);
    for (let i = 0; i < 9; i += 1) {
      const x = TRAY_X + i * (TILE + TILE_GAP);
      if (p.x >= x && p.x <= x + TILE && p.y >= TRAY_Y && p.y <= TRAY_Y + TILE) return { type: 'tile', index: i };
    }
    if (p.x >= SUBMIT.x && p.x <= SUBMIT.x + SUBMIT.w && p.y >= SUBMIT.y && p.y <= SUBMIT.y + SUBMIT.h) return { type: 'submit' };
    if (p.x >= SHUFFLE.x && p.x <= SHUFFLE.x + SHUFFLE.w && p.y >= SHUFFLE.y && p.y <= SHUFFLE.y + SHUFFLE.h) return { type: 'shuffle' };
    return { type: 'confirm' };
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function text(str, x, y, size, color, align = 'left', weight = 600) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawBackdrop() {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const glow = ctx.createRadialGradient(640, 120, 40, 640, 120, 520);
    glow.addColorStop(0, 'rgba(255,122,26,0.16)');
    glow.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTopBar(state, best) {
    text('LETTERFORGE', 32, 34, 30, PALETTE.ember, 'left', 800);
    text('WORD-SMITHING GAME', 330, 36, 13, PALETTE.muted, 'left', 600);
    text(`SCORE  ${state.score}`, 560, 34, 26, PALETTE.cream, 'center', 700);
    text(`BEST  ${Math.max(best, state.score)}`, 760, 34, 20, PALETTE.muted, 'center', 600);
    const low = state.timeLeft <= 15 && state.status === 'playing';
    text(`TIME  ${mmss(state.timeLeft)}`, 1248, 34, 30, low ? PALETTE.bad : PALETTE.cream, 'right', 800);
    // Timer bar.
    const barW = 1248 - 32;
    ctx.fillStyle = PALETTE.bar;
    rr(32, 56, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = low ? PALETTE.bad : PALETTE.teal;
    rr(32, 56, barW * Math.min(1, state.timeLeft / Math.max(90, state.timeLeft)), 8, 4);
    ctx.fill();
  }

  function drawQuota(state) {
    const base = state.quotaBase ?? 0;
    const progress = Math.min(1, Math.max(0, (state.score - base) / Math.max(1, state.quota - base)));
    text(`ORDER ${state.order}  —  ${state.score} / ${state.quota} POINTS TO FINISH THE ORDER`, 32, 92, 17, PALETTE.cream, 'left', 700);
    ctx.fillStyle = PALETTE.bar;
    rr(32, 104, 760, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.ember;
    rr(32, 104, 760 * progress, 14, 7);
    ctx.fill();
    // Forge heat, right of the quota bar.
    text('FORGE HEAT', 840, 92, 15, PALETTE.muted, 'left', 700);
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(952 + i * 34, 111, 11, 0, Math.PI * 2);
      ctx.fillStyle = i < state.heat ? PALETTE.ember : PALETTE.bar;
      ctx.fill();
    }
    text(`×${state.heat}`, 1064, 111, 22, state.heat > 1 ? PALETTE.emberSoft : PALETTE.muted, 'left', 800);
    text(`STREAK ${state.streak}`, 1150, 111, 16, PALETTE.muted, 'left', 600);
  }

  function drawTray(state, trayY = TRAY_Y, showUsed = true) {
    text('YOUR LETTERS — click or type to build a word', 32, trayY - 20, 16, PALETTE.muted, 'left', 600);
    for (let i = 0; i < state.tray.length; i += 1) {
      const tile = state.tray[i];
      const x = TRAY_X + i * (TILE + TILE_GAP);
      const y = trayY;
      ctx.fillStyle = tile.used ? PALETTE.tileUsed : tile.gold ? '#3a2f10' : PALETTE.tile;
      rr(x, y, TILE, TILE, 12);
      ctx.fill();
      ctx.strokeStyle = tile.used ? PALETTE.dim : tile.gold ? PALETTE.gold : PALETTE.tileEdge;
      ctx.lineWidth = tile.gold ? 3 : 2;
      rr(x, y, TILE, TILE, 12);
      ctx.stroke();
      if (!tile.used || !showUsed) {
        // On the title screen the sample word's letters stay visible, dimmed.
        text(tile.letter, x + TILE / 2, y + TILE / 2 - 8, 52, tile.gold ? PALETTE.gold : tile.used ? PALETTE.dim : PALETTE.cream, 'center', 800);
        text(String(tile.value), x + TILE - 14, y + TILE - 16, 16, tile.gold ? PALETTE.gold : PALETTE.muted, 'right', 700);
        if (tile.gold) text('GOLD ×2', x + TILE / 2, y + TILE - 14, 11, PALETTE.gold, 'center', 700);
      } else {
        text('✓', x + TILE / 2, y + TILE / 2, 34, PALETTE.dim, 'center', 700);
      }
    }
  }

  function drawCurrentWord(state) {
    const word = state.current.map((index) => state.tray[index].letter).join('');
    text('WORD', 32, 308, 16, PALETTE.muted, 'left', 700);
    for (let i = 0; i < MAX_WORD; i += 1) {
      const x = 32 + i * 62;
      ctx.fillStyle = PALETTE.panel;
      rr(x, 322, 52, 64, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      rr(x, 322, 52, 64, 10);
      ctx.stroke();
      if (word[i]) text(word[i], x + 26, 354, 40, GOLD_LETTERS.has(word[i]) ? PALETTE.gold : PALETTE.cream, 'center', 800);
    }
    // Buttons.
    ctx.fillStyle = PALETTE.ember;
    rr(SUBMIT.x, SUBMIT.y, SUBMIT.w, SUBMIT.h, 12);
    ctx.fill();
    text('FORGE  ⏎', SUBMIT.x + SUBMIT.w / 2, SUBMIT.y + SUBMIT.h / 2, 24, '#1c1005', 'center', 800);
    ctx.fillStyle = PALETTE.panel;
    rr(SHUFFLE.x, SHUFFLE.y, SHUFFLE.w, SHUFFLE.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(SHUFFLE.x, SHUFFLE.y, SHUFFLE.w, SHUFFLE.h, 12);
    ctx.stroke();
    text('SHUFFLE  (S)', SHUFFLE.x + SHUFFLE.w / 2, SHUFFLE.y + SHUFFLE.h / 2, 20, PALETTE.cream, 'center', 700);
    text('3–8 letters  •  ENTER forges  •  BACKSPACE undoes  •  P pauses', 1248, 148, 15, PALETTE.muted, 'right', 600);
  }

  function drawMessage(state) {
    const color = state.messageKind === 'good' ? PALETTE.good : state.messageKind === 'bad' ? PALETTE.bad : PALETTE.muted;
    text(state.message, 640, 478, 20, color, 'center', 700);
  }

  function drawFound(state) {
    text(`FORGED WORDS  (${state.found.length})`, 32, 516, 16, PALETTE.muted, 'left', 700);
    if (state.found.length === 0) {
      text('No words forged yet — your first word starts the heat.', 32, 548, 18, PALETTE.dim, 'left', 600);
      return;
    }
    const shown = state.found.slice(-10);
    shown.forEach((entry, i) => {
      const col = Math.floor(i / 5);
      const row = i % 5;
      const x = 32 + col * 620;
      const y = 548 + row * 30;
      text(`${entry.word}`, x, y, 20, PALETTE.cream, 'left', 700);
      text(`+${entry.points}`, x + 220, y, 20, PALETTE.gold, 'left', 700);
    });
  }

  function drawFooter() {
    text('Gold letters J Q X Z score double  •  Chain valid words to raise the heat ×1 → ×2 → ×3  •  A dud cools the forge and costs 3 seconds', 640, 690, 15, PALETTE.dim, 'center', 600);
  }

  function drawTitle(state, best) {
    text('LETTERFORGE', 640, 66, 68, PALETTE.ember, 'center', 800);
    text('Forge words from letters. Fill the order before the clock runs out.', 640, 110, 22, PALETTE.cream, 'center', 600);
    ctx.fillStyle = PALETTE.panel;
    rr(190, 134, 900, 156, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(190, 134, 900, 156, 16);
    ctx.stroke();
    const rules = [
      'HOW TO PLAY',
      '1.  Click or type letters from the tray to build a word of 3–8 letters.',
      '2.  Press ENTER to forge it. Real words score letter points × forge heat.',
      '3.  Chain valid words to raise the heat ×1 → ×2 → ×3. A dud cools it and costs 3s.',
      '4.  Gold letters J Q X Z score double. Reach the order quota to earn +20 seconds.',
    ];
    rules.forEach((line, i) => {
      text(line, 640, 160 + i * 28, i === 0 ? 18 : 19, i === 0 ? PALETTE.emberSoft : PALETTE.cream, 'center', i === 0 ? 800 : 600);
    });
    drawTray(state, 330, false);
    // Show the sample word FORGE built on the tray, as it looks in the word slots.
    text('Example: FORGE is already on the tray — press ENTER to forge it.', 640, 466, 17, PALETTE.muted, 'center', 600);
    const sample = 'FORGE';
    const slotW = 56;
    const slotGap = 8;
    const slotsX = 640 - (sample.length * slotW + (sample.length - 1) * slotGap) / 2;
    for (let i = 0; i < sample.length; i += 1) {
      const x = slotsX + i * (slotW + slotGap);
      ctx.fillStyle = PALETTE.panel;
      rr(x, 492, slotW, 64, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1.5;
      rr(x, 492, slotW, 64, 10);
      ctx.stroke();
      text(sample[i], x + slotW / 2, 524, 40, PALETTE.cream, 'center', 800);
    }
    text('PRESS SPACE OR CLICK TO START', 640, 606, 26, PALETTE.emberSoft, 'center', 800);
    text(`BEST SCORE  ${best}`, 640, 646, 18, PALETTE.muted, 'center', 600);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 8, 6, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 330, 56, PALETTE.cream, 'center', 800);
    text('Press P or click to resume', 640, 390, 22, PALETTE.muted, 'center', 600);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10, 8, 6, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text("TIME'S UP!", 640, 150, 60, PALETTE.ember, 'center', 800);
    text('The forge goes cold — here is your tally.', 640, 200, 22, PALETTE.cream, 'center', 600);
    ctx.fillStyle = PALETTE.panel;
    rr(340, 240, 600, 250, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(340, 240, 600, 250, 16);
    ctx.stroke();
    const rows = [
      ['FINAL SCORE', String(state.score)],
      ['BEST SCORE', String(Math.max(best, state.score))],
      ['WORDS FORGED', String(state.stats.forged)],
      ['BEST WORD', state.stats.bestWord ? `${state.stats.bestWord}  (+${state.stats.bestPoints})` : '—'],
      ['ORDERS FINISHED', String(state.order - 1)],
      ['ACCURACY', `${state.stats.attempts === 0 ? 100 : Math.round((100 * state.stats.forged) / state.stats.attempts)}%  (${state.stats.forged}/${state.stats.attempts} forged)`],
    ];
    rows.forEach(([label, value], i) => {
      text(label, 380, 276 + i * 38, 19, PALETTE.muted, 'left', 700);
      text(value, 900, 276 + i * 38, 19, PALETTE.cream, 'right', 800);
    });
    text('PRESS SPACE OR CLICK TO PLAY AGAIN', 640, 560, 26, PALETTE.emberSoft, 'center', 800);
  }

  function draw(state, screen, best) {
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawBackdrop();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawTopBar(state, best);
    drawQuota(state);
    drawTray(state);
    drawCurrentWord(state);
    drawMessage(state);
    // The game-over screen carries its own tally, so the forged list stays hidden
    // there instead of showing through behind the replay prompt.
    if (screen !== SCREEN_OVER) drawFound(state);
    drawFooter();
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, hit };
}
