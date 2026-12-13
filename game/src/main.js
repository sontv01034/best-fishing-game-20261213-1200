// Lantern Tide boot and heartbeat: input in, clock ticking, panels honest.
// One evening at Gullmere Pier: cast, read the fish, sell the day.

import { DAY_SECONDS, ZONES } from './config.js';
import {
  beginCharge, dismissCatch, pressAction, reelInEmpty, releaseCast,
  updateBite, updateCharge, updateFight, updateFlight, updateWaiting,
} from './fishing.js';
import { buyBait, buyGear, chooseBait } from './economy.js';
import { initAudio, setMuted, sfx } from './audio.js';
import { seedFromQuery } from './random.js';
import { drawScene, VIEW } from './render.js';
import { applyShot } from './shots.js';
import { createState, say } from './state.js';
import { baitButtonsHtml, renderHud, renderOverlay, renderPanel, zoneButtonsHtml } from './ui.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const els = {
  clock: document.getElementById('clock'),
  phase: document.getElementById('phase'),
  coins: document.getElementById('coins'),
  earned: document.getElementById('earned'),
  goalFill: document.getElementById('goal-fill'),
  dayFill: document.getElementById('day-fill'),
  caught: document.getElementById('caught'),
  panel: document.getElementById('panel'),
  overlay: document.getElementById('overlay'),
  soundBtn: document.getElementById('sound-btn'),
};
document.getElementById('spots').innerHTML = zoneButtonsHtml();
document.getElementById('baits').innerHTML = baitButtonsHtml();
els.spotButtons = [...document.querySelectorAll('.spot')];
els.baitButtons = [...document.querySelectorAll('.bait')];

const params = new URLSearchParams(location.search);
let state = createState(seedFromQuery(location.search));
const shotName = params.get('shot');
if (shotName) applyShot(state, shotName);

let holding = false;
let panelDirty = true;
let overlayDirty = true;
let lastMode = state.mode;

function refreshChrome() {
  renderHud(state, els);
  if (panelDirty) { renderPanel(state, els); panelDirty = false; }
  if (overlayDirty || state.mode !== lastMode) {
    renderOverlay(state, els);
    overlayDirty = false;
    lastMode = state.mode;
  }
}

function setPanel(panel) {
  state.panel = state.panel === panel ? null : panel;
  panelDirty = true;
}

function startEvening() {
  const seed = state.seed + state.casts + state.creel.length + 1;
  state = createState(seed);
  state.mode = 'idle';
  say(state, 'Golden hour. Hold SPACE to charge your first cast.', 3.4);
  panelDirty = true;
  overlayDirty = true;
}

function endDay() {
  state.mode = 'dayEnd';
  state.won = state.earned >= state.goal;
  state.panel = null;
  panelDirty = true;
  overlayDirty = true;
  sfx.verdict(state.won);
}

function pressDown() {
  initAudio();
  if (state.shot) return;
  if (state.mode === 'title') { state.mode = 'idle'; overlayDirty = true; return; }
  if (state.mode === 'caught') { dismissCatch(state); overlayDirty = true; return; }
  if (state.mode === 'dayEnd' || state.panel) return;
  holding = true;
  if (state.mode === 'idle') beginCharge(state);
  else if (state.mode === 'waiting' || state.mode === 'bite') {
    const result = pressAction(state);
    if (result === 'hooked') sfx.hook();
    if (result === 'scared') sfx.escape();
    holding = state.mode === 'reeling';
  }
}

function pressUp() {
  if (state.shot) return;
  const wasHolding = holding;
  holding = false;
  if (state.mode === 'charging' && wasHolding) {
    releaseCast(state);
    sfx.cast();
  }
}

function tick(dt) {
  if (state.shot) return;
  state.time += dt;
  const playing = !['title', 'dayEnd'].includes(state.mode) && !state.panel;
  if (playing && !state.freeFishing) {
    state.dayLeft -= dt;
    if (state.dayLeft <= 0) {
      state.dayLeft = 0;
      if (state.mode === 'idle' || state.mode === 'caught') { endDay(); return; }
      state.freeFishing = true; // let the last fish finish, then verdict
      say(state, 'Last light — land this one!', 3);
    }
  }
  if (state.freeFishing && state.dayLeft <= 0 && (state.mode === 'idle' || state.mode === 'caught')) {
    state.freeFishing = false;
    endDay();
    return;
  }
  if (state.panel) return;
  if (state.mode === 'charging') updateCharge(state, dt);
  else if (state.mode === 'flying') {
    if (updateFlight(state, dt) === 'splashed') sfx.plip();
  } else if (state.mode === 'waiting') {
    const event = updateWaiting(state, dt);
    if (event === 'nibble') sfx.nibble();
    if (event === 'bite') sfx.bite();
  } else if (state.mode === 'bite') {
    if (updateBite(state, dt) === 'missed') sfx.escape();
  } else if (state.mode === 'reeling') {
    const before = state.mode;
    const event = updateFight(state, dt, holding);
    if (holding) sfx.reelClick(state.fight ? state.fight.tension / 120 : 0.4);
    if (event === 'snapped') sfx.snap();
    if (event === 'caught') {
      sfx.caught(state.lastCatch.rarity);
      setTimeout(() => sfx.coin(), 260);
      overlayDirty = true;
    }
    if (before !== state.mode) holding = false;
  }
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  tick(dt);
  drawScene(ctx, state, dt);
  refreshChrome();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input: keyboard and mouse say the same things to the water ----
const keysDown = new Set();
function updateLean() {
  state.lean = (keysDown.has('KeyD') || keysDown.has('ArrowRight') ? 1 : 0)
    - (keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? 1 : 0);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') event.preventDefault();
  if (event.repeat) return;
  keysDown.add(event.code);
  updateLean();
  initAudio();
  if (event.code === 'Space' || event.code === 'Enter') pressDown();
  else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
    const zone = ZONES[Number(event.code.slice(-1)) - 1];
    state.spotId = zone.id;
    if (state.mode === 'idle') say(state, `${zone.name}: ${zone.blurb}`, 2.6);
  } else if (event.code === 'KeyL') setPanel('log');
  else if (event.code === 'KeyB') setPanel('shop');
  else if (event.code === 'KeyH') setPanel('help');
  else if (event.code === 'Escape') { state.panel = null; panelDirty = true; }
  else if (event.code === 'KeyM') toggleMute();
  else if (event.code === 'KeyR' && state.mode !== 'title') startEvening();
  else if (event.code === 'KeyX') reelInEmpty(state);
});

window.addEventListener('keyup', (event) => {
  keysDown.delete(event.code);
  updateLean();
  if (event.code === 'Space' || event.code === 'Enter') pressUp();
});

canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  pressDown();
});
canvas.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointermove', (event) => {
  if (state.mode !== 'reeling') return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.w;
  state.lean = x < VIEW.w * 0.42 ? -1 : x > VIEW.w * 0.58 ? 1 : 0;
});

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
}

document.body.addEventListener('click', (event) => {
  const spot = event.target.closest('[data-spot]');
  if (spot) {
    state.spotId = spot.dataset.spot;
    const zone = ZONES.find((z) => z.id === state.spotId);
    if (state.mode === 'idle') say(state, `${zone.name}: ${zone.blurb}`, 2.6);
    return;
  }
  const bait = event.target.closest('[data-bait]');
  if (bait) {
    const result = chooseBait(state, bait.dataset.bait);
    say(state, result.why, 1.8);
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  initAudio();
  const action = button.dataset.action;
  if (action === 'start') { state.mode = 'idle'; overlayDirty = true; say(state, 'Hold SPACE or the mouse to charge a cast.', 3); }
  else if (action === 'dismiss-catch') { dismissCatch(state); overlayDirty = true; }
  else if (action === 'restart') startEvening();
  else if (action === 'free-fish') { state.mode = 'idle'; state.freeFishing = true; state.dayLeft = DAY_SECONDS; overlayDirty = true; }
  else if (action === 'close-panel') { state.panel = null; panelDirty = true; }
  else if (action === 'open-log') setPanel('log');
  else if (action === 'open-shop') setPanel('shop');
  else if (action === 'open-help') setPanel('help');
  else if (action === 'toggle-sound') toggleMute();
  else if (action === 'buy-gear' || action === 'buy-bait') {
    const result = action === 'buy-gear' ? buyGear(state, button.dataset.id) : buyBait(state, button.dataset.id);
    if (result.ok) sfx.buy(); else sfx.denied();
    say(state, result.why, 2.2);
    panelDirty = true;
  }
});
