// The fishing itself: who bites, when, and the read-the-fish reel fight.
// Pure enough to simulate headless: every function takes state + dt.

import { BAITS, GEAR, SPECIES, ZONES, gearOf, zoneAtX } from './config.js';
import { currentPhase, say } from './state.js';

export const ROD_TIP = { x: 438, y: 318 };
export const SURFACE_Y = 348;

export function gearStats(state) {
  const rung = (id) => gearOf(id).rungs[state.gear[id]];
  return {
    cast: rung('rod').cast,
    tensionCap: rung('rod').tensionCap,
    reelSpeed: rung('reel').reelSpeed,
    calm: rung('line').calm,
    snapGrace: rung('line').snapGrace,
    lure: rung('lantern').lure,
  };
}

export function baitOf(state) {
  return BAITS.find((b) => b.id === state.baitId) || BAITS[0];
}

// Who is down there right now? Zone and hour gate the pool; bait and the
// lantern bend the odds toward the rare end without ever guaranteeing it.
export function speciesPool(state, zoneId) {
  const phase = currentPhase(state).id;
  const bait = baitOf(state);
  const stats = gearStats(state);
  const pool = [];
  for (const sp of SPECIES) {
    if (!sp.zones.includes(zoneId)) continue;
    const inPhase = sp.phases.includes(phase);
    let weight = sp.weight * (inPhase ? 1 : 0.12);
    if (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary') {
      weight *= bait.rareBoost;
      if (phase !== 'golden') weight *= stats.lure;
    }
    pool.push({ species: sp, weight });
  }
  return pool;
}

export function rollFish(state, zoneId) {
  const pool = speciesPool(state, zoneId);
  const picked = state.rng.weighted(pool).species;
  const sizeCm = Math.round(state.rng.range(picked.sizeCm[0], picked.sizeCm[1]));
  const sizeFrac = (sizeCm - picked.sizeCm[0]) / Math.max(1, picked.sizeCm[1] - picked.sizeCm[0]);
  const coins = Math.round(picked.coins[0] + sizeFrac * (picked.coins[1] - picked.coins[0]));
  return { species: picked, sizeCm, coins };
}

export function beginCharge(state) {
  if (state.mode !== 'idle') return false;
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
  return true;
}

export function updateCharge(state, dt) {
  state.power += state.powerDir * dt * 0.85;
  if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
  if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
}

// Release: the bobber arcs from the rod tip. Power picks the landing spot,
// the rod rung stretches the whole range, so gear really moves your water.
export function releaseCast(state) {
  if (state.mode !== 'charging') return null;
  const stats = gearStats(state);
  const targetX = 500 + state.power * 640 * stats.cast;
  const flight = 0.85 + state.power * 0.45;
  state.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: (Math.min(targetX, 1230) - ROD_TIP.x) / flight,
    vy: -330 - state.power * 190,
    splash: 0,
  };
  state.mode = 'flying';
  state.casts += 1;
  return state.bobber;
}

export function updateFlight(state, dt) {
  const b = state.bobber;
  b.vy += 760 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y >= SURFACE_Y && b.vy > 0) {
    b.y = SURFACE_Y;
    b.splash = 1;
    state.zone = zoneAtX(b.x);
    state.spotId = state.zone.id;
    armBite(state);
    return 'splashed';
  }
  return null;
}

// A fish is already chosen and circling; nibbles telegraph the real bite.
export function armBite(state) {
  const bait = baitOf(state);
  const fish = rollFish(state, state.zone.id);
  const base = state.rng.range(1.7, 4.1) / bait.biteSpeed;
  state.wait = {
    fish,
    biteIn: base,
    nibbleAt: base * state.rng.range(0.35, 0.6),
    nibbled: false,
    approach: 0,
  };
  state.mode = 'waiting';
  say(state, `Bobber down in the ${state.zone.name}. Watch it…`, 2.2);
}

export function updateWaiting(state, dt) {
  const wait = state.wait;
  wait.biteIn -= dt;
  wait.approach = Math.min(1, wait.approach + dt * 0.35);
  if (!wait.nibbled && wait.biteIn <= wait.nibbleAt) {
    wait.nibbled = true;
    return 'nibble';
  }
  if (wait.biteIn <= 0) {
    state.bite = { fish: wait.fish, windowLeft: 0.85 };
    state.wait = null;
    state.mode = 'bite';
    return 'bite';
  }
  return null;
}

// Pressing during the bite window hooks; pressing early scares the fish.
export function pressAction(state) {
  if (state.mode === 'waiting') {
    state.wait = null;
    state.mode = 'idle';
    state.bobber = null;
    state.escaped += 1;
    say(state, 'Too eager — the fish bolted. Cast again.', 2.4);
    return 'scared';
  }
  if (state.mode === 'bite') {
    startFight(state, state.bite.fish);
    state.bite = null;
    return 'hooked';
  }
  return null;
}

export function updateBite(state, dt) {
  state.bite.windowLeft -= dt;
  if (state.bite.windowLeft <= 0) {
    state.bite = null;
    state.mode = 'idle';
    state.bobber = null;
    state.escaped += 1;
    spendBait(state);
    say(state, 'It spat the hook. The bobber pops up empty.', 2.4);
    return 'missed';
  }
  return null;
}

function spendBait(state) {
  if (state.baitId !== 'worm' && state.bait[state.baitId] > 0) {
    state.bait[state.baitId] -= 1;
    if (state.bait[state.baitId] === 0) {
      say(state, `Out of ${baitOf(state).name} — back to pier worms.`, 2.6);
      state.baitId = 'worm';
    }
  }
}

// The fight: the fish alternates calm drifts and telegraphed surges.
// Hold to reel: progress climbs, tension climbs faster in a surge.
// Ease off: tension bleeds away, the fish wins back a little line.
// Lean (A/D or mouse) against the surge direction to shave tension.
export function startFight(state, fish) {
  state.hooked += 1;
  state.mode = 'reeling';
  state.fight = {
    fish,
    progress: 8, // 0..100, the fish's distance to the pier
    tension: 18, // 0..tensionCap, past the cap the line snaps
    phase: 'calm', // calm | warning | surge
    phaseLeft: state.rng.range(1.1, 1.9),
    surgeDir: 1,
    fishX: state.bobber ? state.bobber.x : 800,
    fishY: SURFACE_Y + 90,
    graceLeft: gearStats(state).snapGrace,
    reeling: false,
  };
  say(state, `Hooked! A ${fish.species.name} — read its surges.`, 2.4);
}

export function updateFight(state, dt, holding) {
  const fight = state.fight;
  const stats = gearStats(state);
  const strength = fight.fish.species.strength;
  fight.reeling = holding;
  fight.phaseLeft -= dt;
  if (fight.phaseLeft <= 0) {
    if (fight.phase === 'calm') {
      fight.phase = 'warning';
      fight.phaseLeft = 0.55;
      fight.surgeDir = state.rng.chance(0.5) ? -1 : 1;
    } else if (fight.phase === 'warning') {
      fight.phase = 'surge';
      fight.phaseLeft = state.rng.range(0.7, 1.25) * (0.8 + strength * 0.25);
    } else {
      fight.phase = 'calm';
      fight.phaseLeft = state.rng.range(1.2, 2.2);
    }
  }
  const surging = fight.phase === 'surge';
  const leanHelp = surging && state.lean === -fight.surgeDir ? 0.55 : 1;
  if (holding) {
    const gain = 19 * stats.reelSpeed * (surging ? 0.35 : 1) / (0.75 + strength * 0.35);
    fight.progress += gain * dt;
    const strain = (surging ? 46 : 15) * strength * leanHelp;
    fight.tension += strain * dt;
  } else {
    fight.tension -= 34 * stats.calm * dt;
    fight.progress -= (surging ? 7.5 : 2.2) * strength * dt;
  }
  fight.tension = Math.max(0, fight.tension);
  fight.progress = Math.max(0, fight.progress);
  // The fish swims its argument: surges drag it sideways, progress pulls
  // it toward the pier, and it rises as it tires.
  const homeX = 470 + (100 - fight.progress) * 4.6;
  const targetX = homeX + (surging ? fight.surgeDir * 90 : Math.sin(state.time * 1.7) * 26);
  fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 3.2);
  fight.fishY = SURFACE_Y + 46 + (100 - fight.progress) * 0.85 + Math.sin(state.time * 2.3) * 7;
  if (fight.tension >= stats.tensionCap) {
    if (fight.graceLeft > 0) {
      fight.graceLeft -= dt;
      fight.tension = stats.tensionCap;
      if (fight.graceLeft > 0) return 'straining';
    }
    state.fight = null;
    state.mode = 'idle';
    state.bobber = null;
    state.snapped += 1;
    state.escaped += 1;
    spendBait(state);
    say(state, 'SNAP! The line gave. Ease off when it surges.', 3);
    return 'snapped';
  }
  if (fight.progress >= 100) {
    landFish(state);
    return 'caught';
  }
  return surging ? 'surging' : 'fighting';
}

export function landFish(state) {
  const { fish } = state.fight;
  const entry = {
    speciesId: fish.species.id,
    name: fish.species.name,
    rarity: fish.species.rarity,
    sizeCm: fish.sizeCm,
    coins: fish.coins,
    zone: state.zone ? state.zone.name : 'Shallows',
    phase: currentPhase(state).label,
    at: state.time,
  };
  state.creel.push(entry);
  state.coins += fish.coins;
  state.earned += fish.coins;
  if (!state.seen[fish.species.id] || fish.sizeCm > state.seen[fish.species.id]) {
    state.seen[fish.species.id] = fish.sizeCm;
  }
  state.lastCatch = entry;
  state.fight = null;
  state.bobber = null;
  state.mode = 'caught';
  spendBait(state);
  return entry;
}

export function dismissCatch(state) {
  if (state.mode === 'caught') state.mode = 'idle';
}

export function reelInEmpty(state) {
  if (state.mode === 'waiting' || state.mode === 'bite') {
    state.wait = null;
    state.bite = null;
    state.bobber = null;
    state.mode = 'idle';
    say(state, 'Reeled in. Pick a new spot or cast again.', 2);
    return true;
  }
  return false;
}

export { ZONES, GEAR };
