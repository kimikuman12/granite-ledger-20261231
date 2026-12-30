// Keyboard and mouse: aim with arrows or by pointing at the sheet, weight
// with up/down, turn with Q/E, SPACE throws and then sweeps while held,
// click the ledger to choose which named stone you deliver, N next end.

import { pxToSheet } from './render.js';
import { playerThrow, rivalThrow, nextEnd } from './state.js';

export function attachInput(canvas, game, onChange) {
  const clampAim = () => {
    game.aimX = Math.max(-1.8, Math.min(1.8, game.aimX));
    game.weight = Math.max(0.1, Math.min(1, game.weight));
  };
  window.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (k === 'ArrowLeft') game.aimX -= 0.07;
    else if (k === 'ArrowRight') game.aimX += 0.07;
    else if (k === 'ArrowUp') game.weight += 0.03;
    else if (k === 'ArrowDown') game.weight -= 0.03;
    else if (k === 'q' || k === 'Q') game.turnDir = 1;
    else if (k === 'e' || k === 'E') game.turnDir = -1;
    else if (k === ' ') {
      ev.preventDefault();
      if (game.phase === 'aim' && game.turn === 'you') playerThrow(game);
      else if (game.phase === 'sliding') game.sweeping = true;
      else if (game.phase === 'aim' && game.turn === 'rival') rivalThrow(game);
    } else if (k === 'n' || k === 'N') {
      if (game.phase === 'endDone' || game.phase === 'matchDone') nextEnd(game);
    } else if (/^[1-9]$/.test(k)) {
      const mine = game.season.stones.filter((s) => s.team === 'you');
      game.selectedStone = mine[Number(k) - 1].id;
    }
    clampAim();
    onChange();
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.key === ' ') game.sweeping = false;
  });
  canvas.addEventListener('mousemove', (ev) => {
    if (game.phase !== 'aim' || game.turn !== 'you') return;
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    const [sx] = pxToSheet(px, py);
    if (px > 256 && px < 852) game.aimX = Math.max(-1.8, Math.min(1.8, sx));
    clampAim();
    onChange();
  });
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
    // Ledger dots: 8 across, 12 down starting at (26,128), spacing 27.
    const col = Math.round((px - 26) / 27);
    const row = Math.round((py - 128) / 27);
    if (col >= 0 && col < 8 && row >= 0 && row < 12) {
      const stone = game.season.stones[row * 8 + col];
      if (stone && stone.team === 'you') game.selectedStone = stone.id;
    }
    onChange();
  });
}
