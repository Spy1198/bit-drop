import test from "node:test";
import assert from "node:assert/strict";
import { MAX_PILE, STREAK_CLEARS, bitCount, clearBits, createGame, digitsOf, flip, floorOf, multiplier, step } from "../js/game.js";
import { HITS_PER_LEVEL, ROWS, firstLevel, levelInfo } from "../js/levels.js";

// The same "random" numbers every time.
function seeded(seed = 1) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}
function untilNumber(game) {
  while (!game.falling.length) step(game, 0.05);
  return game.falling[0];
}
// Flips every bit that is wrong. Returns all events.
function solve(game, number) {
  const events = [];
  for (let place = 0; place < 8; place++) {
    if (((game.value ^ number) >> place) & 1) events.push(...flip(game, place));
    if (events.some((event) => event.type === "hit")) break;
  }
  return events;
}
const types = (events) => events.map((event) => event.type);

test("a number disappears when the bits add up to it", () => {
  const game = createGame(1, seeded());
  const { number } = untilNumber(game);
  const events = solve(game, number);
  assert.equal(game.value, number);
  assert.equal(events.at(-1).type, "hit");
  assert.equal(game.falling.length, 0);
  assert.ok(game.score > 0);
});

test("a number that lands becomes a row and ends the streak", () => {
  const game = createGame(1, seeded());
  solve(game, untilNumber(game).number);
  assert.equal(game.streak, 1);
  const { number } = untilNumber(game);
  while (!game.pile.length) step(game, 0.05);
  assert.deepEqual(game.pile, [number]);
  assert.equal(game.streak, 0);
  assert.equal(floorOf(game), ROWS - 1);
});

test("the game ends when the pile is full, and then nothing moves", () => {
  const game = createGame(1, seeded());
  let events = [];
  for (let i = 0; i < 100000 && !game.isOver; i++) events = step(game, 0.05);
  assert.equal(events.at(-1).type, "over");
  assert.equal(game.pile.length, MAX_PILE);
  assert.deepEqual(step(game, 1), []);
  assert.deepEqual(flip(game, 0), []);
});

test("numbers fit the bits, are never 0, and are never solved already", () => {
  for (const level of [1, 4, 7]) {
    const game = createGame(level, seeded(level));
    for (let i = 0; i < 300; i++) {
      const events = step(game, 0.4).filter((event) => event.type === "new");
      for (const { tile } of events) {
        assert.ok(tile.number >= 1 && tile.number < 2 ** bitCount(game));
        assert.notEqual(tile.number, game.value);
      }
      assert.equal(new Set(game.falling.map((tile) => tile.number)).size, game.falling.length);
      if (game.falling.length > 1) solve(game, game.falling[0].number);
      game.pile = [];
      game.level = level;
    }
  }
});

test("a long streak multiplies the points and removes a row", () => {
  const game = createGame(1, seeded(5));
  game.pile = [3];
  let events = [];
  for (let i = 0; i < STREAK_CLEARS; i++) events = solve(game, untilNumber(game).number);
  assert.ok(types(events).includes("clear"));
  assert.deepEqual(game.pile, []);
  assert.equal(multiplier(game), 3);
  game.streak = 500;
  assert.equal(multiplier(game), 5);
});

test("the levels go up, and new bits keep the old value", () => {
  const game = createGame(3, seeded(9));
  let events = [];
  for (let i = 0; i < HITS_PER_LEVEL; i++) events = solve(game, untilNumber(game).number);
  assert.deepEqual(events.at(-1), { type: "level", level: 4, moreBits: true });
  assert.equal(bitCount(game), 6);
  assert.ok(game.value > 0 && game.value < 16);
});

test("catching a number early gives more points", () => {
  const early = createGame(1, seeded());
  const late = createGame(1, seeded());
  solve(early, untilNumber(early).number);
  untilNumber(late);
  while (late.falling[0].y < 7) step(late, 0.05);
  solve(late, late.falling[0].number);
  assert.ok(early.score > late.score);
});

test("clearing the bits sets them to 0", () => {
  const game = createGame();
  flip(game, 3);
  assert.equal(clearBits(game), true);
  assert.equal(game.value, 0);
  assert.equal(clearBits(game), false);
});

test("a bit that is not there does nothing", () => {
  const game = createGame();
  assert.deepEqual(flip(game, 4), []);
  assert.deepEqual(flip(game, -1), []);
  assert.equal(game.value, 0);
});

test("binary digits", () => {
  assert.deepEqual(digitsOf(13, 4), [1, 1, 0, 1]);
  assert.deepEqual(digitsOf(13, 6), [0, 0, 1, 1, 0, 1]);
});

test("every start has a level, and speed keeps going up after the last one", () => {
  assert.deepEqual([4, 6, 8].map(firstLevel), [1, 4, 7]);
  for (let level = 8; level < 40; level++) assert.ok(levelInfo(level + 1).speed > levelInfo(level).speed);
});
