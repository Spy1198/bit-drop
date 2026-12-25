// Lets simulated players play, to see how hard the game is.
//   node scripts/measure.js
// A player needs some time to read a number, and some time for every flip.

import { createGame, flip, step } from "../js/game.js";
import { levelInfo, firstLevel } from "../js/levels.js";

const PLAYERS = {
  beginner: { read: 1.6, perBit: 0.35, flip: 0.55 },
  average: { read: 0.8, perBit: 0.2, flip: 0.35 },
  fast: { read: 0.4, perBit: 0.08, flip: 0.18 },
};
const GAMES = 200;
const STEP = 0.02;

function play(player, bits) {
  const game = createGame(firstLevel(bits));
  let target = null;
  let busy = 0;
  while (!game.isOver && game.time < 3600) {
    step(game, STEP);
    busy -= STEP;
    if (busy > 0) continue;
    const tile = game.falling[0];
    if (!tile) { target = null; continue; }
    if (tile.id !== target) {
      target = tile.id;
      busy = (player.read + player.perBit * levelInfo(game.level).bits) * (0.7 + Math.random() * 0.6);
      continue;
    }
    const wrong = game.value ^ tile.number;
    flip(game, 31 - Math.clz32(wrong));
    busy = player.flip * (0.7 + Math.random() * 0.6);
  }
  return game;
}

const middle = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
console.log("player    start   minutes  level  score   (middle of", GAMES, "games)");
for (const [name, player] of Object.entries(PLAYERS)) {
  for (const bits of [4, 6, 8]) {
    const games = Array.from({ length: GAMES }, () => play(player, bits));
    console.log(name.padEnd(9), `${bits} bits`, (middle(games.map((g) => g.time)) / 60).toFixed(1).padStart(8),
      String(middle(games.map((g) => g.level))).padStart(6), String(middle(games.map((g) => g.score))).padStart(7));
  }
}
