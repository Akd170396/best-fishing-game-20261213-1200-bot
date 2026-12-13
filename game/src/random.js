// Seeded randomness: one small generator every system shares, so ?seed=N replays the same
// week of fishing and the screenshot scenes are the same frame every time.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    /** Weighted pick over [{weight, ...}]; returns the chosen item. */
    weighted(list) {
      let total = 0;
      for (const item of list) total += item.weight;
      let roll = next() * total;
      for (const item of list) {
        roll -= item.weight;
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
}

/** A stable 0..1 hash of an integer, for stars, reeds and other scenery that must not swim. */
export function hash01(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 15; x = (x * 2246822519) >>> 0; x ^= x >> 13;
  return (x >>> 0) / 4294967296;
}
