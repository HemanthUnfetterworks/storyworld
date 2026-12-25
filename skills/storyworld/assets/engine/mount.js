import { html } from './html.js';
import { clamp, wordsAt } from './util.js';
import { palette } from './palette.js';
import { resolve } from './resolve.js';

export { html };

/**
 * Put a story on the page. Light: three.js is only fetched when the scene is needed.
 *
 *   const world = mount(document.querySelector('#story'), story, { base: import.meta.url });
 *   world.go(2); world.dispose();
 *
 * options.base  where relative image paths in the story start from (default: the page)
 * options.wait  true: fetch the 3D only after the visitor's first move or scroll. Default for embedded stories.
 * options.film  { lower } draws for a film: full quality, no buttons, no clock of its own. scripts/film.mjs sets it.
 */
export function mount(root, from, options = {}) {
  const story = resolve(from);
  const last = story.beats.length - 1;
  const own = !root.querySelector('.sw-track');
  /* the words in the page are written by new.mjs --words. If somebody added a beat since, the story is right, not the page */
  const old = !own && root.querySelectorAll('.sw-beat').length !== story.beats.length;
  if (old) console.warn('[storyworld] index.html still has the words of an older story. Run: node new.mjs <folder> --words');
  if (own || old) root.innerHTML = html(story);
  root.classList.add('sw', 'sw-wait');
  root.classList.toggle('sw-embedded', !!story.embedded);
  const track = root.querySelector('.sw-track');
  const stage = root.querySelector('.sw-stage');
  const beats = [...root.querySelectorAll('.sw-beat')];
  const dots = [...root.querySelectorAll('.sw-rail button')];
  const loader = root.querySelector('.sw-load i');
  const film = options.film ?? window.__storyworldFilm;
  root.classList.toggle('sw-film', !!film);
  const calm = !film && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = new AbortController();
  const on = (el, type, f, o = {}) => el.addEventListener(type, f, { signal: off.signal, ...o });
  let engine = null;
  let live = true;

  const isLight = () => {
    if (story.mode === 'light' || story.mode === 'dark') return story.mode === 'light';
    const el = document.documentElement;
    const said = el.dataset.theme ?? el.dataset.mode ?? el.dataset.colorScheme ?? (el.classList.contains('dark') ? 'dark' : el.classList.contains('light') ? 'light' : '');
    return said ? said.includes('light') : !matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const dress = () => {
    const light = isLight();
    root.classList.toggle('sw-light', light);
    for (const [k, v] of Object.entries(palette(story).css(light))) root.style.setProperty(k, v);
    engine?.light(light);
  };
  dress();
  const watch = new MutationObserver(dress);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-mode', 'data-color-scheme'] });
  on(matchMedia('(prefers-color-scheme: dark)'), 'change', dress);

  let near = -1;
  /** Puts the words where story position s has them. */
  const words = (s) => {
    beats.forEach((el, k) => {
      const { a, y } = wordsAt(k, s, last);
      el.style.opacity = a.toFixed(3);
      el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      el.style.visibility = a < 0.01 ? 'hidden' : 'visible';
      el.inert = a < 0.5;
    });
    const k = Math.round(s);
    if (k === near) return;
    near = k;
    dots.forEach((d, i) => (i === k ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
    root.dispatchEvent(new CustomEvent('storybeat', { detail: { index: k, id: story.beats[k].id }, bubbles: true }));
  };
  const plainWords = () => {
    if (engine || root.classList.contains('sw-plain')) return;
    const r = track.getBoundingClientRect();
    words(clamp(-r.top / Math.max(1, r.height - innerHeight)) * last);
  };
  on(window, 'scroll', plainWords, { passive: true });
  plainWords();

  const goto = (k) => {
    if (engine) return engine.go(k);
    const r = track.getBoundingClientRect();
    if (root.classList.contains('sw-plain')) return beats[k]?.scrollIntoView();
    scrollTo({ top: r.top + scrollY + (k / Math.max(1, last)) * (r.height - innerHeight), behavior: calm ? 'auto' : 'smooth' });
  };
  let music = null;
  on(root, 'click', (e) => {
    const b = e.target.closest('[data-go],[data-skip],[data-sound]');
    if (!b) return;
    if ('go' in b.dataset) { const id = story.beats.findIndex((q) => q.id === b.dataset.go); goto(id >= 0 ? id : Number(b.dataset.go) || 0); }
    else if ('skip' in b.dataset) scrollTo({ top: track.getBoundingClientRect().bottom + scrollY, behavior: calm ? 'auto' : 'smooth' });
    else {
      /* sound is never on by itself, and always fades */
      music ??= Object.assign(new Audio(new URL(story.sound.src, options.base ?? document.baseURI).href), { loop: true, volume: 0 });
      const want = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', want);
      if (want) music.play().catch(() => b.setAttribute('aria-pressed', false));
      clearInterval(music.fade);
      music.fade = setInterval(() => { const to = b.getAttribute('aria-pressed') === 'true' ? (story.sound.volume ?? 0.35) : 0; music.volume = clamp(music.volume + Math.sign(to - music.volume) * 0.02); if (Math.abs(music.volume - to) < 0.021) { clearInterval(music.fade); if (!to) music.pause(); } }, 40);
    }
  });

  const asked = () => new Promise((ok) => {
    if (!(options.wait ?? story.embedded) || scrollY > 0) return ok();
    const signs = ['scroll', 'pointermove', 'touchstart', 'keydown'];
    const wake = () => { signs.forEach((s) => removeEventListener(s, wake)); ok(); };
    signs.forEach((s) => addEventListener(s, wake, { passive: true, signal: off.signal }));
  });
  /** No WebGL, or the scene cannot go on: the same words as an ordinary page. */
  const simple = (err) => {
    if (!live) return null;
    console.error('[storyworld]', err);
    engine?.dispose();
    engine = null;
    root.classList.remove('sw-wait', 'sw-on');
    root.classList.add('sw-plain');
    beats.forEach((b) => { b.inert = false; b.removeAttribute('style'); });
    root.querySelector('.sw-tags')?.replaceChildren();
    return null;
  };
  let tries = 0;
  const begin = async () => {
    try {
      const { start } = await import('./engine.js');
      if (!live) return null;
      const e = await start({
        root, stage, track, beats, canvas: root.querySelector('canvas'), tags: root.querySelector('.sw-tags'), story, film, light: isLight(), base: options.base ?? document.baseURI,
        onLoad: (p) => { if (loader) loader.style.transform = `scaleY(${p})`; }, onWords: words, alive: () => live,
        /* phones take the graphics away from pages in the background. Once, start again on a new canvas; then give up politely. */
        onDead: (err) => {
          if (!live) return;
          if (tries++ || !/graphics card/.test(err?.message)) { simple(err); return; }
          engine?.dispose();
          engine = null;
          root.querySelector('.sw-tags').replaceChildren();
          const old = root.querySelector('canvas');
          old.replaceWith(old.cloneNode());
          root.classList.replace('sw-on', 'sw-wait');
          begin();
        },
      });
      if (!live) { e.dispose(); return null; }
      engine = e;
      dress();
      root.classList.replace('sw-wait', 'sw-on');
      return e;
    } catch (err) { return simple(err); }
  };
  const ready = asked().then(() => (live ? begin() : null));
  const world = {
    ready,
    last,
    mode: story.mode,
    beats: story.beats.map(({ title, means, job, link }) => ({ title, means, job, link })),
    get engine() { return engine; },
    go: goto,
    dispose() {
      live = false;
      off.abort();
      watch.disconnect();
      clearInterval(music?.fade);
      music?.pause();
      engine?.dispose();
      engine = null;
      root.classList.remove('sw-on', 'sw-plain');
      if (own) root.innerHTML = '';
    },
  };
  window.__storyworld = world; // for scripts/check.mjs
  return world;
}
