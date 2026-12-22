// track-circuit.js — the Lantern Night Circuit itself: a closed loop of
// road segments with curves, hills, item-box rows, lantern poles, food
// stalls and the checkered start/finish straight under its arch.

export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2100;
export const RUMBLE_LENGTH = 3;
export const DRAW_DISTANCE = 110;
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const TOTAL_LAPS = 3;

const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 6, medium: 13, high: 22 };
const LENGTH = { short: 14, medium: 28, long: 44 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    sprites: [],
    itemBoxes: [],
    color: Math.floor(n / RUMBLE_LENGTH) % 2,
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEGMENT_LENGTH;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) {
    addSegment(segments, curve * (n / enter), startY + (endY - startY) * easeInOut(n / total));
  }
  for (let n = 0; n < hold; n++) {
    addSegment(segments, curve, startY + (endY - startY) * easeInOut((enter + n) / total));
  }
  for (let n = 0; n < leave; n++) {
    addSegment(segments, curve * (1 - n / leave), startY + (endY - startY) * easeInOut((enter + hold + n) / total));
  }
}

function easeInOut(t) { return t * t * (3 - 2 * t); }
function addStraight(segments, num = LENGTH.medium) { addRoad(segments, num, num, num, CURVE.none, HILL.none); }
function addHill(segments, num, height) { addRoad(segments, num, num, num, CURVE.none, height); }
function addCurve(segments, num, curve, height) { addRoad(segments, num, num, num, curve, height); }
function addSCurves(segments) {
  addRoad(segments, LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.easy, HILL.none);
  addRoad(segments, LENGTH.short, LENGTH.short, LENGTH.short, CURVE.medium, HILL.medium);
  addRoad(segments, LENGTH.short, LENGTH.short, LENGTH.short, CURVE.easy, -HILL.low);
  addRoad(segments, LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.easy, HILL.medium);
  addRoad(segments, LENGTH.short, LENGTH.short, LENGTH.short, -CURVE.medium, -HILL.medium);
}

// Deterministic scenery scatter (seeded, so every load dresses the same track).
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function buildLanternCircuit() {
  const segments = [];
  addStraight(segments, LENGTH.short);            // start/finish straight
  addCurve(segments, LENGTH.medium, CURVE.easy, HILL.low);
  addHill(segments, LENGTH.short, HILL.medium);
  addCurve(segments, LENGTH.medium, -CURVE.medium, HILL.none);
  addSCurves(segments);
  addCurve(segments, LENGTH.long, CURVE.hard, HILL.high);
  addStraight(segments, LENGTH.short);
  addCurve(segments, LENGTH.medium, -CURVE.hard, -HILL.medium);
  addHill(segments, LENGTH.medium, -HILL.high);
  addCurve(segments, LENGTH.medium, CURVE.medium, HILL.low);
  addSCurves(segments);
  addCurve(segments, LENGTH.long, -CURVE.easy, -HILL.low);
  addStraight(segments, LENGTH.short);

  // Close the loop: ease the last hill back to the start height.
  const drop = lastY(segments);
  const tail = 30;
  for (let n = 0; n < tail; n++) {
    addSegment(segments, 0, drop * (1 - easeInOut((n + 1) / tail)));
  }

  dressTrackside(segments);
  placeItemBoxRows(segments);
  markStartFinish(segments);
  return segments;
}

function dressTrackside(segments) {
  const rand = seededRandom(20261223);
  for (let n = 0; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 6 === 0) { // lantern poles march down both verges
      seg.sprites.push({ kind: 'lantern', offset: -1.55, hue: (n / 6) % 3 });
      seg.sprites.push({ kind: 'lantern', offset: 1.55, hue: (n / 6 + 1) % 3 });
    }
    if (n % 17 === 8) seg.sprites.push({ kind: 'stall', offset: rand() > 0.5 ? 2.6 : -2.6, hue: Math.floor(rand() * 4) });
    if (n % 11 === 4) seg.sprites.push({ kind: 'pine', offset: (rand() > 0.5 ? 1 : -1) * (2.1 + rand() * 1.6), hue: 0 });
    if (n % 23 === 12) seg.sprites.push({ kind: 'banner', offset: rand() > 0.5 ? 2.0 : -2.0, hue: Math.floor(rand() * 3) });
    if (n % 29 === 20) seg.sprites.push({ kind: 'steamerStack', offset: (rand() > 0.5 ? 1 : -1) * 2.3, hue: 0 });
  }
}

function placeItemBoxRows(segments) {
  // A row of three floating item boxes every ~55 segments, clear of the grid.
  for (let n = 40; n < segments.length - 10; n += 90) {
    for (const lane of [-0.55, 0, 0.55]) {
      segments[n].itemBoxes.push({ lane, takenUntil: 0, spin: n * 0.37 + lane });
    }
  }
}

function markStartFinish(segments) {
  segments[2].finishLine = true;
  segments[3].sprites.push({ kind: 'arch', offset: 0, hue: 0 });
  for (let n = 0; n < 6; n++) segments[n].gridPaint = n % 2;
}

export function findSegment(segments, z) {
  const n = segments.length;
  return segments[((Math.floor(z / SEGMENT_LENGTH) % n) + n) % n];
}

export function trackLengthOf(segments) {
  return segments.length * SEGMENT_LENGTH;
}

export function increaseWithinLoop(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

export function overlapOffsets(x1, w1, x2, w2, percent = 1) {
  const half = percent / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}
