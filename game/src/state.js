// The whole evening in one object: clock, purse, creel, gear and the line.
// Modes: title -> idle -> charging -> flying -> waiting -> bite -> reeling
//        -> caught / escaped -> idle ... -> dayEnd. Panels float above idle.

import { DAY_SECONDS, GOAL_COINS, START_COINS, phaseAt } from './config.js';
import { makeRng } from './random.js';

export function createState(seed) {
  return {
    seed,
    rng: makeRng(seed),
    mode: 'title', // title | idle | charging | flying | waiting | bite | reeling | caught | dayEnd
    panel: null, // null | 'log' | 'shop' | 'help'
    time: 0, // seconds since the evening began
    dayLeft: DAY_SECONDS,
    coins: START_COINS,
    earned: 0, // coins the stall has paid for fish today
    goal: GOAL_COINS,
    won: false,
    freeFishing: false, // after the verdict, keep casting if you like
    casts: 0,
    hooked: 0,
    escaped: 0,
    snapped: 0,
    creel: [], // {speciesId, name, rarity, sizeCm, coins, zone, phase, at}
    seen: {}, // speciesId -> best sizeCm caught
    gear: { rod: 0, reel: 0, line: 0, lantern: 0 },
    bait: { worm: 99, grub: 0, lure: 0 },
    baitId: 'worm',
    spotId: 'shallows',
    power: 0, // cast charge 0..1
    powerDir: 1,
    bobber: null, // {x, y, vx, vy, splash}
    zone: null, // zone the bobber landed in
    wait: null, // {biteIn, nibbles, nibbleAt, fish}
    bite: null, // {windowLeft, fish}
    fight: null, // the reeling minigame, see fishing.js
    lastCatch: null,
    message: '',
    messageUntil: 0,
    lean: 0, // -1 left, +1 right, from A/D or the mouse
    muted: false,
    shot: null, // screenshot pose name, freezes the clock
  };
}

export function dayFraction(state) {
  return Math.min(1, Math.max(0, 1 - state.dayLeft / DAY_SECONDS));
}

export function currentPhase(state) {
  return phaseAt(dayFraction(state));
}

export function say(state, text, seconds = 2.6) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function bestCatch(state) {
  let best = null;
  for (const fish of state.creel) if (!best || fish.coins > best.coins) best = fish;
  return best;
}

export function dayWorth(state) {
  return state.creel.reduce((sum, fish) => sum + fish.coins, 0);
}
