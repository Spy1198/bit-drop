// Draws the game: the falling numbers, the pile, the bits and the effects.
// It only shows things. The rules are in game.js.

import { MAX_PILE, bitCount, digitsOf, floorOf, multiplier } from "./game.js";
import { HITS_PER_LEVEL, ROWS } from "./levels.js";

const page = (id) => document.getElementById(id);
const well = page("well");
const tiles = new Map(); // id of a falling number -> its element
const HURRY_ROWS = 3; // this close to the floor, a number turns yellow
const calm = matchMedia("(prefers-reduced-motion: reduce)");

function make(tag, className, text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// "8 + 4 + 1" for 13
export function sumOf(number) {
  const parts = [];
  for (let place = 7; place >= 0; place--) if ((number >> place) & 1) parts.push(2 ** place);
  return parts.join(" + ");
}

// ---------- The bits ----------

export function buildSwitches(bits, onFlip) {
  document.querySelector(".machine").style.setProperty("--bits", bits);
  page("guides").replaceChildren(...Array.from({ length: bits }, () => make("i", "")));
  const buttons = Array.from({ length: bits }, (_, index) => {
    const place = bits - 1 - index;
    const button = make("button", "switch");
    button.type = "button";
    button.dataset.place = place;
    button.append(make("span", "worth", 2 ** place), make("span", "digit"), make("span", "key", index + 1));
    // A finger or mouse flips when it goes down, which feels faster than a click.
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      onFlip(place);
    });
    button.addEventListener("click", (event) => { if (event.detail === 0) onFlip(place); });
    return button;
  });
  page("switches").replaceChildren(...buttons, make("output", "total"));
}

export function showBits(game) {
  for (const button of document.querySelectorAll(".switch")) {
    const place = Number(button.dataset.place);
    const digit = (game.value >> place) & 1;
    button.classList.toggle("on", digit === 1);
    button.querySelector(".digit").textContent = digit;
    button.setAttribute("aria-pressed", digit === 1);
    button.setAttribute("aria-label", `Bit worth ${2 ** place}`);
  }
  document.querySelector(".total").textContent = game.value;
}

// ---------- The well ----------

export function showFalling(game) {
  const present = new Set();
  for (const tile of game.falling) {
    present.add(tile.id);
    let element = tiles.get(tile.id);
    if (!element) {
      element = make("div", "tile", tile.number);
      element.style.left = `calc(${tile.lane} * (100% - var(--tile)))`;
      tiles.set(tile.id, element);
      page("falling").append(element);
    }
    element.style.transform = `translateY(${tile.y * 100}%)`;
    element.classList.toggle("hurry", floorOf(game) - tile.y - 1 < HURRY_ROWS);
  }
  for (const [id, element] of tiles) {
    if (present.has(id)) continue;
    element.remove();
    tiles.delete(id);
  }
}

export function showPile(game) {
  const bits = bitCount(game);
  const rows = game.pile.map((number, index) => {
    const row = make("div", "row");
    row.style.bottom = `${index * (100 / ROWS)}%`;
    row.append(...digitsOf(number, bits).map((digit) => make("span", `cell bit-${digit}`, digit)), make("b", "", number));
    return row;
  });
  page("pile").replaceChildren(...rows);
  page("limit").style.bottom = `${MAX_PILE * (100 / ROWS)}%`;
  well.classList.toggle("danger", game.pile.length >= MAX_PILE - 2);
}

export function showStats(game, best) {
  page("score").textContent = game.score.toLocaleString("en");
  page("best").textContent = Math.max(best, game.score).toLocaleString("en");
  page("level").textContent = game.level;
  page("streak").textContent = game.streak;
  page("multiplier").textContent = multiplier(game) > 1 ? `×${multiplier(game)}` : "";
  page("progress").replaceChildren(...Array.from({ length: HITS_PER_LEVEL }, (_, index) =>
    make("i", index < game.hits ? "done" : "")));
}

// ---------- Effects ----------

// The number bursts into its own ones and zeros.
export function burst(tile, points, bits) {
  const box = tiles.get(tile.id);
  if (!box) return;
  const x = box.offsetLeft + box.offsetWidth / 2;
  const y = (tile.y + 0.5) * box.offsetHeight;
  const add = (element, frames, duration) => {
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    page("falling").append(element);
    element.animate(frames, { duration, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)", fill: "both" })
      .finished.then(() => element.remove(), () => element.remove());
  };
  add(make("div", "points", `+${points}`), [
    { transform: "translate(-50%, -50%) scale(0.6)", opacity: 1 },
    { transform: "translate(-50%, -140%) scale(1)", opacity: 1, offset: 0.6 },
    { transform: "translate(-50%, -190%) scale(1)", opacity: 0 },
  ], 900);
  if (calm.matches) return;
  add(make("div", "ring"), [
    { transform: "translate(-50%, -50%) scale(0.4)", opacity: 1 },
    { transform: "translate(-50%, -50%) scale(2.6)", opacity: 0 },
  ], 450);
  const digits = digitsOf(tile.number, bits);
  digits.forEach((digit, index) => {
    const angle = Math.PI * (1.1 + 0.8 * (index / (digits.length - 1)));
    const far = 70 + Math.random() * 50;
    add(make("div", `spark bit-${digit}`, digit), [
      { transform: "translate(-50%, -50%)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(angle) * far}px), calc(-50% + ${Math.sin(angle) * far}px)) scale(0.5)`, opacity: 0 },
    ], 700);
  });
}

function playAnimation(element, name) {
  element.classList.remove(name);
  void element.offsetWidth; // starts the animation again
  element.classList.add(name);
}

export const shake = () => playAnimation(well, "shake");

export function showBanner(text) {
  page("banner").textContent = text;
  playAnimation(page("banner"), "show");
}

export const showMessage = (text) => { page("message").textContent = text; };
