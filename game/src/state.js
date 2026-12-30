// Season state: a 10-end match inside a season that walks 12 rinks and 24
// rival skips. 8 stones a side per end, hammer to the non-scorer (kept on a
// blank), proper end scoring, contracts paying into the ledger as shots land.

import { makeStones, effectiveCurl, settleMemory, rng } from './stones.js';
import { rinkForMatch } from './rinks.js';
import { skipForMatch } from './skips.js';
import { CONTRACTS, freshContractProgress, recordEvent } from './contracts.js';
import { launch, step, anyMoving, scoreEnd, distToTee, HOUSE_R } from './physics.js';
import { chooseShot } from './ai.js';

export const ENDS = 10;
export const STONES_PER_END = 8;

export function newSeason(seed = 1) {
  const stones = makeStones(seed);
  return {
    seed,
    rand: rng(seed * 104729 + 7),
    stones,
    matchIndex: 0,
    ledger: 1035,
    matchWins: 0,
    contractProgress: freshContractProgress(),
    contractPaid: CONTRACTS.map(() => false),
    contractsDone: 0,
    game: null,
  };
}

export function newMatch(season) {
  const game = {
    season,
    rink: rinkForMatch(season.matchIndex),
    skip: skipForMatch(season.matchIndex),
    end: 1,
    score: { you: 0, rival: 0 },
    endScores: Array.from({ length: ENDS }, () => null),
    hammer: 'you',
    bodies: [],
    stonesLeft: { you: STONES_PER_END, rival: STONES_PER_END },
    thrownThisEnd: { you: 0, rival: 0 },
    turn: 'you',
    phase: 'aim',            // aim | sliding | endDone | matchDone
    aimX: 0.35,
    weight: 0.62,
    turnDir: 1,
    selectedStone: 0,
    sweeping: false,
    message: '',
    lastCall: '',
    curlOf: null,
  };
  game.curlOf = (body) => {
    const stone = season.stones[body.stoneId];
    return effectiveCurl(stone, game.rink);
  };
  season.game = game;
  pickNextStone(game);
  game.message = `End 1 at ${game.rink.name} — you hold the hammer.`;
  return game;
}

export function stonesOf(season, team) {
  return season.stones.filter((s) => s.team === team);
}

export function pickNextStone(game) {
  // The ledger offers your least-worn true stone first; you may override.
  const mine = stonesOf(game.season, 'you')
    .slice()
    .sort((a, b) => Math.abs(a.memory) + a.wear / 90 -
                    (Math.abs(b.memory) + b.wear / 90));
  game.selectedStone = mine[game.thrownThisEnd.you % mine.length].id;
  return game.selectedStone;
}

export function currentStone(game) {
  return game.season.stones[game.selectedStone];
}

function payContracts(season, kind) {
  const done = recordEvent(season.contractProgress, season.contractPaid, kind);
  for (const c of done) {
    season.ledger += c.pay;
    season.contractsDone += 1;
  }
  return done;
}

export function throwStone(game, stone, aimX, weight, turnDir, callLabel) {
  const body = launch(stone, aimX, weight, turnDir);
  body.thrown = true;
  game.bodies.push(body);
  game.phase = 'sliding';
  game.sweeping = false;
  game.lastCall = callLabel || '';
  game.stonesLeft[stone.team] -= 1;
  game.thrownThisEnd[stone.team] += 1;
  return body;
}

export function playerThrow(game) {
  const stone = currentStone(game);
  const call = game.weight > 0.8 ? 'take-out weight' :
    game.weight < 0.5 ? 'guard weight' : 'draw weight';
  game.message = `You: ${call} with ${stone.name} (memory ${stone.memory.toFixed(2)})`;
  return throwStone(game, stone, game.aimX, game.weight, game.turnDir, call);
}

export function rivalThrow(game) {
  const pool = stonesOf(game.season, 'rival');
  const stone = pool[game.thrownThisEnd.rival % pool.length];
  const shot = chooseShot(game, stone, game.season.rand);
  game.message = `${game.skip.name}: ${shot.say} with ${stone.name}`;
  return throwStone(game, stone, shot.aim, shot.weight, shot.turn, shot.say);
}

// Advance the sliding stone; when everything rests, settle the throw:
// memory drift, contract events, next turn or end scoring.
export function tick(game, dt) {
  if (game.phase !== 'sliding') return;
  step(game.bodies, game.rink, dt, game.sweeping, game.curlOf);
  if (anyMoving(game.bodies)) return;

  const thrown = game.bodies.find((b) => b.thrown);
  if (thrown) {
    const stone = game.season.stones[thrown.stoneId];
    const wasHaunted = Math.abs(stone.memory) > 0.3;
    settleMemory(stone, game.rink, thrown.sweepHeat);
    if (stone.team === 'you') {
      if (!thrown.out && distToTee(thrown) < 0.3) {
        stone.buttons += 1;
        payContracts(game.season, 'button');
      }
      if (thrown.struck === 'rival' && !thrown.out) {
        stone.takeouts += 1;
        stone.wear = Math.min(96, stone.wear + 2);
        payContracts(game.season, 'takeout');
      }
      const rivalNear = game.bodies.some((b) => b.team === 'rival' && !b.out &&
        Math.hypot(b.x - thrown.x, b.y - (thrown.y + 0.5)) < 0.35);
      if (rivalNear && !thrown.out) payContracts(game.season, 'freeze');
      if (wasHaunted && Math.abs(stone.memory) <= 0.3) {
        payContracts(game.season, 'polish');
      }
    }
    thrown.thrown = false;
    if (!thrown.crossedHog && !thrown.hitSomething) thrown.out = true;
  }
  game.bodies = game.bodies.filter((b) => !b.out);

  if (game.stonesLeft.you === 0 && game.stonesLeft.rival === 0) {
    finishEnd(game);
    return;
  }
  // Alternate throws; the hammer team throws last in the end.
  game.turn = game.turn === 'you' ? 'rival' : 'you';
  if (game.stonesLeft[game.turn] === 0) game.turn = game.turn === 'you' ? 'rival' : 'you';
  game.phase = 'aim';
  if (game.turn === 'you') pickNextStone(game);
}

export function finishEnd(game) {
  const result = scoreEnd(game.bodies);
  const guardsStanding = game.bodies.filter(
    (b) => b.team === 'you' && b.y < -HOUSE_R && !b.out).length;
  for (let i = 0; i < guardsStanding; i++) payContracts(game.season, 'guard');
  if (result.team === null) {
    game.endScores[game.end - 1] = { you: 0, rival: 0 };
    game.message = `End ${game.end} blanked — hammer stays with ` +
      (game.hammer === 'you' ? 'you' : game.skip.name) + '.';
    if (game.hammer === 'you') payContracts(game.season, 'blank');
  } else {
    game.score[result.team] += result.points;
    game.endScores[game.end - 1] = {
      you: result.team === 'you' ? result.points : 0,
      rival: result.team === 'rival' ? result.points : 0,
    };
    const stole = result.team !== game.hammer;
    game.message = `End ${game.end}: ${result.team === 'you' ? 'you score' : game.skip.name + ' scores'} ` +
      `${result.points}${stole ? ' — a steal' : ''}.`;
    if (result.team === 'you' && stole) payContracts(game.season, 'steal');
    if (result.team === 'you' && game.hammer === 'you' && result.points >= 2) {
      payContracts(game.season, 'hammer2');
    }
    game.hammer = result.team === 'you' ? 'rival' : 'you';
  }
  game.phase = game.end >= ENDS ? 'matchDone' : 'endDone';
  if (game.phase === 'matchDone') {
    const won = game.score.you > game.score.rival;
    if (won) game.season.matchWins += 1;
    game.message += won ? ' Match won — the ledger grows.' :
      ' Match lost — the stones remember this rink.';
  }
}

export function nextEnd(game) {
  if (game.phase === 'matchDone') {
    game.season.matchIndex += 1;
    return newMatch(game.season);
  }
  game.end += 1;
  game.bodies = [];
  game.stonesLeft = { you: STONES_PER_END, rival: STONES_PER_END };
  game.thrownThisEnd = { you: 0, rival: 0 };
  game.turn = game.hammer === 'you' ? 'rival' : 'you';
  game.phase = 'aim';
  pickNextStone(game);
  game.message = `End ${game.end} of ${ENDS} — hammer: ` +
    (game.hammer === 'you' ? 'you' : game.skip.name) + '.';
  return game;
}
