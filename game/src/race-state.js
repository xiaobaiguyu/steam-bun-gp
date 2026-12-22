// race-state.js — one race's memory: the player, seven rival karts on the
// grid, lap and position bookkeeping, timers, toasts and the finish order.

import { TOTAL_LAPS, trackLengthOf } from './track-circuit.js';

export const RIVAL_ROSTER = [
  { name: 'MISO', color: '#37b6ff', helmet: '#e8fbff', skill: 0.985 },
  { name: 'PEPPER', color: '#ffcf3f', helmet: '#7a2d12', skill: 0.975 },
  { name: 'NORI', color: '#39d98a', helmet: '#10331f', skill: 0.965 },
  { name: 'PLUM', color: '#ff6fae', helmet: '#fff0f6', skill: 0.955 },
  { name: 'SESAME', color: '#b78bff', helmet: '#2c1a52', skill: 0.945 },
  { name: 'GINGER', color: '#ff8a3d', helmet: '#fff3e0', skill: 0.935 },
  { name: 'TOFU', color: '#f4f1e6', helmet: '#3a3f5c', skill: 0.925 },
];

export const PLAYER_STYLE = { name: 'YOU', color: '#ff4757', helmet: '#fff7e6' };

export function createRaceState(segments) {
  const trackLength = trackLengthOf(segments);
  const rivals = RIVAL_ROSTER.map((r, i) => ({
    ...r,
    isPlayer: false,
    // Staggered grid ahead of the player: two columns, front row furthest.
    total: 5400 - Math.floor(i / 2) * 1750,
    lane: i % 2 === 0 ? -0.42 : 0.42,
    laneTarget: i % 2 === 0 ? -0.42 : 0.42,
    speed: 0,
    wobble: i * 1.37,
    slowUntil: 0,
    finishedAt: 0,
    bumpFlash: 0,
  }));
  return {
    phase: 'title', // title -> countdown -> racing -> finished
    segments,
    trackLength,
    totalLaps: TOTAL_LAPS,
    time: 0,
    countdown: 3.6,
    player: {
      ...PLAYER_STYLE,
      isPlayer: true,
      total: 0,
      x: 0,               // lateral offset, -1..1 is on the road
      speed: 0,
      steerVisual: 0,
      driftCharge: 0,
      drifting: false,
      boostUntil: 0,
      shieldUntil: 0,
      item: null,         // 'chili' | 'shield' | 'firework'
      itemFlash: 0,
      offroad: false,
      finishedAt: 0,
    },
    rivals,
    toast: '',
    toastUntil: 0,
    banner: '',
    bannerUntil: 0,
    confetti: [],
    fireworks: [],
    finalPosition: 0,
    bestLapTime: 0,
    lapStartedAt: 0,
    lastLapTime: 0,
    shotMode: null,
  };
}

export function playerLap(state) {
  return Math.min(state.totalLaps, Math.floor(state.player.total / state.trackLength) + 1);
}

export function racePosition(state) {
  const ahead = state.rivals.filter((r) => r.total > state.player.total).length;
  return ahead + 1;
}

export function standings(state) {
  return [state.player, ...state.rivals].slice().sort((a, b) => b.total - a.total);
}

export function showToast(state, text, seconds = 2.2) {
  state.toast = text;
  state.toastUntil = state.time + seconds;
}

export function showBanner(state, text, seconds = 2.4) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}

export function formatRaceTime(seconds) {
  if (!seconds || seconds < 0) return '0:00.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}

export function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}
