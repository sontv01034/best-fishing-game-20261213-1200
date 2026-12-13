// The pier at evening: sky that darkens, water that moves, fish you can see
// deciding. Everything is canvas paths; the DOM only carries panels and HUD.

import { SPECIES, ZONES } from './config.js';
import { ROD_TIP, SURFACE_Y, gearStats } from './fishing.js';
import { drawFish } from './fish-art.js';
import { makeRng } from './random.js';
import { dayFraction } from './state.js';

export const VIEW = { w: 1280, h: 720 };

const SKY = [
  { at: 0, top: [86, 140, 196], mid: [247, 183, 110], low: [255, 214, 150], sea: [38, 110, 138], deep: [16, 58, 84] },
  { at: 0.45, top: [52, 74, 128], mid: [232, 126, 92], low: [250, 178, 120], sea: [30, 88, 118], deep: [12, 44, 72] },
  { at: 1, top: [16, 24, 54], mid: [58, 58, 104], low: [120, 84, 110], sea: [18, 58, 88], deep: [7, 28, 52] },
];

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function skyAt(frac) {
  let lo = SKY[0];
  let hi = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) {
    if (frac >= SKY[i].at && frac <= SKY[i + 1].at) { lo = SKY[i]; hi = SKY[i + 1]; break; }
  }
  const t = hi.at === lo.at ? 0 : (frac - lo.at) / (hi.at - lo.at);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sea', 'deep']) {
    const c = mix(lo[key], hi[key], Math.max(0, Math.min(1, t)));
    out[key] = `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  return out;
}

// Ambient swimmers: the water is never empty, and what drifts by hints at
// what a spot holds. Seeded once so screenshot poses stay put.
const ambientRng = makeRng(777);
const AMBIENT = Array.from({ length: 14 }, (_, i) => {
  const zone = ZONES[i % ZONES.length];
  const pool = SPECIES.filter((sp) => sp.zones.includes(zone.id));
  return {
    species: pool[Math.floor(ambientRng.next() * pool.length)],
    x: ambientRng.range(zone.x0 + 30, zone.x1 - 30),
    y: ambientRng.range(SURFACE_Y + 70, 650),
    dir: ambientRng.chance(0.5) ? 1 : -1,
    speed: ambientRng.range(9, 26),
    length: ambientRng.range(34, 74),
    phase: ambientRng.range(0, 6.28),
    zone,
  };
});

const BUBBLES = Array.from({ length: 36 }, () => ({
  x: ambientRng.range(470, 1240),
  y: ambientRng.range(SURFACE_Y + 30, 700),
  r: ambientRng.range(1.2, 3.6),
  speed: ambientRng.range(7, 20),
}));

export function drawScene(ctx, state, dt) {
  const frac = dayFraction(state);
  const sky = skyAt(frac);
  drawSky(ctx, state, sky, frac);
  drawWater(ctx, state, sky, dt);
  drawPier(ctx, state, frac);
  drawLineAndBobber(ctx, state);
  drawMeters(ctx, state);
  if (state.message && state.time < state.messageUntil) drawMessage(ctx, state.message);
  const vignette = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(6,10,24,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawSky(ctx, state, sky, frac) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y + 6);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, SURFACE_Y + 6);
  // stars fade in with the dark
  if (frac > 0.4) {
    ctx.fillStyle = `rgba(255,255,255,${(frac - 0.4) * 1.2})`;
    const starRng = makeRng(42);
    for (let i = 0; i < 90; i++) {
      const x = starRng.next() * VIEW.w;
      const y = starRng.next() * 230;
      ctx.fillRect(x, y, starRng.next() < 0.12 ? 2.4 : 1.4, 1.4);
    }
  }
  // sun sinks, moon climbs
  const sunX = 880 - frac * 180;
  const sunY = 120 + frac * 235;
  if (frac < 0.82) {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,236,180,0.95)');
    glow.addColorStop(0.25, 'rgba(255,196,110,0.55)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  if (frac > 0.35) {
    const moonX = 180 + frac * 260;
    const moonY = 210 - frac * 110;
    const moonAlpha = Math.min(1, (frac - 0.35) * 2);
    const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 64);
    halo.addColorStop(0, `rgba(230,238,255,${0.5 * moonAlpha})`);
    halo.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 68, moonY - 68, 136, 136);
    ctx.fillStyle = `rgba(243,246,255,${moonAlpha})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(190,202,224,${0.8 * moonAlpha})`;
    for (const [cx, cy, cr] of [[-7, -4, 5], [8, 7, 4], [3, -11, 3]]) {
      ctx.beginPath();
      ctx.arc(moonX + cx, moonY + cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // clouds: slow rounded banks, lit from underneath
  ctx.fillStyle = frac > 0.7 ? 'rgba(40,44,80,0.75)' : 'rgba(255,226,196,0.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + state.time * (4 + i)) % 1500) - 110;
    const cy = 52 + (i % 3) * 46;
    cloud(ctx, cx, cy, 58 + (i % 3) * 22);
  }
  // headland and lighthouse on the far shore
  ctx.fillStyle = frac > 0.7 ? '#1c2745' : '#4a5d7d';
  ctx.beginPath();
  ctx.moveTo(1010, SURFACE_Y);
  ctx.quadraticCurveTo(1120, 252, 1280, 292);
  ctx.lineTo(1280, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = frac > 0.7 ? '#141d36' : '#3a4c6a';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.quadraticCurveTo(150, 286, 330, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  lighthouse(ctx, 1178, 262, state, frac);
  // gulls heading home
  ctx.strokeStyle = 'rgba(30,40,60,0.75)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 5; i++) {
    const gx = ((state.time * 17 + i * 190) % 1400) - 60;
    const gy = 96 + Math.sin(state.time * 0.9 + i * 1.7) * 12 + i * 13;
    const flap = Math.sin(state.time * 6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 11, gy + flap);
    ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 11, gy + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, r) {
  for (const [dx, dy, s] of [[-0.55, 0.12, 0.5], [-0.22, -0.14, 0.62], [0.18, -0.2, 0.7], [0.55, 0.08, 0.52], [0, 0.16, 0.66]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y + dy * r * 0.5, r * s, r * s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function lighthouse(ctx, x, y, state, frac) {
  ctx.save();
  ctx.translate(x, y);
  if (frac > 0.3) {
    const sweep = Math.sin(state.time * 0.45) * 0.5;
    const beam = ctx.createLinearGradient(0, 0, -340, 60 + sweep * 90);
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-350, 26 + sweep * 90);
    ctx.lineTo(-350, 96 + sweep * 90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-11, 88);
  ctx.lineTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.lineTo(11, 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c75146';
  ctx.fillRect(-9, 26, 18, 15);
  ctx.fillRect(-10, 58, 20, 15);
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(-8, -14, 16, 15);
  ctx.fillStyle = frac > 0.3 ? '#ffe9a0' : '#9fb4c4';
  ctx.fillRect(-5, -11, 10, 9);
  ctx.restore();
}

function drawWater(ctx, state, sky, dt) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
  grad.addColorStop(0, sky.sea);
  grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);
  // spot tints and boundary buoys
  for (const zone of ZONES) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(zone.x0, SURFACE_Y, zone.x1 - zone.x0, VIEW.h - SURFACE_Y);
    const active = state.spotId === zone.id;
    buoy(ctx, zone.x0 + 6, SURFACE_Y + Math.sin(state.time * 1.6 + zone.x0) * 3, active);
    ctx.font = `600 ${active ? 15 : 13}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#ffe9a0' : 'rgba(230,242,248,0.72)';
    ctx.fillText(`${zone.key} · ${zone.name}`, (zone.x0 + zone.x1) / 2, SURFACE_Y + 26);
  }
  // sun glitter path
  const frac = dayFraction(state);
  if (frac < 0.85) {
    ctx.fillStyle = 'rgba(255,214,150,0.5)';
    const glitter = makeRng(9);
    for (let i = 0; i < 46; i++) {
      const gx = 700 + glitter.next() * 380 - frac * 120;
      const gy = SURFACE_Y + 6 + glitter.next() * 120;
      const w = 8 + glitter.next() * 30 * (1 - (gy - SURFACE_Y) / 160);
      ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(state.time * 2 + i * 1.9));
      ctx.fillRect(gx, gy, Math.max(3, w), 2.2);
    }
    ctx.globalAlpha = 1;
  }
  drawKelpAndRocks(ctx, state);
  // ambient fish, dimmer with depth
  for (const fish of AMBIENT) {
    if (!state.shot) {
      fish.x += fish.dir * fish.speed * dt;
      fish.phase += dt * 5;
      if (fish.x < fish.zone.x0 + 24) fish.dir = 1;
      if (fish.x > fish.zone.x1 - 24) fish.dir = -1;
    }
    const depth = (fish.y - SURFACE_Y) / (VIEW.h - SURFACE_Y);
    drawFish(ctx, fish.species, fish.x, fish.y + Math.sin(state.time * 1.3 + fish.phase) * 4,
      fish.length, fish.dir, fish.phase, { alpha: 0.92 - depth * 0.35 });
  }
  // the fish that is deciding about your bait, and the one on the line
  if (state.mode === 'waiting' && state.wait && state.bobber) {
    const w = state.wait;
    const fx = state.bobber.x - 70 + w.approach * 52;
    const fy = SURFACE_Y + 64 - w.approach * 22 + Math.sin(state.time * 3) * 4;
    drawFish(ctx, w.fish.species, fx, fy, 58 + w.fish.sizeCm * 0.7, 1, state.time * 7, { alpha: 0.95 });
    if (w.nibbled) ripple(ctx, state.bobber.x, SURFACE_Y + 4, (state.time % 0.9) / 0.9);
  }
  if (state.mode === 'bite' && state.bite && state.bobber) {
    drawFish(ctx, state.bite.fish.species, state.bobber.x - 16, SURFACE_Y + 40, 62 + state.bite.fish.sizeCm * 0.7, 1, state.time * 11);
    ripple(ctx, state.bobber.x, SURFACE_Y + 4, (state.time % 0.5) / 0.5);
  }
  if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const len = 66 + f.fish.sizeCm * 0.85;
    drawFish(ctx, f.fish.species, f.fishX, f.fishY, len, f.phase === 'surge' ? f.surgeDir : -1, state.time * 10);
    ripple(ctx, f.fishX, SURFACE_Y + 4, (state.time % 0.7) / 0.7);
    if (f.phase === 'warning' || f.phase === 'surge') {
      const surging = f.phase === 'surge';
      ctx.font = `800 ${surging ? 25 : 21}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.textAlign = 'center';
      const label = surging ? 'SURGE — ease off!' : (f.surgeDir < 0 ? '◀ it gathers…' : 'it gathers… ▶');
      ctx.strokeStyle = 'rgba(10,22,36,0.85)';
      ctx.lineWidth = 5;
      ctx.strokeText(label, f.fishX, f.fishY + 72);
      ctx.fillStyle = surging ? '#ff9a86' : '#ffd166';
      ctx.fillText(label, f.fishX, f.fishY + 72);
    }
  }
  // bubbles rising off the kelp
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.2;
  for (const bubble of BUBBLES) {
    if (!state.shot) {
      bubble.y -= bubble.speed * dt;
      if (bubble.y < SURFACE_Y + 12) bubble.y = VIEW.h - 16;
    }
    ctx.beginPath();
    ctx.arc(bubble.x + Math.sin(state.time * 2 + bubble.y * 0.05) * 3, bubble.y, bubble.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // surface wave line
  ctx.strokeStyle = 'rgba(240,250,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.021 + state.time * 2.1) * 3 + Math.sin(x * 0.055 - state.time * 3.1) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function buoy(ctx, x, y, active) {
  ctx.fillStyle = active ? '#ffd166' : '#d96a57';
  ctx.beginPath();
  ctx.arc(x, y, active ? 9 : 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff4e0';
  ctx.fillRect(x - (active ? 9 : 7), y - 2.5, active ? 18 : 14, 5);
}

function ripple(ctx, x, y, t) {
  ctx.strokeStyle = `rgba(240,250,255,${0.75 * (1 - t)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 12 + t * 46, 4 + t * 13, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawKelpAndRocks(ctx, state) {
  ctx.strokeStyle = 'rgba(46,140,96,0.8)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const baseX = 730 + i * 19;
    const height = 120 + ((i * 47) % 90);
    ctx.lineWidth = 5 - (i % 3);
    ctx.beginPath();
    ctx.moveTo(baseX, VIEW.h);
    ctx.quadraticCurveTo(
      baseX + Math.sin(state.time * 0.9 + i * 1.3) * 16, VIEW.h - height * 0.55,
      baseX + Math.sin(state.time * 0.7 + i) * 26, VIEW.h - height,
    );
    ctx.stroke();
    ctx.fillStyle = 'rgba(84,190,130,0.75)';
    ctx.beginPath();
    ctx.ellipse(baseX + Math.sin(state.time * 0.7 + i) * 26, VIEW.h - height, 7, 13, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,44,62,0.9)';
  for (const [rx, rw] of [[500, 130], [660, 90], [980, 170], [1180, 120]]) {
    ctx.beginPath();
    ctx.ellipse(rx, VIEW.h + 6, rw, 44, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // sandy shallows floor
  ctx.fillStyle = 'rgba(232,205,150,0.35)';
  ctx.beginPath();
  ctx.ellipse(590, VIEW.h + 26, 190, 62, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawPier(ctx, state, frac) {
  const deckY = 452;
  // posts into the water
  ctx.fillStyle = '#4c3826';
  for (const px of [36, 150, 264, 378]) ctx.fillRect(px, deckY, 17, VIEW.h - deckY);
  ctx.fillStyle = 'rgba(20,40,58,0.35)';
  for (const px of [36, 150, 264, 378]) ctx.fillRect(px, SURFACE_Y + 60, 17, VIEW.h - SURFACE_Y - 60);
  // deck planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5a38' : '#86643f';
    ctx.fillRect(0, deckY + i * 3, 452 - i * 4, 3);
  }
  ctx.fillStyle = '#5f4529';
  ctx.fillRect(0, deckY + 26, 430, 9);
  // railing behind the angler
  ctx.fillStyle = '#5f4529';
  ctx.fillRect(8, deckY - 58, 250, 7);
  for (const px of [18, 86, 154, 222]) ctx.fillRect(px, deckY - 58, 8, 58);
  // stall sign and crates: where the day gets sold
  ctx.fillStyle = '#3f2d1b';
  ctx.fillRect(28, deckY - 128, 9, 72);
  ctx.fillStyle = '#f3e3bc';
  roundRect(ctx, 6, deckY - 176, 176, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#5a3d20';
  ctx.font = '800 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GULLMERE PIER', 94, deckY - 152);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('fish bought · gear sold', 94, deckY - 133);
  crate(ctx, 44, deckY - 40, '#8a6a42');
  crate(ctx, 104, deckY - 40, '#7a5c38');
  crate(ctx, 74, deckY - 78, '#96754a');
  // bucket with the free worms
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.moveTo(196, deckY - 34);
  ctx.lineTo(238, deckY - 34);
  ctx.lineTo(232, deckY);
  ctx.lineTo(202, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6d8a96';
  ctx.fillRect(194, deckY - 40, 46, 8);
  // lanterns on posts, brighter as the dark comes on
  lanternPost(ctx, 262, deckY, frac, state.gear.lantern > 0);
  lanternPost(ctx, 428, deckY, frac, true);
  drawAngler(ctx, state, deckY);
}

function crate(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 56, 40);
  ctx.strokeStyle = 'rgba(40,26,14,0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 2, y + 2, 52, 36);
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 2);
  ctx.lineTo(x + 54, y + 38);
  ctx.moveTo(x + 54, y + 2);
  ctx.lineTo(x + 2, y + 38);
  ctx.stroke();
}

function lanternPost(ctx, x, deckY, frac, lit) {
  ctx.fillStyle = '#3f2d1b';
  ctx.fillRect(x, deckY - 118, 7, 118);
  if (lit && frac > 0.12) {
    const glow = ctx.createRadialGradient(x + 3, deckY - 128, 4, x + 3, deckY - 128, 92);
    glow.addColorStop(0, `rgba(255,214,140,${0.55 * Math.min(1, frac + 0.3)})`);
    glow.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 92, deckY - 220, 190, 190);
  }
  ctx.fillStyle = '#2c3444';
  roundRect(ctx, x - 9, deckY - 144, 25, 32, 5);
  ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#8fa3b0';
  roundRect(ctx, x - 5, deckY - 139, 17, 22, 4);
  ctx.fill();
}

export function rodTipFor(state) {
  const bend = state.mode === 'reeling' && state.fight
    ? Math.min(46, state.fight.tension * 0.42)
    : state.mode === 'charging' ? -state.power * 34 : 0;
  const leanShift = state.lean * 14;
  return { x: ROD_TIP.x + leanShift + bend * 0.35, y: ROD_TIP.y + bend };
}

function drawAngler(ctx, state, deckY) {
  const x = 330;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const lean = state.lean * 7;
  ctx.save();
  ctx.translate(x + lean, deckY + bob * 0.3);
  // boots and legs
  ctx.fillStyle = '#33404f';
  ctx.fillRect(-15, -52, 12, 52);
  ctx.fillRect(5, -52, 12, 52);
  ctx.fillStyle = '#222b36';
  ctx.fillRect(-19, -8, 19, 8);
  ctx.fillRect(3, -8, 19, 8);
  // oilskin coat
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-21, -118);
  ctx.quadraticCurveTo(0, -128, 21, -118);
  ctx.lineTo(26, -46);
  ctx.quadraticCurveTo(0, -38, -26, -46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9852f';
  ctx.fillRect(-3, -120, 6, 76);
  // head and sou'wester hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(2, -136, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c75146';
  ctx.beginPath();
  ctx.ellipse(0, -146, 27, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -147, 16, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26313d';
  ctx.beginPath();
  ctx.arc(10, -137, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // arm reaching to the rod grip
  ctx.strokeStyle = '#c99334';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -108);
  ctx.quadraticCurveTo(34, -92, 46, -66);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(47, -64, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // the rod itself, bending with the fight
  const grip = { x: x + lean + 47, y: deckY - 64 + bob * 0.3 };
  const tip = rodTipFor(state);
  ctx.strokeStyle = state.gear.rod >= 2 ? '#7a5cc0' : state.gear.rod === 1 ? '#3d7d94' : '#9a743f';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 20);
  ctx.quadraticCurveTo(grip.x + 58, grip.y - 58, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.75)';
  ctx.lineWidth = 1.6;
  for (const t of [0.45, 0.68, 0.88]) {
    const gx = (1 - t) * (1 - t) * (grip.x - 26) + 2 * (1 - t) * t * (grip.x + 58) + t * t * tip.x;
    const gy = (1 - t) * (1 - t) * (grip.y + 20) + 2 * (1 - t) * t * (grip.y - 58) + t * t * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy + 5, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(grip.x + 4, grip.y + 8, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTipFor(state);
  ctx.lineWidth = 1.8;
  if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const frac = f.tension / gearStats(state).tensionCap;
    ctx.strokeStyle = frac > 0.78 ? '#ff7a66' : frac > 0.5 ? '#ffd166' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = 1.6 + frac * 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.fishX) / 2, Math.min(tip.y, f.fishY) - 12, f.fishX + 30, f.fishY - 8);
    ctx.stroke();
    return;
  }
  if (!state.bobber) {
    // idle: line dangles from the tip, hook glinting
    ctx.strokeStyle = 'rgba(245,250,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 6, tip.y + 52, tip.x - 4 + Math.sin(state.time * 1.6) * 5, tip.y + 92);
    ctx.stroke();
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.arc(tip.x - 4 + Math.sin(state.time * 1.6) * 5, tip.y + 96, 3.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const b = state.bobber;
  const bobY = state.mode === 'waiting' || state.mode === 'bite'
    ? b.y + Math.sin(state.time * 2.4) * 3 + (state.mode === 'bite' ? 9 : state.wait && state.wait.nibbled ? 4 : 0)
    : b.y;
  ctx.strokeStyle = 'rgba(245,250,255,0.9)';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = state.mode === 'flying' ? 26 : 58;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, bobY) + sag * 0.4, b.x, bobY);
  ctx.stroke();
  // bobber: red over white, the oldest signal on the pier
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath();
  ctx.arc(b.x, bobY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(b.x, bobY, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(b.x - 1.6, bobY - 19, 3.2, 11);
  if (state.mode === 'bite') {
    ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(60,30,10,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText('!', b.x, bobY - 34);
    ctx.fillText('!', b.x, bobY - 34);
  }
}

function drawMeters(ctx, state) {
  if (state.mode === 'charging') {
    meterPanel(ctx, 440, 636, 400, 58);
    ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4ecd8';
    ctx.fillText('CAST POWER — release to throw', 458, 660);
    bar(ctx, 458, 668, 364, 14, state.power, powerColor(state.power));
    for (const zone of ZONES) {
      const zx = 458 + ((zone.x0 - 500) / 640) * 364;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(zx, 666, 2, 18);
    }
  } else if (state.mode === 'reeling' && state.fight) {
    const f = state.fight;
    const cap = gearStats(state).tensionCap;
    meterPanel(ctx, 390, 618, 500, 82);
    ctx.font = '700 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4ecd8';
    ctx.fillText(`LINE TENSION ${f.phase === 'surge' ? '— SURGE!' : f.phase === 'warning' ? '— it gathers…' : ''}`, 408, 642);
    bar(ctx, 408, 648, 464, 13, Math.min(1, f.tension / cap), tensionColor(f.tension / cap));
    ctx.fillStyle = '#f4ecd8';
    ctx.fillText(`${f.fish.species.name} · ${f.fish.sizeCm} cm — distance to the pier`, 408, 680);
    bar(ctx, 408, 686, 464, 10, f.progress / 100, '#7bd88f');
  } else if (state.mode === 'bite') {
    meterPanel(ctx, 490, 636, 300, 52);
    ctx.font = '800 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('NOW! Press SPACE / click!', 640, 670);
  } else if (state.mode === 'waiting') {
    meterPanel(ctx, 470, 644, 340, 44);
    ctx.font = '600 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f2f4';
    ctx.fillText('Wait for the bobber to plunge…', 640, 672);
  }
}

function meterPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(14,24,38,0.78)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.4)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

function powerColor(p) {
  return p < 0.33 ? '#7bd88f' : p < 0.68 ? '#ffd166' : '#ff9a66';
}

function tensionColor(t) {
  return t < 0.5 ? '#7bd88f' : t < 0.78 ? '#ffd166' : '#ff6a55';
}

function drawMessage(ctx, text) {
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(14,24,38,0.82)';
  roundRect(ctx, 640 - w / 2, 86, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.45)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 640 - w / 2, 86, w, 42, 21);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6e0';
  ctx.fillText(text, 640, 114);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
