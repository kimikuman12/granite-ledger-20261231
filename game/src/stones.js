// The 96 named stones. Every stone is an individual: granite, mass, a
// natural curl, a remembered ice temperature, wear, and a career record.
// A throw drifts the stone's memory toward the rink it just played;
// sweeping polishes that memory back toward true. That is the whole game:
// you are not throwing 8 identical rocks, you are managing 48 personalities
// against the rival skip's 48.

const FIRST = [
  'Toll', 'Marn', 'Brack', 'Fen', 'Alder', 'Sorrel', 'Wick', 'Harrow',
  'Linn', 'Ost', 'Ravel', 'Cinder', 'Moss', 'Tarn', 'Velvet', 'Gorse',
  'Pell', 'Anvil', 'Sable', 'Rowan', 'Kestrel', 'Briar', 'Hollis', 'Marl',
];
const SECOND = [
  'Wick', 'mere', 'ford', 'shaw', 'gate', 'holm', 'reach', 'fell',
  'brook', 'stone', 'wick', 'marsh', 'cliff', 'haven', 'moor', 'crest',
];
const GRANITES = [
  { name: 'Trefor grey', hue: '#8d99ae', grip: 0.92 },
  { name: 'Ailsa Craig blue', hue: '#4a6fa5', grip: 1.0 },
  { name: 'Blue Hone', hue: '#5b8e7d', grip: 0.97 },
  { name: 'Common Green', hue: '#6a994e', grip: 0.9 },
  { name: 'Red Hone', hue: '#bc4749', grip: 0.95 },
  { name: 'Kays of Scotland', hue: '#7f5539', grip: 1.03 },
];

// Deterministic PRNG (mulberry32) so a seed always builds the same ledger.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeStones(seed = 1) {
  const rand = rng(seed * 7919 + 13);
  const stones = [];
  const used = new Set();
  for (let i = 0; i < 96; i++) {
    let name = '';
    do {
      name = FIRST[Math.floor(rand() * FIRST.length)] + ' ' +
        SECOND[Math.floor(rand() * SECOND.length)];
      if (used.has(name)) name = name + ' ' + (1 + Math.floor(rand() * 9));
    } while (used.has(name));
    used.add(name);
    const granite = GRANITES[i % GRANITES.length];
    stones.push({
      id: i,
      name,
      team: i < 48 ? 'you' : 'rival',
      granite: granite.name,
      graniteHue: granite.hue,
      grip: granite.grip,
      mass: 17.2 + rand() * 2.6,          // kg, real stones run 17-20
      naturalCurl: -0.55 + rand() * 1.1, // signed: - curls left, + right
      memory: -0.45 + rand() * 0.9,      // remembered ice, drifts per throw
      wear: Math.floor(rand() * 42),     // percent, grows with take-outs
      throws: 40 + Math.floor(rand() * 220),
      buttons: Math.floor(rand() * 14),  // career draws to the button
      takeouts: Math.floor(rand() * 18),
    });
  }
  return stones;
}

// The curl a stone will actually throw on this rink right now: its nature,
// bent by what it remembers, read against the rink's grain.
export function effectiveCurl(stone, rink) {
  const remembered = stone.memory * 0.55;
  const grain = rink.grain * 0.35;
  const wearDrag = 1 - stone.wear / 260;
  return (stone.naturalCurl + remembered + grain) * stone.grip * wearDrag;
}

// After a throw the stone remembers this rink a little more. Sweeping
// polishes: the harder you sweep, the more memory is wiped back to true.
export function settleMemory(stone, rink, sweepHeat) {
  const drift = (rink.memoryPull - stone.memory) * 0.22;
  stone.memory += drift;
  stone.memory *= 1 - Math.min(0.6, sweepHeat * 0.55);
  stone.throws += 1;
}

export function polishLabel(stone) {
  const m = Math.abs(stone.memory);
  if (m < 0.08) return 'true';
  if (m < 0.22) return 'settled';
  if (m < 0.38) return 'remembering';
  return 'haunted';
}
