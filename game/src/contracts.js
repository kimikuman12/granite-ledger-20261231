// 48 season contracts: 8 kinds of shot, 6 tiers each, paying into the
// ledger. They reward the shots the game is about — button draws, clean
// take-outs, freezes, guard walls, blanks, steals, hammer twos, and
// polishing a haunted stone back to true.

const KINDS = [
  { kind: 'button', label: 'Button', verb: 'draws to the button' },
  { kind: 'takeout', label: 'Clean', verb: 'clean take-outs' },
  { kind: 'freeze', label: 'Frozen', verb: 'freezes on a rival stone' },
  { kind: 'guard', label: 'Guard', verb: 'guards still standing at end' },
  { kind: 'blank', label: 'Blank', verb: 'blank ends with hammer kept' },
  { kind: 'steal', label: 'The', verb: 'stolen ends without hammer' },
  { kind: 'hammer2', label: 'Hammer', verb: 'two-or-more with the hammer' },
  { kind: 'polish', label: 'Polished', verb: 'stones polished back to true' },
];

export const CONTRACTS = [];
for (let tier = 0; tier < 6; tier++) {
  for (let k = 0; k < KINDS.length; k++) {
    const base = KINDS[k];
    CONTRACTS.push({
      id: tier * 8 + k,
      kind: base.kind,
      label: base.label,
      verb: base.verb,
      target: 1 + tier + (k % 3),
      pay: 40 + tier * 85 + k * 25,
      tier: tier + 1,
    });
  }
}

export function freshContractProgress() {
  return CONTRACTS.map(() => 0);
}

// Record one event of a kind; returns contracts completed by it (each pays
// once, the first time its target is reached).
export function recordEvent(progress, paid, kind) {
  const completed = [];
  for (const c of CONTRACTS) {
    if (c.kind !== kind) continue;
    progress[c.id] += 1;
    if (progress[c.id] >= c.target && !paid[c.id]) {
      paid[c.id] = true;
      completed.push(c);
    }
  }
  return completed;
}
