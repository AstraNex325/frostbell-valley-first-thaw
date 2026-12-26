// Screen-space HUD: the task, the dam gauge, and every resource the choice
// depends on - big, bright and readable at thumbnail size. Also the valley
// log journal panel and the delivery grade report.

import { PALETTE as C } from './config.js';
import { currentStage, nearestService } from './state.js';
import { roundRect } from './render.js';
import { routePlanner } from './world.js';

function panel(ctx, x, y, w, h, alpha = 0.94) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = C.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, frac, color, dangerBelow = null) {
  ctx.fillStyle = '#e7f0f5';
  roundRect(ctx, x, y, w, 14, 7);
  ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = dangerBelow !== null && f < dangerBelow ? C.warning : color;
  if (f > 0.02) {
    roundRect(ctx, x, y, Math.max(14, w * f), 14, 7);
    ctx.fill();
  }
}

export function drawHud(ctx, state, view) {
  const { w } = view;
  // Title + task, top-left.
  panel(ctx, 16, 14, Math.min(560, w - 32), 96);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.ink;
  ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('FROSTBELL VALLEY: FIRST THAW', 34, 48);
  ctx.fillStyle = '#e8590c';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(currentStage(state).task, 34, 80);
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.grainLoaded ? `Seed grain: ${state.grainSacks} sacks on the cart` : 'The cart is empty - load up at the barn', 34, 102);

  // Ice dam gauge, top-right: the clock of the whole game.
  const gw = 330;
  const gx = w - gw - 16;
  panel(ctx, gx, 14, gw, 96);
  ctx.fillStyle = C.ink;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(state.iceDam.broken ? 'ICE DAM: BROKEN' : 'ICE DAM CRACK', gx + 18, 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.iceDam.crack > 75 ? C.warning : C.inkSoft;
  ctx.fillText(`${Math.round(state.iceDam.crack)}%`, gx + gw - 18, 42);
  ctx.textAlign = 'left';
  bar(ctx, gx + 18, 52, gw - 36, state.iceDam.crack / 100, state.iceDam.crack > 75 ? C.warning : '#f08c00');
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 15px system-ui, sans-serif';
  const plan = routePlanner(state.meltwaterLevel, 0.92);
  ctx.fillText(`Meltwater at the ford: ${Math.round(state.meltwaterLevel * 100)}%  ${plan.fordOpen ? '(ford open)' : '(FORD CLOSED)'}`, gx + 18, 92);
  bar(ctx, gx + 18, 98, 0, 0, C.river); // spacing anchor, invisible

  // Resources, bottom-left: fodder, cart, grain, coins.
  const ry = view.h - 148;
  panel(ctx, 16, ry, 372, 132);
  const rows = [
    ['Ox fodder', state.fodder / 100, '#2f9e44', `${Math.round(state.fodder)}`],
    ['Cart condition', 1 - state.cartDamage / 100, '#1971c2', `${Math.round(100 - state.cartDamage)}%`],
    ['Grain dryness', state.grainDryness / 100, '#e8a013', state.grainLoaded ? `${Math.round(state.grainDryness)}%` : 'not loaded'],
  ];
  ctx.font = '700 17px system-ui, sans-serif';
  rows.forEach(([label, frac, color, value], i) => {
    const y = ry + 32 + i * 34;
    ctx.fillStyle = C.ink;
    ctx.fillText(label, 34, y + 5);
    bar(ctx, 172, y - 8, 128, frac, color, 0.28);
    ctx.fillStyle = C.inkSoft;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(value, 310, y + 5);
    ctx.font = '700 17px system-ui, sans-serif';
  });
  ctx.fillStyle = C.ink;
  ctx.fillText(`Coins: ${state.coins}`, 34, ry + 122);
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(state.player.mounted ? 'Driving the ox-cart' : 'On foot (F: drive the cart)', 150, ry + 122);

  // Controls hint, bottom-right.
  ctx.font = '600 15px system-ui, sans-serif';
  const hint = 'WASD / click: move   Shift: hurry   F: mount   E: use   L: valley log';
  const hw = ctx.measureText(hint).width + 36;
  panel(ctx, w - hw - 16, view.h - 56, hw, 40, 0.88);
  ctx.fillStyle = C.inkSoft;
  ctx.fillText(hint, w - hw + 2, view.h - 31);

  // Context prompt above the hint when a service is in reach.
  const near = nearestService(state);
  if (near && !state.finished && !state.hidePrompt) {
    const verbs = {
      load: 'E: load the seed grain', fodder: 'E: buy fodder (4 coins)',
      repair: 'E: repair the cart (6 coins)', bell: 'E: ask about the dam',
      deliver: 'E: deliver the seed grain',
    };
    const text = `${near.landmark.name} - ${verbs[near.landmark.service]}`;
    ctx.font = '800 19px system-ui, sans-serif';
    const tw = ctx.measureText(text).width + 40;
    panel(ctx, (w - tw) / 2, view.h - 112, tw, 44);
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, view.h - 83);
    ctx.textAlign = 'left';
  }

  // Toast.
  if (state.toast && state.time < state.toastUntil) {
    ctx.font = '700 19px system-ui, sans-serif';
    const tw = ctx.measureText(state.toast).width + 44;
    panel(ctx, (w - tw) / 2, 128, tw, 46);
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, w / 2, 158);
    ctx.textAlign = 'left';
  }

  // Warning banner.
  if (state.banner && state.time < state.bannerUntil) {
    ctx.font = '800 24px system-ui, sans-serif';
    const tw = ctx.measureText(state.banner).width + 56;
    ctx.fillStyle = 'rgba(228,87,61,0.95)';
    roundRect(ctx, (w - tw) / 2, 186, tw, 54, 16);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, w / 2, 221);
    ctx.textAlign = 'left';
  }
}

export function drawValleyLog(ctx, state, view, x, y, w) {
  const lines = state.valleyLog.slice(-6);
  const h = 64 + lines.length * 30;
  panel(ctx, x, y, w, h, 0.96);
  ctx.fillStyle = C.ink;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VALLEY LOG - first thaw', x + 24, y + 38);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = C.inkSoft;
  lines.forEach((line, i) => {
    ctx.fillText(wrapLine(ctx, line, w - 48), x + 24, y + 72 + i * 30);
  });
  return h;
}

function wrapLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 4 && ctx.measureText(out + '...').width > maxWidth) out = out.slice(0, -1);
  return out + '...';
}

export function drawDeliveryReport(ctx, state, view) {
  const g = state.deliveryGrade;
  if (!g) return;
  const w = 560, h = 430;
  const x = Math.max(20, view.w / 2 - w - 16), y = 124;
  panel(ctx, x, y, w, h, 0.97);
  ctx.textAlign = 'center';
  ctx.fillStyle = C.ink;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText('DELIVERY GRADE REPORT', x + w / 2, y + 52);
  ctx.fillStyle = '#e8590c';
  ctx.font = '900 110px system-ui, sans-serif';
  ctx.fillText(g.grade, x + w / 2 - 130, y + 185);
  ctx.fillStyle = C.ink;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(`${g.score} / 100`, x + w / 2 + 110, y + 150);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = C.inkSoft;
  ctx.fillText(state.routeChosen === 'ford' ? 'Route taken: the meltwater ford' : 'Route taken: the high pass', x + w / 2 + 110, y + 182);
  const rows = [
    ['Grain dryness', `${Math.round(state.grainDryness)}%`],
    ['Cart condition', `${Math.round(100 - state.cartDamage)}%`],
    ['Fodder to spare', `${Math.round(state.fodder)}`],
    ['Dam crack at delivery', `${Math.round(state.iceDam.crack)}%`],
  ];
  ctx.font = '700 20px system-ui, sans-serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 238 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink;
    ctx.fillText(label, x + 48, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8590c';
    ctx.fillText(value, x + w - 48, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = C.inkSoft;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(g.verdict, x + w / 2, y + h - 24);
  ctx.textAlign = 'left';
}
