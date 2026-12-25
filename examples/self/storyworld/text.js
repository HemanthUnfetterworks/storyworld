import { clamp, ss } from './util.js';

/**
 * What the letters of a headline do as they arrive and leave. Set `letters` on a beat or on the whole story.
 * All of them end perfectly still and sharp, and stay real, selectable, readable text.
 */
export const LETTERS = {
  /** come up from behind an edge, one after another */
  rise: (e, dir) => ({ y: (1 - e) * 1.05 * dir, clip: true }),
  /** fall into place from all around */
  scatter: (e, dir, r) => ({ x: (1 - e) * (r[0] - 0.5) * 5, y: (1 - e) * (r[1] - 0.5) * 4, r: (1 - e) * (r[2] - 0.5) * 220, a: e }),
  /** out of the fog */
  blur: (e) => ({ blur: (1 - e) * 0.28, s: 1 + (1 - e) * 0.25, a: e }),
  /** swing down like signs on hinges */
  flip: (e, dir) => ({ rx: (1 - e) * -95 * dir, a: ss(0, 0.35, e) }),
  /** a wave runs through the line */
  wave: (e, dir, r, k) => ({ y: Math.sin((1 - e) * 5 + k * 7) * (1 - e) * 0.5, a: ss(0, 0.6, e) }),
  /** spread wide, then close up */
  wide: (e, dir, r, k) => ({ x: (1 - e) * (k - 0.5) * 4, a: ss(0.05, 0.8, e) }),
  /** fall in from above and stand still, last letter last */
  drop: (e, dir) => ({ y: -(1 - e) * 1.6 * dir, a: ss(0, 0.5, e) }),
  /** one after another, at once, like a typewriter */
  type: (e) => ({ a: e > 0.5 ? 1 : 0 }),
  /** the whole line slides in from the side */
  slide: (e, dir) => ({ x: (1 - e) * 1.4 * dir, a: ss(0, 0.7, e) }),
  none: null,
};

export function splitHeading(h, seed = 1) {
  if (!h || h.querySelector('.sw-ch')) return [];
  const words = h.textContent.trim().split(/\s+/);
  h.setAttribute('aria-label', words.join(' '));
  h.textContent = '';
  const chars = [];
  const box = document.createElement('span');
  box.setAttribute('aria-hidden', 'true');
  words.forEach((w, i) => {
    if (i) box.append(' ');
    const ws = document.createElement('span');
    ws.className = 'sw-wd';
    /* split by what people see as one letter, so accents, emoji and joined scripts stay whole */
    const parts = /[؀-ۿ܀-ݏऀ-෿฀-໿ក-៿]/.test(w) ? [w] : typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter().segment(w)].map((q) => q.segment) : [...w];
    for (const ch of parts) { const s = document.createElement('span'); s.className = 'sw-ch'; s.textContent = ch; ws.append(s); chars.push(s); }
    box.append(ws);
  });
  h.append(box);
  let q = seed * 7919 + 1;
  const R = () => (q = (q * 16807) % 2147483647) / 2147483647;
  return chars.map((el, i) => ({ el, k: chars.length > 1 ? i / (chars.length - 1) : 0, r: [R(), R(), R()], was: '' }));
}

/** d: how far the story is from this beat (negative: arriving). intro: 0..1, plays once when the page opens on this beat. */
export function poseLetters(chars, how, d, intro = 1) {
  const f = typeof how === 'function' ? how : LETTERS[how];
  if (!f || !chars.length) return;
  const all = Math.min(clamp((0.36 - Math.abs(d)) / 0.2), intro);
  const dir = d > 0 ? -1 : 1;
  for (const c of chars) {
    const k = clamp(all * 1.6 - (dir > 0 ? c.k : 1 - c.k) * 0.6);
    const e = 1 - (1 - k) ** 3;
    let css = '';
    if (e < 0.999) {
      const { x = 0, y = 0, r = 0, rx = 0, s = 1, a = 1, blur = 0, clip } = f(e, dir, c.r, c.k);
      css = `transform:translate(${x.toFixed(3)}em,${y.toFixed(3)}em) rotate(${r.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) scale(${s.toFixed(3)});opacity:${a.toFixed(3)};${blur ? `filter:blur(${blur.toFixed(3)}em);` : ''}${clip ? `clip-path:inset(${dir > 0 ? `-20% -20% ${(y * 100).toFixed(1)}% -20%` : `${(-y * 100).toFixed(1)}% -20% -20% -20%`});` : ''}`;
    }
    if (css !== c.was) { c.el.style.cssText = css; c.was = css; }
  }
}
