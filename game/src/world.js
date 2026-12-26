// The valley itself: named landmarks, the two routes, the river, and the
// scatter of trees, rocks and flowers that makes the map read at a glance.

import { WORLD } from './config.js';

// Every named place the player can find, visit and use. `kind` picks the
// building drawn there; `service` is what pressing E does nearby.
export const landmarks = [
  { id: 'seedBarn',  name: 'Seed Barn',      x: 380,  y: 1580, kind: 'barn',    service: 'load' },
  { id: 'mill',      name: 'Thaw Mill',      x: 820,  y: 1310, kind: 'mill',    service: 'fodder' },
  { id: 'bellTower', name: 'Bell Tower',     x: 1180, y: 1020, kind: 'tower',   service: 'bell' },
  { id: 'village',   name: 'Frostbell Village', x: 1240, y: 1180, kind: 'houses', service: null },
  { id: 'smithy',    name: 'Smithy',         x: 1520, y: 1280, kind: 'smithy',  service: 'repair' },
  { id: 'signpost',  name: 'Thaw Crossroads', x: 1740, y: 1170, kind: 'signpost', service: null },
  { id: 'ford',      name: 'Meltwater Ford', x: 2050, y: 1180, kind: 'ford',    service: null },
  { id: 'highPass',  name: 'High Pass',      x: 2050, y: 420,  kind: 'pass',    service: null },
  { id: 'iceDam',    name: 'Ice Dam',        x: 2250, y: 300,  kind: 'dam',     service: null },
  { id: 'terraces',  name: 'Terrace Fields', x: 2820, y: 980,  kind: 'terraces', service: 'deliver' },
];

export function landmarkById(id) {
  return landmarks.find((l) => l.id === id);
}

// The low thaw road: barn -> mill -> village -> smithy -> crossroads -> ford
// -> terraces. Fast, flat, and the first thing the meltwater takes.
export const lowRoadRoute = [
  [300, 1660], [380, 1580], [600, 1440], [820, 1310], [1020, 1210],
  [1240, 1180], [1520, 1280], [1740, 1170], [1900, 1175], [2050, 1180],
  [2200, 1185], [2440, 1100], [2660, 1020], [2820, 980],
];

// The high pass route: climbs from the crossroads, crosses the river on a
// stone bridge above the flood line, then descends to the terraces. Slow,
// rough on the cart, hungry work for the ox - but the grain stays dry.
export const highPassRoute = [
  [1740, 1170], [1780, 900], [1860, 640], [1960, 470], [2050, 420],
  [2160, 440], [2320, 560], [2500, 760], [2660, 900], [2820, 980],
];

// routePlanner: which way is open right now, given the meltwater?
export function routePlanner(meltwaterLevel, fordClosedDepth) {
  return {
    fordOpen: meltwaterLevel < fordClosedDepth,
    fordRisky: meltwaterLevel >= 0.4 && meltwaterLevel < fordClosedDepth,
    highPassOpen: true,
    recommendation:
      meltwaterLevel >= fordClosedDepth
        ? 'The ford is under water. The high pass is the only way.'
        : meltwaterLevel >= 0.4
          ? 'The ford is rising. Fast, but the grain may soak.'
          : 'The ford is still shallow. The low road is fastest.',
  };
}

// The meltwater river runs north-south, bending as it goes. Its centre line
// is a function of y so collision and drawing agree exactly.
export function riverCenterX(y) {
  return 2050 + Math.sin(y / 420) * 90 + Math.sin(y / 173) * 28;
}
export const RIVER_HALF_WIDTH = 95;

export function inRiver(x, y) {
  return Math.abs(x - riverCenterX(y)) < RIVER_HALF_WIDTH;
}
export function inFord(x, y) {
  return inRiver(x, y) && Math.abs(y - 1180) < 105;
}
export function onBridge(x, y) {
  return inRiver(x, y) && Math.abs(y - 430) < 62;
}

// Rough ground: rocky patches that shake the cart apart if you drive them.
export const roughPatches = [
  { x: 1880, y: 700, r: 130 },
  { x: 2280, y: 600, r: 120 },
  { x: 1450, y: 1500, r: 140 },
  { x: 900, y: 900, r: 120 },
  { x: 2550, y: 1250, r: 130 },
];
export function onRoughGround(x, y) {
  return roughPatches.some((p) => Math.hypot(x - p.x, y - p.y) < p.r);
}

export function nearRoad(x, y) {
  const seg = (ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  };
  for (const route of [lowRoadRoute, highPassRoute]) {
    for (let i = 0; i + 1 < route.length; i++) {
      if (seg(route[i][0], route[i][1], route[i + 1][0], route[i + 1][1]) < 78) return true;
    }
  }
  return false;
}

// Deterministic scatter (seeded, so screenshots and play agree): pine trees
// on the snowy slopes, round trees in the green, flowers in the meadows.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const scenery = (() => {
  const rand = seededRandom(20261224);
  const trees = [], flowers = [], rocks = [], snowPatches = [];
  for (let i = 0; i < 175; i++) {
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    if (inRiver(x, y) || nearRoad(x, y)) continue;
    if (landmarks.some((l) => Math.hypot(x - l.x, y - l.y) < 150)) continue;
    const snowy = y < 620 || x > 2450;
    trees.push({ x, y, s: 0.8 + rand() * 0.7, pine: snowy || rand() < 0.3 });
  }
  for (let i = 0; i < 250; i++) {
    const x = 40 + rand() * (WORLD.width - 80);
    const y = 700 + rand() * (WORLD.height - 760);
    if (inRiver(x, y) || nearRoad(x, y)) continue;
    flowers.push({ x, y, c: ['#ff8fab', '#ffd93d', '#ffffff', '#c39bff'][i % 4] });
  }
  for (const p of roughPatches) {
    for (let i = 0; i < 16; i++) {
      rocks.push({ x: p.x + (rand() - 0.5) * p.r * 1.7, y: p.y + (rand() - 0.5) * p.r * 1.7, s: 8 + rand() * 16 });
    }
  }
  for (let i = 0; i < 90; i++) {
    snowPatches.push({
      x: rand() * WORLD.width,
      y: rand() * 780,
      rx: 90 + rand() * 220,
      ry: 34 + rand() * 60,
    });
  }
  return { trees, flowers, rocks, snowPatches };
})();
