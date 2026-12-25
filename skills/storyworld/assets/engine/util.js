/** Small helpers used everywhere. No dependencies. */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
/** Smoothstep: 0 before `a`, 1 after `b`, eased between. */
export const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Ease towards a target at a speed that does not depend on the frame rate. */
export const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
/** Seeded random numbers, so a scene looks the same on every visit. */
export const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Monotone cubic through one value per beat: eases into every stop and never overshoots it. */
export function curve(ys) {
  const n = ys.length;
  if (n < 2) return () => ys[0] ?? 0;
  const d = [];
  const m = [0];
  for (let i = 0; i < n - 1; i++) d.push(ys[i + 1] - ys[i]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  m.push(0);
  return (x) => {
    if (x <= 0) return ys[0];
    if (x >= n - 1) return ys[n - 1];
    const i = Math.floor(x);
    const t = x - i;
    const a = t * t;
    const b = a * t;
    return (2 * b - 3 * a + 1) * ys[i] + (b - 2 * a + t) * m[i] + (3 * a - 2 * b) * ys[i + 1] + (b - a) * m[i + 1];
  };
}

/**
 * Scroll position to story position. Raw scroll moves evenly; this makes it linger on every beat and hurry between them,
 * so people can read without having to stop scrolling at an exact spot.
 */
export const dwell = (p, amount = 0.8) => {
  const i = Math.floor(p);
  const f = p - i;
  return i + f - (Math.sin(f * Math.PI * 2) / (Math.PI * 2)) * amount;
};
/** The inverse of dwell: where to scroll to land on story position `s`. */
export const undwell = (s, amount = 0.8) => {
  const i = Math.floor(s);
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 24; k++) {
    const c = (lo + hi) / 2;
    if (c - (Math.sin(c * Math.PI * 2) / (Math.PI * 2)) * amount < s - i) lo = c;
    else hi = c;
  }
  return i + (lo + hi) / 2;
};

/** How visible the words of beat `k` are at story position `s`, and how many pixels they have slid. */
export function wordsAt(k, s, last) {
  const d = s - k;
  const still = (k === 0 && d < 0) || (k === last && d > 0);
  return { a: still ? 1 : 1 - clamp((Math.abs(d) - 0.2) / 0.16), y: -d * 90, d };
}
