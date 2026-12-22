// item-boxes.js — floating ?-crates on the racing line and the three items
// they hand out: chili boost, dumpling shield and a lantern firework that
// startles the rival ahead. Position-aware odds keep the pack honest.

import { findSegment } from './track-circuit.js';
import { racePosition, showToast } from './race-state.js';

export const ITEM_DEFS = {
  chili: { label: 'CHILI BOOST', hint: 'Press E — burn!', color: '#ff5340' },
  shield: { label: 'DUMPLING SHIELD', hint: 'Press E — guard up!', color: '#ffd9a0' },
  firework: { label: 'LANTERN FIREWORK', hint: 'Press E — startle them!', color: '#ffb03a' },
};

export function checkItemBoxPickup(state, audio) {
  const player = state.player;
  if (player.item || state.phase !== 'racing') return;
  const seg = findSegment(state.segments, player.total);
  for (const box of seg.itemBoxes) {
    if (state.time < box.takenUntil) continue;
    if (Math.abs(player.x - box.lane) < 0.38) {
      box.takenUntil = state.time + 14; // the crate refills for the next lap
      grantRandomItem(state, audio);
      return;
    }
  }
}

function grantRandomItem(state, audio) {
  const pos = racePosition(state);
  const roll = Math.random();
  let item = 'chili';
  if (pos <= 2) item = roll < 0.55 ? 'shield' : roll < 0.85 ? 'chili' : 'firework';
  else if (pos >= 6) item = roll < 0.5 ? 'chili' : roll < 0.85 ? 'firework' : 'shield';
  else item = roll < 0.4 ? 'chili' : roll < 0.7 ? 'firework' : 'shield';
  state.player.item = item;
  state.player.itemFlash = state.time + 0.9;
  showToast(state, ITEM_DEFS[item].label + '!  ' + ITEM_DEFS[item].hint, 2.6);
  audio?.pickup();
}

export function useHeldItem(state, audio) {
  const player = state.player;
  if (!player.item || state.phase !== 'racing') return false;
  const item = player.item;
  player.item = null;
  if (item === 'chili') {
    player.boostUntil = state.time + 2.3;
    showToast(state, 'CHILI BOOST!', 1.4);
    audio?.boost();
  } else if (item === 'shield') {
    player.shieldUntil = state.time + 7;
    showToast(state, 'DUMPLING SHIELD UP!', 1.6);
    audio?.shield();
  } else if (item === 'firework') {
    launchFireworkAtRivalAhead(state, audio);
  }
  return true;
}

function launchFireworkAtRivalAhead(state, audio) {
  const player = state.player;
  const ahead = state.rivals
    .filter((r) => r.total > player.total && r.total - player.total < 9000)
    .sort((a, b) => a.total - b.total)[0];
  state.fireworks.push({
    bornAt: state.time,
    targetTotal: ahead ? ahead.total : player.total + 5000,
    targetLane: ahead ? ahead.lane : 0,
    fromTotal: player.total,
    fromLane: player.x,
  });
  if (ahead) {
    ahead.slowUntil = state.time + 2.6;
    ahead.bumpFlash = state.time + 0.8;
    showToast(state, 'FIREWORK STARTLED ' + ahead.name + '!', 2.0);
  } else {
    showToast(state, 'FIREWORK OVER THE LANTERNS!', 1.6);
  }
  audio?.firework();
}

export function pruneFireworks(state) {
  state.fireworks = state.fireworks.filter((f) => state.time - f.bornAt < 1.5);
}
