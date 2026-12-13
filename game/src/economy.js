// The pier stall: sell the day, buy the gear that changes tomorrow's cast.
// Catches pay out the moment they land; the log keeps the day's worth.

import { BAITS, GEAR, SPECIES, gearOf } from './config.js';
import { bestCatch, dayWorth } from './state.js';

export function nextRung(state, gearId) {
  const gear = gearOf(gearId);
  const level = state.gear[gearId];
  return level + 1 < gear.rungs.length ? gear.rungs[level + 1] : null;
}

export function buyGear(state, gearId) {
  const rung = nextRung(state, gearId);
  if (!rung) return { ok: false, why: 'Already the best on the pier.' };
  if (state.coins < rung.price) return { ok: false, why: `Needs ${rung.price} coins.` };
  state.coins -= rung.price;
  state.gear[gearId] += 1;
  return { ok: true, why: `${rung.name} is yours.` };
}

export function buyBait(state, baitId) {
  const bait = BAITS.find((b) => b.id === baitId);
  if (!bait || bait.price === 0) return { ok: false, why: 'The bucket is free.' };
  if (state.coins < bait.price) return { ok: false, why: `Needs ${bait.price} coins.` };
  state.coins -= bait.price;
  state.bait[baitId] += bait.pack;
  state.baitId = baitId;
  return { ok: true, why: `${bait.pack} × ${bait.name}, tied on.` };
}

export function chooseBait(state, baitId) {
  if (baitId !== 'worm' && state.bait[baitId] <= 0) {
    return { ok: false, why: 'None left — buy a pack first.' };
  }
  state.baitId = baitId;
  return { ok: true, why: 'Bait changed.' };
}

export function shopRows(state) {
  const rows = [];
  for (const gear of GEAR) {
    const level = state.gear[gear.id];
    const next = nextRung(state, gear.id);
    rows.push({
      kind: 'gear', id: gear.id, title: gear.name, blurb: gear.blurb,
      owned: gear.rungs[level].name, level, maxLevel: gear.rungs.length - 1,
      nextName: next ? next.name : null, price: next ? next.price : null,
      affordable: next ? state.coins >= next.price : false,
    });
  }
  for (const bait of BAITS) {
    if (bait.price === 0) continue;
    rows.push({
      kind: 'bait', id: bait.id, title: bait.name, blurb: bait.blurb,
      owned: `${state.bait[bait.id]} in the tin`, level: null, maxLevel: null,
      nextName: `Pack of ${bait.pack}`, price: bait.price,
      affordable: state.coins >= bait.price,
    });
  }
  return rows;
}

export function logSummary(state) {
  const best = bestCatch(state);
  return {
    caught: state.creel.length,
    worth: dayWorth(state),
    earned: state.earned,
    coins: state.coins,
    goal: state.goal,
    goalPct: Math.min(100, Math.round((state.earned / state.goal) * 100)),
    best: best ? `${best.name}, ${best.sizeCm} cm, ${best.coins} coins` : 'Nothing yet',
    speciesSeen: Object.keys(state.seen).length,
    speciesTotal: SPECIES.length,
    casts: state.casts,
    escaped: state.escaped,
    snapped: state.snapped,
  };
}

export function collectionRows(state) {
  return SPECIES.map((sp) => ({
    id: sp.id,
    name: state.seen[sp.id] ? sp.name : '???',
    rarity: sp.rarity,
    best: state.seen[sp.id] || null,
    hint: state.seen[sp.id] ? `${state.seen[sp.id]} cm best` : hintFor(sp),
  }));
}

function hintFor(sp) {
  const zone = { shallows: 'Shallows', kelp: 'Kelp Bed', deep: 'Deep Channel' }[sp.zones[0]];
  const when = { golden: 'golden hour', dusk: 'dusk', lantern: 'lantern dark' }[sp.phases[0]];
  return `${zone}, ${when}`;
}
