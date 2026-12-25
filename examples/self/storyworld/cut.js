/**
 * A picture cut into a shape, or into letters: `cut: 'circle'`, `cut: 'torn'`, `cut: { text: 'OPEN' }`. Gives back a canvas with clear edges.
 */
const wobble = (i, n = 1) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
const round = (g, w, h, n, r) => { for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; const [x, y] = r(a, i); g.lineTo(w / 2 + (x * w) / 2, h / 2 + (y * h) / 2); } };
const PATHS = {
  circle: (g, w, h) => g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7),
  arch: (g, w, h) => { g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); },
  heart: (g, w, h) => { g.moveTo(w / 2, h); g.bezierCurveTo(-w * 0.12, h * 0.6, -w * 0.06, 0, w * 0.27, 0); g.bezierCurveTo(w * 0.4, 0, w / 2, h * 0.1, w / 2, h * 0.2); g.bezierCurveTo(w / 2, h * 0.1, w * 0.6, 0, w * 0.73, 0); g.bezierCurveTo(w * 1.06, 0, w * 1.12, h * 0.6, w / 2, h); },
  star: (g, w, h) => round(g, w, h, 10, (a, i) => { const r = i % 2 ? 0.45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  hexagon: (g, w, h) => round(g, w, h, 6, (a) => [Math.cos(a), Math.sin(a)]),
  drop: (g, w, h) => { g.moveTo(w / 2, 0); g.bezierCurveTo(w * 0.62, h * 0.24, w * 0.94, h * 0.42, w * 0.94, h * 0.62); g.bezierCurveTo(w * 0.94, h * 0.85, w * 0.74, h, w / 2, h); g.bezierCurveTo(w * 0.26, h, w * 0.06, h * 0.85, w * 0.06, h * 0.62); g.bezierCurveTo(w * 0.06, h * 0.42, w * 0.38, h * 0.24, w / 2, 0); },
  blob: (g, w, h) => round(g, w, h, 90, (a) => { const r = 0.86 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 + 4); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  torn: (g, w, h) => {
    const [n, d] = [46, Math.min(w, h) * 0.035];
    const edge = (i, k) => (wobble(i, k) * 0.6 + wobble(Math.floor(i / 5), k + 9) * 0.9) * d;
    for (let i = 0; i <= n; i++) g.lineTo((w * i) / n, edge(i, 1));
    for (let i = 0; i <= n; i++) g.lineTo(w - edge(i, 2), (h * i) / n);
    for (let i = n; i >= 0; i--) g.lineTo((w * i) / n, h - edge(i, 3));
    for (let i = n; i >= 0; i--) g.lineTo(edge(i, 4), (h * i) / n);
  },
  ticket: (g, w, h) => { const [r, c] = [Math.min(w, h) * 0.09, Math.min(w, h) * 0.05]; g.moveTo(c, 0); g.lineTo(w - c, 0); g.arc(w, 0, c, Math.PI, Math.PI / 2, true); g.lineTo(w, h / 2 - r); g.arc(w, h / 2, r, -Math.PI / 2, Math.PI / 2, true); g.lineTo(w, h - c); g.arc(w, h, c, -Math.PI / 2, Math.PI, true); g.lineTo(c, h); g.arc(0, h, c, 0, -Math.PI / 2, true); g.lineTo(0, h / 2 + r); g.arc(0, h / 2, r, Math.PI / 2, -Math.PI / 2, true); g.lineTo(0, c); g.arc(0, 0, c, Math.PI / 2, 0, true); },
};
/** Width by height of a shape that has its own. The others keep the picture's. */
const RATIO = { circle: 1, heart: 1.06, star: 1, hexagon: 0.88, drop: 0.78, blob: 1, arch: 0.72 };

export function cutOut(im, cut, font) {
  const q = typeof cut === 'string' ? { shape: cut } : cut;
  const [iw, ih] = [im.naturalWidth || im.width, im.naturalHeight || im.height];
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  if (q.text) {
    const f = `${q.weight ?? 900} 400px ${font}`;
    g.font = f;
    const m = g.measureText(q.text);
    const [w, h] = [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent];
    const k = Math.min(1, 2400 / w);
    [c.width, c.height] = [Math.ceil(w * k) + 16, Math.ceil(h * k) + 16];
    g.setTransform(k, 0, 0, k, 8, 8);
    g.font = f;
    g.fillText(q.text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    g.setTransform(1, 0, 0, 1, 0, 0);
  } else {
    if (!PATHS[q.shape]) throw new Error(`storyworld: there is no cut "${q.shape}". Use one of: ${Object.keys(PATHS).join(', ')}, or { text: 'WORD' }.`);
    const r = RATIO[q.shape] ?? iw / ih;
    const k = Math.min(1, 1500 / Math.max(iw, ih));
    const [W, H] = [iw * k, ih * k];
    [c.width, c.height] = (r > W / H ? [W, W / r] : [H * r, H]).map((v) => Math.max(8, Math.round(v)));
    g.beginPath();
    PATHS[q.shape](g, c.width, c.height);
    g.fill();
  }
  g.globalCompositeOperation = 'source-in';
  const k = Math.max(c.width / iw, c.height / ih);
  g.drawImage(im, (c.width - iw * k) / 2, (c.height - ih * k) / 2, iw * k, ih * k);
  return c;
}
