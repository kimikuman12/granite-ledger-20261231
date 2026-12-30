# GRANITE LEDGER: 96 named stones remember every rink — 12 rinks, 24 rival skips, 48 contracts, 10-end hammer season

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling season where **every stone remembers its ice**. Each of the
96 named granite stones carries a natural curl, a remembered ice temperature,
wear and a career record. A throw drifts that memory toward the rink it just
played; sweeping both bends the line and polishes the memory back toward
true. No two stones throw alike, and the ledger panel shows exactly why the
stone in your hand will curl the way it will.

- **96 named stones** (48 yours, 48 the rival's), each with granite, mass,
  natural curl, remembered ice, wear and career throws — click the ledger to
  pick who you deliver.
- **12 rinks** with distinct ice speed, curl grain, temperature and pebble.
- **24 rival skips** on a season ladder; the AI reads the house and calls
  draws, guards, freezes, peels and take-outs by score, hammer and style.
- **48 contracts** paying into your ledger for button draws, clean take-outs,
  freezes, guard walls, blanks, steals, hammer twos and polished memory.
- **10-end matches**, 8 stones a side per end, hammer to the non-scorer,
  proper end scoring (closest stone counts, one per stone inside rival best).

The sheet fills the centre of the screen: a big round house, big stones with
coloured handles, curved tracks behind every throw, and sweepers working
beside the moving stone with the brush trail streaked ahead of it. Mown-ice
bands and coloured pebble speckle keep the sheet readable at thumbnail size,
and every HUD label is measured to its box so nothing clips.

Play: ←/→ aim, ↑/↓ weight, Q/E in/out turn, SPACE throw, hold SPACE to sweep,
1–9 or click the ledger to pick a stone, N for the next end.

Source is split by job: `game/src/stones.js`, `rinks.js`, `skips.js`,
`contracts.js`, `physics.js`, `ai.js`, `state.js`, `render.js`, `input.js`,
`shots.js`, `main.js`. `vendor/makefun-game.ts` is the kit library, unchanged.

Run the entry program (Node 22): `node main.ts` writes `game/`,
`screenshots/` and `dossier.json` to `$MAKEFUN_OUTPUT_DIR` (default `/output`),
byte-identical on repeat runs. Serve `game/` with any static server to play.
