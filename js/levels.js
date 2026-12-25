// How hard every level is.
//
// speed: rows a number falls in a second. The well is ROWS high.
// gap:   rows between a number and the next one.

export const ROWS = 10;
export const HITS_PER_LEVEL = 8;

const LEVELS = [
  { bits: 4, speed: 0.75, gap: 6 },
  { bits: 4, speed: 0.95, gap: 5 },
  { bits: 4, speed: 1.2, gap: 4.5 },
  { bits: 6, speed: 0.75, gap: 5 },
  { bits: 6, speed: 0.95, gap: 4.5 },
  { bits: 6, speed: 1.15, gap: 4.2 },
  { bits: 8, speed: 0.75, gap: 4.5 },
  { bits: 8, speed: 0.9, gap: 4.2 },
];

// After the last level in the list, every level is a bit faster than the one before.
export function levelInfo(level) {
  const last = LEVELS.length;
  if (level <= last) return LEVELS[level - 1];
  const more = level - last;
  return { bits: 8, speed: 0.9 + more * 0.12, gap: Math.max(3, 4.2 - more * 0.15) };
}

// The first level with this many bits.
export const firstLevel = (bits) => LEVELS.findIndex((level) => level.bits === bits) + 1;
