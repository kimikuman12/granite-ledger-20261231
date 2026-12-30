// The rival skip reads the house and calls a shot by score, hammer, stones
// left and personal style: draw to the button, freeze on your shot stone,
// guard the house, peel your guard, or take out your counter. Planning uses
// the same physics simulation as the player's aim preview, then skill adds
// weight error — a #24 club skip misses by metres, a #1 pro by centimetres.

import { HOUSE_R, distToTee, simulate } from './physics.js';

export function chooseShot(game, stone, rand) {
  const bodies = game.bodies.filter((b) => !b.out);
  const mine = bodies.filter((b) => b.team === 'rival')
    .sort((a, b) => distToTee(a) - distToTee(b));
  const theirs = bodies.filter((b) => b.team === 'you')
    .sort((a, b) => distToTee(a) - distToTee(b));
  const skip = game.skip;
  const iCount = mine.length && (!theirs.length || distToTee(mine[0]) < distToTee(theirs[0]));
  const stonesLeft = game.stonesLeft.rival;
  const lastStone = stonesLeft === 1;
  const roll = rand();

  let call;
  if (theirs.length && distToTee(theirs[0]) < 0.55 && roll < skip.hitBias + 0.25) {
    call = { kind: 'takeout', target: theirs[0], say: 'take-out on your shot stone' };
  } else if (theirs.length && distToTee(theirs[0]) < HOUSE_R && roll < skip.drawBias + 0.2) {
    call = { kind: 'freeze', target: theirs[0], say: 'freeze on your counter' };
  } else if (iCount && mine.length && roll < skip.guardBias + 0.15 && !lastStone) {
    call = { kind: 'guard', target: mine[0], say: 'guard in front of the house' };
  } else if (theirs.length && theirs[0].y < -HOUSE_R && roll < skip.hitBias) {
    call = { kind: 'peel', target: theirs[0], say: 'peel your guard away' };
  } else {
    call = { kind: 'draw', target: { x: 0, y: 0 }, say: 'draw to the button' };
  }

  // Search aim/weight/turn for the shot that best achieves the call.
  let best = null;
  for (const turn of [1, -1]) {
    for (let aim = -1.6; aim <= 1.61; aim += 0.2) {
      for (let weight = 0.34; weight <= 0.99; weight += 0.065) {
        const { ghost, bodies: after } = simulate(
          stone, aim, weight, turn, game.rink, bodies, game.curlOf);
        let value;
        if (call.kind === 'takeout' || call.kind === 'peel') {
          const targetAfter = after.find((b) => b.stoneId === call.target.stoneId);
          value = (targetAfter.out ? 3 : 0) +
            Math.min(2, distToTee(targetAfter)) -
            (ghost.out ? 1.2 : 0) - Math.abs(distToTee(ghost) - 0.8) * 0.3;
        } else if (call.kind === 'freeze') {
          value = -Math.hypot(ghost.x - call.target.x, ghost.y - (call.target.y - 0.5));
        } else if (call.kind === 'guard') {
          value = -Math.hypot(ghost.x - call.target.x * 0.7, ghost.y + 2.9) -
            (ghost.out ? 3 : 0);
        } else {
          value = -distToTee(ghost) - (ghost.out ? 3 : 0);
        }
        if (!best || value > best.value) best = { aim, weight, turn, value };
      }
    }
  }

  // Skill error: lower skill, wider miss.
  const err = Math.max(0.004, (100 - skip.skill) / 100) * 0.16;
  best.aim += (rand() - 0.5) * 2 * err * 3;
  best.weight = Math.max(0.1, Math.min(1, best.weight + (rand() - 0.5) * 2 * err));
  best.kind = call.kind;
  best.say = call.say;
  return best;
}
