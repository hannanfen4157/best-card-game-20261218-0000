// rng.js — deterministic seeded random number generation for Emberfall Accord.
// Every shuffle, draw and opponent decision flows through one mulberry32 stream,
// so a run seed fully reproduces a campaign (and the screenshot demo states).

/** Hash a string or number seed into a 32-bit unsigned integer. */
export function hashSeed(seed) {
  const text = String(seed ?? 'emberfall');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Create a mulberry32 generator: tiny, fast, and stable across browsers. */
export function makeRng(seed) {
  let state = hashSeed(seed) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Integer in [0, max). */
    int(max) { return Math.floor(next() * max); },
    /** Integer in [min, max] inclusive. */
    range(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    /** Pick one element of a non-empty array. */
    pick(list) { return list[Math.floor(next() * list.length)]; },
    /** True with probability p. */
    chance(p) { return next() < p; },
    /** Fisher-Yates shuffle in place; returns the same array. */
    shuffle(list) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    },
    /** A fresh child stream, so subsystems never disturb each other. */
    fork(label) { return makeRng(`${state}:${label}`); },
  };
}

/** Sample `count` distinct items without mutating the source list. */
export function sample(rng, list, count) {
  const copy = [...list];
  rng.shuffle(copy);
  return copy.slice(0, Math.min(count, copy.length));
}
