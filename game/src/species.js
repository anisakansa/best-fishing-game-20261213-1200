// The fish of Danau Senja: ten original species, each with a home spot, a time of day it
// bites, a weight range and a price per kilogram. Rarity tiers gate behind bait upgrades:
// tier 1 bites on bread crumbs, tier 2 needs worms, tier 3 needs golden lures.

export const SPECIES = [
  { id: 'carp', name: 'Common Carp', spot: 'shallows', times: ['dawn', 'day', 'dusk', 'night'], tier: 1, minKg: 0.4, maxKg: 2.0, pricePerKg: 4, fight: 1.0, color: '#c98f4e', belly: '#e8c88f', len: 52 },
  { id: 'tilapia', name: 'Blue Tilapia', spot: 'shallows', times: ['day', 'dusk'], tier: 1, minKg: 0.3, maxKg: 1.2, pricePerKg: 6, fight: 0.9, color: '#5b8fb5', belly: '#bcd6e6', len: 44 },
  { id: 'gourami', name: 'Sunset Gourami', spot: 'lilies', times: ['dawn', 'day', 'dusk', 'night'], tier: 1, minKg: 0.5, maxKg: 1.8, pricePerKg: 8, fight: 1.1, color: '#e07a5f', belly: '#f2c94c', len: 48 },
  { id: 'catfish', name: 'River Catfish', spot: 'deep', times: ['dawn', 'day', 'dusk', 'night'], tier: 1, minKg: 1.0, maxKg: 4.5, pricePerKg: 7, fight: 1.3, color: '#5a5a6e', belly: '#c9c9d6', len: 64 },
  { id: 'snakehead', name: 'Stripe Snakehead', spot: 'deep', times: ['dawn', 'day'], tier: 2, minKg: 0.8, maxKg: 3.2, pricePerKg: 11, fight: 1.6, color: '#4e7a3a', belly: '#d8e6b0', len: 58 },
  { id: 'pangasius', name: 'Silver Pangasius', spot: 'deep', times: ['dawn', 'day', 'dusk', 'night'], tier: 2, minKg: 1.5, maxKg: 6.0, pricePerKg: 9, fight: 1.5, color: '#9fb4c7', belly: '#eef3f7', len: 70 },
  { id: 'eel', name: 'Giant Lake Eel', spot: 'deep', times: ['night'], tier: 2, minKg: 1.2, maxKg: 5.0, pricePerKg: 14, fight: 1.9, color: '#3a3a4a', belly: '#8f8fa8', len: 84 },
  { id: 'arowana', name: 'Golden Arowana', spot: 'lilies', times: ['dusk', 'night'], tier: 3, minKg: 0.8, maxKg: 2.6, pricePerKg: 38, fight: 2.1, color: '#d4a017', belly: '#f7dc6f', len: 56 },
  { id: 'koi', name: 'Rainbow Koi', spot: 'shallows', times: ['dawn'], tier: 3, minKg: 0.6, maxKg: 2.2, pricePerKg: 42, fight: 1.8, color: '#e86a92', belly: '#ffffff', len: 50 },
  { id: 'dragon', name: 'Lake Dragonfish', spot: 'deep', times: ['night'], tier: 3, minKg: 2.0, maxKg: 8.0, pricePerKg: 30, fight: 2.6, color: '#7d5ba6', belly: '#c9b8e8', len: 92 },
];

/** Weight a species by how well it fits the spot, time and bait: 0 means it cannot bite. */
function fitScore(fish, spotId, timeId, baitTier) {
  if (fish.tier > baitTier) return 0;
  if (fish.spot !== spotId) return 0;
  if (!fish.times.includes(timeId)) return 0;
  // Rarer fish bite less often even when everything fits.
  return 1 / fish.tier;
}

/** Pick the fish that takes the bait, or null when nothing bites this cast. */
export function pickSpecies(random, spotId, timeId, baitTier) {
  let total = 0;
  const scored = [];
  for (const fish of SPECIES) {
    const score = fitScore(fish, spotId, timeId, baitTier);
    scored.push([fish, score]);
    total += score;
  }
  if (total <= 0) return null;
  let roll = random() * total;
  for (const [fish, score] of scored) {
    roll -= score;
    if (roll <= 0) return fish;
  }
  return scored[scored.length - 1][0];
}

/** A fish's weight in kilograms, from its range and a seeded roll. */
export function rollWeight(random, fish) {
  const t = random();
  return fish.minKg + (fish.maxKg - fish.minKg) * t * t;
}

/** What a catch is worth: price per kilo times weight, rounded to whole coins. */
export function catchValue(fish, kg) {
  return Math.max(1, Math.round(fish.pricePerKg * kg));
}

/** Format kilograms with one decimal, as the log and catch card show it. */
export function formatKg(kg) {
  return `${kg.toFixed(1)} kg`;
}
