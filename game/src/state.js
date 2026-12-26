// The interlocking systems of the thaw, in one state object:
//
//   iceDam.crack        0..100, climbs all run; at 100 the dam breaks
//   meltwaterLevel      follows the crack; floods the ford, then the low road
//   fodder / oxStamina  driving and hurrying eat fodder; an empty ox stops
//   cartDamage          rough ground shakes the cart; the smithy repairs it
//   grainDryness        soaked seed sows poorly; the ford is the risk
//   coins               earned for small errands, spent on fodder and repairs
//   deliveryGrade       the end-of-run report card, from all of the above
//   valleyLog           the season journal: every choice, written down

import { STAGES, TUNING } from './config.js';
import { landmarkById, inFord, onBridge, onRoughGround, nearRoad } from './world.js';

export function createGameState() {
  return {
    time: 0,
    stageIndex: 0,
    player: { x: 470, y: 1620, vx: 0, vy: 0, facing: 1, walkPhase: 0, mounted: false },
    cart: { x: 400, y: 1660, angle: -0.4, wheelPhase: 0 },
    grainLoaded: false,
    grainSacks: 0,
    grainDryness: 100,
    fodder: 72,
    oxStamina: 100,
    cartDamage: 8,
    coins: 14,
    iceDam: { crack: 12, broken: false, warnedAt: 0 },
    meltwaterLevel: 0.16,
    routeChosen: null, // 'ford' | 'highPass'
    crossedRiver: false,
    delivered: false,
    deliveryGrade: null,
    valleyLog: [
      'First thaw morning. The bell rang twice: the ice dam is cracking.',
      'Seed grain waits at the low barn. The terraces must sow this week.',
    ],
    toast: '',
    toastUntil: 0,
    banner: '',
    bannerUntil: 0,
    showLog: false,
    paused: false,
    finished: false,
  };
}

export function currentStage(state) {
  return STAGES[state.stageIndex];
}

export function logToValley(state, line) {
  state.valleyLog.push(line);
  if (state.valleyLog.length > 9) state.valleyLog.shift();
}

export function showToast(state, text, seconds = 3.2) {
  state.toast = text;
  state.toastUntil = state.time + seconds;
}

export function showBanner(state, text, seconds = 4) {
  state.banner = text;
  state.bannerUntil = state.time + seconds;
}

function advanceStage(state, id) {
  const idx = STAGES.findIndex((s) => s.id === id);
  if (idx > state.stageIndex) state.stageIndex = idx;
}

// One simulation step. `input` is {x, y, hurry} in -1..1; movement, the dam,
// the meltwater and every resource tick here so render stays pure drawing.
export function updateSystems(state, input, dt) {
  state.time += dt;
  const p = state.player;

  // --- the ice dam and the meltwater it holds back ---
  if (!state.iceDam.broken && !state.finished) {
    state.iceDam.crack = Math.min(100, state.iceDam.crack + (100 / TUNING.damCrackSeconds) * dt);
    if (state.iceDam.crack >= 55 && state.iceDam.warnedAt < 55) {
      state.iceDam.warnedAt = 55;
      showBanner(state, 'The ice dam groans - meltwater is rising at the ford!');
      logToValley(state, 'Mid-morning: the dam crack widened. The ford runs faster.');
    }
    if (state.iceDam.crack >= 82 && state.iceDam.warnedAt < 82) {
      state.iceDam.warnedAt = 82;
      showBanner(state, 'Ice dam near breaking! The ford will close soon!');
      logToValley(state, 'The bell rang again. Nobody crosses the low road after this.');
    }
    if (state.iceDam.crack >= 100) {
      state.iceDam.broken = true;
      showBanner(state, 'THE ICE DAM HAS BROKEN - the low road is flooding!', 6);
      logToValley(state, 'The dam broke with a sound like the whole valley sighing.');
    }
  }
  const targetWater = state.iceDam.broken ? 1 : 0.1 + (state.iceDam.crack / 100) * 0.85;
  state.meltwaterLevel += (targetWater - state.meltwaterLevel) * Math.min(1, dt * 0.25);

  // --- movement: on foot, or driving the ox-cart ---
  const moving = Math.hypot(input.x, input.y) > 0.1;
  const hurry = input.hurry && state.fodder > 0 && state.oxStamina > 4;
  let speed = p.mounted ? TUNING.cartSpeed : TUNING.walkSpeed;
  if (hurry) speed *= TUNING.hurryMultiplier;
  if (p.mounted && state.fodder <= 0) speed *= 0.35; // a hungry ox plods
  if (p.mounted && state.cartDamage >= 85) speed *= 0.5; // a broken cart limps

  if (moving) {
    const len = Math.hypot(input.x, input.y);
    const nx = input.x / len, ny = input.y / len;
    p.x += nx * speed * dt;
    p.y += ny * speed * dt;
    p.facing = nx < -0.15 ? -1 : nx > 0.15 ? 1 : p.facing;
    p.walkPhase += dt * (p.mounted ? 6 : 10);
    if (p.mounted) {
      state.cart.x = p.x - nx * 8;
      state.cart.y = p.y + 26;
      state.cart.angle = Math.atan2(ny, nx);
      state.cart.wheelPhase += dt * speed * 0.05;
    }
  }
  p.x = Math.max(40, Math.min(3260, p.x));
  p.y = Math.max(40, Math.min(2010, p.y));
  if (!p.mounted) {
    // The cart stays where you left it; the ox waits patiently.
  } else {
    state.cart.x = p.x;
    state.cart.y = p.y + 30;
  }

  // The river pushes back unless you are at the ford or on the high bridge.
  const focusX = p.mounted ? state.cart.x : p.x;
  const focusY = p.mounted ? state.cart.y : p.y;
  const { inRiver } = riverCheck(focusX, focusY);
  if (inRiver && !inFord(focusX, focusY) && !onBridge(focusX, focusY)) {
    showToast(state, 'Too deep and fast here - cross at the ford or the high bridge.', 1.6);
    p.x -= input.x * speed * dt * 1.4;
    p.y -= input.y * speed * dt * 1.4;
  }
  if (inFord(focusX, focusY) && state.meltwaterLevel >= TUNING.fordClosedDepth && !state.crossedRiver) {
    showToast(state, 'The ford is under water! Take the high pass.', 2);
    p.x -= input.x * speed * dt * 1.4;
  }

  // --- fodder, stamina, cart damage, grain dryness ---
  if (p.mounted && moving) {
    const eat = hurry ? TUNING.hurryFodderPerSecond : TUNING.fodderPerSecond;
    state.fodder = Math.max(0, state.fodder - eat * dt);
    state.oxStamina = Math.max(0, state.oxStamina - (hurry ? 3.2 : 0.7) * dt);
    if (onRoughGround(focusX, focusY) || !nearRoad(focusX, focusY)) {
      const rough = onRoughGround(focusX, focusY) ? 1 : 0.35;
      state.cartDamage = Math.min(100, state.cartDamage + TUNING.roughDamagePerSecond * rough * dt);
    }
  } else {
    state.oxStamina = Math.min(100, state.oxStamina + 2.4 * dt);
  }

  if (state.grainLoaded && inFord(focusX, focusY) && state.meltwaterLevel > TUNING.fordSafeDepth) {
    const soak = (state.meltwaterLevel - TUNING.fordSafeDepth) * 26 * dt;
    if (state.grainDryness > 40) {
      state.grainDryness = Math.max(40, state.grainDryness - soak);
      showToast(state, 'Meltwater is soaking the seed sacks!', 1.4);
    }
  }

  // --- stage progress from where the cart actually is ---
  if (state.grainLoaded) advanceStage(state, 'village');
  const signpost = landmarkById('signpost');
  if (state.grainLoaded && Math.hypot(p.x - signpost.x, p.y - signpost.y) < 260) {
    advanceStage(state, 'choice');
  }
  if (!state.routeChosen && state.grainLoaded) {
    if (inFord(focusX, focusY)) {
      state.routeChosen = 'ford';
      advanceStage(state, 'cross');
      logToValley(state, 'Chose the ford: fast water, faster road.');
    } else if (p.y < 560 && p.x > 1750) {
      state.routeChosen = 'highPass';
      advanceStage(state, 'cross');
      logToValley(state, 'Chose the high pass: slow, rough, and dry.');
    }
  }
  if (state.grainLoaded && focusX > 2280 && !state.crossedRiver) {
    state.crossedRiver = true;
    advanceStage(state, 'deliver');
    logToValley(state, 'Across the river. The terraces are in sight.');
    showToast(state, 'Across! Now up to the Terrace Fields.');
  }
}

function riverCheck(x, y) {
  // Local require-free check mirroring world.inRiver, kept here so the
  // systems file reads top-to-bottom without a second import block.
  const center = 2050 + Math.sin(y / 420) * 90 + Math.sin(y / 173) * 28;
  return { inRiver: Math.abs(x - center) < 95 };
}

// Context action (E) at the nearest landmark service, plus mount toggle (F).
export function nearestService(state) {
  const p = state.player;
  let best = null;
  for (const id of ['seedBarn', 'mill', 'bellTower', 'smithy', 'terraces']) {
    const l = landmarkById(id);
    const d = Math.hypot(p.x - l.x, p.y - l.y);
    if (d < 240 && (!best || d < best.d)) best = { landmark: l, d };
  }
  return best;
}

export function interact(state) {
  const near = nearestService(state);
  if (!near) {
    showToast(state, 'Nothing to do here. Follow the dashed route.');
    return;
  }
  const { landmark } = near;
  if (landmark.service === 'load') {
    if (state.grainLoaded) return showToast(state, 'The cart already carries the seed grain.');
    state.grainLoaded = true;
    state.grainSacks = 12;
    state.grainDryness = 100;
    advanceStage(state, 'village');
    logToValley(state, 'Loaded 12 sacks of spring seed at the barn.');
    showToast(state, 'Seed grain loaded: 12 sacks, bone dry. Press F to drive.');
  } else if (landmark.service === 'fodder') {
    if (state.coins < TUNING.fodderCostCoins) return showToast(state, 'Not enough coins for a fodder sack.');
    state.coins -= TUNING.fodderCostCoins;
    state.fodder = Math.min(100, state.fodder + TUNING.fodderPerSack);
    logToValley(state, 'Bought a fodder sack at the Thaw Mill.');
    showToast(state, `Fodder +${TUNING.fodderPerSack}. The ox approves.`);
  } else if (landmark.service === 'repair') {
    if (state.cartDamage < 5) return showToast(state, 'The cart is sound. The smith waves you on.');
    if (state.coins < TUNING.repairCostCoins) return showToast(state, 'Repairs cost 6 coins.');
    state.coins -= TUNING.repairCostCoins;
    state.cartDamage = 0;
    logToValley(state, 'The smithy trued the wheels and re-shod the ox.');
    showToast(state, 'Cart repaired, wheels true again.');
  } else if (landmark.service === 'bell') {
    const left = Math.max(0, Math.round((100 - state.iceDam.crack) / 100 * TUNING.damCrackSeconds / 60));
    showToast(state, `The bell-keeper reckons the dam holds about ${left} more minutes.`, 4);
    logToValley(state, 'Asked at the bell tower about the dam.');
  } else if (landmark.service === 'deliver') {
    if (!state.grainLoaded) return showToast(state, 'The terraces need the seed grain from the barn first.');
    if (state.delivered) return showToast(state, 'Already delivered. The sowing has begun.');
    deliverGrain(state);
  }
}

export function toggleMount(state) {
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    p.x = state.cart.x + 70;
    p.y = state.cart.y + 10;
    showToast(state, 'On foot. The ox waits with the cart.');
  } else {
    if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) > 220) {
      return showToast(state, 'The cart is too far away - walk back to it.');
    }
    p.mounted = true;
    p.x = state.cart.x;
    p.y = state.cart.y - 30;
    showToast(state, state.grainLoaded ? 'Driving the seed cart. Mind the meltwater.' : 'Driving the empty cart.');
  }
}

// deliveryGrade: the report card. Dry grain, a sound cart, fodder to spare
// and time in hand all count; a soaked load sows a thin field.
export function computeDeliveryGrade(state) {
  const timeLeft = Math.max(0, 100 - state.iceDam.crack);
  const score = Math.round(
    state.grainDryness * 0.45 +
    (100 - state.cartDamage) * 0.2 +
    state.fodder * 0.15 +
    timeLeft * 0.2,
  );
  const grade = score >= 88 ? 'S' : score >= 76 ? 'A' : score >= 62 ? 'B' : score >= 48 ? 'C' : 'D';
  const verdict =
    grade === 'S' ? 'A first-thaw legend. Every sack dry, the valley sows on time.'
    : grade === 'A' ? 'Fine driving. The terraces will be green by midsummer.'
    : grade === 'B' ? 'Delivered. A little damp, a little late, but sown.'
    : grade === 'C' ? 'It arrived. The seed will need luck and good rain.'
    : 'Barely a harvest in it - but the valley tries anyway.';
  return { score, grade, verdict, timeLeft: Math.round(timeLeft) };
}

export function deliverGrain(state) {
  state.delivered = true;
  state.finished = true;
  state.deliveryGrade = computeDeliveryGrade(state);
  advanceStage(state, 'done');
  state.coins += 20;
  logToValley(state, `Delivered ${state.grainSacks} sacks to the terraces. Grade ${state.deliveryGrade.grade}.`);
  logToValley(state, 'First furrows turned before the meltwater reached the low road.');
  showBanner(state, 'Seed grain delivered to the Terrace Fields!', 6);
}
