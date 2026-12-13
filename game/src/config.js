// Lantern Tide: the pier's fish, spots, bait and gear, all in one ledger.
// Every name here is invented for Gullmere Pier; weights are relative odds.

export const DAY_SECONDS = 240; // one evening, 17:00 to 21:00 on the pier clock
export const GOAL_COINS = 680; // what the stall wants before the lanterns win
export const START_COINS = 40;

export const PHASES = [
  { id: 'golden', label: 'Golden hour', until: 0.34 },
  { id: 'dusk', label: 'Dusk', until: 0.72 },
  { id: 'lantern', label: 'Lantern dark', until: 1.01 },
];

export function phaseAt(dayFraction) {
  for (const phase of PHASES) if (dayFraction < phase.until) return phase;
  return PHASES[PHASES.length - 1];
}

export const ZONES = [
  {
    id: 'shallows', name: 'Shallows', key: '1', x0: 486, x1: 704,
    blurb: 'Warm sand, quick small fish, easy bites.',
    tint: 'rgba(255,214,140,0.10)',
  },
  {
    id: 'kelp', name: 'Kelp Bed', key: '2', x0: 704, x1: 936,
    blurb: 'Green shade. Patient fish, better prices.',
    tint: 'rgba(90,220,160,0.10)',
  },
  {
    id: 'deep', name: 'Deep Channel', key: '3', x0: 936, x1: 1224,
    blurb: 'Cold dark water. Strong fish, rare visitors.',
    tint: 'rgba(90,140,255,0.12)',
  },
];

export function zoneAtX(x) {
  for (const zone of ZONES) if (x >= zone.x0 && x < zone.x1) return zone;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

// shape: body plan the fish-art module draws; pattern: markings it paints.
export const SPECIES = [
  { id: 'pebble', name: 'Pebble Minnow', rarity: 'common', zones: ['shallows'], phases: ['golden', 'dusk'],
    weight: 30, sizeCm: [7, 13], coins: [6, 11], strength: 0.45, shape: 'round', pattern: 'speckle',
    body: '#b8c4c9', belly: '#eef3f0', fin: '#7e939c', stripe: '#5d737d' },
  { id: 'copper', name: 'Copperfin Dace', rarity: 'common', zones: ['shallows', 'kelp'], phases: ['golden', 'dusk', 'lantern'],
    weight: 26, sizeCm: [12, 22], coins: [10, 18], strength: 0.6, shape: 'sleek', pattern: 'band',
    body: '#d98a4b', belly: '#f7ddba', fin: '#a85a2c', stripe: '#8a4520' },
  { id: 'sunspill', name: 'Sunspill Guppy', rarity: 'common', zones: ['shallows'], phases: ['golden'],
    weight: 18, sizeCm: [6, 11], coins: [12, 20], strength: 0.4, shape: 'round', pattern: 'spots',
    body: '#f2c94c', belly: '#fff3c4', fin: '#e07b39', stripe: '#c75b39' },
  { id: 'kelp', name: 'Kelp Lanternfish', rarity: 'uncommon', zones: ['kelp'], phases: ['dusk', 'lantern'],
    weight: 17, sizeCm: [16, 28], coins: [30, 50], strength: 0.85, shape: 'sleek', pattern: 'glowdots',
    body: '#2e7d6b', belly: '#bfe8d2', fin: '#1d5449', stripe: '#ffe98a' },
  { id: 'brass', name: 'Brass Carp', rarity: 'uncommon', zones: ['shallows', 'kelp'], phases: ['golden', 'dusk'],
    weight: 15, sizeCm: [24, 42], coins: [38, 64], strength: 1.05, shape: 'deep', pattern: 'scales',
    body: '#c9a227', belly: '#f4e3ac', fin: '#8f7114', stripe: '#77600f' },
  { id: 'moon', name: 'Moonbelly', rarity: 'uncommon', zones: ['kelp', 'deep'], phases: ['dusk', 'lantern'],
    weight: 13, sizeCm: [20, 36], coins: [44, 74], strength: 1.0, shape: 'deep', pattern: 'crescent',
    body: '#8fa3c7', belly: '#f2f5ff', fin: '#5d739c', stripe: '#e8eefc' },
  { id: 'glass', name: 'Glass Eel', rarity: 'rare', zones: ['kelp', 'deep'], phases: ['lantern'],
    weight: 8, sizeCm: [38, 64], coins: [70, 115], strength: 1.25, shape: 'eel', pattern: 'glowdots',
    body: '#a8d8d2', belly: '#e6fffa', fin: '#6aa79e', stripe: '#ffffff' },
  { id: 'cinder', name: 'Cinder Pike', rarity: 'rare', zones: ['deep'], phases: ['golden', 'dusk'],
    weight: 8, sizeCm: [44, 72], coins: [78, 128], strength: 1.45, shape: 'pike', pattern: 'speckle',
    body: '#5a4a52', belly: '#cbb8b0', fin: '#33282e', stripe: '#e07b39' },
  { id: 'storm', name: 'Storm Runner', rarity: 'epic', zones: ['deep'], phases: ['dusk', 'lantern'],
    weight: 4.5, sizeCm: [52, 84], coins: [120, 190], strength: 1.8, shape: 'sleek', pattern: 'band',
    body: '#3d5a80', belly: '#dbe7f5', fin: '#24344d', stripe: '#ffd166' },
  { id: 'aurora', name: 'Aurora Sovereign', rarity: 'legendary', zones: ['deep'], phases: ['lantern'],
    weight: 1.6, sizeCm: [70, 110], coins: [260, 420], strength: 2.3, shape: 'deep', pattern: 'aurora',
    body: '#6a4c93', belly: '#e6dcff', fin: '#3f2a63', stripe: '#7bf1c8' },
];

export const RARITY = {
  common: { label: 'Common', stars: 1, color: '#cfd8dc' },
  uncommon: { label: 'Uncommon', stars: 2, color: '#7bd88f' },
  rare: { label: 'Rare', stars: 3, color: '#6ec3ff' },
  epic: { label: 'Epic', stars: 4, color: '#c792ff' },
  legendary: { label: 'Legendary', stars: 5, color: '#ffd166' },
};

export const BAITS = [
  { id: 'worm', name: 'Pier Worm', price: 0, pack: 99, rareBoost: 1, biteSpeed: 1,
    blurb: 'Free from the bucket. Honest, unremarkable.' },
  { id: 'grub', name: 'Glow Grub', price: 18, pack: 6, rareBoost: 1.9, biteSpeed: 1.25,
    blurb: 'Shines after dark. Rare fish notice it.' },
  { id: 'lure', name: 'Silver Spinner', price: 34, pack: 4, rareBoost: 2.8, biteSpeed: 0.9,
    blurb: 'Flash, not food. Big hunters chase it.' },
];

// Gear has three rungs each; rung 0 is what you start the evening holding.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    rungs: [
      { name: 'Bamboo Pole', price: 0, cast: 1, tensionCap: 100 },
      { name: 'Cork & Carbon', price: 90, cast: 1.12, tensionCap: 118 },
      { name: 'Lanternwood Pro', price: 210, cast: 1.24, tensionCap: 140 },
    ],
    blurb: 'Longer casts, a line that forgives more.' },
  { id: 'reel', name: 'Reel', icon: 'reel',
    rungs: [
      { name: 'Hand Spool', price: 0, reelSpeed: 1 },
      { name: 'Brass Crank', price: 80, reelSpeed: 1.3 },
      { name: 'Tidewinch', price: 190, reelSpeed: 1.62 },
    ],
    blurb: 'Brings a calm fish in faster.' },
  { id: 'line', name: 'Line', icon: 'line',
    rungs: [
      { name: 'Twine', price: 0, calm: 1, snapGrace: 0 },
      { name: 'Braided Silk', price: 70, calm: 1.45, snapGrace: 0.35 },
      { name: 'Moonthread', price: 170, calm: 1.95, snapGrace: 0.8 },
    ],
    blurb: 'Tension bleeds off faster when you ease up.' },
  { id: 'lantern', name: 'Pier Lantern', icon: 'lantern',
    rungs: [
      { name: 'No Lantern', price: 0, lure: 1 },
      { name: 'Oil Lantern', price: 60, lure: 1.5 },
      { name: 'Aurora Lamp', price: 150, lure: 2.2 },
    ],
    blurb: 'Light on the water draws rare fish at dusk.' },
];

export function gearOf(id) {
  return GEAR.find((g) => g.id === id);
}

export function clockLabel(dayFraction) {
  const minutes = 17 * 60 + Math.floor(dayFraction * 4 * 60);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
