// Stone physics on a sheet measured in metres. The tee is (0,0), the house
// is 1.83 m in radius, stones are delivered from y = -14 and must cross the
// hog line at y = -6.4 to stay in play. Curl is a lateral acceleration that
// grows as the stone slows — that is why a draw bends late. Sweeping warms
// the ice: friction drops, the line straightens, and the stone's memory
// polishes (see stones.js). Take-outs are elastic collisions with a small
// energy loss, so a hit-and-roll really rolls.

export const HOUSE_R = 1.83;
export const BUTTON_R = 0.15;
export const STONE_R = 0.24;      // exaggerated a touch so stones read big
export const HOG_Y = -6.4;
export const BACK_Y = 1.83;
export const SHEET_HALF = 2.375;
export const DELIVERY_Y = -14;

export function launch(stone, aimX, weight, turn) {
  // weight 0..1 maps to release speed; a draw to the tee (14 m against
  // 0.16 m/s^2 of friction) is about 0.62, take-out weight about 0.9.
  const speed = 0.9 + weight * 2.0;
  const dx = aimX - 0;
  const dy = 0 - DELIVERY_Y;
  const len = Math.hypot(dx, dy);
  return {
    stoneId: stone.id,
    team: stone.team,
    x: 0, y: DELIVERY_Y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    turn,                 // +1 in-turn, -1 out-turn
    moving: true,
    crossedHog: false,
    trail: [],
    sweepHeat: 0,
    hitSomething: false,
  };
}

// Advance every moving stone by dt seconds. `sweeping` is true while the
// player holds the brush down on the thrown stone.
export function step(bodies, rink, dt, sweeping, curlOf) {
  const friction = 0.16 / rink.speed;
  for (const b of bodies) {
    if (!b.moving) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 0.02) { b.moving = false; b.vx = 0; b.vy = 0; continue; }
    const swept = sweeping && b.thrown ? 1 : 0;
    b.sweepHeat = Math.max(0, Math.min(1, b.sweepHeat + (swept ? dt * 1.6 : -dt * 0.8)));
    const mu = friction * (1 - 0.45 * b.sweepHeat);
    // Curl: lateral accel, stronger as speed falls, straightened by sweeping.
    const curl = curlOf(b) * b.turn * 0.055 * (1.6 - Math.min(1.4, speed)) *
      (1 - 0.55 * b.sweepHeat);
    const px = -b.vy / speed, py = b.vx / speed;
    b.vx += px * curl * dt;
    b.vy += py * curl * dt;
    const decel = mu * dt;
    const ns = Math.max(0, speed - decel);
    b.vx *= ns / speed; b.vy *= ns / speed;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y > HOG_Y) b.crossedHog = true;
    if (b.trail.length === 0 ||
        Math.hypot(b.x - b.trail[b.trail.length - 1][0],
                   b.y - b.trail[b.trail.length - 1][1]) > 0.12) {
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 220) b.trail.shift();
    }
    if (Math.abs(b.x) > SHEET_HALF || b.y > BACK_Y + 0.6) {
      b.moving = false; b.out = true;
    }
  }
  // Collisions: equal masses, restitution 0.92, positional separation.
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], c = bodies[j];
      if (a.out || c.out) continue;
      const dx = c.x - a.x, dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      c.x += nx * push; c.y += ny * push;
      const rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * 0.92;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      c.vx += impulse * nx; c.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) > 0.02;
      c.moving = true;
      a.hitSomething = true; c.hitSomething = true;
      if (a.thrown) a.struck = c.team;
      if (c.thrown) c.struck = a.team;
    }
  }
}

export function anyMoving(bodies) {
  return bodies.some((b) => b.moving);
}

export function distToTee(b) {
  return Math.hypot(b.x, b.y);
}

// Proper curling scoring: closest stone to the tee wins the end, one point
// per stone inside the rival's best. Stones outside the house do not count.
export function scoreEnd(bodies) {
  const live = bodies.filter((b) => !b.out && distToTee(b) <= HOUSE_R + STONE_R);
  if (live.length === 0) return { team: null, points: 0, counting: [] };
  live.sort((a, b) => distToTee(a) - distToTee(b));
  const winner = live[0].team;
  const rivalBest = live.find((b) => b.team !== winner);
  const limit = rivalBest ? distToTee(rivalBest) : Infinity;
  const counting = live.filter((b) => b.team === winner && distToTee(b) < limit);
  return { team: winner, points: counting.length, counting };
}

// Simulate a throw to rest without touching the live game (AI planning and
// the aim preview share this, so what you preview is what physics does).
export function simulate(stone, aimX, weight, turn, rink, bodies, curlOf) {
  const ghost = launch(stone, aimX, weight, turn);
  ghost.thrown = true;
  const sim = bodies.filter((b) => !b.out).map((b) => ({ ...b, trail: [] }));
  sim.push(ghost);
  for (let t = 0; t < 2400 && anyMoving(sim); t++) {
    step(sim, rink, 1 / 60, false, curlOf);
  }
  return { ghost, bodies: sim };
}
