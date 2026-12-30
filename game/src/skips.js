// 24 rival skips on the season ladder. Each has a style the AI actually
// plays: draw artists freeze and guard, hitters peel and take out, thieves
// steal ends without the hammer. Skill tightens their weight error.

const NAMES = [
  'P. Tolliver', 'M. Ashworth', 'J. Kestrel', 'R. Fenwick', 'A. Sorrel',
  'D. Harrow', 'E. Linn', 'T. Ostberg', 'B. Ravel', 'C. Cinder',
  'F. Moss', 'G. Tarn', 'H. Velvet', 'I. Gorse', 'K. Pell',
  'L. Anvil', 'N. Sable', 'O. Rowan', 'S. Briar', 'U. Hollis',
  'V. Marl', 'W. Wickham', 'Y. Alder', 'Z. Quarry',
];
const STYLES = [
  { style: 'draws to the button', draw: 0.8, hit: 0.15, guard: 0.05 },
  { style: 'hits everything', draw: 0.15, hit: 0.8, guard: 0.05 },
  { style: 'builds guard walls', draw: 0.3, hit: 0.1, guard: 0.6 },
  { style: 'freezes and steals', draw: 0.55, hit: 0.25, guard: 0.2 },
  { style: 'peels guards, then draws', draw: 0.45, hit: 0.45, guard: 0.1 },
  { style: 'patient, blanks for hammer', draw: 0.4, hit: 0.4, guard: 0.2 },
];

export const SKIPS = NAMES.map((name, i) => {
  const s = STYLES[i % STYLES.length];
  return {
    id: i,
    name,
    style: s.style,
    drawBias: s.draw,
    hitBias: s.hit,
    guardBias: s.guard,
    skill: 92 - i * 2.4,          // ladder: index 0 is #1 (a pro), 23 is #24
    aggression: 0.25 + ((i * 37) % 10) / 14,
    wins: Math.max(0, 14 - Math.floor(i / 2)),
  };
});

export function skipForMatch(matchIndex) {
  // Walk up the ladder as the season goes: match 0 meets #24.
  const idx = Math.min(SKIPS.length - 1, Math.max(0, matchIndex));
  return SKIPS[SKIPS.length - 1 - idx];
}
