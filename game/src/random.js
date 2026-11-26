// A small seeded random number generator (mulberry32): the same seed gives the same valley,
// the same ring drift and the same cloud layout, which is what makes a screenshot scene repeatable
// frame for frame.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth two-dimensional value noise: a lattice of random heights, interpolated with a smoothstep
// curve, plus a few octaves of itself. Deterministic for a given random function, evaluated once at
// boot for every terrain vertex.
export function createNoise2D(random) {
  const size = 256;
  const lattice = new Float32Array(size * size);
  for (let i = 0; i < lattice.length; i += 1) lattice[i] = random();

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function corner(x, y) {
    const px = x & (size - 1);
    const py = y & (size - 1);
    return lattice[py * size + px];
  }

  function at(x, y) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const a = corner(x0, y0);
    const b = corner(x0 + 1, y0);
    const c = corner(x0, y0 + 1);
    const d = corner(x0 + 1, y0 + 1);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }

  return function noise(x, y, octaves = 4) {
    let sum = 0;
    let amplitude = 0.5;
    let frequency = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o += 1) {
      sum += at(x * frequency, y * frequency) * amplitude;
      norm += amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }
    return sum / norm;
  };
}
