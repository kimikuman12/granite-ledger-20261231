// Staged scenes for screenshots (?shot=cover|breadth|score|sweep&seed=1).
// Each is a real game state rendered by the game's own renderer: stones in
// the house from both teams, curved tracks, sweepers working, end, hammer
// and score on screen. The sequence runs core loop -> season systems ->
// end scoring -> the sweep that bends the line.

import { newSeason, newMatch } from './state.js';

function body(game, team, x, y, opts = {}) {
  const pool = game.season.stones.filter((s) => s.team === team);
  const idx = game.bodies.filter((b) => b.team === team).length;
  const stone = pool[(idx * 5 + 3) % pool.length];
  const trail = [];
  const bend = opts.bend ?? (team === 'you' ? 0.5 : -0.45);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    trail.push([
      x * t + bend * t * (1 - t) * 1.6,
      -4.55 + (y + 4.55) * t,
    ]);
  }
  const b = {
    stoneId: stone.id, team, x, y,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0,
    turn: 1, moving: !!opts.moving, crossedHog: true,
    trail, sweepHeat: opts.sweepHeat ?? 0,
    thrown: !!opts.moving, hitSomething: false, out: false,
  };
  game.bodies.push(b);
  return b;
}

function base(seed, matchIndex, end, scoreYou, scoreRival, hammer) {
  const season = newSeason(seed);
  season.matchIndex = matchIndex;
  const game = newMatch(season);
  game.end = end;
  game.score = { you: scoreYou, rival: scoreRival };
  game.hammer = hammer;
  game.endScores = Array.from({ length: 10 }, (_, i) => {
    if (i >= end - 1) return null;
    return i % 3 === 0 ? { you: 2, rival: 0 } : i % 3 === 1 ? { you: 0, rival: 1 } : { you: 1, rival: 0 };
  });
  return game;
}

export function stagedGame(shot, seed = 1) {
  if (shot === 'breadth') {
    const game = base(seed, 5, 7, 5, 4, 'rival');
    game.season.ledger = 2410;
    game.season.matchWins = 3;
    game.season.contractProgress = game.season.contractProgress.map((_, i) => i % 4);
    game.season.contractPaid = game.season.contractPaid.map((_, i) => i % 9 === 0);
    game.season.contractsDone = 6;
    body(game, 'you', 0.28, 0.22);
    body(game, 'rival', -0.62, 0.55);
    body(game, 'you', 0.95, -0.5);
    body(game, 'rival', -1.15, -0.95);
    body(game, 'you', -0.15, -2.75);
    body(game, 'rival', 0.72, -3.3);
    game.stonesLeft = { you: 5, rival: 5 };
    game.phase = 'aim';
    game.turn = 'you';
    game.message = 'Match 6 of the season — 12 rinks, 24 skips, one ledger.';
    return game;
  }
  if (shot === 'score') {
    const game = base(seed, 11, 10, 6, 6, 'you');
    game.season.ledger = 3985;
    game.season.matchWins = 8;
    body(game, 'you', 0.12, 0.1);
    body(game, 'you', -0.48, 0.42);
    body(game, 'rival', 0.78, 0.3);
    body(game, 'rival', -0.95, -0.6);
    body(game, 'you', 1.25, -1.1);
    body(game, 'rival', 0.2, -2.9);
    game.stonesLeft = { you: 0, rival: 0 };
    game.phase = 'endDone';
    game.message = 'End 10: you score 2 — hammer two, contract paid.';
    return game;
  }
  if (shot === 'sweep') {
    const game = base(seed, 2, 6, 4, 3, 'you');
    body(game, 'rival', -0.3, 0.35);
    body(game, 'you', 0.66, -0.42);
    body(game, 'rival', 1.05, 0.72);
    body(game, 'you', -0.9, -1.35);
    body(game, 'you', 0.18, -2.35, { moving: true, vx: 0.12, vy: 0.85, sweepHeat: 0.92, bend: 0.85 });
    game.stonesLeft = { you: 3, rival: 4 };
    game.phase = 'sliding';
    game.sweeping = true;
    game.message = 'Sweeping bends the line and polishes the stone true.';
    return game;
  }
  // cover: the core loop mid-throw in end 4.
  const game = base(seed, 0, 4, 3, 2, 'you');
  body(game, 'rival', -0.42, 0.48);
  body(game, 'you', 0.55, 0.18);
  body(game, 'rival', 1.02, -0.66);
  body(game, 'you', -1.08, -0.9);
  body(game, 'rival', -0.2, -2.95);
  body(game, 'you', 0.42, -2.15, { moving: true, vx: -0.08, vy: 0.9, sweepHeat: 0.85, bend: 0.7 });
  game.stonesLeft = { you: 2, rival: 2 };
  game.phase = 'sliding';
  game.sweeping = true;
  game.weight = 0.62;
  game.aimX = 0.35;
  game.message = 'You: draw with ' + game.season.stones[game.selectedStone].name +
    ' — sweeping it home.';
  return game;
}
