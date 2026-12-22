// kart-sprites.js — every drawn thing that is not road: steamer-basket
// karts with helmeted drivers and scarves, floating item crates, lantern
// poles, night-market stalls, pines, banners and the finish arch.
// All vector shapes on canvas — no image files, no network.

const LANTERN_COLORS = ['#ff5340', '#ffb03a', '#ff6fae'];
const STALL_COLORS = ['#ff6fae', '#37b6ff', '#39d98a', '#ffcf3f'];

export function drawKart(ctx, x, y, w, style, opts = {}) {
  const h = w * 0.78;
  const tilt = (opts.tilt || 0) * 0.10;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Ground shadow.
  ctx.fillStyle = 'rgba(8,10,34,0.42)';
  ellipse(ctx, 0, 0, w * 0.56, h * 0.13);
  // Rear wheels with cream hubs.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#171a2e';
    roundRect(ctx, side * w * 0.40 - w * 0.11, -h * 0.30, w * 0.22, h * 0.32, w * 0.07);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, side * w * 0.40, -h * 0.14, w * 0.055, h * 0.075);
  }
  // Boost flames licking from the exhausts.
  if (opts.boosting) {
    for (const side of [-1, 1]) {
      const flicker = 0.75 + 0.35 * Math.sin((opts.time || 0) * 42 + side * 2);
      const grad = ctx.createLinearGradient(0, -h * 0.12, 0, h * 0.20 * flicker);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.45, '#ff9a3d'); grad.addColorStop(1, 'rgba(255,60,40,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(side * w * 0.20 - w * 0.07, -h * 0.10);
      ctx.lineTo(side * w * 0.20 + w * 0.07, -h * 0.10);
      ctx.lineTo(side * w * 0.20, h * 0.20 * flicker);
      ctx.closePath(); ctx.fill();
    }
  }
  // Kart body: rounded nose-to-tail shell in the racer's color.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.62, 0, 0);
  bodyGrad.addColorStop(0, lighten(style.color, 42));
  bodyGrad.addColorStop(1, style.color);
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -w * 0.46, -h * 0.52, w * 0.92, h * 0.52, w * 0.20);
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  roundRect(ctx, -w * 0.40, -h * 0.52, w * 0.80, h * 0.13, w * 0.07);
  // Rear spoiler on two struts.
  ctx.fillStyle = '#23264a';
  ctx.fillRect(-w * 0.34, -h * 0.72, w * 0.06, h * 0.24);
  ctx.fillRect(w * 0.28, -h * 0.72, w * 0.06, h * 0.24);
  ctx.fillStyle = shade(style.color, -34);
  roundRect(ctx, -w * 0.50, -h * 0.82, w * 1.00, h * 0.13, w * 0.06);
  // The steamer basket the driver sits in: bamboo slats and a lid rim.
  ctx.fillStyle = '#d9a35f';
  roundRect(ctx, -w * 0.30, -h * 0.66, w * 0.60, h * 0.30, w * 0.10);
  ctx.strokeStyle = 'rgba(122,72,20,0.55)';
  ctx.lineWidth = Math.max(1, w * 0.018);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * w * 0.115, -h * 0.65);
    ctx.lineTo(i * w * 0.13, -h * 0.37);
    ctx.stroke();
  }
  ctx.fillStyle = '#efc078';
  ellipse(ctx, 0, -h * 0.66, w * 0.31, h * 0.075);
  // Driver: helmet dome, visor band, scarf streaming in the slipstream.
  const scarfWave = Math.sin((opts.time || 0) * 9 + (opts.phase || 0)) * w * 0.05;
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.moveTo(-w * 0.10, -h * 0.86);
  ctx.quadraticCurveTo(-w * 0.34, -h * 0.80 + scarfWave, -w * 0.46, -h * 0.62 + scarfWave);
  ctx.quadraticCurveTo(-w * 0.26, -h * 0.66, -w * 0.06, -h * 0.74);
  ctx.closePath(); ctx.fill();
  const helmGrad = ctx.createRadialGradient(-w * 0.08, -h * 1.02, w * 0.04, 0, -h * 0.92, w * 0.30);
  helmGrad.addColorStop(0, '#ffffff'); helmGrad.addColorStop(0.35, style.helmet); helmGrad.addColorStop(1, shade(style.helmet, -46));
  ctx.fillStyle = helmGrad;
  ellipse(ctx, 0, -h * 0.92, w * 0.215, h * 0.235);
  ctx.fillStyle = style.color;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.99, w * 0.215, h * 0.15, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Little bun knot on top — every racer wears one.
  ctx.fillStyle = '#fff7e6';
  ellipse(ctx, 0, -h * 1.16, w * 0.085, h * 0.075);
  ctx.strokeStyle = 'rgba(190,140,80,0.8)';
  ctx.lineWidth = Math.max(1, w * 0.014);
  ctx.beginPath(); ctx.arc(0, -h * 1.16, w * 0.05, 0.4, 2.6); ctx.stroke();
  // Arms to the wheel.
  ctx.strokeStyle = style.color;
  ctx.lineWidth = Math.max(2, w * 0.052);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.17, -h * 0.74);
    ctx.lineTo(side * w * 0.26, -h * 0.58);
    ctx.stroke();
  }
  if (opts.shielded) {
    ctx.strokeStyle = 'rgba(255,217,160,0.9)';
    ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.fillStyle = 'rgba(255,217,160,0.16)';
    ellipse(ctx, 0, -h * 0.55, w * 0.62, h * 0.68);
    ctx.stroke();
  }
  if (opts.flash) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ellipse(ctx, 0, -h * 0.55, w * 0.55, h * 0.62);
  }
  ctx.restore();
}

export function drawItemBox(ctx, x, y, w, time, spin) {
  const bob = Math.sin(time * 3.2 + spin) * w * 0.10;
  const squash = 0.82 + 0.18 * Math.abs(Math.sin(time * 2.4 + spin));
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(squash, 1);
  ctx.fillStyle = 'rgba(8,10,34,0.35)';
  ellipse(ctx, 0, w * 0.62 - bob, w * 0.42, w * 0.10);
  const grad = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
  grad.addColorStop(0, '#ffe29a'); grad.addColorStop(0.5, '#ffb03a'); grad.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = grad;
  roundRect(ctx, -w / 2, -w / 2, w, w, w * 0.16);
  ctx.strokeStyle = '#fff7e6';
  ctx.lineWidth = Math.max(2, w * 0.07);
  roundRectStroke(ctx, -w / 2, -w / 2, w, w, w * 0.16);
  ctx.fillStyle = '#7a2d12';
  ctx.font = '900 ' + w * 0.72 + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, w * 0.04);
  ctx.restore();
  // Sparkles so the row reads at thumbnail size.
  ctx.fillStyle = 'rgba(255,240,190,0.95)';
  for (let i = 0; i < 3; i++) {
    const a = time * 2.6 + spin + i * 2.1;
    const sx = x + Math.cos(a) * w * 0.72;
    const sy = y + bob + Math.sin(a) * w * 0.55;
    star4(ctx, sx, sy, w * 0.11);
  }
}

export function drawTracksideSprite(ctx, kind, x, y, w, hue, time) {
  if (kind === 'lantern') drawLanternPole(ctx, x, y, w, LANTERN_COLORS[hue % 3], time);
  else if (kind === 'stall') drawFoodStall(ctx, x, y, w, STALL_COLORS[hue % 4]);
  else if (kind === 'pine') drawPine(ctx, x, y, w);
  else if (kind === 'banner') drawBanner(ctx, x, y, w, LANTERN_COLORS[hue % 3]);
  else if (kind === 'steamerStack') drawSteamerStack(ctx, x, y, w);
  else if (kind === 'arch') drawFinishArch(ctx, x, y, w);
}

function drawLanternPole(ctx, x, y, w, color, time) {
  const h = w * 2.5;
  ctx.strokeStyle = '#2c2140';
  ctx.lineWidth = Math.max(1.5, w * 0.09);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w * 0.55, y - h * 0.97); ctx.stroke();
  const sway = Math.sin(time * 1.8 + x * 0.01) * w * 0.05;
  const lx = x + w * 0.55 + sway;
  const ly = y - h * 0.82;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, w * 0.85);
  glow.addColorStop(0, hexA(color, 0.55)); glow.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = glow;
  ellipse(ctx, lx, ly, w * 0.85, w * 0.85);
  ctx.fillStyle = color;
  ellipse(ctx, lx, ly, w * 0.30, w * 0.38);
  ctx.strokeStyle = 'rgba(90,30,10,0.6)';
  ctx.lineWidth = Math.max(1, w * 0.03);
  for (const t of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly, Math.max(1, w * 0.30 * Math.cos(t)), w * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffcf3f';
  ctx.fillRect(lx - w * 0.10, ly - w * 0.44, w * 0.20, w * 0.09);
  ctx.fillRect(lx - w * 0.03, ly + w * 0.38, w * 0.06, w * 0.22);
}

function drawFoodStall(ctx, x, y, w, color) {
  const h = w * 1.15;
  ctx.fillStyle = 'rgba(8,10,34,0.35)';
  ellipse(ctx, x, y, w * 0.62, w * 0.10);
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(x - w * 0.5, y - h * 0.55, w, h * 0.55);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x - w * 0.5, y - h * 0.55, w, h * 0.12);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff7e6' : color;
    ctx.beginPath();
    const x0 = x - w * 0.62 + i * w * 0.207;
    ctx.moveTo(x0, y - h * 0.62);
    ctx.lineTo(x0 + w * 0.207, y - h * 0.62);
    ctx.lineTo(x0 + w * 0.16, y - h);
    ctx.lineTo(x0 + w * 0.045, y - h);
    ctx.closePath(); ctx.fill();
  }
  // Steamers and warm window light.
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(x - w * 0.36, y - h * 0.48, w * 0.72, h * 0.26);
  ctx.fillStyle = '#d9a35f';
  for (let i = 0; i < 3; i++) ellipse(ctx, x - w * 0.2 + i * w * 0.2, y - h * 0.30, w * 0.085, h * 0.055);
}

function drawPine(ctx, x, y, w) {
  const h = w * 2.1;
  ctx.fillStyle = '#4a2f1d';
  ctx.fillRect(x - w * 0.06, y - h * 0.22, w * 0.12, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const ty = y - h * (0.18 + i * 0.27);
    const tw = w * (0.85 - i * 0.2);
    ctx.fillStyle = ['#14532d', '#17603a', '#1d7247'][i];
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x + tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
}

function drawBanner(ctx, x, y, w, color) {
  const h = w * 2.3;
  ctx.strokeStyle = '#2c2140';
  ctx.lineWidth = Math.max(1.5, w * 0.08);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w * 0.95, y - h * 0.90);
  ctx.lineTo(x, y - h * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ellipse(ctx, x + w * 0.30, y - h * 0.895, w * 0.13, w * 0.13);
}

function drawSteamerStack(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(8,10,34,0.35)';
  ellipse(ctx, x, y, w * 0.55, w * 0.09);
  for (let i = 0; i < 4; i++) {
    const sy = y - i * w * 0.30;
    ctx.fillStyle = i % 2 ? '#c98f45' : '#d9a35f';
    roundRect(ctx, x - w * 0.48, sy - w * 0.30, w * 0.96, w * 0.30, w * 0.08);
    ctx.fillStyle = '#efc078';
    ellipse(ctx, x, sy - w * 0.30, w * 0.48, w * 0.09);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, x, y - w * 1.38, w * 0.20, w * 0.16);
  ellipse(ctx, x + w * 0.16, y - w * 1.52, w * 0.14, w * 0.12);
}

function drawFinishArch(ctx, x, y, w) {
  // w is the road width on screen; the arch spans it with room to spare.
  const span = w * 1.24;
  const h = w * 0.46;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ff4757';
    roundRect(ctx, x + side * span / 2 - w * 0.045, y - h, w * 0.09, h, w * 0.03);
    ctx.fillStyle = '#fff7e6';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + side * span / 2 - w * 0.045, y - h + i * h * 0.25, w * 0.09, h * 0.11);
  }
  const grad = ctx.createLinearGradient(x - span / 2, 0, x + span / 2, 0);
  grad.addColorStop(0, '#ff4757'); grad.addColorStop(0.5, '#ff8a3d'); grad.addColorStop(1, '#ff4757');
  ctx.fillStyle = grad;
  roundRect(ctx, x - span / 2 - w * 0.05, y - h - w * 0.17, span + w * 0.10, w * 0.19, w * 0.07);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '900 ' + Math.max(9, w * 0.115) + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (w > 90) ctx.fillText('STEAM BUN GP · FINISH', x, y - h - w * 0.072);
  // Checkered pennants under the beam.
  const flags = 14;
  for (let i = 0; i < flags; i++) {
    ctx.fillStyle = i % 2 ? '#171a2e' : '#fff7e6';
    const fx = x - span / 2 + (i / flags) * span;
    ctx.beginPath();
    ctx.moveTo(fx, y - h + w * 0.02);
    ctx.lineTo(fx + span / flags, y - h + w * 0.02);
    ctx.lineTo(fx + span / flags / 2, y - h + w * 0.11);
    ctx.closePath(); ctx.fill();
  }
}

export function drawItemIcon(ctx, item, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'chili') {
    ctx.rotate(-0.5 + Math.sin(time * 6) * 0.08);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.moveTo(-size * 0.1, -size * 0.34);
    ctx.quadraticCurveTo(size * 0.42, -size * 0.1, size * 0.30, size * 0.30);
    ctx.quadraticCurveTo(size * 0.18, size * 0.48, -size * 0.05, size * 0.42);
    ctx.quadraticCurveTo(-size * 0.30, size * 0.1, -size * 0.1, -size * 0.34);
    ctx.fill();
    ctx.fillStyle = '#39d98a';
    ellipse(ctx, -size * 0.08, -size * 0.38, size * 0.16, size * 0.09);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ellipse(ctx, size * 0.08, size * 0.02, size * 0.07, size * 0.18);
  } else if (item === 'shield') {
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.moveTo(-size * 0.42, size * 0.28);
    ctx.quadraticCurveTo(-size * 0.42, -size * 0.30, 0, -size * 0.34);
    ctx.quadraticCurveTo(size * 0.42, -size * 0.30, size * 0.42, size * 0.28);
    ctx.quadraticCurveTo(0, size * 0.44, -size * 0.42, size * 0.28);
    ctx.fill();
    ctx.strokeStyle = '#c98f45';
    ctx.lineWidth = size * 0.05;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * size * 0.15, -size * 0.30);
      ctx.quadraticCurveTo(i * size * 0.17, 0, i * size * 0.15, size * 0.30);
      ctx.stroke();
    }
  } else if (item === 'firework') {
    ctx.fillStyle = '#ffb03a';
    ellipse(ctx, 0, size * 0.08, size * 0.30, size * 0.36);
    ctx.strokeStyle = '#ff5340';
    ctx.lineWidth = size * 0.045;
    for (const t of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.ellipse(0, size * 0.08, Math.max(2, size * 0.30 * Math.cos(t)), size * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = size * 0.05;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.40, size * 0.08 + Math.sin(a) * size * 0.40);
      ctx.lineTo(Math.cos(a) * size * 0.52, size * 0.08 + Math.sin(a) * size * 0.52);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// --- small canvas helpers -------------------------------------------------
export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fill();
}
function roundRectStroke(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.stroke();
}
function star4(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}
function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
}
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amount));
  return 'rgb(' + c((n >> 16) & 255) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')';
}
function lighten(hex, amount) { return shade(hex, amount); }
