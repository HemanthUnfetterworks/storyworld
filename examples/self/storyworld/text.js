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
    if (css !== c.was) { for (const k of ['transform', 'opacity', 'filter', 'clip-path']) c.el.style.removeProperty(k); for (const part of css.split(';')) { const i = part.indexOf(':'); if (i > 0) c.el.style.setProperty(part.slice(0, i), part.slice(i + 1)); } c.was = css; }
  }
}

/**
 * What the letters of a title do under the pointer. They stay real text; every letter is on its own small spring.
 * how: lift, spread, grow, glow, wave.
 */
export function makeHover(how, strength = 1, size = 1) {
  let [chars, rest, moving] = [null, [], false];
  const quiet = () => { for (const c of chars ?? []) for (const k of ['translate', 'scale', 'rotate', 'color', 'text-shadow']) c.el.style.removeProperty(k); moving = false; };
  return {
    /** p: the pointer in the page, or null. Measures the letters once they stand still. */
    step(now, p, dt, t) {
      if (now !== chars) { quiet(); chars = now; rest = []; }
      if (!chars?.length || (!p && !moving)) return;
      if (!rest.length) rest = chars.map((c) => { const r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, k: 0, v: 0, X: 0, Y: 0 }; });
      const R = Math.max(60, (rest[0]?.h ?? 60) * 1.5) * size;
      moving = false;
      chars.forEach((c, i) => {
        const q = rest[i];
        const [dx, dy] = p ? [q.x - p.x, q.y - p.y] : [9e9, 9e9];
        const l = Math.hypot(dx, dy);
        const to = p ? Math.max(0, 1 - l / R) ** 1.4 : 0;
        if (to > 0.01) { q.X = dx / Math.max(l, 1); q.Y = dy / Math.max(l, 1); }
        for (let n = 0; n < 2; n++) { q.v += ((to - q.k) * 190 - q.v * 19) * dt * 0.5; q.k += q.v * dt * 0.5; }
        if (Math.abs(q.k) < 0.002 && Math.abs(q.v) < 0.02 && !to) { if (q.on) { q.on = false; for (const k of ['translate', 'scale', 'rotate', 'color', 'text-shadow']) c.el.style.removeProperty(k); } return; }
        moving = q.on = true;
        const [k, e] = [q.k * strength, c.el.style];
        if (how === 'lift') { e.translate = `0 ${(-0.22 * k).toFixed(3)}em`; e.rotate = `${(q.X * 7 * k).toFixed(2)}deg`; }
        else if (how === 'spread') e.translate = `${(q.X * 0.34 * k).toFixed(3)}em ${(q.Y * 0.26 * k).toFixed(3)}em`;
        else if (how === 'grow') { e.scale = (1 + 0.42 * k).toFixed(3); e.translate = `${(q.X * 0.14 * k).toFixed(3)}em 0`; }
        else if (how === 'glow') { e.color = `color-mix(in srgb,var(--sw-accent) ${Math.round(100 * Math.min(1, Math.max(0, k * 1.4)))}%,var(--sw-fg))`; e.textShadow = `0 0 ${(0.45 * k).toFixed(2)}em var(--sw-accent)`; }
        else if (how === 'wave') e.translate = `0 ${(Math.sin(t * 6 + q.x * 0.02) * 0.17 * k).toFixed(3)}em`;
      });
    },
    dirty() { quiet(); rest = []; },
  };
}

/** A picture or colours inside the letters of a title. fill: './photo.jpg', or ['#f60', '#fc0'], or { image, veil } or { colors, angle }. */
export function fillLetters(h, chars, fill, src) {
  const q = typeof fill === 'string' ? { image: fill } : Array.isArray(fill) ? { colors: fill } : fill;
  /* a veil of the ink over a picture keeps its dark parts readable */
  const veil = `color-mix(in srgb,var(--sw-fg) ${Math.round(100 * (q.veil ?? 0.45))}%,transparent)`;
  const paint = q.image ? `linear-gradient(${veil},${veil}),url("${src(q.image)}")` : `linear-gradient(${q.angle ?? 100}deg,${q.colors.join(',')})`;
  h.classList.add('sw-filled');
  const lay = () => {
    const [W, H] = [h.offsetWidth, h.offsetHeight];
    if (!W) return;
    /* one picture behind the whole title; every letter shows its own part of it */
    const k = q.ratio ? Math.max(W / q.ratio, H) : 0;
    /* a little wider than the words, so it can slide behind them */
    const [w, t] = q.ratio ? [k * q.ratio * 1.24, k * 1.24] : [W * 1.24, H * 1.24];
    for (const el of chars.length ? chars.map((c) => c.el) : [h]) {
      let [x, y] = [0, 0];
      for (let n = el; n && n !== h; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; if (n.offsetParent === h.offsetParent) { x -= h.offsetLeft; y -= h.offsetTop; break; } }
      Object.assign(el.style, { backgroundImage: paint, backgroundSize: `${w}px ${t}px`, backgroundPosition: `calc(${(-x - (w - W) / 2).toFixed(1)}px + var(--sw-fx,0px)) ${(-y - (t - H) / 2).toFixed(1)}px` });
    }
  };
  /** to: -1 to 1 */
  return { lay, slide(to) { h.style.setProperty('--sw-fx', `${(to * h.offsetWidth * 0.1).toFixed(1)}px`); }, set ratio(v) { q.ratio = v; lay(); } };
}
