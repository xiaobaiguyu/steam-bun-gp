// hud-overlay.js — everything the driver reads at a glance: huge position
// and lap counters, speed, race clock, the held-item slot, a progress
// ribbon with every kart on it, banners, toasts, title and results.

import { VIEW_H, VIEW_W } from './road-renderer.js';
import { drawItemIcon, ellipse, roundRect } from './kart-sprites.js';
import { ITEM_DEFS } from './item-boxes.js';
import { formatRaceTime, ordinal, playerLap, racePosition, standings } from './race-state.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

export function drawHud(ctx, state) {
  drawTitlePlate(ctx);
  drawPositionAndLap(ctx, state);
  drawSpeedAndClock(ctx, state);
  drawItemSlot(ctx, state);
  drawProgressRibbon(ctx, state);
  if (state.time < state.bannerUntil && state.banner) drawCenterBanner(ctx, state.banner, state);
  if (state.time < state.toastUntil && state.toast) drawToast(ctx, state.toast);
  if (state.phase === 'countdown') drawCountdown(ctx, state);
  if (state.phase === 'title') drawTitleScreen(ctx, state);
  if (state.phase === 'finished' && state.time - (state.player.finishedAt || 0) > 2.8) drawResultsPanel(ctx, state);
  drawConfetti(ctx, state);
}

function drawTitlePlate(ctx) {
  panel(ctx, VIEW_W / 2 - 252, 20, 504, 52, 0.55);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 31px ' + FONT;
  ctx.fillText('STEAM BUN GP', VIEW_W / 2 - 92, 47);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '700 21px ' + FONT;
  ctx.fillText('· LANTERN NIGHT', VIEW_W / 2 + 128, 47);
}

function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = 'rgba(12,14,42,' + alpha + ')';
  roundRect(ctx, x, y, w, h, 18);
  ctx.strokeStyle = 'rgba(255,247,230,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke();
}

function drawPositionAndLap(ctx, state) {
  panel(ctx, 24, 22, 308, 118);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 25px ' + FONT;
  ctx.fillText('POS', 44, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 74px ' + FONT;
  ctx.fillText(racePosition(state) + '', 118, 92);
  ctx.font = '900 34px ' + FONT;
  ctx.fillStyle = '#cfd6ff';
  ctx.fillText('/ 8', 178, 92);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 25px ' + FONT;
  ctx.fillText('LAP', 44, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 40px ' + FONT;
  ctx.fillText(playerLap(state) + ' / ' + state.totalLaps, 118, 130);
}

function drawSpeedAndClock(ctx, state) {
  panel(ctx, VIEW_W - 292, 22, 268, 118);
  const kmh = Math.round(state.player.speed / 12000 * 168);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px ' + FONT;
  ctx.fillText(kmh + '', VIEW_W - 118, 88);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 24px ' + FONT;
  ctx.fillText('km/h', VIEW_W - 44, 88);
  ctx.fillStyle = '#cfd6ff';
  ctx.font = '700 27px ' + FONT;
  ctx.fillText(formatRaceTime(Math.max(0, state.time - 3.6)), VIEW_W - 44, 128);
}

function drawItemSlot(ctx, state) {
  const x = VIEW_W - 168;
  const y = 162;
  const size = 124;
  const flash = state.time < state.player.itemFlash;
  panel(ctx, x, y, size, size + 34, flash ? 0.9 : 0.66);
  if (flash) {
    ctx.strokeStyle = '#ffcf3f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(x, y, size, size + 34, 18); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 19px ' + FONT;
  ctx.fillText('ITEM · E', x + size / 2, y + 28);
  if (state.player.item) {
    drawItemIcon(ctx, state.player.item, x + size / 2, y + 82, 92, state.time);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 17px ' + FONT;
    ctx.fillText(ITEM_DEFS[state.player.item].label.split(' ')[0], x + size / 2, y + size + 24);
  } else {
    ctx.fillStyle = 'rgba(255,247,230,0.4)';
    ctx.font = '900 54px ' + FONT;
    ctx.fillText('?', x + size / 2, y + 102);
    ctx.font = '700 16px ' + FONT;
    ctx.fillText('grab a crate', x + size / 2, y + size + 24);
  }
  if (state.time < state.player.shieldUntil) {
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '900 19px ' + FONT;
    ctx.fillText('SHIELD ' + Math.ceil(state.player.shieldUntil - state.time) + 's', x + size / 2, y + size + 60);
  }
}

function drawProgressRibbon(ctx, state) {
  // Vertical ribbon on the left: every kart as a dot, finish at the top.
  const x = 52;
  const top = 196;
  const bottom = 612;
  panel(ctx, 24, 178, 58, 458, 0.5);
  ctx.strokeStyle = 'rgba(255,247,230,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  // Checkered cap = the finish.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#171a2e' : '#fff7e6';
    ctx.fillRect(x - 16 + i * 8, top - 14, 8, 8);
    ctx.fillStyle = i % 2 ? '#fff7e6' : '#171a2e';
    ctx.fillRect(x - 16 + i * 8, top - 6, 8, 8);
  }
  const raceTotal = state.trackLength * state.totalLaps;
  const place = (total) => bottom - Math.max(0, Math.min(1, total / raceTotal)) * (bottom - top);
  for (const rival of state.rivals) {
    ctx.fillStyle = rival.color;
    ellipse(ctx, x, place(rival.total), 8, 8);
    ctx.strokeStyle = 'rgba(10,12,38,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, place(rival.total), 8, 0, Math.PI * 2); ctx.stroke();
  }
  const py = place(state.player.total);
  ctx.fillStyle = '#ff4757';
  ellipse(ctx, x, py, 12, 12);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(x, py, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, x, py, 4.5, 4.5);
}

function drawCenterBanner(ctx, text, state) {
  const scale = 1 + 0.06 * Math.sin(state.time * 10);
  ctx.save();
  ctx.translate(VIEW_W / 2, 252);
  ctx.scale(scale, scale);
  ctx.font = '900 76px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(12,14,42,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffcf3f';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawToast(ctx, text) {
  ctx.font = '900 31px ' + FONT;
  const w = ctx.measureText(text).width + 52;
  panel(ctx, VIEW_W / 2 - w / 2, 246, w, 56, 0.78);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, 275);
}

function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown - 0.6);
  const label = state.countdown <= 0.6 ? 'GO!' : String(Math.max(1, n));
  ctx.font = '900 190px ' + FONT;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 24;
  ctx.strokeStyle = 'rgba(12,14,42,0.88)';
  ctx.strokeText(label, VIEW_W / 2, 272);
  ctx.fillStyle = label === 'GO!' ? '#39d98a' : '#ffcf3f';
  ctx.fillText(label, VIEW_W / 2, 272);
  ctx.font = '900 34px ' + FONT;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(12,14,42,0.85)';
  const sub = 'ON THE GRID — 8 KARTS · 3 LAPS';
  ctx.strokeText(sub, VIEW_W / 2, 398);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sub, VIEW_W / 2, 398);
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,38,0.34)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = '900 104px ' + FONT;
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(12,14,42,0.9)';
  ctx.strokeText('STEAM BUN GP', VIEW_W / 2, 168);
  const grad = ctx.createLinearGradient(0, 90, 0, 180);
  grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.55, '#ffb03a'); grad.addColorStop(1, '#ff5340');
  ctx.fillStyle = grad;
  ctx.fillText('STEAM BUN GP', VIEW_W / 2, 168);
  ctx.font = '900 37px ' + FONT;
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(12,14,42,0.9)';
  ctx.strokeText('LANTERN NIGHT CIRCUIT · 3 LAPS · 8 KARTS', VIEW_W / 2, 222);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LANTERN NIGHT CIRCUIT · 3 LAPS · 8 KARTS', VIEW_W / 2, 222);
  panel(ctx, VIEW_W / 2 - 430, 470, 860, 168, 0.78);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '700 27px ' + FONT;
  ctx.fillText('W / ↑ drive · A D / ← → steer · SHIFT drift · E use item', VIEW_W / 2, 522);
  ctx.fillText('Mouse steers too — click to use your item. Grab the ? crates!', VIEW_W / 2, 562);
  const pulse = 0.72 + 0.28 * Math.sin(state.time * 4.5);
  ctx.fillStyle = 'rgba(255,207,63,' + pulse.toFixed(2) + ')';
  ctx.font = '900 36px ' + FONT;
  ctx.fillText('CLICK OR PRESS ENTER TO RACE', VIEW_W / 2, 614);
}

function drawResultsPanel(ctx, state) {
  panel(ctx, VIEW_W / 2 - 330, 128, 660, 452, 0.86);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf3f';
  ctx.font = '900 64px ' + FONT;
  ctx.fillText('FINISH — ' + ordinal(state.finalPosition).toUpperCase() + '!', VIEW_W / 2, 202);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 27px ' + FONT;
  const raceTime = Math.max(0, (state.player.finishedAt || state.time) - 3.6);
  ctx.fillText('Your time ' + formatRaceTime(raceTime)
    + (state.bestLapTime ? '   ·   Best lap ' + formatRaceTime(state.bestLapTime) : ''), VIEW_W / 2, 248);
  const order = standings(state);
  ctx.font = '900 28px ' + FONT;
  order.forEach((racer, i) => {
    const y = 298 + i * 34;
    ctx.fillStyle = racer.isPlayer ? '#ffcf3f' : 'rgba(255,247,230,0.88)';
    ctx.textAlign = 'left';
    ctx.fillText((i + 1) + '.', VIEW_W / 2 - 210, y);
    ctx.fillStyle = racer.color;
    ellipse(ctx, VIEW_W / 2 - 148, y - 9, 11, 11);
    ctx.fillStyle = racer.isPlayer ? '#ffcf3f' : 'rgba(255,247,230,0.88)';
    ctx.fillText(racer.isPlayer ? 'YOU' : racer.name, VIEW_W / 2 - 124, y);
    ctx.textAlign = 'right';
    ctx.fillText(i === 0 ? 'WINNER' : '', VIEW_W / 2 + 210, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '900 29px ' + FONT;
  ctx.fillText('Press R or click to race again', VIEW_W / 2, 556);
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.spin);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}
