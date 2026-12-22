// kart-physics.js — driving the player's steamer kart: throttle, steering
// against the curve's pull, offroad rumble, drift-charge boosts, rival
// bumps (the shield shrugs them off) and lap/finish bookkeeping.

import { PLAYER_Z, SEGMENT_LENGTH, findSegment, overlapOffsets } from './track-circuit.js';
import { MAX_SPEED } from './rival-racers.js';
import { checkItemBoxPickup, pruneFireworks } from './item-boxes.js';
import { ordinal, playerLap, racePosition, showBanner } from './race-state.js';

const ACCEL = MAX_SPEED / 4.2;
const BRAKING = -MAX_SPEED * 0.85;
const DECEL = -MAX_SPEED / 6;
const OFFROAD_LIMIT = MAX_SPEED * 0.34;
const CENTRIFUGAL = 0.31;

export function updatePlayerKart(state, input, dt, audio) {
  const player = state.player;
  const playerSegment = findSegment(state.segments, player.total + PLAYER_Z);
  const speedPercent = player.speed / MAX_SPEED;
  const dx = dt * 2.1 * speedPercent;
  const startTotal = player.total;
  const startLap = playerLap(state);

  const boosting = state.time < player.boostUntil;
  const topSpeed = boosting ? MAX_SPEED * 1.32 : MAX_SPEED;

  // Steering: keys, or hold the mouse toward a side of the screen.
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.mouseSteer) steer += input.mouseSteer;
  steer = Math.max(-1, Math.min(1, steer));
  player.steerVisual += (steer - player.steerVisual) * Math.min(1, dt * 9);

  // Drift: hold Shift/Space while steering fast to charge, release to boost.
  const wantDrift = input.drift && Math.abs(steer) > 0.25 && player.speed > MAX_SPEED * 0.42;
  if (wantDrift && state.phase === 'racing') {
    player.drifting = true;
    player.driftCharge = Math.min(1.6, player.driftCharge + dt);
    player.x += steer * dx * 1.55;
  } else {
    if (player.drifting && player.driftCharge > 0.55) {
      player.boostUntil = Math.max(player.boostUntil, state.time + 0.55 + player.driftCharge * 0.75);
      audio?.boost();
      showBanner(state, player.driftCharge > 1.15 ? 'SUPER DRIFT BOOST!' : 'DRIFT BOOST!', 1.1);
    }
    player.drifting = false;
    player.driftCharge = 0;
    player.x += steer * dx;
  }
  // The curve throws the kart outward; the driver holds the line.
  player.x -= dx * speedPercent * playerSegment.curve * CENTRIFUGAL;

  if (state.phase === 'racing') {
    if (input.up || boosting) player.speed += (boosting ? ACCEL * 1.7 : ACCEL) * dt;
    else if (input.down) player.speed += BRAKING * dt;
    else player.speed += DECEL * dt;
  } else if (state.phase === 'finished') {
    player.speed += DECEL * 1.4 * dt; // victory roll-out
    if (input.up) player.speed += ACCEL * 0.5 * dt;
  } else {
    player.speed = 0;
  }

  player.offroad = Math.abs(player.x) > 1;
  if (player.offroad && player.speed > OFFROAD_LIMIT) {
    player.speed += (OFFROAD_LIMIT - player.speed) * Math.min(1, dt * 2.4);
  }
  // Lantern poles and stalls are solid enough to matter.
  for (const sprite of playerSegment.sprites) {
    if (sprite.kind === 'arch') continue;
    if (overlapOffsets(player.x, 0.42, sprite.offset, 0.34, 0.8) && player.speed > 0) {
      player.speed *= 0.55;
      player.x += player.x < sprite.offset ? -0.14 : 0.14;
      audio?.bump();
    }
  }

  player.x = Math.max(-2.4, Math.min(2.4, player.x));
  player.speed = Math.max(0, Math.min(topSpeed, player.speed));
  player.total += player.speed * dt;

  bumpRivals(state, audio);
  checkItemBoxPickup(state, audio);
  pruneFireworks(state);
  trackLapCrossing(state, startLap, audio);
  return player.total - startTotal;
}

function bumpRivals(state, audio) {
  const player = state.player;
  for (const rival of state.rivals) {
    const dz = rival.total - player.total;
    if (Math.abs(dz) < SEGMENT_LENGTH * 0.9 && Math.abs(rival.lane - player.x) < 0.34) {
      const shielded = state.time < player.shieldUntil;
      rival.lane += rival.lane < player.x ? -0.22 : 0.22;
      rival.bumpFlash = state.time + 0.5;
      if (!shielded && dz > 0 && player.speed > rival.speed) {
        player.speed = Math.max(rival.speed * 0.92, player.speed * 0.78);
        audio?.bump();
      } else if (shielded) {
        rival.speed *= 0.8;
        audio?.shieldBump();
      }
    }
  }
}

function trackLapCrossing(state, startLap, audio) {
  const player = state.player;
  const finishTotal = state.trackLength * state.totalLaps;
  if (state.phase === 'racing' && player.total >= finishTotal) {
    player.finishedAt = state.time;
    state.phase = 'finished';
    state.finalPosition = racePosition(state);
    spawnFinishConfetti(state);
    showBanner(state, 'FINISH — ' + ordinal(state.finalPosition) + '!', 4);
    audio?.fanfare(state.finalPosition === 1);
    return;
  }
  const lap = playerLap(state);
  if (state.phase === 'racing' && lap > startLap) {
    state.lastLapTime = state.time - state.lapStartedAt;
    if (!state.bestLapTime || state.lastLapTime < state.bestLapTime) {
      state.bestLapTime = state.lastLapTime;
    }
    state.lapStartedAt = state.time;
    if (lap === state.totalLaps) {
      showBanner(state, 'FINAL LAP!', 2.2);
      audio?.finalLap();
    } else {
      showBanner(state, 'LAP ' + lap + ' / ' + state.totalLaps, 1.8);
      audio?.lapChime();
    }
  }
}

export function spawnFinishConfetti(state) {
  const colors = ['#ff4757', '#ffcf3f', '#39d98a', '#37b6ff', '#ff6fae', '#fff7e6'];
  state.confetti = Array.from({ length: 170 }, (_, i) => ({
    x: (i * 73) % 1280,
    y: -30 - ((i * 41) % 320),
    vx: Math.sin(i * 2.7) * 46,
    vy: 90 + ((i * 29) % 130),
    size: 5 + (i % 4) * 2.4,
    color: colors[i % colors.length],
    spin: i * 0.9,
  }));
}

export function updateConfetti(state, dt) {
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt + Math.sin(state.time * 3 + piece.spin) * 34 * dt;
    piece.y += piece.vy * dt;
    piece.spin += dt * 5;
    if (piece.y > 760) { piece.y = -24; piece.x = (piece.x * 1.37) % 1280; }
  }
}
