// Deterministic screenshot staging (?shot=1..4): each shot composes one
// idea - the valley and the job, the village systems, the forced choice,
// the delivery report - with the simulation frozen at a fixed moment.

import { computeDeliveryGrade } from './state.js';

export function stageShot(state, shot) {
  if (![1, 2, 3, 4].includes(shot)) return null;
  state.time = 42;
  state.paused = true;
  const p = state.player;

  const common = () => {
    state.grainLoaded = true;
    state.grainSacks = 12;
    state.coins = 10;
  };

  if (shot === 1) {
    // Cover: the whole thaw valley, cart on the road, route and labels.
    common();
    state.stageIndex = 1;
    state.iceDam.crack = 38;
    state.meltwaterLevel = 0.42;
    state.fodder = 68;
    state.cartDamage = 12;
    state.grainDryness = 100;
    p.mounted = true;
    p.x = 1010; p.y = 1195;
    state.cart.x = 1010; state.cart.y = 1225; state.cart.angle = -0.08;
    state.hidePrompt = true;
    return { x: 1650, y: 985, zoom: 0.36 };
  }
  if (shot === 2) {
    // Village and mill, on foot beside the cart: fodder, damage, grain.
    common();
    state.stageIndex = 1;
    state.iceDam.crack = 47;
    state.meltwaterLevel = 0.5;
    state.fodder = 54;
    state.cartDamage = 34;
    state.grainDryness = 96;
    p.mounted = false;
    p.x = 1015; p.y = 1205; p.facing = 1;
    state.cart.x = 800; state.cart.y = 1405; state.cart.angle = 0.15;
    state.toast = 'Fodder +35. The ox approves.';
    state.toastUntil = 999;
    return { x: 960, y: 1215, zoom: 0.9 };
  }
  if (shot === 3) {
    // The forced choice at the crossroads: rising ford vs the high pass.
    common();
    state.stageIndex = 2;
    state.iceDam.crack = 78;
    state.meltwaterLevel = 0.72;
    state.fodder = 48;
    state.cartDamage = 22;
    state.grainDryness = 100;
    p.mounted = true;
    p.x = 1560; p.y = 1250;
    state.cart.x = 1560; state.cart.y = 1280; state.cart.angle = -0.06;
    state.hidePrompt = true;
    state.banner = 'Ice dam near breaking! The ford will close soon!';
    state.bannerUntil = 999;
    return { x: 1950, y: 930, zoom: 0.6 };
  }
  if (shot === 4) {
    // Delivery grade report and the valley log over the terrace fields.
    common();
    state.stageIndex = 5;
    state.iceDam.crack = 58;
    state.meltwaterLevel = 0.64;
    state.fodder = 44;
    state.cartDamage = 10;
    state.grainDryness = 96;
    state.routeChosen = 'highPass';
    state.crossedRiver = true;
    state.delivered = true;
    state.finished = true;
    state.coins = 30;
    state.deliveryGrade = computeDeliveryGrade(state);
    state.valleyLog = [
      'First thaw morning. The bell rang twice: dam cracking.',
      'Loaded 12 sacks of spring seed at the barn.',
      'Bought a fodder sack at the Thaw Mill.',
      'Chose the high pass: slow, rough, and dry.',
      'Across the river. The terraces are in sight.',
      `Delivered 12 sacks to the terraces. Grade ${state.deliveryGrade.grade}.`,
    ];
    p.mounted = true;
    p.x = 2620; p.y = 1080;
    state.cart.x = 2620; state.cart.y = 1110; state.cart.angle = -0.25;
    return { x: 2740, y: 960, zoom: 0.8 };
  }
  return null;
}
