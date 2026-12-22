// main.js — STEAM BUN GP: starts the Lantern Night Circuit, runs the
// race loop (countdown, racing, finish), wires input and audio, and
// stages the four screenshot scenes (?shot=cover|grid|item|finish) as
// real moments of the same race the player drives.

import { buildLanternCircuit, findSegment } from './track-circuit.js';
import { createRaceState, showBanner, showToast } from './race-state.js';
import { updatePlayerKart, updateConfetti, spawnFinishConfetti } from './kart-physics.js';
import { updateRivalRacers, MAX_SPEED } from './rival-racers.js';
import { useHeldItem } from './item-boxes.js';
import { renderRaceScene, parallaxStep, VIEW_W, VIEW_H } from './road-renderer.js';
import { drawHud } from './hud-overlay.js';
import { createInputController } from './input-controller.js';
import { createAudioSynth } from './audio-synth.js';

const canvas = document.getElementById('race-canvas');
const ctx = canvas.getContext('2d');
const audio = createAudioSynth();
const segments = buildLanternCircuit();
let state = createRaceState(segments);
let skyOffset = 0;
let hillOffset = 0;
let lastCountdownBeep = 99;

const input = createInputController(canvas, {
  onUseItem() { audio.unlock(); useHeldItem(state, audio); },
  onStart() { audio.unlock(); startRace(); },
  onRestart() { audio.unlock(); resetRace(true); },
  onToggleMute() { showToast(state, audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2); },
  onPointer() {
    audio.unlock();
    if (state.phase === 'title') startRace();
    else if (state.phase === 'finished') resetRace(true);
    else useHeldItem(state, audio);
  },
});

function startRace() {
  if (state.phase !== 'title') return;
  state.phase = 'countdown';
  state.countdown = 3.6;
  state.time = 0;
  lastCountdownBeep = 99;
}

function resetRace(autoStart) {
  const shot = state.shotMode;
  state = createRaceState(segments);
  state.shotMode = shot;
  for (const seg of segments) for (const box of seg.itemBoxes) box.takenUntil = 0;
  if (autoStart) startRace();
  publishDebugHandle();
}

function updateRace(dt) {
  state.time += dt;
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const beep = Math.ceil(state.countdown - 0.6);
    if (beep !== lastCountdownBeep && beep >= 0) {
      lastCountdownBeep = beep;
      audio.countdownBeep(beep === 0);
    }
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.lapStartedAt = state.time;
      showBanner(state, 'GO!', 0.9);
    }
  }
  if (state.phase === 'racing' || state.phase === 'finished' || state.phase === 'countdown') {
    updateRivalRacers(state, dt);
    updatePlayerKart(state, input, dt, audio);
  }
  updateConfetti(state, dt);
  const parallax = parallaxStep(state, dt, skyOffset, hillOffset);
  skyOffset = parallax.sky;
  hillOffset = parallax.hill;
  audio.engine(state.player.speed / MAX_SPEED, state.phase === 'racing' || state.phase === 'finished');
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!state.shotMode) updateRace(dt);
  else state.time += dt * 0.25; // screenshot scenes breathe, never race away
  renderRaceScene(ctx, state, skyOffset, hillOffset);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

// --- screenshot staging: real race moments, posed -------------------------
function stageShotScene(name) {
  state.shotMode = name;
  const lapLen = state.trackLength;
  if (name === 'grid') {
    state.phase = 'countdown';
    state.countdown = 2.6;
    state.time = 1.0;
    state.player.total = 0;
    state.player.x = 0;
  } else if (name === 'cover') {
    // Mid-drift on lap 2, two rivals alongside, item crates ahead.
    state.phase = 'racing';
    state.time = 64.2;
    const itemRow = scenicItemRowSegment();
    state.player.total = lapLen + itemRow * 200 - 2400;
    state.player.x = -0.18;
    state.player.speed = MAX_SPEED * 0.94;
    state.player.steerVisual = -0.85;
    state.player.drifting = true;
    state.player.driftCharge = 1.25;
    state.player.item = 'firework';
    placeRivalsAround([2300, 3600, -900, -2600, -4200, -6200, -8600]);
    state.rivals[0].lane = 0.48;
    state.rivals[1].lane = -0.62;
  } else if (name === 'item') {
    // Just grabbed a chili, flames on, next crate row in view.
    state.phase = 'racing';
    state.time = 38.5;
    const itemRow = nearestItemRowSegment(0.30);
    state.player.total = itemRow * 200 - 2100;
    state.player.x = 0.1;
    state.player.speed = MAX_SPEED * 1.08;
    state.player.item = 'chili';
    state.player.itemFlash = state.time + 5;
    state.player.boostUntil = state.time + 5;
    placeRivalsAround([5600, 2700, -1200, 8400, -3400, 11800, -7200]);
    showToast(state, 'CHILI BOOST!  Press E — burn!', 30);
  } else if (name === 'finish') {
    // Crossing the checkered line first, arch overhead, confetti falling.
    state.phase = 'finished';
    state.time = 148.6;
    state.player.total = lapLen * 3 - 3100;
    state.player.x = 0;
    state.player.speed = MAX_SPEED * 0.8;
    state.player.finishedAt = state.time;
    state.finalPosition = 1;
    state.bestLapTime = 46.8;
    placeRivalsAround([-2400, -4200, -6100, -8300, -10900, -13800, -17200]);
    spawnFinishConfetti(state);
    for (const piece of state.confetti) piece.y = (piece.y + 420) % 720;
    showBanner(state, 'FINISH — 1ST!', 30);
  }
  publishDebugHandle();
}

function scenicItemRowSegment() {
  // An item row on a gentle curve with a mild slope, so the cover frame
  // shows road, rivals and crates all at once instead of a hill crest.
  let best = 130;
  let bestScore = -1;
  for (let n = 80; n < segments.length - 60; n++) {
    if (!segments[n].itemBoxes.length) continue;
    const slope = Math.abs(segments[n].p2.world.y - segments[n - 20].p1.world.y);
    const curve = Math.abs(segments[n - 12].curve);
    const score = (curve >= 1.5 && curve <= 4.5 ? 3 : 0) - slope / 4000;
    if (score > bestScore) { bestScore = score; best = n; }
  }
  return best;
}

function nearestItemRowSegment(fraction) {
  const target = Math.floor(segments.length * fraction);
  for (let n = target; n < segments.length; n++) {
    if (segments[n].itemBoxes.length) return n;
  }
  return target;
}

function placeRivalsAround(gaps) {
  state.rivals.forEach((rival, i) => {
    rival.total = state.player.total + gaps[i];
    rival.speed = MAX_SPEED * rival.skill;
    rival.lane = [-0.45, 0.4, 0.55, -0.3, 0.25, -0.55, 0.5][i];
  });
}

function publishDebugHandle() {
  // A small handle for the headless play-test; harmless in the browser.
  window.__steambun = { state, startRace, resetRace, useItem: () => useHeldItem(state, audio), input };
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShotScene(shot);
publishDebugHandle();
requestAnimationFrame(frame);

// Keep the canvas crisp on hi-dpi displays without changing the layout.
if (window.devicePixelRatio > 1 && !shot) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}
