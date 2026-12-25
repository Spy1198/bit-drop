// Short sounds, made with the Web Audio API, so there are no sound files.

let audio = null; // browsers only allow sound after the first click
let isOn = true;

export function setSound(on) {
  isOn = on;
}

// One soft note. "after" is how many seconds to wait.
function note(frequency, { after = 0, length = 0.15, volume = 0.12, type = "triangle" } = {}) {
  if (!isOn || !globalThis.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
  const begin = audio.currentTime + after;
  const oscillator = audio.createOscillator();
  const loudness = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  loudness.gain.setValueAtTime(volume, begin);
  loudness.gain.exponentialRampToValueAtTime(0.0001, begin + length);
  oscillator.connect(loudness).connect(audio.destination);
  oscillator.start(begin);
  oscillator.stop(begin + length);
}

const SCALE = [0, 2, 4, 7, 9]; // these notes sound good in any order
const tone = (step) => 392 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12);

// A 1 sounds higher than a 0.
export const playFlip = (digit) => note(digit ? 330 : 247, { length: 0.07, volume: 0.08 });
// A longer streak sounds higher.
export function playHit(streak) {
  const step = Math.min(streak - 1, 11);
  note(tone(step), { length: 0.18, volume: 0.14 });
  note(tone(step + 2), { after: 0.07, length: 0.28, volume: 0.14 });
}
export const playLand = () => note(98, { length: 0.35, volume: 0.25, type: "sawtooth" });
export const playClear = () => [784, 988, 1175].forEach((f, i) => note(f, { after: 0.12 + i * 0.06, length: 0.25 }));
export const playLevel = () => [392, 523, 659, 784].forEach((f, i) => note(f, { after: 0.15 + i * 0.08, length: 0.3 }));
export const playOver = () => [330, 277, 220, 165].forEach((f, i) => note(f, { after: 0.2 + i * 0.18, length: 0.4 }));
