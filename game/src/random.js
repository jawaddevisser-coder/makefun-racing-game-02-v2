// A small seeded random number generator (mulberry32), so a screenshot staged
// from a seed plays out the same way every time it is taken.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number between `min` and `max` from `random`. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One of `items`, picked by `random`. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** The smallest signed turn from `from` to `to`, in radians. */
export function angleDifference(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** `value` kept between `min` and `max`. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
