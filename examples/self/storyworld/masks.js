import * as T from 'three';
import { clamp, mix, ss } from './util.js';

/**
 * A new place that opens through a shape: a plate of one colour closes over the old place and opens on the new one.
 *   mask: 'circle' | 'diamond' | 'blinds' | 'bars' | 'cells' | 'ink' | 'letters' | './logo.svg'
 *   mask: { shape: 'letters', text: '3:40', color: '#ff5500', hold: true }     hold: stays a window while people read, and opens when they go on
 * It only depends on where the story is, so it runs backwards, and in films.
 */
const KIND = { circle: 1, diamond: 2, blinds: 3, bars: 4, cells: 5, ink: 6, letters: 7, image: 7 };
/** When it closes, is shut, and is open again, from the middle of the way (-0.5) on. The words of a beat come after it. */
const [FROM, SHUT, OPEN] = [-0.84, -0.5, -0.24];

/** White on black, cut close; and the thickest place near the middle, to fly through. */
function plate(paint, w, h) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  const g = c.getContext('2d', { willReadFrequently: true });
  paint(g, w, h);
  const [sw, sh] = [96, Math.max(8, Math.round((96 * h) / w))];
  const q = document.createElement('canvas');
  [q.width, q.height] = [sw, sh];
  const k = q.getContext('2d', { willReadFrequently: true });
  k.drawImage(c, 0, 0, sw, sh);
  const px = k.getImageData(0, 0, sw, sh).data;
  const on = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && px[(y * sw + x) * 4] > 140;
  let best = [-1, 0.5, 0.5];
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    if (!on(x, y)) continue;
    let r = 1;
    while (r < 24 && on(x - r, y) && on(x + r, y) && on(x, y - r) && on(x, y + r) && on(x - r, y - r) && on(x + r, y + r) && on(x - r, y + r) && on(x + r, y - r)) r++;
    const score = r - Math.abs(x / sw - 0.5) * 2;
    if (score > best[0]) best = [score, (x + 0.5) / sw, 1 - (y + 0.5) / sh];
  }
  const t = new T.CanvasTexture(c);
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return { map: t, pin: [best[1], best[2]], ratio: w / h };
}
const wordPlate = (text, font) => {
  const g = document.createElement('canvas').getContext('2d');
  const f = `800 420px ${font}`;
  g.font = f;
  const m = g.measureText(text);
  const [w, h] = [m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent];
  const k = Math.min(1, 2400 / w);
  const pad = 16;
  return plate((c, W, H) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.setTransform(k, 0, 0, k, pad, pad); c.font = f; c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); }, Math.ceil(w * k) + pad * 2, Math.ceil(h * k) + pad * 2);
};
const picturePlate = (im) => {
  const [w, h] = [im.naturalWidth || im.width, im.naturalHeight || im.height];
  const k = 2000 / Math.max(w, h);
  return plate((c, W, H) => { c.drawImage(im, 0, 0, W, H); const d = c.getImageData(0, 0, W, H); let clear = 0; for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < 128) clear++; for (let i = 0; i < d.data.length; i += 4) { const v = clear > 50 ? d.data[i + 3] : d.data[i] + d.data[i + 1] + d.data[i + 2] < 384 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }, Math.round(w * k), Math.round(h * k));
};

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
/** Contrast of two colours as they are on the screen. */
const between = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export async function makeMasks(list, kit, failed) {
  const all = [];
  const LAST = list.length - 1;
  for (const [k, b] of list.entries()) {
    const m = b.mask;
    if (!m) continue;
    try {
      const shape = m.shape === 'letters' ? wordPlate(String(m.text), kit.drawTheme.heading) : m.shape === 'image' ? picturePlate((await kit.texture(m.image)).image) : null;
      let end = k;
      while (end < LAST && list[end + 1].stay) end++;
      all.push({ k, end, kind: KIND[m.shape], ...shape, hold: !!m.hold, size: m.size ?? 1, color: m.color ? new T.Color().setStyle(m.color, T.LinearSRGBColorSpace) : null, side: b.side ?? 'left' });
    } catch (err) { failed(`beat ${k}, mask`, err); }
  }
  return {
    has: all.length > 0,
    /** ground: the colour of the page. ink: of the words. accent: what a plate has when nobody chose. */
    step(F, s, opened, { aspect, tall, ground, accent, ink }) {
      F.uMask.value.y = 0;
      F.uMaskPin.value.w = 1;
      let most = 0;
      for (const q of all) {
        const d = s - q.k;
        const out = s - q.end;
        if (d < FROM || out > 0.62 || (!q.hold && d > OPEN && q.k)) continue;
        const flat = q.kind < 7;
        let [k, zoom, window_] = [0, 1, 1];
        /* 0 shut, 1 open again. The first beat of the page opens by itself. */
        const go = q.k === 0 ? (d <= 0 ? ss(0, 0.95, opened) : 1) : clamp((d - SHUT) / (OPEN - SHUT));
        const leave = q.end === LAST ? 0 : ss(0.12, 0.6, out);
        if (d < SHUT && q.k) k = ss(FROM, SHUT, d);
        else if (flat) k = q.hold ? mix(1, { 1: 0.56, 2: 0.7 }[q.kind] ?? 0.5, ss(0, 1, go)) * (1 - leave) : 1 - ss(0, 1, go);
        else { k = 1; const fly = q.hold ? leave : ss(0.3, 1, go); zoom = 1 + 90 * fly ** 3.2 + fly * 1.6; window_ = q.k === 0 && !q.hold ? 1 : ss(0, 0.22, go); if (fly >= 0.999) k = 0; }
        if (k <= most) continue;
        most = k;
        /* a window that stays stands where the things are, beside the words */
        const held = q.hold;
        const [cx, cy] = held ? (tall ? [0.5, 0.4] : q.side === 'center' ? [0.5, 0.64] : [q.side === 'right' ? 0.31 : 0.69, 0.5]) : [0.5, 0.5];
        const wide = held ? (tall ? 0.84 : q.side === 'center' ? 0.78 : 0.5) : 0.8;
        const ratio = q.ratio ?? 1;
        const half = Math.min((wide * aspect) / 2, ((held ? 0.72 : 0.66) * ratio) / 2) * q.size;
        F.uMask.value.set(q.kind, k, zoom, window_);
        F.uMaskAt.value.set(cx, cy, half, half / ratio);
        if (q.map) { F.uMaskMap.value = q.map; F.uMaskPin.value.set(q.pin[0], q.pin[1], ratio, 1); }
        F.uMaskC.value.copy(q.color ?? (held ? ground : accent));
        if (between(F.uMaskC.value, ink) > 4.5) F.uMaskPin.value.w = 0;
      }
    },
    dispose() { all.forEach((q) => q.map?.dispose()); },
  };
}
