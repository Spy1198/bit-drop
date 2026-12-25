// The rules. Nothing here knows about the page, so the tests can play it too.
//
// Numbers fall down a well. Flip the bits until they add up to a number, and
// it is gone. A number that lands stays there as a row and makes the well
// shorter. Too many rows end the game.

import { HITS_PER_LEVEL, ROWS, levelInfo } from "./levels.js";

export const MAX_PILE = 6;
export const STREAK_CLEARS = 10; // this many hits in a row remove one row
const MAX_MULTIPLIER = 5;
const QUICK_NEXT = 0.35; // seconds until the next number, when the well is empty

export function createGame(level = 1, random = Math.random) {
  return {
    level,
    hits: 0, // in this level
    value: 0, // what the bits add up to
    falling: [], // { id, number, y, lane }, the lowest number first
    pile: [], // the numbers that landed, the lowest row first
    missed: [], // every number that landed, also when its row is gone again
    score: 0,
    streak: 0,
    bestStreak: 0,
    totalHits: 0,
    flips: 0,
    time: 0,
    wait: QUICK_NEXT,
    recent: [],
    nextId: 1,
    isOver: false,
    random,
  };
}

export const bitCount = (game) => levelInfo(game.level).bits;
export const multiplier = (game) => Math.min(MAX_MULTIPLIER, 1 + Math.floor(game.streak / 5));
export const floorOf = (game) => ROWS - game.pile.length;
export const digitsOf = (number, bits) => [...number.toString(2).padStart(bits, "0")].map(Number);

// More points for more bits, for catching it early, and for a streak.
export function pointsFor(game, y) {
  const height = 1 - Math.min(1, Math.max(0, y / (ROWS - 1)));
  return Math.round(bitCount(game) * 10 * (1 + height)) * multiplier(game);
}

// Moves the game on. Returns what happened: "new", "land", "over".
export function step(game, seconds) {
  if (game.isOver) return [];
  const events = [];
  const { speed, gap } = levelInfo(game.level);
  game.time += seconds;
  for (const tile of game.falling) tile.y += speed * seconds;

  while (game.falling.length && game.falling[0].y + 1 >= floorOf(game)) {
    const tile = game.falling.shift();
    game.pile.push(tile.number);
    game.missed.push(tile.number);
    game.streak = 0;
    events.push({ type: "land", tile });
    if (game.pile.length >= MAX_PILE) {
      game.isOver = true;
      events.push({ type: "over" });
      return events;
    }
  }

  if (game.falling.length) {
    if (game.falling.at(-1).y >= gap - 1) events.push(addNumber(game));
  } else {
    game.wait -= seconds;
    if (game.wait <= 0) events.push(addNumber(game));
  }
  return events;
}

function addNumber(game) {
  const highest = 2 ** bitCount(game) - 1;
  const taken = new Set([game.value, ...game.recent, ...game.falling.map((tile) => tile.number)]);
  let number;
  do number = 1 + Math.floor(game.random() * highest); while (taken.has(number));
  const tile = { id: game.nextId++, number, y: -1, lane: game.random() };
  game.falling.push(tile);
  game.recent = [number, ...game.recent].slice(0, 4);
  game.wait = QUICK_NEXT;
  return { type: "new", tile };
}

// Flips the bit that is worth 2 ** place. Returns what happened:
// "flip", "hit", "clear" (a row is gone) and "level".
export function flip(game, place) {
  if (game.isOver || place < 0 || place >= bitCount(game)) return [];
  game.value ^= 1 << place;
  game.flips += 1;
  const events = [{ type: "flip", place, digit: (game.value >> place) & 1 }];

  const index = game.falling.findIndex((tile) => tile.number === game.value);
  if (index < 0) return events;
  const [tile] = game.falling.splice(index, 1);
  const points = pointsFor(game, tile.y);
  game.score += points;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.totalHits += 1;
  events.push({ type: "hit", tile, points });

  if (game.streak % STREAK_CLEARS === 0 && game.pile.length) {
    events.push({ type: "clear", number: game.pile.pop() });
  }
  game.hits += 1;
  if (game.hits >= HITS_PER_LEVEL) {
    const bits = bitCount(game);
    game.hits = 0;
    game.level += 1;
    events.push({ type: "level", level: game.level, moreBits: bitCount(game) > bits });
  }
  return events;
}

// All bits back to 0. No number is 0, so this never hits anything.
export function clearBits(game) {
  if (game.isOver || !game.value) return false;
  game.value = 0;
  return true;
}
