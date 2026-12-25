// Best scores and the sound setting, kept in this browser.
// Some browsers do not allow saving. Then the game just forgets.

const PREFIX = "bit-drop-";

export function load(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + name)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(name, value) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch { /* not allowed here */ }
}
