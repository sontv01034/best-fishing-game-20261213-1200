// Screenshot poses: ?shot=hooked|cast|log|shop freezes a real game state
// mid-evening so the maker can photograph it. Same code paths as play.

import { DAY_SECONDS, SPECIES, ZONES } from './config.js';
import { SURFACE_Y } from './fishing.js';
import { say } from './state.js';

function species(id) {
  return SPECIES.find((sp) => sp.id === id);
}

function seedCreel(state) {
  const catches = [
    ['copper', 19, 16, 'Shallows', 'Golden hour'],
    ['sunspill', 10, 18, 'Shallows', 'Golden hour'],
    ['brass', 34, 52, 'Kelp Bed', 'Golden hour'],
    ['kelp', 24, 43, 'Kelp Bed', 'Dusk'],
    ['moon', 29, 60, 'Deep Channel', 'Dusk'],
    ['copper', 21, 17, 'Shallows', 'Dusk'],
    ['glass', 51, 94, 'Kelp Bed', 'Lantern dark'],
  ];
  state.creel = catches.map(([id, sizeCm, coins, zone, phase], i) => ({
    speciesId: id, name: species(id).name, rarity: species(id).rarity,
    sizeCm, coins, zone, phase, at: 40 + i * 22,
  }));
  state.seen = {};
  for (const fish of state.creel) {
    if (!state.seen[fish.speciesId] || fish.sizeCm > state.seen[fish.speciesId]) {
      state.seen[fish.speciesId] = fish.sizeCm;
    }
  }
  state.earned = state.creel.reduce((sum, fish) => sum + fish.coins, 0);
  state.coins = 40 + state.earned - 150;
  state.casts = 11;
  state.hooked = 8;
  state.escaped = 2;
  state.snapped = 1;
}

export function applyShot(state, name) {
  state.shot = name;
  seedCreel(state);
  state.gear = { rod: 1, reel: 1, line: 1, lantern: 1 };
  state.bait = { worm: 99, grub: 4, lure: 2 };
  state.baitId = 'grub';
  if (name === 'hooked') {
    state.time = 132;
    state.dayLeft = DAY_SECONDS * 0.45;
    state.mode = 'reeling';
    state.spotId = 'deep';
    state.zone = ZONES[2];
    state.bobber = { x: 1010, y: SURFACE_Y, vx: 0, vy: 0, splash: 0 };
    state.fight = {
      fish: { species: species('storm'), sizeCm: 68, coins: 152 },
      progress: 57, tension: 74, phase: 'surge', phaseLeft: 0.8,
      surgeDir: 1, fishX: 905, fishY: SURFACE_Y + 92, graceLeft: 0.35, reeling: false,
    };
    say(state, 'Hooked! A Storm Runner — read its surges.', 99);
  } else if (name === 'cast') {
    state.time = 44;
    state.dayLeft = DAY_SECONDS * 0.82;
    state.mode = 'waiting';
    state.spotId = 'kelp';
    state.zone = ZONES[1];
    state.bobber = { x: 828, y: SURFACE_Y, vx: 0, vy: 0, splash: 0 };
    state.wait = {
      fish: { species: species('kelp'), sizeCm: 25, coins: 36 },
      biteIn: 1.4, nibbleAt: 2, nibbled: true, approach: 0.82,
    };
    say(state, 'Bobber down in the Kelp Bed. Watch it…', 99);
  } else if (name === 'log') {
    state.time = 168;
    state.dayLeft = DAY_SECONDS * 0.3;
    state.mode = 'idle';
    state.panel = 'log';
    state.spotId = 'kelp';
  } else if (name === 'shop') {
    state.time = 96;
    state.dayLeft = DAY_SECONDS * 0.6;
    state.mode = 'idle';
    state.panel = 'shop';
    state.coins = 264;
    state.spotId = 'deep';
  } else {
    state.shot = null;
    return false;
  }
  return true;
}
