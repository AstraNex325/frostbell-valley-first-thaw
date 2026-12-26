// Frostbell Valley: First Thaw - entry point. Wires input, systems,
// rendering and the HUD; the camera follows the cart across the valley.

import { createGameState, updateSystems, interact, toggleMount, currentStage } from './state.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { drawHud, drawValleyLog, drawDeliveryReport } from './hud.js';
import { stageShot } from './shots.js';
import { sound } from './sound.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const state = createGameState();
const params = new URLSearchParams(location.search);
const shotCamera = stageShot(state, Number(params.get('shot')) || 0);

const camera = shotCamera ?? { x: state.player.x, y: state.player.y, zoom: 0.8 };
let view = { w: innerWidth, h: innerHeight, dpr: 1 };

function resize() {
  view = { w: innerWidth, h: innerHeight, dpr: Math.min(2, devicePixelRatio || 1) };
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);
  if (!shotCamera) {
    camera.zoom = Math.max(0.45, Math.min(1.05, Math.min(view.w / 1500, view.h / 900)));
  }
}
addEventListener('resize', resize);
resize();

const input = createInput(canvas, (clientX, clientY) => ({
  x: camera.x + (clientX - view.w / 2) / camera.zoom,
  y: camera.y + (clientY - view.h / 2) / camera.zoom,
}));
input.onInteract = () => {
  sound.unlock();
  const wasDelivered = state.delivered;
  const wasLoaded = state.grainLoaded;
  interact(state);
  if (!wasLoaded && state.grainLoaded) sound.load();
  if (!wasDelivered && state.delivered) sound.delivered();
};
input.onMount = () => { sound.unlock(); toggleMount(state); };
input.onToggleLog = () => { state.showLog = !state.showLog; };
canvas.addEventListener('pointerdown', () => sound.unlock());

let last = performance.now();
let lastBanner = '';
let statusStage = -1;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!state.paused) {
    const before = { x: state.player.x, y: state.player.y };
    updateSystems(state, input.vector(state.player), dt);
    state.player.vx = dt > 0 ? (state.player.x - before.x) / dt : 0;
    state.player.vy = dt > 0 ? (state.player.y - before.y) / dt : 0;
    if (state.banner && state.banner !== lastBanner && state.time < state.bannerUntil) {
      lastBanner = state.banner;
      sound.bell();
    }
    // Camera glides after the player (or the cart they are driving).
    const tx = state.player.mounted ? state.cart.x + 90 : state.player.x;
    const ty = state.player.mounted ? state.cart.y : state.player.y;
    camera.x += (tx - camera.x) * Math.min(1, dt * 3.2);
    camera.y += (ty - camera.y) * Math.min(1, dt * 3.2);
  }

  if (statusStage !== state.stageIndex) {
    statusStage = state.stageIndex;
    statusEl.textContent = currentStage(state).task;
  }

  // World pass.
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.fillStyle = '#bfe3f7';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, state, camera);

  // HUD pass, in screen space.
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawHud(ctx, state, view);
  if (state.finished) drawDeliveryReport(ctx, state, view);
  if (state.showLog || state.finished) {
    drawValleyLog(ctx, state, view, view.w - 556, 124, 540);
  }
}
requestAnimationFrame(frame);

// Exposed for automated play tests; harmless in normal play.
window.__frostbell = { state, interact, toggleMount, camera };
