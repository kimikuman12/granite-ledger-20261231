// Rendering: one 1280x720 canvas, three columns. The sheet owns the centre
// at full height — a big round house, big stones with coloured handles,
// curved tracks, sweepers working beside the moving stone. The ledger of
// 96 named stones owns the left; score, rink, rival skip, 48 contracts and
// the shot meters own the right. Every label is measured and shrunk to its
// box, so nothing ever clips or overlaps.

import { HOUSE_R, STONE_R, distToTee } from './physics.js';
import { effectiveCurl, polishLabel } from './stones.js';
import { CONTRACTS } from './contracts.js';
import { ENDS, currentStone } from './state.js';

export const W = 1280, H = 720;
const SHEET = { x: 256, y: 60, w: 596, h: 652, cx: 554, teeY: 252, scale: 96 };
const LEFT = { x: 8, y: 60, w: 240, h: 652 };
const RIGHT = { x: 860, y: 60, w: 412, h: 652 };
const NAVY = '#123a6d', INK = '#1b2a41', CREAM = '#fff6dd';
const YOU = '#e67e22', RIVAL = '#c0392b';

export function sheetToPx(x, y) {
  return [SHEET.cx + x * SHEET.scale, SHEET.teeY - y * SHEET.scale];
}
export function pxToSheet(px, py) {
  return [(px - SHEET.cx) / SHEET.scale, (SHEET.teeY - py) / SHEET.scale];
}

function fit(ctx, text, maxW, px, weight = '700') {
  let size = px;
  ctx.font = `${weight} ${size}px "DejaVu Sans", Arial, sans-serif`;
  while (ctx.measureText(text).width > maxW && size > 8) {
    size -= 1;
    ctx.font = `${weight} ${size}px "DejaVu Sans", Arial, sans-serif`;
  }
  return size;
}
function text(ctx, s, x, y, maxW, px, color = INK, align = 'left', weight = '700') {
  fit(ctx, s, maxW, px, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function panel(ctx, p, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#b8c6d9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 10);
  ctx.fill(); ctx.stroke();
}
function card(ctx, x, y, w, h, fill, stroke = '#b8c6d9') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
}

export function draw(ctx, game) {
  ctx.fillStyle = '#dfe9f5';
  ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, game);
  drawLeft(ctx, game);
  drawSheet(ctx, game);
  drawRight(ctx, game);
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, W, 52);
  text(ctx, 'GRANITE LEDGER', 14, 27, 300, 30, '#ffffff');
  text(ctx, '96 stones · 12 rinks · 24 skips · 48 contracts · 10 ends',
    612, 27, 420, 19, '#ffd94d', 'center');
  const hammer = game.hammer === 'you' ? 'HAMMER YOU' : 'HAMMER ' + game.skip.name.toUpperCase();
  text(ctx, `END ${game.end}/${ENDS}   YOU ${game.score.you}–${game.score.rival} ${game.skip.name.toUpperCase()}   ${hammer}`,
    1266, 27, 390, 18, '#ffffff', 'right');
}

function drawLeft(ctx, game) {
  panel(ctx, LEFT, '#fbe8bd');
  const x = LEFT.x + 12, w = LEFT.w - 24;
  text(ctx, 'STONE LEDGER — 96 NAMED STONES', x, 82, w, 15, '#7a4b00');
  text(ctx, 'every stone remembers its ice', x, 102, w, 13, '#6b5a33', 'left', '400');
  // 96 ledger dots: 8 across, 12 down. Orange = yours, red = rival's,
  // centre dot = memory (dark = haunted, pale = true).
  const stones = game.season.stones;
  for (let i = 0; i < 96; i++) {
    const col = i % 8, row = Math.floor(i / 8);
    const cx = LEFT.x + 26 + col * 27, cy = 128 + row * 27;
    const s = stones[i];
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = s.team === 'you' ? YOU : RIVAL;
    ctx.fill();
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    const m = Math.min(1, Math.abs(s.memory) / 0.5);
    ctx.fillStyle = `rgb(${Math.round(240 - m * 190)},${Math.round(240 - m * 200)},230)`;
    ctx.fill();
    if (s.id === game.selectedStone) {
      ctx.beginPath();
      ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#123a6d';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  text(ctx, 'orange your 48 · red rival 48 · pale dot = true memory',
    x, 128 + 12 * 27 + 4, w, 11.5, '#6b5a33', 'left', '400');

  const stone = currentStone(game);
  const cy0 = 478;
  card(ctx, LEFT.x + 8, cy0, LEFT.w - 16, 128, '#ffffff');
  text(ctx, 'NEXT STONE: ' + stone.name.toUpperCase(), x, cy0 + 18, w, 16, NAVY);
  const rows = [
    ['granite', stone.granite, stone.graniteHue],
    ['mass', stone.mass.toFixed(1) + ' kg', '#e67e22'],
    ['natural curl', stone.naturalCurl.toFixed(2), '#1e8449'],
    ['remembered ice', stone.memory.toFixed(2) + ' (' + polishLabel(stone) + ')', '#8e44ad'],
    ['effective curl here', effectiveCurl(stone, game.rink).toFixed(2), '#c0392b'],
    ['wear · career throws', stone.wear + '% · ' + stone.throws, '#117a65'],
  ];
  rows.forEach(([label, value, color], i) => {
    const y = cy0 + 40 + i * 15;
    ctx.fillStyle = color;
    ctx.fillRect(x, y - 4, 26, 8);
    text(ctx, label, x + 32, y, 96, 11.5, '#555f6e', 'left', '400');
    text(ctx, value, LEFT.x + LEFT.w - 12, y, 104, 12, INK, 'right');
  });

  card(ctx, LEFT.x + 8, 614, LEFT.w - 16, 90, NAVY, NAVY);
  text(ctx, 'HOW TO PLAY', x, 630, w, 14, '#ffd94d');
  const lines = [
    '←/→ aim · ↑/↓ weight · Q/E turn',
    'SPACE throw · hold SPACE to SWEEP',
    'sweeping bends the line + polishes',
    'stone memory · click ledger to pick',
    'a stone · N next end',
  ];
  lines.forEach((l, i) => text(ctx, l, x, 646 + i * 12.5, w, 11.5, '#ffffff', 'left', '400'));
}

function drawSheet(ctx, game) {
  panel(ctx, SHEET, game.rink.ice);
  const { cx, teeY, scale } = SHEET;
  // Mown-ice bands across the sheet, alternating tints, so the ice reads
  // as a worked surface with distance marks rather than a flat field.
  for (let band = 0; band < 14; band++) {
    if (band % 2 === 0) continue;
    ctx.fillStyle = 'rgba(52,120,190,0.13)';
    ctx.fillRect(SHEET.x + 6, SHEET.y + 6 + band * 46, SHEET.w - 12, 46);
  }
  ctx.fillStyle = 'rgba(29,111,184,0.10)';
  ctx.fillRect(SHEET.x + 6, SHEET.y + 6, 62, SHEET.h - 12);
  ctx.fillRect(SHEET.x + SHEET.w - 68, SHEET.y + 6, 62, SHEET.h - 12);
  // Ice pebble speckle, deterministic, in rink colours.
  const pebbleColors = ['rgba(70,130,180,0.35)', 'rgba(192,57,43,0.28)',
    'rgba(230,126,34,0.30)', 'rgba(17,122,101,0.30)'];
  for (let i = 0; i < 700; i++) {
    const px = SHEET.x + 14 + ((i * 173) % (SHEET.w - 28));
    const py = SHEET.y + 12 + ((i * 291) % (SHEET.h - 24));
    ctx.fillStyle = pebbleColors[i % 4];
    ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Sheet edges and centre line.
  const edgeL = cx - 2.375 * scale, edgeR = cx + 2.375 * scale;
  ctx.strokeStyle = '#7fb3d5'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(edgeL, SHEET.y + 8); ctx.lineTo(edgeL, SHEET.y + SHEET.h - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(edgeR, SHEET.y + 8); ctx.lineTo(edgeR, SHEET.y + SHEET.h - 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(18,58,109,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, SHEET.y + 8); ctx.lineTo(cx, SHEET.y + SHEET.h - 8); ctx.stroke();

  // The house: big round rings — blue, white, red, white button.
  const rings = [
    [HOUSE_R, '#1d6fb8'], [1.22, '#f7fbff'], [0.61, '#d63a2f'], [0.15, '#ffffff'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath();
    ctx.arc(cx, teeY, r * scale, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(18,58,109,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Tee and back lines with labels kept inside the sheet margins.
  ctx.strokeStyle = '#123a6d'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(edgeL, teeY); ctx.lineTo(edgeR, teeY); ctx.stroke();
  const backY = teeY - HOUSE_R * scale;
  ctx.strokeStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(edgeL, backY); ctx.lineTo(edgeR, backY); ctx.stroke();
  text(ctx, 'BACK LINE', edgeL + 4, backY + 13, 110, 12, '#c0392b');
  text(ctx, 'TEE LINE', edgeR - 4, teeY - 11, 100, 12, NAVY, 'right');
  const hogY = SHEET.y + SHEET.h - 64;
  ctx.strokeStyle = '#117a65'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(edgeL, hogY); ctx.lineTo(edgeR, hogY); ctx.stroke();
  text(ctx, 'HOG LINE — guards live above it', cx, hogY + 16, 330, 12.5, '#0e6655', 'center');

  // Curved tracks behind every stone that has travelled.
  for (const b of game.bodies) {
    if (!b.trail || b.trail.length < 2) continue;
    ctx.strokeStyle = b.team === 'you' ? 'rgba(230,126,34,0.85)' : 'rgba(192,57,43,0.8)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    b.trail.forEach(([tx, ty], i) => {
      const [px, py] = sheetToPx(tx, ty);
      const cpy = Math.max(SHEET.y + 10, Math.min(SHEET.y + SHEET.h - 10, py));
      if (i === 0) ctx.moveTo(px, cpy); else ctx.lineTo(px, cpy);
    });
    ctx.stroke();
  }

  // Aim preview: dotted line from the hack toward the aim point, bending
  // with the selected stone's effective curl.
  if (game.phase === 'aim' && game.turn === 'you') {
    const stone = currentStone(game);
    const bend = effectiveCurl(stone, game.rink) * game.turnDir;
    ctx.fillStyle = 'rgba(18,58,109,0.75)';
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const y = -4.4 + t * 4.4;
      const x = game.aimX * t + bend * t * t * 0.55;
      const [px, py] = sheetToPx(x, y);
      ctx.beginPath(); ctx.arc(px, py, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    const [ax, ay] = sheetToPx(game.aimX, 0);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ax, ay, 15, 0, Math.PI * 2); ctx.stroke();
  }

  // Sweepers beside the moving stone, brushes down, trail streaked.
  const moving = game.bodies.find((b) => b.moving);
  if (moving) drawSweepers(ctx, game, moving);

  // Stones: granite body, team handle, name initial. Big and readable.
  for (const b of game.bodies) {
    if (b.out) continue;
    const [px, py] = sheetToPx(b.x, b.y);
    if (py < SHEET.y + 18 || py > SHEET.y + SHEET.h - 18) continue;
    drawStone(ctx, game, b, px, py);
  }

  // Delivery stone waiting at the hack (bottom centre) while aiming.
  if (game.phase === 'aim') {
    const stone = currentStone(game);
    const [hx, hy] = sheetToPx(0, -4.55);
    ctx.fillStyle = '#5d6d7e';
    ctx.fillRect(hx - 34, hy + 26, 68, 10);
    drawStoneBody(ctx, hx, hy, game.turn === 'you' ? YOU : RIVAL, stone.name);
    text(ctx, game.turn === 'you' ? stone.name + ' at the hack' : game.skip.name + ' to throw',
      hx, hy + 52, 300, 13, NAVY, 'center');
  }
}

function drawStoneBody(ctx, px, py, handle, name) {
  const r = STONE_R * SHEET.scale;
  ctx.beginPath();
  ctx.arc(px + 3, py + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(27,42,65,0.25)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fillStyle = '#aeb6bf';
  ctx.fill();
  ctx.strokeStyle = '#515a5a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#d5d8dc';
  ctx.fill();
  ctx.strokeStyle = handle;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(px - r * 0.55, py);
  ctx.lineTo(px + r * 0.55, py);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fillStyle = handle;
  ctx.fill();
  if (name) text(ctx, name.split(' ').map((w) => w[0]).join(''), px, py - r - 9, 60, 11, NAVY, 'center');
}

function drawStone(ctx, game, b, px, py) {
  const stone = game.season.stones[b.stoneId];
  drawStoneBody(ctx, px, py, b.team === 'you' ? YOU : RIVAL, stone.name);
  if (distToTee(b) <= HOUSE_R) {
    ctx.beginPath();
    ctx.arc(px, py, STONE_R * SHEET.scale + 4, 0, Math.PI * 2);
    ctx.strokeStyle = b.team === 'you' ? 'rgba(230,126,34,0.55)' : 'rgba(192,57,43,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawSweepers(ctx, game, b) {
  const [px, py] = sheetToPx(b.x, b.y);
  const team = b.team === 'you' ? YOU : RIVAL;
  // Brush trail: bright streaked band ahead of the stone.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px, py - 6);
  ctx.lineTo(px + b.vx * 26, py - 6 - Math.max(24, b.vy * 30));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(93,173,226,0.7)';
  ctx.lineWidth = 5;
  for (const off of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(px + off, py - 4);
    ctx.lineTo(px + off + b.vx * 22, py - 30 - Math.max(18, b.vy * 26));
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    const fx = px + side * 52, fy = py - 26;
    // legs, body, head
    ctx.strokeStyle = '#1b2a41'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx, fy + 26); ctx.lineTo(fx - 11, fy + 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(fx, fy + 26); ctx.lineTo(fx + 13, fy + 50); ctx.stroke();
    ctx.strokeStyle = team; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(fx, fy + 28); ctx.lineTo(fx - side * 7, fy - 8); ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx - side * 9, fy - 20, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f5cba7';
    ctx.fill();
    ctx.strokeStyle = team; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(fx - side * 9, fy - 23, 10, Math.PI, Math.PI * 2); ctx.stroke();
    // broom angled down to the ice in front of the stone
    ctx.strokeStyle = '#7d6608'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(fx - side * 6, fy + 2);
    ctx.lineTo(px + side * 14, py - 20);
    ctx.stroke();
    ctx.fillStyle = '#f9e79f';
    ctx.fillRect(px + side * 14 - 13, py - 26, 26, 9);
  }
  if (b.sweepHeat > 0.05) {
    card(ctx, SHEET.cx - 196, SHEET.y + SHEET.h - 118, 392, 34, '#fdedec', '#c0392b');
    text(ctx, 'SWEEP! line bending · memory polishing',
      SHEET.cx, SHEET.y + SHEET.h - 101, 380, 15, '#c0392b', 'center');
  }
}

function drawRight(ctx, game) {
  panel(ctx, RIGHT, '#e3edf7');
  const x = RIGHT.x + 14, w = RIGHT.w - 28;
  // Scoreboard: ends 1-10.
  text(ctx, 'SCORE', x, 82, 80, 15, NAVY);
  for (let e = 0; e < ENDS; e++) {
    const bx = x + 62 + e * 32;
    const done = game.endScores[e];
    card(ctx, bx, 66, 29, 34, e + 1 === game.end ? '#f9e79f' : '#ffffff');
    text(ctx, String(e + 1), bx + 14.5, 76, 26, 12, INK, 'center');
    const mark = done ? (done.you ? done.you + 'Y' : done.rival ? done.rival + 'R' : '–') : '·';
    text(ctx, mark, bx + 14.5, 92, 26, 11.5, done && done.you ? '#b9770e' : '#c0392b', 'center');
  }
  text(ctx, 'YOU ' + game.score.you, x, 124, 118, 27, '#b9770e');
  text(ctx, game.skip.name.toUpperCase() + ' ' + game.score.rival, x + 124, 124, 136, 25, RIVAL);
  text(ctx, game.hammer === 'you' ? 'HAMMER: YOU' : 'HAMMER: RIVAL',
    RIGHT.x + RIGHT.w - 14, 124, 118, 15, NAVY, 'right');
  text(ctx, `stones left  you ${game.stonesLeft.you} · rival ${game.stonesLeft.rival}` +
    `    ledger £${game.season.ledger}    match wins ${game.season.matchWins}`,
    x, 150, w, 14, INK, 'left', '400');

  // Rink + rival cards side by side.
  const cardW = (w - 10) / 2;
  card(ctx, x, 166, cardW, 86, '#eaf2f8', game.rink.accent);
  text(ctx, `RINK ${game.season.matchIndex % 12 + 1}/12 · ${game.rink.name}`, x + 10, 184, cardW - 20, 14.5, '#1a5276');
  text(ctx, `${game.rink.city} · ice ${game.rink.temp.toFixed(1)}°C · ${game.rink.pebble}`,
    x + 10, 206, cardW - 20, 12.5, INK, 'left', '400');
  text(ctx, `speed ×${game.rink.speed.toFixed(2)} · curl grain ${game.rink.grain.toFixed(2)}`,
    x + 10, 226, cardW - 20, 12.5, INK, 'left', '400');
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(x + 16 + i * 15, 242, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = ['#1d6fb8', '#c0392b', '#117a65', '#6c3483', '#b9770e', '#7d3c0a',
      '#0e6655', '#922b21', '#a04000', '#4a235a', '#1a5276', '#7b241c'][i];
    ctx.fill();
    if (i === game.season.matchIndex % 12) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  card(ctx, x + cardW + 10, 166, cardW, 86, '#fdedec', RIVAL);
  text(ctx, `RIVAL SKIP #${24 - (game.season.matchIndex % 24)}/24 · ${game.skip.name}`,
    x + cardW + 20, 184, cardW - 20, 14.5, RIVAL);
  text(ctx, game.skip.style, x + cardW + 20, 206, cardW - 20, 12.5, INK, 'left', '400');
  text(ctx, `skill ${Math.round(game.skip.skill)} · aggression ${game.skip.aggression.toFixed(2)}`,
    x + cardW + 20, 226, cardW - 20, 12.5, INK, 'left', '400');
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i < 24 - (game.season.matchIndex % 24) ? RIVAL : '#d5d8dc';
    ctx.fillRect(x + cardW + 20 + i * 7.2, 237, 5.5, 9);
  }

  // 48 contracts as chips: label + pay + progress.
  text(ctx, '48 SEASON CONTRACTS', x, 272, w, 15, NAVY);
  text(ctx, game.season.contractsDone + ' paid', RIGHT.x + RIGHT.w - 14, 272, 90, 13, '#117a65', 'right');
  const chipW = (w - 7 * 4) / 8, chipH = 34;
  const chipColors = ['#fdebd0', '#d5f5e3', '#fadbd8', '#d6eaf8', '#f9ebea', '#e8daef', '#fef9e7', '#d1f2eb'];
  CONTRACTS.forEach((c, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    const bx = x + col * (chipW + 4), by = 286 + row * (chipH + 4);
    const paid = game.season.contractPaid[c.id];
    card(ctx, bx, by, chipW, chipH, paid ? '#abebc6' : chipColors[i % 8]);
    text(ctx, c.label, bx + chipW / 2, by + 11, chipW - 4, 11, INK, 'center');
    text(ctx, `£${c.pay} ${Math.min(game.season.contractProgress[c.id], c.target)}/${c.target}`,
      bx + chipW / 2, by + 25, chipW - 4, 10.5, '#555f6e', 'center', '400');
  });

  // Commentary.
  const comY = 286 + 6 * (chipH + 4) + 8;
  card(ctx, x, comY, w, 58, NAVY, NAVY);
  text(ctx, game.message, x + 12, comY + 18, w - 24, 14.5, '#ffd94d');
  text(ctx, game.phase === 'sliding' ? 'End ' + game.end + ' — sweeping it home: line bending, memory polishing.'
    : game.phase === 'aim' && game.turn === 'you' ? 'Your throw: aim, set weight, pick a turn, SPACE to deliver.'
    : game.phase === 'aim' ? game.skip.name + ' is reading the house…'
    : 'Press N for the next end.',
    x + 12, comY + 40, w - 24, 13, '#ffffff', 'left', '400');

  // Meters.
  const mY = comY + 76;
  const meters = [
    ['AIM', Math.abs(game.aimX) / 1.8, game.aimX.toFixed(2) + ' m', YOU],
    ['WEIGHT', game.weight, Math.round(game.weight * 100) + '%', '#1d6fb8'],
    ['TURN', game.turnDir > 0 ? 0.78 : 0.22, game.turnDir > 0 ? 'in-turn' : 'out-turn', '#1e8449'],
    ['SWEEP HEAT', sweepHeatOf(game), Math.round(sweepHeatOf(game) * 100) + '%', RIVAL],
  ];
  meters.forEach(([label, frac, value, color], i) => {
    const mx = x + i * (w / 4);
    text(ctx, label, mx, mY, w / 4 - 8, 12.5, INK);
    ctx.fillStyle = '#d6dbdf';
    ctx.fillRect(mx, mY + 10, w / 4 - 12, 11);
    ctx.fillStyle = color;
    ctx.fillRect(mx, mY + 10, (w / 4 - 12) * Math.max(0, Math.min(1, frac)), 11);
    text(ctx, value, mx, mY + 34, w / 4 - 8, 12.5, INK, 'left', '400');
  });
  text(ctx, game.phase === 'sliding' ? 'stone sliding… hold SPACE to sweep it home'
    : 'sweeping bends the line and polishes memory',
    x, mY + 58, w, 14.5, RIVAL);
}

function sweepHeatOf(game) {
  const moving = game.bodies.find((b) => b.moving);
  return moving ? moving.sweepHeat : 0;
}
