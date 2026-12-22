// rival-racers.js — the seven AI karts: each holds a racing line through
// the curves, breathes with a gentle rubber band so the pack stays a race,
// and flinches when a firework goes off over its steamer basket.

import { findSegment } from './track-circuit.js';

export const MAX_SPEED = 12000;

export function updateRivalRacers(state, dt) {
  const player = state.player;
  for (const rival of state.rivals) {
    const seg = findSegment(state.segments, rival.total);
    const curvePull = -seg.curve * 0.045;
    // Racing line: lean into the curve, wander a little, avoid the verges.
    rival.wobble += dt * (0.55 + rival.skill * 0.3);
    rival.laneTarget = clamp(curvePull + Math.sin(rival.wobble) * 0.34, -0.72, 0.72);
    rival.lane += (rival.laneTarget - rival.lane) * Math.min(1, dt * 1.6);

    let target = MAX_SPEED * rival.skill;
    // Curves cost speed; the brave ones lift less.
    target *= 1 - Math.min(0.34, Math.abs(seg.curve) * 0.038) * (1.6 - rival.skill);
    // Rubber band, kept honest: far ahead eases off, far behind digs in.
    const gap = rival.total - player.total;
    if (gap > 16000) target *= 0.93;
    else if (gap < -16000) target *= 1.045;
    if (state.time < rival.slowUntil) target *= 0.42;
    if (state.phase === 'countdown' || state.phase === 'title') target = 0;

    const accel = target > rival.speed ? 2600 : 5200;
    rival.speed += clamp(target - rival.speed, -accel * dt, accel * dt);
    rival.total += rival.speed * dt;
    if (!rival.finishedAt && rival.total >= state.trackLength * state.totalLaps) {
      rival.finishedAt = state.time;
    }
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
