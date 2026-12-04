// random.js — small seeded RNG (mulberry32) plus helpers, so one seed
// always builds the same sector. No external code.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const rand = mulberry32(seed);
  return {
    next: rand,
    // float in [min, max)
    range(min, max) {
      return min + rand() * (max - min);
    },
    // integer in [min, max]
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    // pick one element
    pick(list) {
      return list[Math.floor(rand() * list.length)];
    },
  };
}
