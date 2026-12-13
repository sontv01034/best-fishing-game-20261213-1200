// All sound is synthesised in the browser: waves, plips, a reel that clicks
// faster as tension climbs, and a small chime when a fish lands. No files.

let ctx = null;
let master = null;
let muted = false;
let lastClick = 0;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startWaves();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function startWaves() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
  lfo.start();
}

function tone(freq, seconds, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
}

function splash(volume = 0.2, cutoff = 1400) {
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(0.35);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}

export const sfx = {
  cast() { splash(0.06, 2600); tone(520, 0.28, 'sine', 0.05, 980); },
  plip() { tone(760, 0.14, 'sine', 0.14, 340); splash(0.1, 1800); },
  nibble() { tone(980, 0.09, 'triangle', 0.08, 720); },
  bite() { tone(1240, 0.16, 'triangle', 0.2); tone(1560, 0.22, 'triangle', 0.16, null, 0.09); splash(0.16, 1200); },
  hook() { tone(392, 0.18, 'triangle', 0.18); tone(587, 0.24, 'triangle', 0.16, null, 0.08); },
  snap() { tone(180, 0.3, 'sawtooth', 0.14, 60); splash(0.14, 900); },
  escape() { tone(520, 0.35, 'sine', 0.1, 240); },
  coin() { tone(1318, 0.12, 'square', 0.05); tone(1760, 0.2, 'square', 0.045, null, 0.07); },
  buy() { tone(880, 0.12, 'triangle', 0.12); tone(1174, 0.18, 'triangle', 0.12, null, 0.08); },
  denied() { tone(220, 0.18, 'triangle', 0.12, 185); },
  caught(rarity) {
    const base = { common: 523, uncommon: 587, rare: 659, epic: 784, legendary: 880 }[rarity] || 523;
    tone(base, 0.22, 'triangle', 0.18);
    tone(base * 1.25, 0.26, 'triangle', 0.16, null, 0.11);
    tone(base * 1.5, 0.4, 'triangle', 0.16, null, 0.22);
    splash(0.2, 1000);
  },
  reelClick(tensionFrac) {
    if (!ctx) return;
    const now = performance.now();
    const gap = 190 - tensionFrac * 140;
    if (now - lastClick < gap) return;
    lastClick = now;
    tone(1500 + tensionFrac * 900, 0.03, 'square', 0.028);
  },
  verdict(won) {
    const notes = won ? [523, 659, 784, 1046] : [392, 330, 262];
    notes.forEach((n, i) => tone(n, 0.4, 'triangle', 0.15, null, i * 0.16));
  },
};
