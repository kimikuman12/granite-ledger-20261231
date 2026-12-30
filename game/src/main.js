// Boot: build the season, wire input, run the frame loop. The rival throws
// on its own after a short read of the house; physics ticks at a fixed
// step so a throw plays out the same on every machine.

import { newSeason, newMatch, tick, rivalThrow } from './state.js';
import { draw, W, H } from './render.js';
import { attachInput } from './input.js';
import { stagedGame } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

let game;
if (shot) {
  game = stagedGame(shot, seed);
  draw(ctx, game);
} else {
  const season = newSeason(seed);
  game = newMatch(season);
  attachInput(canvas, game, () => draw(ctx, game));
  let last = performance.now();
  let rivalTimer = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.phase === 'sliding') {
      // Fixed-step physics in small slices for stable collisions.
      const steps = Math.max(1, Math.round(dt / (1 / 120)));
      for (let i = 0; i < steps; i++) tick(game, dt / steps);
    } else if (game.phase === 'aim' && game.turn === 'rival') {
      rivalTimer += dt;
      if (rivalTimer > 1.1) {
        rivalTimer = 0;
        rivalThrow(game);
      }
    } else {
      rivalTimer = 0;
    }
    draw(ctx, game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

window.__graniteLedger = { game };
