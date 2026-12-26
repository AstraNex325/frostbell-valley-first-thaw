// Drawing the valley: bright daylight, big shapes, labelled landmarks.
// Pure rendering - all simulation lives in state.js.

import { PALETTE as C, WORLD } from './config.js';
import {
  landmarks, lowRoadRoute, highPassRoute, riverCenterX, scenery,
  roughPatches, landmarkById,
} from './world.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function shadow(ctx, x, y, rx, ry) {
  ellipse(ctx, x, y, rx, ry, 'rgba(46,93,54,0.20)');
}

// A white pill label that stays readable at any zoom: its font grows as the
// camera pulls back, so landmark names survive thumbnail size.
export function drawLabel(ctx, text, x, y, zoom, accent = C.ink) {
  const size = Math.max(21, Math.min(46, 16.5 / zoom));
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const w = ctx.measureText(text).width + size * 1.1;
  const h = size * 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.93)';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(33,48,60,0.18)';
  ctx.lineWidth = 2 / zoom;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

function drawGround(ctx, state) {
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Mown-meadow bands and fresh spring patches.
  ctx.fillStyle = 'rgba(181,228,140,0.55)';
  for (let i = 0; i < 7; i++) ctx.fillRect(0, 780 + i * 190, WORLD.width, 92);
  ellipse(ctx, 700, 1650, 620, 300, C.meadow);
  ellipse(ctx, 1350, 900, 560, 280, 'rgba(217,242,163,0.65)');
  ellipse(ctx, 2650, 1500, 620, 340, 'rgba(181,228,140,0.7)');
  // Snowfields on the high ground, melting back.
  ctx.fillStyle = C.snow;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WORLD.width, 0);
  ctx.lineTo(WORLD.width, 430);
  for (let x = WORLD.width; x >= 0; x -= 220) {
    ctx.quadraticCurveTo(x - 110, 560 + Math.sin(x / 300) * 90, x - 220, 470 + Math.cos(x / 260) * 70);
  }
  ctx.closePath();
  ctx.fill();
  for (const p of scenery.snowPatches) ellipse(ctx, p.x, p.y + 260, p.rx, p.ry, 'rgba(255,255,255,0.75)');
  // Mountain rim along the north and east edges.
  for (let x = 60; x < WORLD.width; x += 210) drawPeak(ctx, x, 88, 150 + (x % 3) * 26);
  for (let y = 240; y < 900; y += 215) drawPeak(ctx, WORLD.width - 70, y, 140);
  // Flowers.
  for (const f of scenery.flowers) {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPeak(ctx, x, y, s) {
  ctx.fillStyle = '#a9cdea';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.72, y + s * 0.55);
  ctx.lineTo(x, y - s * 0.62);
  ctx.lineTo(x + s * 0.72, y + s * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.snow;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y - s * 0.13);
  ctx.lineTo(x, y - s * 0.62);
  ctx.lineTo(x + s * 0.3, y - s * 0.13);
  ctx.lineTo(x + s * 0.12, y - s * 0.24);
  ctx.lineTo(x, y - s * 0.08);
  ctx.lineTo(x - s * 0.14, y - s * 0.26);
  ctx.closePath();
  ctx.fill();
}

function drawTerraces(ctx) {
  const t = landmarkById('terraces');
  const bands = ['#7ec850', '#a5dd6b', '#f2d492', '#8fd35f', '#cdeea0', '#6fbf4a'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = bands[i];
    roundRect(ctx, t.x - 330 + i * 26, t.y - 250 + i * 82, 640 - i * 52, 74, 30);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,78,40,0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // Fresh furrows and the first green shoots.
  ctx.strokeStyle = 'rgba(122,78,40,0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(t.x - 300 + i * 26, t.y - 232 + i * 82 + j * 16);
      ctx.lineTo(t.x + 300 - i * 26, t.y - 232 + i * 82 + j * 16);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#2f9e44';
  for (let i = 0; i < 70; i++) {
    const x = t.x - 290 + ((i * 83) % 580);
    const y = t.y - 235 + ((i * 47) % 460);
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRiver(ctx, state) {
  const half = 78 + state.meltwaterLevel * 46;
  const path = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = -40; y <= WORLD.height + 40; y += 60) {
      const x = riverCenterX(y);
      if (y === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  path(half * 2 + 26, '#e8d9a8'); // sandy banks
  path(half * 2, C.river);
  path(half * 1.25, C.riverDeep);
  // Foam streaks drifting downstream.
  ctx.strokeStyle = C.riverFoam;
  ctx.lineWidth = 7;
  for (let i = 0; i < 16; i++) {
    const y = ((i * 173 + state.time * 130) % (WORLD.height + 200)) - 100;
    const x = riverCenterX(y) + Math.sin(i * 7.3) * half * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8, y + 44);
    ctx.stroke();
  }
  // Flood water spreading over the low road as the dam fails.
  if (state.meltwaterLevel > 0.62) {
    const spread = (state.meltwaterLevel - 0.62) * 900;
    ctx.fillStyle = 'rgba(77,184,232,0.55)';
    ellipse(ctx, 2050, 1180, 260 + spread, 150 + spread * 0.4, 'rgba(77,184,232,0.50)');
    ellipse(ctx, 1780, 1180, spread * 0.8, 90, 'rgba(77,184,232,0.40)');
    ellipse(ctx, 2340, 1140, spread * 0.8, 90, 'rgba(77,184,232,0.40)');
  }
}

function drawRoads(ctx, state) {
  const road = (route, width, color, dash = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    route.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  road(lowRoadRoute, 92, C.roadEdge);
  road(lowRoadRoute, 76, C.road);
  road(highPassRoute, 72, '#cbb59a');
  road(highPassRoute, 56, '#e9dcc0');
  // The planned route, dashed over the road: gold for the ford, blue for
  // the high pass, so the choice is visible on the map itself.
  road(lowRoadRoute.slice(6), 10, '#e8590c', [26, 20]);
  road(highPassRoute, 10, '#1971c2', [26, 20]);
  // Rough patches: grey scree the cart hates.
  for (const p of roughPatches) {
    ellipse(ctx, p.x, p.y, p.r, p.r * 0.72, 'rgba(173,181,189,0.55)');
  }
  for (const r of scenery.rocks) {
    ctx.fillStyle = '#98a4ae';
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c3ced6';
    ctx.beginPath();
    ctx.arc(r.x - r.s * 0.3, r.y - r.s * 0.3, r.s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, t) {
  shadow(ctx, t.x + 8, t.y + 14, 30 * t.s, 11 * t.s);
  ctx.fillStyle = C.woodDark;
  ctx.fillRect(t.x - 5 * t.s, t.y, 10 * t.s, 26 * t.s);
  if (t.pine) {
    ctx.fillStyle = '#2b8a3e';
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 13) * t.s;
      const y = t.y + 8 * t.s - i * 30 * t.s;
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2, y);
      ctx.lineTo(t.x, y - 46 * t.s);
      ctx.lineTo(t.x + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 78 * t.s, 9 * t.s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#37b24d';
    ctx.beginPath();
    ctx.arc(t.x, t.y - 26 * t.s, 34 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#69db7c';
    ctx.beginPath();
    ctx.arc(t.x - 13 * t.s, t.y - 40 * t.s, 21 * t.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(t.x + Math.sin(i * 2.4) * 24 * t.s, t.y - 26 * t.s + Math.cos(i * 2.4) * 20 * t.s, 4.5 * t.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHouse(ctx, x, y, w, roof, wall = C.wallCream) {
  const h = w * 0.72;
  shadow(ctx, x + 10, y + h * 0.55, w * 0.58, h * 0.2);
  ctx.fillStyle = wall;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,78,40,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Roof: a bold triangle with a ridge, readable from far away.
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h * 0.28);
  ctx.lineTo(x, y - h * 1.05);
  ctx.lineTo(x + w * 0.62, y - h * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.stroke();
  ctx.fillStyle = C.woodDark;
  roundRect(ctx, x - w * 0.11, y + h * 0.02, w * 0.22, h * 0.48, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe08a';
  roundRect(ctx, x - w * 0.38, y - h * 0.08, w * 0.18, h * 0.24, 4);
  ctx.fill();
  roundRect(ctx, x + w * 0.2, y - h * 0.08, w * 0.18, h * 0.24, 4);
  ctx.fill();
}

function drawLandmark(ctx, state, l, zoom) {
  const { x, y } = l;
  if (l.kind === 'barn') {
    drawHouse(ctx, x, y, 230, C.roofRed, '#ffe3d3');
    // Seed sacks stacked by the door.
    for (let i = 0; i < 5; i++) drawSack(ctx, x - 150 + (i % 3) * 52, y + 92 - Math.floor(i / 3) * 40, 1);
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(x, y - 150, 17, 0, Math.PI * 2);
    ctx.fill();
  } else if (l.kind === 'mill') {
    drawHouse(ctx, x, y, 185, C.roofBlue);
    // Waterwheel turning in the millrace.
    ctx.save();
    ctx.translate(x + 128, y + 42);
    ctx.rotate(state.time * 0.9);
    ctx.strokeStyle = C.woodDark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -56);
      ctx.stroke();
      ctx.fillStyle = C.wood;
      ctx.fillRect(-14, -66, 28, 16);
    }
    ctx.restore();
    ellipse(ctx, x + 128, y + 108, 80, 20, 'rgba(77,184,232,0.7)');
  } else if (l.kind === 'tower') {
    shadow(ctx, x + 10, y + 92, 62, 16);
    ctx.fillStyle = C.wallWhite;
    roundRect(ctx, x - 44, y - 150, 88, 240, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,78,40,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = C.roofRed;
    ctx.beginPath();
    ctx.moveTo(x - 64, y - 142);
    ctx.lineTo(x, y - 238);
    ctx.lineTo(x + 64, y - 142);
    ctx.closePath();
    ctx.fill();
    // The thaw bell, swinging as the crack grows.
    const swing = Math.sin(state.time * (1 + state.iceDam.crack / 40)) * (0.08 + state.iceDam.crack / 500);
    ctx.save();
    ctx.translate(x, y - 128);
    ctx.rotate(swing);
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.moveTo(-24, 34);
    ctx.quadraticCurveTo(-20, -16, 0, -22);
    ctx.quadraticCurveTo(20, -16, 24, 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 42, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = C.woodDark;
    roundRect(ctx, x - 15, y + 34, 30, 56, 8);
    ctx.fill();
  } else if (l.kind === 'houses') {
    drawHouse(ctx, x - 150, y - 40, 130, C.roofRed);
    drawHouse(ctx, x + 30, y - 90, 145, '#f08c00');
    drawHouse(ctx, x + 190, y - 20, 120, C.roofBlue);
    drawHouse(ctx, x - 60, y + 90, 125, '#e64980');
    drawHouse(ctx, x + 140, y + 110, 115, C.roofRed);
  } else if (l.kind === 'smithy') {
    drawHouse(ctx, x, y, 175, '#5c4a3a', '#f1e4d0');
    ctx.fillStyle = '#868e96';
    ctx.fillRect(x + 52, y - 148, 30, 74);
    for (let i = 0; i < 4; i++) {
      const t = (state.time * 0.35 + i / 4) % 1;
      ellipse(ctx, x + 67 + Math.sin(t * 6) * 12, y - 160 - t * 90, 15 + t * 22, 12 + t * 16, `rgba(255,255,255,${0.75 - t * 0.6})`);
    }
    // Anvil sign.
    ctx.fillStyle = '#343a40';
    roundRect(ctx, x - 118, y + 58, 74, 20, 6);
    ctx.fill();
    ctx.fillRect(x - 96, y + 78, 30, 26);
  } else if (l.kind === 'signpost') {
    drawSignpost(ctx, x, y, zoom);
  } else if (l.kind === 'ford') {
    // Stepping stones and a depth post: green, amber, red bands.
    ctx.fillStyle = '#ced4da';
    for (let i = 0; i < 6; i++) {
      ellipse(ctx, x - 105 + i * 42, y + Math.sin(i * 2.1) * 26, 24, 15, '#ced4da');
      ellipse(ctx, x - 105 + i * 42, y + Math.sin(i * 2.1) * 26 - 5, 17, 10, '#e9ecef');
    }
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(x - 150, y - 96, 12, 110);
    const bands = ['#2f9e44', '#ffc53d', '#e4573d'];
    bands.forEach((b, i) => {
      ctx.fillStyle = b;
      ctx.fillRect(x - 158, y - 96 + i * 30, 28, 26);
    });
  } else if (l.kind === 'pass') {
    // Stone bridge over the river, above the flood line.
    ctx.fillStyle = '#adb5bd';
    roundRect(ctx, x - 170, y - 46, 340, 92, 26);
    ctx.fill();
    ctx.fillStyle = '#ced4da';
    roundRect(ctx, x - 170, y - 46, 340, 26, 13);
    ctx.fill();
    roundRect(ctx, x - 170, y + 20, 340, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(73,80,87,0.5)';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 48, y - 46);
      ctx.lineTo(x + i * 48, y + 46);
      ctx.stroke();
    }
    // Cairn marking the pass.
    ctx.fillStyle = '#868e96';
    [[0, 0, 30], [-6, -26, 23], [4, -48, 16]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(x - 220 + dx, y - 70 + dy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (l.kind === 'dam') {
    drawIceDam(ctx, state, x, y);
  } else if (l.kind === 'terraces') {
    // A small field shelter and waiting villagers' sacks.
    drawHouse(ctx, x + 250, y - 300, 120, '#f08c00');
  }
}

function drawSignpost(ctx, x, y, zoom) {
  shadow(ctx, x + 8, y + 66, 40, 11);
  ctx.fillStyle = C.woodDark;
  ctx.fillRect(x - 8, y - 92, 16, 158);
  const board = (dy, dir, text, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    const w = 208;
    ctx.moveTo(x, y + dy - 27);
    ctx.lineTo(x + dir * (w - 34), y + dy - 27);
    ctx.lineTo(x + dir * w, y + dy);
    ctx.lineTo(x + dir * (w - 34), y + dy + 27);
    ctx.lineTo(x, y + dy + 27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(26, 15 / zoom)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + dir * w * 0.48, y + dy + 1);
  };
  board(-66, 1, 'FORD: FAST', '#e8590c');
  board(-8, -1, 'HIGH PASS: SAFE', '#1971c2');
}

function drawIceDam(ctx, state, x, y) {
  // The reservoir held back behind the ice.
  ellipse(ctx, x + 60, y - 190, 430, 150, '#a5ddf5');
  ellipse(ctx, x + 60, y - 190, 360, 112, '#c8ecfb');
  // Ice blocks wedged across the gorge.
  const blocks = 7;
  for (let i = 0; i < blocks; i++) {
    const bx = x - 300 + i * 96;
    const by = y + Math.sin(i * 1.7) * 26;
    ctx.fillStyle = i % 2 ? '#dff3fd' : '#bfe7fa';
    roundRect(ctx, bx, by - 78, 104, 156, 20);
    ctx.fill();
    ctx.strokeStyle = '#8fd0f2';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(ctx, bx + 12, by - 66, 44, 26, 12);
    ctx.fill();
  }
  // The crack: a jagged dark line that grows with iceDam.crack.
  const crack = state.iceDam.crack / 100;
  ctx.strokeStyle = '#1864ab';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  let cx = x - 40, cy = y - 86;
  ctx.moveTo(cx, cy);
  const steps = Math.max(2, Math.round(crack * 9));
  for (let i = 1; i <= steps; i++) {
    cx += (i % 2 ? 34 : -26) * (0.6 + crack);
    cy += 19;
    ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  // Meltwater jets where the ice is failing.
  if (crack > 0.45) {
    ctx.strokeStyle = 'rgba(77,184,232,0.85)';
    ctx.lineWidth = 9;
    for (let i = 0; i < 3; i++) {
      const jx = x - 120 + i * 110;
      ctx.beginPath();
      ctx.moveTo(jx, y + 60);
      ctx.quadraticCurveTo(jx + 16, y + 130, jx - 8, y + 196 + Math.sin(state.time * 6 + i) * 14);
      ctx.stroke();
    }
  }
}

export function drawSack(ctx, x, y, s = 1) {
  shadow(ctx, x, y + 20 * s, 30 * s, 9 * s);
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(x, y, 30 * s, 34 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c99a3f';
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.fillStyle = '#c99a3f';
  ctx.beginPath();
  ctx.ellipse(x, y - 30 * s, 13 * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,78,40,0.55)';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(x - 18 * s, y + 4 * s);
  ctx.lineTo(x + 18 * s, y + 4 * s);
  ctx.stroke();
}

function drawOx(ctx, x, y, angle, phase, moving) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  shadow(ctx, 4, 30, 74, 18);
  const step = moving ? Math.sin(phase) * 12 : 0;
  ctx.strokeStyle = '#7a4e28';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  [[-42, 18, step], [-42, -16, -step], [40, 18, -step], [40, -16, step]].forEach(([lx, ly, off]) => {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + off, ly + 34);
    ctx.stroke();
  });
  // Body, hump and a cheerful blanket.
  ctx.fillStyle = '#b07a45';
  ctx.beginPath();
  ctx.ellipse(0, 0, 76, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96622f';
  ctx.beginPath();
  ctx.ellipse(34, -16, 34, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.roofRed;
  roundRect(ctx, -34, -34, 62, 52, 12);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.fillRect(-34, -12, 62, 9);
  // Head with horns and ears.
  ctx.fillStyle = '#c08a52';
  ctx.beginPath();
  ctx.ellipse(88, 2, 36, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b4a0';
  ctx.beginPath();
  ctx.ellipse(112, 10, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f1e4d0';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(72, -24);
  ctx.quadraticCurveTo(56, -52, 34, -50);
  ctx.moveTo(72, 28);
  ctx.quadraticCurveTo(56, 56, 34, 54);
  ctx.stroke();
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(92, -10, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96622f';
  ctx.beginPath();
  ctx.arc(118, 6, 3.6, 0, Math.PI * 2);
  ctx.arc(118, 16, 3.6, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#7a4e28';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-74, -6);
  ctx.quadraticCurveTo(-96, 18, -88 + Math.sin(phase * 0.7) * 8, 44);
  ctx.stroke();
  ctx.restore();
}

function drawCart(ctx, state, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  shadow(ctx, 0, 44, 96, 20);
  // Shafts toward the ox.
  ctx.strokeStyle = C.woodDark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(58, -30);
  ctx.lineTo(168, -22);
  ctx.moveTo(58, 34);
  ctx.lineTo(168, 26);
  ctx.stroke();
  // Bed and rails.
  ctx.fillStyle = C.wood;
  roundRect(ctx, -92, -54, 168, 108, 14);
  ctx.fill();
  ctx.fillStyle = '#b9834f';
  roundRect(ctx, -84, -46, 152, 92, 10);
  ctx.fill();
  ctx.strokeStyle = C.woodDark;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-84 + i * 50, -46);
    ctx.lineTo(-84 + i * 50, 46);
    ctx.stroke();
  }
  // The seed sacks, if loaded. They darken as grainDryness falls.
  if (state.grainLoaded) {
    const wet = 1 - state.grainDryness / 100;
    const spots = [[-52, -24], [-6, -26], [40, -22], [-52, 22], [-6, 24], [40, 20]];
    for (const [sx, sy] of spots) {
      ctx.fillStyle = wet > 0.25 ? '#c9a35c' : '#e9c46a';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 30, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c99a3f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#a97c2f';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Wheels with spokes; a damaged cart wobbles and lists.
  const list = state.cartDamage > 55 ? Math.sin(state.time * 9) * 3 : 0;
  for (const wy of [-62, 62]) {
    ctx.save();
    ctx.translate(-8, wy + list);
    ctx.rotate(state.cart.wheelPhase);
    ctx.strokeStyle = C.woodDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
    }
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawCharacter(ctx, x, y, facing, phase, seated = false) {
  shadow(ctx, x, y + (seated ? 30 : 44), 30, 10);
  const bob = seated ? Math.sin(phase * 1.4) * 2.5 : Math.abs(Math.sin(phase)) * -4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing, 1);
  if (!seated) {
    const step = Math.sin(phase) * 13;
    ctx.strokeStyle = '#3d5a80';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(step, 44);
    ctx.moveTo(0, 16);
    ctx.lineTo(-step, 44);
    ctx.stroke();
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.ellipse(step + 4, 47, 11, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(-step + 4, 47, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Red coat, cream scarf, arms.
  ctx.fillStyle = C.roofRed;
  roundRect(ctx, -21, -26, 42, seated ? 44 : 50, 15);
  ctx.fill();
  ctx.fillStyle = '#c9402a';
  roundRect(ctx, -21, 2, 42, 10, 5);
  ctx.fill();
  ctx.strokeStyle = C.roofRed;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  const armSwing = seated ? 6 : Math.sin(phase) * 11;
  ctx.beginPath();
  ctx.moveTo(-16, -16);
  ctx.lineTo(-26, 12 + armSwing * 0.4);
  ctx.moveTo(16, -16);
  ctx.lineTo(seated ? 34 : 26, seated ? 2 : 12 - armSwing * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(-27, 15 + armSwing * 0.4, 7, 0, Math.PI * 2);
  ctx.arc(seated ? 37 : 27, seated ? 2 : 15 - armSwing * 0.4, 7, 0, Math.PI * 2);
  ctx.fill();
  // Head, hair, hat with a gold bell.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(0, -44, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c3a21';
  ctx.beginPath();
  ctx.arc(-4, -52, 19, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = '#2f9e44';
  ctx.beginPath();
  ctx.ellipse(0, -60, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, -17, -82, 34, 24, 9);
  ctx.fill();
  ctx.fillStyle = C.gold;
  ctx.beginPath();
  ctx.arc(17, -58, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(8, -44, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b5651d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(9, -36, 6, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,143,171,0.65)';
  ctx.beginPath();
  ctx.arc(14, -37, 5, 0, Math.PI * 2);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#fff3bf';
  roundRect(ctx, -17, -29, 34, 11, 5);
  ctx.fill();
  ctx.restore();
}

function drawVehicleAndPlayer(ctx, state) {
  const p = state.player;
  const moving = Math.hypot(p.vx, p.vy) > 1;
  if (p.mounted) {
    const a = state.cart.angle;
    const oxX = state.cart.x + Math.cos(a) * 215;
    const oxY = state.cart.y + Math.sin(a) * 215;
    drawCart(ctx, state, state.cart.x, state.cart.y, a);
    drawOx(ctx, oxX, oxY, a, p.walkPhase, moving);
    drawCharacter(ctx, state.cart.x + Math.cos(a) * 66, state.cart.y + Math.sin(a) * 66 - 26, Math.cos(a) < 0 ? -1 : 1, p.walkPhase, true);
  } else {
    drawCart(ctx, state, state.cart.x, state.cart.y, state.cart.angle);
    const a = state.cart.angle;
    drawOx(ctx, state.cart.x + Math.cos(a) * 215, state.cart.y + Math.sin(a) * 215, a, state.time * 2, false);
    drawCharacter(ctx, p.x, p.y, p.facing, p.walkPhase, false);
  }
}

export function drawWorld(ctx, state, camera) {
  drawGround(ctx, state);
  drawTerraces(ctx);
  drawRiver(ctx, state);
  drawRoads(ctx, state);
  // Trees behind buildings, sorted so nearer ones overlap naturally.
  const sorted = [...scenery.trees].sort((a, b) => a.y - b.y);
  for (const t of sorted) if (t.y < 1250) drawTree(ctx, t);
  for (const l of landmarks) drawLandmark(ctx, state, l, camera.zoom);
  for (const t of sorted) if (t.y >= 1250) drawTree(ctx, t);
  drawVehicleAndPlayer(ctx, state);
  // Labels last, above everything, with a small stem dot at the place.
  const labelY = {
    seedBarn: -205, mill: -185, bellTower: -285, village: 205, smithy: -205,
    signpost: 150, ford: -175, highPass: -135, iceDam: 195, terraces: -355,
  };
  for (const l of landmarks) {
    drawLabel(ctx, l.name, l.x, l.y + (labelY[l.id] ?? -160), camera.zoom,
      l.id === 'iceDam' ? C.warning : C.ink);
  }
  // Objective marker: a bouncing gold arrow over the current goal.
  const goalId = !state.grainLoaded ? 'seedBarn'
    : state.delivered ? null
    : state.crossedRiver ? 'terraces'
    : state.stageIndex >= 2 ? 'signpost' : 'village';
  if (goalId) {
    const g = landmarkById(goalId);
    const bounce = Math.sin(state.time * 3.4) * 12;
    ctx.fillStyle = C.gold;
    ctx.strokeStyle = '#e8590c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    const gy = g.y - 300 + bounce;
    ctx.moveTo(g.x - 26, gy);
    ctx.lineTo(g.x + 26, gy);
    ctx.lineTo(g.x, gy + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
