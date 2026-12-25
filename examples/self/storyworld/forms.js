import { rng } from './util.js';

/**
 * Arrangements for many things at once. A swarm or a cloud of dots goes from one form to another as the story moves:
 * scatter to grid reads as "mess becomes order", sphere to wave as "it spreads", pile to stack as "sorted".
 * Each returns n rows of [x, y, z, rotX, rotY, rotZ], about 4 units wide at size 1.
 */
export const FORMS = {
  scatter(n, R) { return rows(n, () => [(R() - 0.5) * 6, (R() - 0.5) * 4.4, (R() - 0.5) * 3.4, R() * 6.3, R() * 6.3, R() * 6.3]); },
  grid(n) {
    const w = Math.ceil(Math.sqrt(n * 1.35));
    const h = Math.ceil(n / w);
    const g = Math.min(4.2 / w, 3.2 / h);
    return rows(n, (i) => [((i % w) - (w - 1) / 2) * g, ((h - 1) / 2 - Math.floor(i / w)) * g, 0, 0, 0, 0]);
  },
  sphere(n) {
    return rows(n, (i) => {
      const y = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const r = Math.sqrt(1 - y * y);
      return [Math.cos(a) * r * 1.6, y * 1.6, Math.sin(a) * r * 1.6, Math.asin(-y), Math.atan2(Math.cos(a), Math.sin(a)), 0];
    });
  },
  ring(n) { return rows(n, (i) => { const a = (i / n) * 6.2832; return [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0, 0, 0, a]; }); },
  orbit(n, R) { return rows(n, () => { const a = R() * 6.2832; const r = 1.3 + R() * 1.1; return [Math.cos(a) * r, (R() - 0.5) * 0.25, Math.sin(a) * r, R(), R() * 6, 0]; }, [0.45, 0, 0.2]); },
  wave(n) {
    const w = Math.ceil(Math.sqrt(n * 1.8));
    const g = 5.4 / w;
    return rows(n, (i) => { const x = ((i % w) - (w - 1) / 2) * g; const z = (Math.floor(i / w) - n / w / 2) * g; return [x, Math.sin(x * 1.5 + z) * 0.45 - 0.5, z, 0, 0, Math.cos(x * 1.5 + z) * 0.4]; });
  },
  stack(n) {
    const c = Math.max(1, Math.round(n / 14));
    return rows(n, (i) => { const k = i % c; const l = Math.floor(i / c); return [(k - (c - 1) / 2) * 0.62, -1.4 + l * 0.115, Math.sin(k * 2) * 0.2, Math.PI / 2, 0, (i * 0.7) % 0.3]; });
  },
  pile(n, R) { return rows(n, () => { const a = R() * 6.2832; const r = Math.sqrt(R()); return [Math.cos(a) * r * 1.9, -1.5 + (1 - r) * R() * 1.7, Math.sin(a) * r * 1.2, R() * 6.3, R() * 6.3, R() * 6.3]; }); },
  line(n) { return rows(n, (i) => [(i / Math.max(1, n - 1) - 0.5) * 4.6, 0, 0, 0, 0, 0]); },
  helix(n) { return rows(n, (i) => { const k = i / n; const a = k * 25 + (i % 2) * Math.PI; return [Math.cos(a) * 0.85, (k - 0.5) * 4, Math.sin(a) * 0.85, 0, -a, 0]; }); },
  arrow(n) {
    return rows(n, (i) => {
      const k = i / n;
      if (k < 0.55) return [-1.9 + (k / 0.55) * 3.4, ((i % 3) - 1) * 0.24, 0, 0, 0, 0];
      const q = (k - 0.55) / 0.45;
      const up = q < 0.5 ? 1 : -1;
      const v = (q % 0.5) * 2;
      return [1.75 - v * 1.05, up * v * 1.05, ((i % 3) - 1) * 0.24, 0, 0, up * -0.8];
    });
  },
};
const rows = (n, f, tilt) => Array.from({ length: n }, (_, i) => {
  const p = f(i);
  if (tilt) { const [x, y, z] = p; p[1] = y + x * Math.sin(tilt[2]) - z * Math.sin(tilt[0]); }
  return p;
});
/** How much room one item has in the tidy forms, so that items can shrink to fit. */
export const roomIn = (name, n) => {
  if (name === 'grid') { const w = Math.ceil(Math.sqrt(n * 1.35)); return Math.min(4.2 / w, 3.2 / Math.ceil(n / w)); }
  if (name === 'arrow') return Math.max(0.09, Math.min(0.24, 18.5 / n));
  if (name === 'line') return Math.max(0.05, 4.6 / n);
  return 9;
};
export const makeForm = (name, n, seed = 7) => {
  if (!FORMS[name]) throw new Error(`storyworld: unknown form "${name}". Use one of: ${Object.keys(FORMS).join(', ')}.`);
  return FORMS[name](n, rng(seed));
};

/** Turn words or a picture into n points, by looking at which pixels are filled. Returns rows of [x, y, z, r, g, b]. */
export function sample(paint, n, w, h, seed = 3) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  paint(g, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  const hits = [];
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 120) hits.push(i);
  const R = rng(seed);
  if (!hits.length) return rows(n, () => [0, 0, 0, 1, 1, 1]);
  const k = 4.4 / w;
  return rows(n, () => {
    const i = hits[Math.floor(R() * hits.length)];
    return [((i % w) + R() - w / 2) * k, (h / 2 - Math.floor(i / w) - R()) * k, (R() - 0.5) * 0.22, px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255];
  });
}
