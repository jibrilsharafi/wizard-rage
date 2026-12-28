// Seeded random numbers and distance.
export const rnd = w => {
  w.seed = (w.seed + 0x6d2b79f5) | 0;
  let t = w.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const H = (a, b) => Math.sqrt(a * a + b * b);

/** Meters from a point to the middle of a zone. A stream is a line from (x0, z0) to (x, z), all the others are circles. */
export const away = (o, x, z) => {
  if (o.x0 === undefined) return H(o.x - x, o.z - z);
  const dx = o.x - o.x0,
    dz = o.z - o.z0,
    t = Math.max(0, Math.min(1, ((x - o.x0) * dx + (z - o.z0) * dz) / (dx * dx + dz * dz || 1)));
  return H(o.x0 + dx * t - x, o.z0 + dz * t - z);
};
