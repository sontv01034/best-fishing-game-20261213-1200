// DOM for everything text must stay crisp on: HUD, log, shop, catch card.
// The canvas paints the water; these panels tell you what the day was worth.

import { BAITS, RARITY, SPECIES, ZONES, clockLabel } from './config.js';
import { collectionRows, logSummary, shopRows } from './economy.js';
import { drawFish } from './fish-art.js';
import { currentPhase, dayFraction } from './state.js';

export function speciesById(id) {
  return SPECIES.find((sp) => sp.id === id);
}

export function renderHud(state, els) {
  const phase = currentPhase(state);
  els.clock.textContent = clockLabel(dayFraction(state));
  els.phase.textContent = phase.label;
  els.coins.textContent = `${state.coins}`;
  els.earned.textContent = `${state.earned} / ${state.goal}`;
  els.goalFill.style.width = `${Math.min(100, (state.earned / state.goal) * 100)}%`;
  els.caught.textContent = `${state.creel.length}`;
  els.dayFill.style.width = `${dayFraction(state) * 100}%`;
  for (const btn of els.spotButtons) {
    btn.classList.toggle('active', btn.dataset.spot === state.spotId);
  }
  for (const btn of els.baitButtons) {
    const bait = BAITS.find((b) => b.id === btn.dataset.bait);
    const count = bait.id === 'worm' ? '∞' : state.bait[bait.id];
    btn.textContent = `${bait.name} · ${count}`;
    btn.classList.toggle('active', state.baitId === bait.id);
    btn.disabled = bait.id !== 'worm' && state.bait[bait.id] <= 0;
  }
  els.soundBtn.textContent = state.muted ? 'Sound: off' : 'Sound: on';
}

export function renderPanel(state, els) {
  if (!state.panel) {
    els.panel.classList.add('hidden');
    els.panel.innerHTML = '';
    return;
  }
  els.panel.classList.remove('hidden');
  els.panel.innerHTML = state.panel === 'shop' ? shopHtml(state)
    : state.panel === 'log' ? logHtml(state)
    : helpHtml();
}

function shopHtml(state) {
  const rows = shopRows(state).map((row) => `
    <div class="shop-row">
      <div class="shop-main">
        <div class="shop-title">${row.title}
          ${row.level !== null ? `<span class="pips">${'●'.repeat(row.level)}${'○'.repeat(row.maxLevel - row.level)}</span>` : ''}
        </div>
        <div class="shop-owned">Now: ${row.owned}</div>
        <div class="shop-blurb">${row.blurb}</div>
      </div>
      ${row.nextName ? `<button class="buy" data-action="buy-${row.kind}" data-id="${row.id}" ${row.affordable ? '' : 'disabled'}>
        ${row.nextName}<br><b>${row.price} coins</b></button>` : '<div class="maxed">Best on<br>the pier</div>'}
    </div>`).join('');
  return `
    <div class="panel-head"><h2>Pier Stall</h2>
      <span class="purse">${state.coins} coins</span>
      <button class="close" data-action="close-panel">✕</button></div>
    <p class="panel-note">Gear changes the cast itself: reach deeper water,
      forgive a surge, bring a calm fish home faster.</p>
    ${rows}`;
}

function logHtml(state) {
  const s = logSummary(state);
  const recent = [...state.creel].slice(-6).reverse().map((fish) => `
    <li><span class="rarity" style="color:${RARITY[fish.rarity].color}">${'★'.repeat(RARITY[fish.rarity].stars)}</span>
      <b>${fish.name}</b> · ${fish.sizeCm} cm · ${fish.zone} · <b>${fish.coins} coins</b></li>`).join('')
    || '<li class="empty">The creel is empty. The stall is patient.</li>';
  const collection = collectionRows(state).map((row) => `
    <div class="species ${row.best ? 'found' : ''}">
      <div class="species-name" style="color:${row.best ? RARITY[row.rarity].color : '#8fa3b0'}">${row.name}</div>
      <div class="species-hint">${row.hint}</div>
    </div>`).join('');
  return `
    <div class="panel-head"><h2>Day Log</h2>
      <span class="purse">${s.worth} coins of fish</span>
      <button class="close" data-action="close-panel">✕</button></div>
    <div class="log-stats">
      <div><b>${s.caught}</b><span>caught</span></div>
      <div><b>${s.earned}/${s.goal}</b><span>goal (${s.goalPct}%)</span></div>
      <div><b>${s.speciesSeen}/${s.speciesTotal}</b><span>species</span></div>
      <div><b>${s.casts}</b><span>casts</span></div>
      <div><b>${s.escaped}</b><span>escaped</span></div>
      <div><b>${s.snapped}</b><span>lines snapped</span></div>
    </div>
    <p class="panel-note">Best of the day: <b>${s.best}</b></p>
    <h3>Latest catches</h3>
    <ul class="catch-list">${recent}</ul>
    <h3>Gullmere collection</h3>
    <div class="collection">${collection}</div>`;
}

function helpHtml() {
  return `
    <div class="panel-head"><h2>How to fish</h2>
      <button class="close" data-action="close-panel">✕</button></div>
    <ol class="help-list">
      <li><b>Pick a spot</b> — keys 1/2/3 or the buttons. Shallows are quick,
        the Deep Channel hides the strong and the rare.</li>
      <li><b>Hold SPACE or the mouse</b> to charge the cast, release to throw.
        Power chooses where the bobber lands.</li>
      <li><b>Watch the bobber.</b> A nibble is a tease; when it plunges and
        <b>!</b> flashes, press SPACE / click at once to hook.</li>
      <li><b>Read the fish.</b> Hold to reel while it drifts calm. When it
        gathers and <b>SURGE</b> flashes, ease off — reeling into a surge
        snaps the line. Lean with <b>A/D</b> against its run to shave tension.</li>
      <li><b>Sell and upgrade.</b> Every catch pays at the stall. Spend on rod,
        reel, line, lantern and better bait (<b>B</b> shop, <b>L</b> log).</li>
      <li><b>Beat the dark.</b> Earn <b>680 coins</b> between 17:00 and 21:00.
        Rare fish wake at dusk; the legendary only under lantern light.</li>
    </ol>
    <p class="panel-note">R restarts the evening · M mutes · Esc closes panels.</p>`;
}

export function renderOverlay(state, els) {
  const show = state.mode === 'title' || state.mode === 'caught' || state.mode === 'dayEnd';
  els.overlay.classList.toggle('hidden', !show);
  if (!show) { els.overlay.innerHTML = ''; return; }
  if (state.mode === 'title') els.overlay.innerHTML = titleHtml(state);
  else if (state.mode === 'caught') els.overlay.innerHTML = catchHtml(state);
  else els.overlay.innerHTML = dayEndHtml(state);
  if (state.mode === 'caught' && state.lastCatch) {
    const canvas = els.overlay.querySelector('#catch-fish');
    if (canvas) {
      const sp = speciesById(state.lastCatch.speciesId);
      drawFish(canvas.getContext('2d'), sp, 150, 74, 210, 1, 1.2);
    }
  }
}

function titleHtml(state) {
  return `
    <div class="card title-card">
      <div class="kicker">GULLMERE PIER · ONE EVENING</div>
      <h1>Lantern Tide</h1>
      <p class="lede">Cast into golden water, read the surge before it snaps
        your line, and sell the day at the stall. Earn <b>${state.goal} coins</b>
        before the lanterns take the pier at 21:00.</p>
      <div class="title-grid">
        <div><b>1 · 2 · 3</b><span>choose your spot</span></div>
        <div><b>Hold + release</b><span>charge and cast</span></div>
        <div><b>Press on !</b><span>hook the bite</span></div>
        <div><b>Hold / ease</b><span>reel calm, dodge surges</span></div>
      </div>
      <button class="big" data-action="start">Start fishing</button>
      <p class="fine">Keyboard and mouse · sound on for the reel clicks · M to mute</p>
    </div>`;
}

function catchHtml(state) {
  const fish = state.lastCatch;
  const rarity = RARITY[fish.rarity];
  return `
    <div class="card catch-card">
      <div class="kicker" style="color:${rarity.color}">${rarity.label.toUpperCase()} · ${'★'.repeat(rarity.stars)}</div>
      <canvas id="catch-fish" width="300" height="148"></canvas>
      <h2>${fish.name}</h2>
      <p class="catch-meta">${fish.sizeCm} cm · ${fish.zone} · ${fish.phase}</p>
      <p class="catch-price">Sold at the stall for <b>${fish.coins} coins</b></p>
      <p class="fine">Catch #${state.creel.length} · day's worth ${state.earned} / ${state.goal} coins</p>
      <button class="big" data-action="dismiss-catch">Cast again</button>
    </div>`;
}

function dayEndHtml(state) {
  const s = logSummary(state);
  const rank = !state.won ? 'The stall shakes its head, kindly.'
    : s.earned >= 1100 ? 'Legend of the lanterns.'
    : s.earned >= 850 ? 'Pier master material.'
    : 'The stall pays out with a grin.';
  return `
    <div class="card title-card">
      <div class="kicker">21:00 · LANTERNS LIT</div>
      <h1>${state.won ? 'A fine evening!' : 'The dark wins'}</h1>
      <p class="lede">${rank}</p>
      <div class="log-stats big-stats">
        <div><b>${s.earned}</b><span>coins earned</span></div>
        <div><b>${s.caught}</b><span>fish caught</span></div>
        <div><b>${s.speciesSeen}/${s.speciesTotal}</b><span>species found</span></div>
        <div><b>${s.snapped}</b><span>lines snapped</span></div>
      </div>
      <p class="fine">Best of the day: ${s.best}</p>
      <div class="row">
        <button class="big" data-action="restart">Fish another evening</button>
        <button class="ghost" data-action="free-fish">Keep casting</button>
      </div>
    </div>`;
}

export function zoneButtonsHtml() {
  return ZONES.map((zone) =>
    `<button class="chip spot" data-spot="${zone.id}" title="${zone.blurb}">${zone.key} · ${zone.name}</button>`).join('');
}

export function baitButtonsHtml() {
  return BAITS.map((bait) =>
    `<button class="chip bait" data-bait="${bait.id}" title="${bait.blurb}">${bait.name}</button>`).join('');
}
