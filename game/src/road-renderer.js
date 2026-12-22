// road-renderer.js — the chase camera: lantern-lit night sky, parallax
// hills and festival skyline, then the pseudo-3D road itself with rumble
// strips, lane dashes, the checkered finish line, item crates, rival
// karts and trackside sprites, far to near.

import {
  CAMERA_DEPTH, CAMERA_HEIGHT, DRAW_DISTANCE, PLAYER_Z, ROAD_WIDTH,
  SEGMENT_LENGTH, findSegment, increaseWithinLoop,
} from './track-circuit.js';
import { drawItemBox, drawKart, drawTracksideSprite, ellipse } from './kart-sprites.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const ROAD = ['#4a4468', '#453f63'];
const GRASS = ['#105434', '#0e4e30'];
const RUMBLE = ['#ff4757', '#fff7e6'];
const LANE = '#ffe9b8';

export function renderRaceScene(ctx, state, skyOffset, hillOffset) {
  const player = state.player;
  const position = ((player.total % state.trackLength) + state.trackLength) % state.trackLength;
  const baseSegment = findSegment(state.segments, position);
  const basePercent = (position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(state.segments, position + PLAYER_Z);
  const playerPercent = ((position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  const maxY = VIEW_H;

  drawNightSky(ctx, state, skyOffset, hillOffset);

  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  let clipY = maxY;
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = state.segments[(baseSegment.index + n) % state.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = Math.pow(n / DRAW_DISTANCE, 2) * 0.92;
    segment.clip = clipY;
    const cameraZ = position - (segment.looped ? state.trackLength : 0);
    project(segment.p1, player.x * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ);
    project(segment.p2, player.x * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= clipY) {
      continue;
    }
    drawRoadSegment(ctx, segment);
    drawn.push(segment);
    clipY = segment.p1.screen.y;
  }

  // Sprites, crates and rival karts, far segments first.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const segment = drawn[n];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, Math.max(0, segment.clip));
    ctx.clip();
    for (const sprite of segment.sprites) {
      const scale = segment.p1.screen.scale;
      const destX = segment.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * VIEW_W / 2;
      const destY = segment.p1.screen.y;
      if (sprite.kind === 'arch') {
        drawTracksideSprite(ctx, 'arch', segment.p1.screen.x, destY, segment.p1.screen.w * 2, 0, state.time);
      } else {
        const kindScale = { lantern: 0.13, stall: 0.24, pine: 0.19, banner: 0.16, steamerStack: 0.22 }[sprite.kind] || 0.13;
        const w = segment.p1.screen.w * kindScale;
        if (w > 2 && destY <= segment.clip + w) {
          drawTracksideSprite(ctx, sprite.kind, destX, destY, w, sprite.hue, state.time);
        }
      }
    }
    for (const box of segment.itemBoxes) {
      if (state.time < box.takenUntil) continue;
      const scale = segment.p1.screen.scale;
      const destX = segment.p1.screen.x + scale * box.lane * ROAD_WIDTH * VIEW_W / 2;
      const w = segment.p1.screen.w * 0.17;
      if (w > 3) drawItemBox(ctx, destX, segment.p1.screen.y - w * 0.75, w, state.time, box.spin);
    }
    for (const rival of state.rivals) {
      const dz = rival.total - state.player.total;
      if (dz < -500 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
      const rivalSeg = findSegment(state.segments, rival.total);
      if (rivalSeg.index !== segment.index) continue;
      const percent = (rival.total % SEGMENT_LENGTH) / SEGMENT_LENGTH;
      const scale = interpolate(segment.p1.screen.scale, segment.p2.screen.scale, percent);
      const destX = interpolate(segment.p1.screen.x, segment.p2.screen.x, percent)
        + scale * rival.lane * ROAD_WIDTH * VIEW_W / 2;
      const destY = interpolate(segment.p1.screen.y, segment.p2.screen.y, percent);
      const w = interpolate(segment.p1.screen.w, segment.p2.screen.w, percent) * 0.40;
      if (w > 3 && destY <= segment.clip + w) {
        drawKart(ctx, destX, destY, w, rival, {
          time: state.time, phase: rival.wobble,
          flash: state.time < rival.bumpFlash,
          boosting: false,
        });
        if (w > 46) drawRivalNameTag(ctx, rival.name, destX, destY - w * 1.06, w);
      }
    }
    ctx.restore();
  }

  drawPlayerKart(ctx, state);
  drawFireworkBursts(ctx, state);
}

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + p.screen.scale * p.camera.x * VIEW_W / 2);
  p.screen.y = Math.round(VIEW_H / 2 - p.screen.scale * p.camera.y * VIEW_H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * VIEW_W / 2);
}

function drawRoadSegment(ctx, segment) {
  const p1 = segment.p1.screen;
  const p2 = segment.p2.screen;
  const alt = segment.color;
  // Grass / festival ground.
  ctx.fillStyle = GRASS[alt];
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  const r1 = p1.w * 0.16;
  const r2 = p2.w * 0.16;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, RUMBLE[alt]);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, RUMBLE[alt]);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, ROAD[alt]);
  if (segment.finishLine) {
    drawCheckeredBand(ctx, p1, p2);
  } else if (alt === 0) {
    // Lane dashes at thirds, so three racing lanes read clearly.
    for (const laneX of [-1 / 3, 1 / 3]) {
      const lw1 = p1.w * 0.022;
      const lw2 = p2.w * 0.022;
      polygon(ctx,
        p1.x + laneX * p1.w - lw1, p1.y, p1.x + laneX * p1.w + lw1, p1.y,
        p2.x + laneX * p2.w + lw2, p2.y, p2.x + laneX * p2.w - lw2, p2.y, LANE);
    }
  }
  if (segment.fog > 0.02) {
    ctx.fillStyle = 'rgba(27,33,80,' + (segment.fog * 0.85).toFixed(3) + ')';
    ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  }
}

function drawCheckeredBand(ctx, p1, p2) {
  const cells = 10;
  for (let row = 0; row < 2; row++) {
    const yTop = row === 0 ? p2.y : (p1.y + p2.y) / 2;
    const yBot = row === 0 ? (p1.y + p2.y) / 2 : p1.y;
    const wTop = row === 0 ? p2.w : (p1.w + p2.w) / 2;
    const wBot = row === 0 ? (p1.w + p2.w) / 2 : p1.w;
    const xTop = row === 0 ? p2.x : (p1.x + p2.x) / 2;
    const xBot = row === 0 ? (p1.x + p2.x) / 2 : p1.x;
    for (let i = 0; i < cells; i++) {
      const t0 = -1 + (i / cells) * 2;
      const t1 = -1 + ((i + 1) / cells) * 2;
      polygon(ctx,
        xBot + t0 * wBot, yBot, xBot + t1 * wBot, yBot,
        xTop + t1 * wTop, yTop, xTop + t0 * wTop, yTop,
        (i + row) % 2 ? '#171a2e' : '#fff7e6');
    }
  }
}

function drawNightSky(ctx, state, skyOffset, hillOffset) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  grad.addColorStop(0, '#141a45');
  grad.addColorStop(0.55, '#2b2a63');
  grad.addColorStop(1, '#7a3d69');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars, fixed pattern drifting slowly with the sky layer.
  ctx.fillStyle = 'rgba(255,247,230,0.85)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 167 + skyOffset * 0.35) % (VIEW_W + 40)) - 20;
    const sy = (i * 89) % 300;
    const r = (i % 3) * 0.7 + 0.8;
    ellipse(ctx, sx, sy, r, r);
  }
  // A big steamer-pale moon.
  const moonX = 872 + skyOffset * 0.12;
  const moonGlow = ctx.createRadialGradient(moonX, 108, 8, moonX, 108, 130);
  moonGlow.addColorStop(0, 'rgba(255,240,200,0.5)');
  moonGlow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = moonGlow;
  ellipse(ctx, moonX, 108, 130, 130);
  ctx.fillStyle = '#fff3d6';
  ellipse(ctx, moonX, 108, 52, 52);
  ctx.fillStyle = 'rgba(230,205,160,0.7)';
  ellipse(ctx, moonX - 16, 94, 10, 8);
  ellipse(ctx, moonX + 18, 122, 7, 6);
  ellipse(ctx, moonX + 6, 86, 5, 4);
  // Distant hills, then the festival skyline with lit windows.
  drawHillLayer(ctx, hillOffset, 392, 74, '#232457');
  drawFestivalSkyline(ctx, skyOffset * 0.7, 402);
  drawHillLayer(ctx, hillOffset * 1.7, 428, 46, '#173d2e');
}

function drawHillLayer(ctx, offset, baseY, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY - amp * (0.45 + 0.55 * Math.abs(Math.sin((x + offset) * 0.0042)));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, baseY + 90);
  ctx.lineTo(0, baseY + 90);
  ctx.closePath();
  ctx.fill();
}

function drawFestivalSkyline(ctx, offset, baseY) {
  for (let i = 0; i < 14; i++) {
    const bw = 74 + (i % 4) * 22;
    const bx = ((i * 113 - offset) % (VIEW_W + 180)) - 90;
    const bh = 54 + ((i * 37) % 66);
    ctx.fillStyle = '#1d1f4d';
    ctx.fillRect(bx, baseY - bh, bw, bh);
    // Pagoda-ish roof.
    ctx.fillStyle = '#33255c';
    ctx.beginPath();
    ctx.moveTo(bx - 8, baseY - bh);
    ctx.lineTo(bx + bw / 2, baseY - bh - 26);
    ctx.lineTo(bx + bw + 8, baseY - bh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,120,0.92)';
    for (let wy = 0; wy < 3; wy++) {
      for (let wx = 0; wx < 3; wx++) {
        if ((i + wy * 3 + wx) % 3 !== 0) {
          ctx.fillRect(bx + 10 + wx * (bw / 3.4), baseY - bh + 12 + wy * 20, 9, 12);
        }
      }
    }
  }
}

function drawPlayerKart(ctx, state) {
  const player = state.player;
  const bounce = Math.sin(state.time * 26) * (player.speed / 12000) * 3
    + (player.offroad ? Math.sin(state.time * 47) * 4 : 0);
  const kartW = 292;
  const kartX = VIEW_W / 2 + player.steerVisual * 26;
  const kartY = VIEW_H - 42 + bounce;
  if (player.drifting) drawDriftSparks(ctx, kartX, kartY, player);
  drawKart(ctx, kartX, kartY, kartW, player, {
    tilt: player.steerVisual * (player.drifting ? 1.7 : 1),
    time: state.time,
    boosting: state.time < player.boostUntil,
    shielded: state.time < player.shieldUntil,
  });
  if (player.driftCharge > 0.1) drawDriftChargeBar(ctx, kartX, kartY + 14, player.driftCharge);
}

function drawDriftSparks(ctx, x, y, player) {
  const tier = player.driftCharge > 1.15 ? '#ffcf3f' : player.driftCharge > 0.55 ? '#37b6ff' : '#fff7e6';
  ctx.fillStyle = tier;
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1;
    const spread = ((i * 37) % 90) / 90;
    const sx = x + side * (120 + spread * 90) - player.steerVisual * spread * 120;
    const sy = y - 8 - spread * 42 + Math.sin(i * 3.1) * 8;
    ellipse(ctx, sx, sy, 3.4 - spread * 1.6, 2.2);
  }
}

function drawDriftChargeBar(ctx, x, y, charge) {
  const w = 190;
  ctx.fillStyle = 'rgba(10,12,38,0.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = charge > 1.15 ? '#ffcf3f' : charge > 0.55 ? '#37b6ff' : '#fff7e6';
  ctx.beginPath(); ctx.roundRect(x - w / 2 + 2, y + 2, (w - 4) * Math.min(1, charge / 1.6), 9, 4); ctx.fill();
}

function drawRivalNameTag(ctx, name, x, y, kartW) {
  ctx.font = '900 ' + Math.min(21, Math.max(11, kartW * 0.13)) + 'px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(name).width + 16;
  ctx.fillStyle = 'rgba(10,12,38,0.62)';
  ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 13, tw, 26, 13); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(name, x, y + 1);
}

function drawFireworkBursts(ctx, state) {
  for (const fw of state.fireworks) {
    const age = state.time - fw.bornAt;
    const t = Math.min(1, age / 0.55);
    const burstX = VIEW_W / 2 + (fw.targetLane - state.player.x) * 260;
    const burstY = 470 - t * 230;
    if (age < 0.55) {
      ctx.fillStyle = '#fff3b0';
      ellipse(ctx, VIEW_W / 2 + (burstX - VIEW_W / 2) * t, 640 - t * 400, 5, 5);
    } else {
      const spread = (age - 0.55) * 260;
      const colors = ['#ffcf3f', '#ff6fae', '#37b6ff', '#39d98a'];
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        ctx.fillStyle = colors[i % 4];
        ellipse(ctx, burstX + Math.cos(a) * spread, burstY + Math.sin(a) * spread * 0.72 + (age - 0.55) * 60, 4.2, 4.2);
      }
    }
  }
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function interpolate(a, b, t) { return a + (b - a) * t; }

export function parallaxStep(state, dt, skyOffset, hillOffset) {
  const seg = findSegment(state.segments, state.player.total + PLAYER_Z);
  const speedPercent = state.player.speed / 12000;
  return {
    sky: increaseWithinLoop(skyOffset, seg.curve * speedPercent * dt * 14, 4000),
    hill: increaseWithinLoop(hillOffset, seg.curve * speedPercent * dt * 34, 4000),
  };
}
