# Frostbell Valley: First Thaw

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/AstraNex325/frostbell-valley-first-thaw/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/AstraNex325/frostbell-valley-first-thaw/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

Drive the seed-grain ox-cart up the thaw road before the ice dam breaks.

Frostbell Valley is waking from winter. The spring seed grain sits in the low
barn, the terrace fields wait high across the meltwater river, and the ice
dam above the valley is cracking a little wider every minute. You are the
driver. Load the cart, cross the valley, and make the one choice the thaw
forces on everyone: the fast ford, where rising meltwater can soak the seed,
or the slow high pass, where rough ground shakes the cart and the ox eats
through its fodder.

## How to play

Open `game/index.html` in a browser (or run `node serve.ts` and visit
http://localhost:8080). No build step, no network requests.

- **WASD / arrow keys / click** - walk, or drive when mounted
- **F** (or Space) - mount / dismount the ox-cart
- **E** - use a landmark: load grain at the Seed Barn, buy fodder at the
  Thaw Mill, repair at the Smithy, ask at the Bell Tower, deliver at the
  Terrace Fields
- **Shift** - hurry (faster, but the ox tires and eats more)
- **L** - open the valley log, the season journal of your run

## The valley

A large scrolling map crossed on foot and by ox-cart, with named landmarks:
the Seed Barn, the Thaw Mill, Frostbell Village and its Bell Tower, the
Smithy, the Thaw Crossroads signpost, the Meltwater Ford, the High Pass
stone bridge, the Ice Dam, and the Terrace Fields. Both routes are drawn on
the map - gold for the ford, blue for the high pass.

## Interlocking systems

- **Ice dam crack** - climbs all run; at 100% the dam breaks and the low
  road floods.
- **Meltwater level** - follows the crack, deepens the ford, soaks grain
  carried through deep water, and finally closes the ford entirely.
- **The forced choice** - ford (fast, grain dryness at risk) versus high
  pass (slow, rough, fodder-hungry, but dry).
- **Cart damage** - rough scree and off-road driving shake the cart apart;
  the Smithy repairs it for coins.
- **Ox fodder and stamina** - driving and hurrying consume fodder; a hungry
  ox plods. The Thaw Mill sells fodder sacks.
- **Grain dryness** - soaked seed sows a thin field.
- **Delivery grade** - an end-of-run report card (S to D) from dryness,
  cart condition, fodder to spare, and time in hand.
- **Valley log** - a season journal that records every choice you make.

## Layout

- `game/` - the static browser game (`index.html` plus ES modules in
  `game/src/`: world, state systems, render, HUD, input, sound, shots)
- `screenshots/` - four staged shots (`?shot=1..4` in the game)
- `main.ts` / `serve.ts` / `vendor/` - the make.fun kit entry and local server
