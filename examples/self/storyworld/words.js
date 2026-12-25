import * as T from 'three';
import { wordsAt } from './util.js';

/**
 * Words seen through the liquid. The text stays ordinary HTML. When the pointer stirs the glass near it, a copy drawn into the
 * picture takes its place, so it can bend and split into colours, and gives way again once the glass is still.
 */
export function makeWords(stage, beats, u, last) {
  const paper = document.createElement('canvas');
  const g = paper.getContext('2d', { alpha: false });
  const box = { x: 0, y: 0, w: 1, h: 1 };
  let [tex, at, heat, shown, dirty, W, H, res] = [null, -1, 0, false, true, 1, 1, 1];
  const lines = (k) => (beats[k] ? [...beats[k].querySelectorAll('h1,h2,p')] : []);
  const html = (k, a) => { for (const el of lines(k)) el.style.opacity = a >= 1 ? '' : a.toFixed(3); };
  /** Every letter, exactly where the browser put it. Headline in red, the rest in green. */
  function write(k) {
    dirty = false;
    const els = lines(k);
    const s = stage.getBoundingClientRect();
    const moved = new DOMMatrix(getComputedStyle(beats[k]).transform).m42;
    const rects = els.map((e) => e.getBoundingClientRect());
    if (!rects.length || !rects[0].width) { dirty = true; return; }
    const pad = Math.min(150, H * 0.16);
    const l = Math.min(...rects.map((r) => r.left)) - pad;
    const t = Math.min(...rects.map((r) => r.top)) - pad;
    const r = Math.max(...rects.map((q) => q.right)) + pad;
    const b = Math.max(...rects.map((q) => q.bottom)) + pad;
    paper.width = Math.ceil((r - l) * res);
    paper.height = Math.ceil((b - t) * res);
    Object.assign(box, { x: l - s.left, y: t - s.top - moved, w: paper.width / res, h: paper.height / res });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000';
    g.fillRect(0, 0, paper.width, paper.height);
    g.setTransform(res, 0, 0, res, -l * res, -t * res);
    g.textBaseline = 'alphabetic';
    const range = document.createRange();
    for (const el of els) {
      const c = getComputedStyle(el);
      g.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      g.fillStyle = el.tagName === 'P' ? '#0f0' : '#f00';
      const up = g.measureText('x').fontBoundingBoxAscent;
      const down = g.measureText('x').fontBoundingBoxDescent;
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        let i = 0;
        for (const ch of n.data) {
          const j = i + ch.length;
          if (ch.trim()) {
            range.setStart(n, i);
            range.setEnd(n, j);
            const q = range.getBoundingClientRect();
            /* the box of a letter can be taller or shorter than the font's own box: centre one in the other */
            g.fillText(c.textTransform === 'uppercase' ? ch.toUpperCase() : c.textTransform === 'lowercase' ? ch.toLowerCase() : ch, q.left, q.top + (q.height - up - down) / 2 + up);
          }
          i = j;
        }
      }
    }
    tex?.dispose();
    tex = new T.CanvasTexture(paper);
    tex.generateMipmaps = false;
    tex.minFilter = tex.magFilter = T.LinearFilter;
    u.uWords.value = tex;
  }
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const colour = (to, el) => {
    /* through a canvas, so oklch(), color-mix() and names all work */
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = getComputedStyle(el).color;
    paint.fillRect(0, 0, 1, 1);
    const [r, gr, b] = paint.getImageData(0, 0, 1, 1).data;
    to.setRGB(r / 255, gr / 255, b / 255, T.LinearSRGBColorSpace);
  };
  return {
    size(w, h, r) { [W, H, res] = [w, h, r]; dirty = true; },
    dirty() { dirty = true; },
    step(s, dt, stirs, burst, on = true) {
      const k = Math.round(s);
      const { a, y, d } = wordsAt(k, s, last);
      if (k !== at) { html(at, 1); at = k; heat = 0; dirty = true; shown = false; }
      const still = on && Math.abs(d) < 0.13;
      if (dirty && still) write(k);
      if (!still || !tex) heat = 0;
      const near = (x, v) => { const X = x * W; const Y = (1 - v) * H - y; return X > box.x && X < box.x + box.w && Y > box.y && Y < box.y + box.h; };
      heat *= Math.exp(-dt * 1.5);
      if (still) {
        for (const q of stirs) if (q.k > 0.02 && near(q.bx, q.by)) heat = Math.max(heat, q.k);
        if (burst[3] > 0 && near(burst[0], burst[1])) heat = 1;
      }
      const live = heat > 0.012;
      const back = live ? Math.min(1, Math.max(0, (heat - 0.012) / 0.006)) : 0;
      if (live) {
        const els = lines(k);
        const head = els.find((e) => e.tagName !== 'P');
        const p = els.find((e) => e.tagName === 'P' && !e.classList.contains('sw-kicker')) ?? els.find((e) => e.tagName === 'P');
        if (head) colour(u.uWInk.value, head);
        if (p) colour(u.uWDim.value, p);
        html(k, 1 - back);
      } else if (shown) html(k, 1);
      shown = live;
      u.uWOn.value = live ? a : 0;
      u.uWBox.value.set(box.x / W, 1 - (box.y + y + box.h) / H, box.w / W, box.h / H);
      return live;
    },
    dispose() { html(at, 1); tex?.dispose(); },
  };
}
