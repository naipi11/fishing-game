// species.js — the ten original fish of Lantern Tide: where each one lives,
// how rare and heavy it is, what it sells for, and how it is drawn
// (body shape, colours, pattern, glow). Picking a fish reads the cast zone,
// how dark it is, and the bait on the hook.

export const ZONES = {
  shallows: { id: 'shallows', name: 'Shallows', depth: '2 m', hint: 'small, quick, honest fish' },
  deepwater: { id: 'deepwater', name: 'Deepwater', depth: '9 m', hint: 'heavier fish under the sunset' },
  reef: { id: 'reef', name: 'Reef Edge', depth: '6 m', hint: 'strange fish among the rocks' },
};

// shape: minnow | perch | ribbon | bream | koi | eel | trout | round | lantern
// pattern: stripes | bands | spots | patches | speckle | glowspots | none
export const SPECIES = [
  {
    id: 'ember-minnow', name: 'Ember Minnow', stars: 1, zones: ['shallows'],
    weight: 30, nightBonus: 0.4, minKg: 0.08, maxKg: 0.45, pricePerKg: 14,
    fight: 0.55, shape: 'minnow', pattern: 'stripes', bodyDepth: 0.30,
    colors: { back: '#e8763a', belly: '#ffd9a0', fin: '#ffb36b', mark: '#b34a1e', glow: '#ff9a4d' },
    blurb: 'A spark with fins. Bites before you blink.',
  },
  {
    id: 'brine-perch', name: 'Brine Perch', stars: 2, zones: ['shallows', 'deepwater'],
    weight: 24, nightBonus: 0.7, minKg: 0.3, maxKg: 1.6, pricePerKg: 18,
    fight: 0.8, shape: 'perch', pattern: 'bands', bodyDepth: 0.42,
    colors: { back: '#3e7d8c', belly: '#cfe8dd', fin: '#e8a04c', mark: '#1f4a57', glow: '#7fd4c1' },
    blurb: 'Striped harbour regular, fond of pier shadows.',
  },
  {
    id: 'kelp-dancer', name: 'Kelp Dancer', stars: 2, zones: ['reef', 'shallows'],
    weight: 18, nightBonus: 0.8, minKg: 0.25, maxKg: 1.2, pricePerKg: 22,
    fight: 0.9, shape: 'ribbon', pattern: 'stripes', bodyDepth: 0.24,
    colors: { back: '#4d9e57', belly: '#d8f0b0', fin: '#8fd45e', mark: '#27632f', glow: '#a8e063' },
    blurb: 'Weaves through kelp like green ribbon in wind.',
  },
  {
    id: 'copper-bream', name: 'Copper Bream', stars: 2, zones: ['deepwater'],
    weight: 20, nightBonus: 0.7, minKg: 0.5, maxKg: 2.8, pricePerKg: 20,
    fight: 1.0, shape: 'bream', pattern: 'spots', bodyDepth: 0.52,
    colors: { back: '#b06a35', belly: '#f2cf9e', fin: '#d98e4a', mark: '#7c421c', glow: '#e8a04c' },
    blurb: 'Deep, round and stubborn. Worth the wait.',
  },
  {
    id: 'indigo-gurnard', name: 'Indigo Gurnard', stars: 3, zones: ['deepwater', 'reef'],
    weight: 12, nightBonus: 1.1, minKg: 0.6, maxKg: 3.4, pricePerKg: 34,
    fight: 1.25, shape: 'perch', pattern: 'speckle', bodyDepth: 0.44,
    colors: { back: '#3b3f8f', belly: '#b9c4f2', fin: '#7a5fd0', mark: '#23265e', glow: '#8f7ff0' },
    blurb: 'Wings like a moth, temper like a storm.',
  },
  {
    id: 'cinder-koi', name: 'Cinder Koi', stars: 3, zones: ['shallows', 'reef'],
    weight: 10, nightBonus: 1.0, minKg: 0.8, maxKg: 4.2, pricePerKg: 42,
    fight: 1.2, shape: 'koi', pattern: 'patches', bodyDepth: 0.40,
    colors: { back: '#f2ede2', belly: '#fffaf0', fin: '#e8763a', mark: '#d94f2a', glow: '#ffb36b' },
    blurb: 'White as ash, patched with banked fire.',
  },
  {
    id: 'gloam-eel', name: 'Gloam Eel', stars: 3, zones: ['reef', 'deepwater'],
    weight: 9, nightBonus: 1.8, minKg: 0.7, maxKg: 3.8, pricePerKg: 46,
    fight: 1.45, shape: 'eel', pattern: 'glowspots', bodyDepth: 0.16,
    colors: { back: '#274b5c', belly: '#7fb8a8', fin: '#3e8c7d', mark: '#ffe9a3', glow: '#ffe9a3' },
    blurb: 'A row of lit windows sliding through the dark.',
  },
  {
    id: 'starfall-trout', name: 'Starfall Trout', stars: 4, zones: ['deepwater'],
    weight: 6, nightBonus: 2.0, minKg: 1.0, maxKg: 5.5, pricePerKg: 68,
    fight: 1.6, shape: 'trout', pattern: 'speckle', bodyDepth: 0.36,
    colors: { back: '#2e5e7e', belly: '#e8f2f8', fin: '#e86a8a', mark: '#ffe9a3', glow: '#a8d8f0' },
    blurb: 'Speckled like the first stars over the harbour.',
  },
  {
    id: 'gilded-sunfish', name: 'Gilded Sunfish', stars: 4, zones: ['deepwater', 'reef'],
    weight: 5, nightBonus: 1.5, minKg: 1.5, maxKg: 7.0, pricePerKg: 82,
    fight: 1.75, shape: 'round', pattern: 'spots', bodyDepth: 0.66,
    colors: { back: '#e8a81c', belly: '#fff0b8', fin: '#f2c14e', mark: '#b8781a', glow: '#ffd24d' },
    blurb: 'A coin the sea minted and never spent.',
  },
  {
    id: 'old-king-lantern', name: 'Old King Lantern', stars: 5, zones: ['reef'],
    weight: 2.2, nightBonus: 3.2, minKg: 3.0, maxKg: 12.0, pricePerKg: 150,
    fight: 2.2, shape: 'lantern', pattern: 'glowspots', bodyDepth: 0.52,
    colors: { back: '#5c3a6e', belly: '#c9a8e8', fin: '#8f5fb8', mark: '#ffd24d', glow: '#ffd24d' },
    blurb: 'The reef keeps one lit window. Tonight it may open.',
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function starsText(stars) {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 5 - stars));
}

// Weight the draw by zone, darkness and bait. Night and good bait do not
// invent rare fish from nowhere — they multiply the rare end of the table,
// so a lantern-lit reef cast after dark is a genuinely different bet.
export function pickSpecies(zoneId, nightFactor, baitTier, lanternTier, rand) {
  const pool = SPECIES.filter((s) => s.zones.includes(zoneId));
  const weights = pool.map((s) => {
    let w = s.weight;
    if (s.stars >= 3) w *= 1 + nightFactor * (s.nightBonus - 1) * (1 + lanternTier * 0.35);
    if (s.stars >= 3) w *= 1 + baitTier * 0.45;
    if (s.stars === 1) w *= 1 - baitTier * 0.12;
    return Math.max(0.05, w);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// Size skews small; the occasional heavy fish is what records are for.
export function rollCatch(species, rand) {
  const skew = Math.pow(rand(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * skew;
  const price = Math.max(2, Math.round(kg * species.pricePerKg * (0.85 + species.stars * 0.12)));
  return { speciesId: species.id, kg: Math.round(kg * 100) / 100, price };
}

export function formatKg(kg) {
  return kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(2)} kg`;
}
