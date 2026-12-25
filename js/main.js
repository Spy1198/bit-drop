// The page: runs the clock, listens to keys and clicks, and asks the rules
// what happens. The rules are in game.js, and the drawing is in view.js.

import { bitCount, clearBits, createGame, digitsOf, flip, step } from "./game.js";
import { firstLevel } from "./levels.js";
import { load, save } from "./saves.js";
import { playClear, playFlip, playHit, playLand, playLevel, playOver, setSound } from "./sounds.js";
import {
  buildSwitches, burst, shake, showBanner, showBits, showFalling, showMessage, showPile, showStats, sumOf,
} from "./view.js";

const page = (id) => document.getElementById(id);
const LONGEST_STEP = 0.1; // after a hiccup, numbers must not jump
const HINTS = 3; // a new player gets help with the first numbers

let startBits = load("bits", 4);
let game = null;
let isPaused = true;
let hints = 0;
let lastTime = 0;

const bestName = () => `best-${startBits}`;
const isPlaying = () => game && !game.isOver && !isPaused;

// ---------- The game ----------

function startGame(bits) {
  startBits = bits;
  save("bits", bits);
  hints = load(bestName(), 0) === 0 ? HINTS : 0;
  game = createGame(firstLevel(bits));
  buildSwitches(bitCount(game), flipBit);
  showAll();
  showMessage("");
  setPaused(false);
}

function showAll() {
  showFalling(game);
  showPile(game);
  showBits(game);
  showStats(game, load(bestName(), 0));
}

function frame(time) {
  requestAnimationFrame(frame);
  const seconds = Math.min(LONGEST_STEP, (time - lastTime) / 1000);
  lastTime = time;
  if (!isPlaying()) return;
  const events = step(game, seconds);
  for (const event of events) {
    if (event.type === "land") {
      playLand();
      shake();
      const { number } = event.tile;
      showMessage(`Missed: ${number} is ${digitsOf(number, bitCount(game)).join("")}`);
    }
    if (event.type === "over") endGame();
  }
  if (events.some((event) => event.type === "land")) {
    showPile(game);
    showStats(game, load(bestName(), 0));
  }
  showFalling(game);
  if (events.length) showHint();
}

function showHint() {
  const next = game.falling[0];
  if (hints <= 0 || !next) return;
  const sum = sumOf(next.number);
  showMessage(sum.includes("+") ? `${next.number} is ${sum}.` : `${sum} is only the ${sum}`);
}

function flipBit(place) {
  if (!isPlaying()) return;
  const bits = bitCount(game);
  for (const event of flip(game, place)) {
    if (event.type === "flip") playFlip(event.digit);
    if (event.type === "hit") {
      playHit(game.streak);
      burst(event.tile, event.points, bits);
      hints -= 1;
      showMessage("");
    }
    if (event.type === "clear") {
      playClear();
      showBanner("Row removed");
    }
    if (event.type === "level") {
      playLevel();
      showBanner(event.moreBits ? `${bitCount(game)} bits!` : `Level ${event.level}`);
      if (event.moreBits) buildSwitches(bitCount(game), flipBit);
    }
  }
  showAll();
  showHint();
}

function clearAll() {
  if (!isPlaying() || !clearBits(game)) return;
  playFlip(0);
  showBits(game);
}

function endGame() {
  playOver();
  const best = load(bestName(), 0);
  const isBest = game.score > best;
  if (isBest) save(bestName(), game.score);
  page("over-title").textContent = isBest ? "New best score!" : "Game over";
  page("over-score").textContent = game.score.toLocaleString("en");
  page("over-text").textContent = `Level ${game.level}, ${game.totalHits} ${game.totalHits === 1 ? "number" : "numbers"} matched, longest streak ${game.bestStreak}.`
    + (isBest || !best ? "" : ` Your best is ${best.toLocaleString("en")}.`);
  const numbers = [...new Set(game.missed)].slice(-12);
  page("missed").replaceChildren(...numbers.map((number) => {
    const item = document.createElement("li");
    const digits = document.createElement("span");
    digits.textContent = digitsOf(number, bitCount(game)).join("");
    item.append(`${number} `, digits);
    return item;
  }));
  page("over").returnValue = "";
  setTimeout(() => page("over").showModal(), 700); // first see the last row land
}

// ---------- Pause ----------

function setPaused(paused) {
  isPaused = paused;
  const canContinue = Boolean(game) && !game.isOver;
  document.body.classList.toggle("is-paused", paused && canContinue);
  page("paused").hidden = !paused || !canContinue;
  page("pause-button").disabled = !canContinue;
  page("pause-button").textContent = paused && canContinue ? "Continue" : "Pause";
}

const pause = () => { if (isPlaying()) setPaused(true); };

// ---------- Windows ----------

function openNewGame() {
  pause();
  for (const button of document.querySelectorAll(".starts button")) {
    const best = load(`best-${button.value}`, 0);
    button.querySelector(".record").textContent = best ? `Best ${best.toLocaleString("en")}` : "";
  }
  page("cancel-button").hidden = !game || game.isOver;
  page("new-game").returnValue = "";
  page("new-game").showModal();
}

page("new-game").addEventListener("close", () => {
  const bits = Number(page("new-game").returnValue);
  if (bits) startGame(bits);
});
page("over").addEventListener("close", () => {
  if (page("over").returnValue === "again") startGame(startBits);
  else openNewGame();
});
// Without a game to go back to, Escape would leave an empty page.
page("new-game").addEventListener("cancel", (event) => { if (!game || game.isOver) event.preventDefault(); });

// ---------- Buttons and keys ----------

page("new-game-button").addEventListener("click", openNewGame);
page("help-button").addEventListener("click", () => { pause(); page("help").showModal(); });
page("pause-button").addEventListener("click", () => setPaused(!isPaused));
page("continue-button").addEventListener("click", () => setPaused(false));

function showSound(on) {
  setSound(on);
  page("sound-button").setAttribute("aria-pressed", on);
}
page("sound-button").addEventListener("click", () => {
  const on = !load("sound", true);
  save("sound", on);
  showSound(on);
});

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
  if (/^[1-8]$/.test(event.key) && game) flipBit(bitCount(game) - Number(event.key));
  else if (event.key === "0" || event.key === "Backspace") clearAll();
  else if ((event.key === "p" || event.key === "P" || event.key === "Escape") && game && !game.isOver) setPaused(!isPaused);
});

// Nobody can play a page that is not in front.
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
window.addEventListener("blur", pause);

showSound(load("sound", true));
buildSwitches(startBits, flipBit);
showBits({ value: 0 });
setPaused(true);
openNewGame();
requestAnimationFrame(frame);
