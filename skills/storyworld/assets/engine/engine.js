import * as T from 'three';
import { clamp, curve, dwell, ease, mix, ss, undwell, wordsAt } from './util.js';
import { makeLens } from './lens.js';
import { makeStir } from './fluid.js';
import { lookbook, makeSheet, patch, studio } from './materials.js';
import { fit, makeProp, RESTING } from './props.js';
import { makeClouds, makeDrift, makeDust, makeGround, makeScenery } from './worlds.js';
import { AIR } from './names.js';
import { resolve as complete } from './resolve.js';
import { makeThread } from './thread.js';
import { makePath } from './path.js';
import { makeGravity } from './gravity.js';
import { makeWords } from './words.js';
import { fillLetters, makeHover, poseLetters, splitHeading } from './text.js';
import { magnets, makeCursor } from './cursor.js';
import { makeMasks } from './masks.js';
import { palette as fill, shade } from './palette.js';

const [NEAR, FAR] = [0.2, 70];
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

/**
 * Where each beat is. `into`: ever deeper. `down`: a descent. `up`: a climb. `across`: a walk to the right. `spiral`: a winding stair
 * downwards. `stairs`: up and to the right. Or your own: a list of [x, y, z], or (n, count) => [x, y, z]. The camera always looks to -z.
 */
function placesOf(story) {
  let n = -1;
  const way = story.camera.travel;
  const count = story.beats.filter((b, i) => !i || !b.stay).length;
  return story.beats.map((b, i) => {
    if (!i || !b.stay) n++;
    if (Array.isArray(way)) return V(...(way[n] ?? way.at(-1).map((v, j) => v + (j === 2 ? -15 : 0) * (n - way.length + 1))));
    if (typeof way === 'function') return V(...way(n, count));
    if (way === 'spiral') return V(Math.sin(n * 1.15) * 6, -n * 3.4, -n * 11 - Math.cos(n * 1.15) * 3);
    if (way === 'stairs') return V(n * 5, n * 3.6, -n * 9);
    const [a, c] = [Math.sin(n * 1.7) * 2.2, Math.sin(n * 2.3) * 0.9];
    if (way === 'down') return V(a * 0.8, -n * 9, -n * 5);
    if (way === 'up') return V(a * 0.8, n * 9, -n * 5);
    if (way === 'across') return V(n * 8.5, c, -n * 4);
    return V(a, c, -n * 15);
  });
}

export async function start(o) {
  const { canvas, stage, track, beats } = o;
  const story = complete(o.story);
  const { camera, theme } = story;
  const light_ = { power: 1, rim: 1, fill: 1, shine: 1, shadow: 6, from: [-3.4, 5.4, 7.2], ...theme.light };
  const finish = { exposure: 1, contrast: 1, saturation: 1, warmth: 0, vignette: 1, fade: 0, amount: 1, ...theme.finish };
  /* one broken part never takes the rest of the page with it: it is left out, and said here (scripts/check.mjs reads this) */
  const problems = [];
  const failed = (where, err) => { problems.push(`${where}: ${err?.message ?? err}`); console.error(`[storyworld] ${where} was left out:`, err); };
  for (const s of story.issues ?? []) failed('story', new Error(s));
  /** Runs a function that came from a story or theme. If it fails, or gives something that is not a number, it is not asked again. */
  const broken = new Set();
  const ask = (f, where, ...x) => {
    if (broken.has(f)) return {};
    try {
      const r = f(...x) ?? {};
      for (const [k, v] of Object.entries(r)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} is ${v}`);
      return r;
    } catch (err) { broken.add(f); failed(where, err); return {}; }
  };
  const list = story.beats;
  const LAST = list.length - 1;
  const fx = { fluid: 0.75, glow: 1, grain: 1, glass: 0.6, focus: 1, dots: 0, words: true, gravity: true, ...(finish.kind === 'dither' ? { dots: finish.size ?? 3 } : {}), ...story.effects };
  const linger = clamp(camera.linger, 0, 0.95);
  /* a film is drawn frame by frame, so it can always be the best picture */
  const small = !o.film && (innerWidth < 800 || matchMedia('(pointer: coarse)').matches);
  const calm = !o.film && matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* what the pointer does. Nothing of it on touch screens, in films, or for visitors who want less motion */
  const tip = story.pointer;
  const play = !small && !calm && !o.film;
  const pal = fill(story);
  const trash = [];

  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.toneMapping = T.NoToneMapping; // the lens does it, after the glow
  gl.transmissionResolutionScale = small ? 0.5 : 0.75;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  const lens = makeLens(gl, small, NEAR, FAR);
  o.onLoad(0.06);

  /* ---- what props are made with ---- */
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(34, 1, NEAR, FAR);
  scene.add(lens.sky);
  const keyColor = { value: new T.Color('#fff') };
  const pictures = new Map();
  const setTexture = (t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; trash.push(t); return t; };
  const url = (src) => new URL(src, o.base).href;
  const css = getComputedStyle(o.root);
  const family = (name) => css.getPropertyValue(name).trim() || 'system-ui, sans-serif';
  const resolve = (f) => f.replace(/var\((--[\w-]+)(?:,\s*([^)]+))?\)/g, (_, n, d) => css.getPropertyValue(n).trim() || d || 'sans-serif');
  const surfaces = new Map();
  const kit = {
    T, gl, scene, cam, lens, small, calm, url, keyColor, time: lens.shared.uT, palette: pal, story,
    ...lookbook(theme, surfaces), sheet: (map, w, h, opts) => makeSheet(map, w, h, lens.shared.uT, opts), patch, fit, shade, ss, mix, clamp,
    drawTheme: { accent: pal.accent, onAccent: pal.onAccent, colors: pal.colors, heading: resolve(family('--sw-heading')), body: resolve(family('--sw-body')) },
    canvasTexture: (c) => setTexture(new T.CanvasTexture(c)),
    texture(src) {
      const href = url(src);
      if (!pictures.has(href)) {
        pictures.set(href, (async () => {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.src = href;
          await im.decode().catch(() => { throw new Error(`storyworld: could not load the image ${src}`); });
          /* an SVG has no pixels of its own: draw it large */
          if (/\.svg(\?|$)/i.test(src) || Math.max(im.naturalWidth, im.naturalHeight) > 2048) {
            const [w, h] = [im.naturalWidth || 300, im.naturalHeight || 300];
            const k = (/\.svg/i.test(src) ? 1200 : 2048) / Math.max(w, h);
            const c = document.createElement('canvas');
            c.width = Math.round(w * k);
            c.height = Math.round(h * k);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            return setTexture(new T.CanvasTexture(c));
          }
          const t = setTexture(new T.Texture(im));
          t.needsUpdate = true;
          return t;
        })());
      }
      return pictures.get(href);
    },
    prop: (d) => makeProp(d, kit),
  };
  await Promise.race([document.fonts.ready.then(() => Promise.all([`700 40px ${kit.drawTheme.heading}`, `500 40px ${kit.drawTheme.body}`].map((f) => document.fonts.load(f).catch(() => 0)))), new Promise((r) => setTimeout(r, 2500))]);

  /* textures a theme brings along */
  await Promise.all(Object.entries(theme.looks).filter(([, l]) => l?.image).map(async ([name, l]) => {
    try { const q = (await kit.texture(l.image)).clone(); q.wrapS = q.wrapT = T.MirroredRepeatWrapping; q.needsUpdate = true; trash.push(q); surfaces.set(name, q); } catch (err) { failed(`look "${name}"`, err); }
  }));

  /* ---- light ---- */
  const envs = [studio(gl, false, shade(pal.colors[1] ?? pal.accent, 0.45), shade(pal.accent, 0.45), light_.lamps), studio(gl, true, undefined, undefined, light_.lamps)];
  const key = new T.DirectionalLight('#fff', 3);
  const rimA = new T.DirectionalLight('#fff', 2);
  const rimB = new T.DirectionalLight('#fff', 2);
  const hemi = new T.HemisphereLight('#e6f0ff', '#1c1626', 0.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -5, bottom: -5, right: 5, top: 5, near: 1, far: 20 });
  key.shadow.radius = light_.shadow;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target, rimA, rimA.target, rimB, rimB.target, hemi);

  /* ---- places, camera, moods ---- */
  let places = null;
  try { places = placesOf(story); if (!places.every((p) => [p.x, p.y, p.z].every(Number.isFinite))) throw new Error('a place is not three numbers'); } catch (err) { failed('camera travel', err); places = placesOf({ ...story, camera: { ...camera, travel: 'into' } }); }
  const world = list.map((b) => ({ smoke: 1, ...Object.fromEntries(AIR.slice(1).map((k) => [k, 0])), clouds: 0, ...b.scene }));
  const shots = list.map((b) => b.camera);
  const curves = (rows) => { const f = rows[0].map((_, k) => curve(rows.map((r) => r[k]))); return (s, k) => f[k](s); };
  /** What the camera does by itself at a beat. */
  const held = (h) => {
    if (typeof h === 'function') return { right: 0, up: 0, back: 0, turn: 0, roll: 0, ...ask(h, 'camera hold', t) };
    const { right = 0, up = 0, back = 0, turn = 0, roll = 0, rate = 1, shake = 0 } = h;
    const q = t * rate;
    const j = (a) => shake * 0.022 * (Math.sin(t * 1.7 + a) + Math.sin(t * 2.9 + a * 3) * 0.6 + Math.sin(t * 5.3 + a * 7) * 0.22);
    return { right: Math.sin(q * 0.31) * right + j(1), up: Math.sin(q * 0.47) * up + j(2), back: Math.sin(q * 0.4) * back, turn: Math.sin(q * 0.37) * turn, roll: Math.sin(q * 0.43) * roll + j(3) * 6 };
  };
  const lookAt = curves(places.map((p) => [p.x, p.y, p.z]));
  const shot = curves(shots);
  const side = (b) => b.side ?? 'left';
  const frameAt = curves(list.map((b) => (side(b) === 'left' ? [0.19, 0, 1, 0, 0] : side(b) === 'right' ? [-0.19, 0, 0, 1, 0] : [0, 0.19, 0, 0, 1])));
  const air = curves(world.map((w) => AIR.map((k) => w[k])));
  const moods = [false, true].map((l) => list.map((b, i) => { const m = pal.mood(b, i, l); return Object.fromEntries(['base', 'a', 'b', 'key'].map((k) => [k, new T.Color(m[k])])); }));
  const col = { base: new T.Color(), a: new T.Color(), b: new T.Color(), key: keyColor.value };
  const [tmp, white] = [new T.Color(), new T.Color('#fff')];
  const grounds = [new T.Color(), new T.Color()];
  [pal.dark.bg, pal.light.bg].forEach((c, i) => grounds[i].setStyle(c, T.LinearSRGBColorSpace));
  let light = o.light;
  let lit = light ? 1 : 0;
  const setLight = () => { scene.environment = envs[light ? 1 : 0].texture; lens.shared.uLight.value = light ? 1 : 0; };
  setLight();
  { /* how the picture is developed */
    const F = lens.fin;
    F.uGrade.value.set(finish.exposure, finish.contrast, finish.saturation, finish.warmth);
    F.uVig.value = finish.vignette;
    F.uFade.value = finish.fade;
    F.uAmt.value = finish.amount;
    F.uKind.value = { print: 1, poster: 2, ink: 3, scan: 4 }[finish.kind] ?? 0;
    if (finish.keep) { F.uKeep.value = 1; F.uKeepC.value.setStyle(finish.keep === 'accent' ? pal.accent : finish.keep, T.LinearSRGBColorSpace); }
    if (finish.duotone) { F.uDuo.value = finish.duotone[2] ?? 1; F.uDuoA.value.setStyle(finish.duotone[0], T.LinearSRGBColorSpace); F.uDuoB.value.setStyle(finish.duotone[1], T.LinearSRGBColorSpace); }
  }
  lens.shared.uStir.value = fx.fluid;
  lens.shared.uReach.value = tip.size;
  lens.shared.uLampC.value.set(story.thread?.color ?? pal.accent).lerp(white, 0.35);

  /* ---- props ---- */
  const gravity = makeGravity(tip.things, tip.strength);
  const loose = fx.gravity && !calm && (tip.things === 'float' || tip.things === 'push');
  const facing = { none: 0, turn: 2.6 * tip.strength }[tip.things] ?? 1;
  const props = [];
  const NUM = ['tilt', 'spin', 'scan', 'open', 'tidy', 'melt', 'on'];
  /** Fill every pose from the one before, so later poses only say what changes. */
  const posesOf = (p) => {
    let was = { at: [0, 0, 0], turn: RESTING[p.kind === 'shape' ? p.shape : p.kind === 'object' ? p.name : p.kind] ?? [0, 0, 0], size: 1 };
    return [{ ...p, size: 1 }, ...(p.then ?? [])].map((q) => { was = { ...was, ...Object.fromEntries(['at', 'turn', 'size', ...NUM].filter((k) => q[k] !== undefined).map((k) => [k, q[k]])) }; return was; });
  };
  let made = 0;
  const jobs = [];
  /* several props and no places given: spread them out, a little smaller, the first one in front */
  const SPREAD = [[], [[0, 0, 0]], [[-1.05, 0.35, 0.3], [1.15, -0.4, -0.3]], [[-1.15, 0.6, 0.4], [1.2, 0.35, -0.5], [0.05, -1.05, 0]], [[-1.2, 0.8, 0.3], [1.15, 0.75, -0.3], [-0.95, -0.85, -0.2], [1.2, -0.85, 0.3]]];
  const LOOSE = new Set(['swarm', 'dots', 'rope']);
  list.forEach((b, k) => {
    const all = b.props ?? [];
    const free = all.filter((p) => !p.at && !LOOSE.has(p.kind));
    const slots = free.length > 1 && free.length < 5 ? SPREAD[free.length] : null;
    all.forEach((p, i) => { const j = free.indexOf(p); jobs.push({ p: slots && j >= 0 ? { ...p, at: slots[j] } : p, auto: slots && j >= 0 && !p.size ? [1, 1, 0.72, 0.6, 0.52][free.length] : 1, k, i, n: all.length }); });
  });
  if (story.hero) jobs.push({ p: { enter: 'grow', exit: 'none', ...story.hero }, k: 0, i: 0, n: 1, hero: true });
  await Promise.all(jobs.map(async ({ p, k, i, n, hero, auto = 1 }) => {
    try {
      const made1 = await makeProp(p, kit);
      const g = new T.Group();
      const inner = new T.Group();
      inner.add(made1.object);
      inner.scale.setScalar(auto);
      g.add(inner);
      scene.add(g);
      const wide = made1.still ? 0 : new T.Box3().setFromObject(inner).getSize(V()).x;
      let label = null;
      if (p.label) {
        label = document.createElement('div');
        label.className = 'sw-tag';
        const [t, s] = Array.isArray(p.label) ? p.label : [p.label];
        label.append(Object.assign(document.createElement('b'), { textContent: t }));
        if (s) label.append(Object.assign(document.createElement('small'), { textContent: s }));
        o.tags.append(label);
      }
      const poses = hero ? list.map((_, j) => ({ at: [0, 0, 0], turn: [0, 0, 0], size: 1, ...(p.stops?.[j] ?? {}) })) : posesOf(p);
      if (hero) for (let j = 1; j < poses.length; j++) if (!p.stops?.[j]) poses[j] = poses[j - 1];
      props.push({ p, k, i, n, hero, g, inner, made: made1, wide, label, poses, body: made1.still || p.still ? null : gravity.body(made1.r * (p.reach ?? 1), p.heavy ?? 0.35), ph: k * 2.3 + i * 1.7 });
    } catch (err) { failed(`beat ${k}, prop ${i} (${p.kind ?? 'build'})`, err); }
    o.onLoad(0.1 + (0.7 * ++made) / jobs.length);
  }));

  /* ---- your own scenes ---- */
  const own = [];
  for (let k = 0; k <= LAST; k++) {
    if (!list[k].build) continue;
    const g = new T.Group();
    g.position.copy(places[k]);
    scene.add(g);
    try { await list[k].build({ ...kit, group: g }); own.push({ k, g }); } catch (err) { scene.remove(g); failed(`beat ${k}, build`, err); }
  }

  /* ---- the world ---- */
  const land = [];
  const clouds = [];
  const drifts = [];
  const add = (where, make) => { try { return make(); } catch (err) { failed(where, err); return null; } };
  for (const [k, w] of world.entries()) {
    if (list[k].stay) continue;
    const put = (what, q, more) => { if (!q) return; q.object.position.add(places[k]); scene.add(q.object); land.push({ ...q, k, sharp: what === 'crystals', ...more }); };
    if (w.ground) put(w.ground.kind ?? w.ground, add(`beat ${k}, ground`, () => makeGround(w.ground, kit)));
    [].concat(w.scenery ?? []).forEach((s, i) => put('scenery', add(`beat ${k}, scenery`, () => makeScenery(s, kit, 21 + k * 5 + i))));
    if (w.clouds) { const c = add(`beat ${k}, clouds`, () => makeClouds(kit, 9 + k)); if (c) { c.object.position.copy(places[k]); scene.add(c.object); clouds.push({ ...c, k, amount: w.clouds }); } }
    /* a world a theme built by hand: build once, step while it is near */
    if (w.build) {
      const g = new T.Group();
      const self = {};
      try { await w.build.call(self, { ...kit, group: g }); put('build', { object: g, set(v) { g.visible = v > 0.004; } }, { step: w.step && ((q) => w.step.call(self, { ...kit, group: g, ...q })) }); } catch (err) { failed(`beat ${k}, world build`, err); }
    }
  }
  const hang = new Map();
  const wants = (k) => [].concat(world[k].drift ?? story.drift ?? []).filter(Boolean);
  list.forEach((_, k) => wants(k).forEach((d) => { const id = JSON.stringify(d); if (!hang.has(id)) hang.set(id, { d, on: list.map(() => 0) }); hang.get(id).on[k] = d.amount ?? 1; }));
  [...hang.values()].forEach(({ d, on }, i) => { const q = add(`drift "${d.kind ?? d}"`, () => makeDrift(d, kit, 11 + i * 7)); if (!q) return; scene.add(q.mesh); drifts.push({ ...q, amount: curve(on) }); });
  const dust = makeDust(kit);
  scene.add(dust.mesh);
  const spanOf = (k) => { let m = k; while (m < LAST && list[m + 1].stay) m++; return m - k; };

  let thread = null;
  let heads = null;
  if (story.thread) {
    const pts = [places[0].clone().add(V(-1.6, -2.6, 4))];
    const marks = [];
    let was = 0;
    places.forEach((p, i) => {
      if (i && list[i].stay) { marks[i] = marks[i - 1]; return; }
      const s = marks.length % 2 ? 1 : -1;
      if (i) { const q = places[was]; pts.push(q.clone().lerp(p, 0.36).add(V(s * 1.5, 1.9, 0)), q.clone().lerp(p, 0.63).add(V(-s * 0.4, -1.9, 0))); }
      pts.push(p.clone().add(V((side(list[i]) === 'right' ? -1 : 1) * 2.4 + s * 0.4, -0.7, -2.4)));
      marks[i] = pts.length - 1;
      was = i;
    });
    thread = makeThread(pts, kit, story.thread.color ?? pal.accent, story.thread.width ?? 1);
    scene.add(thread.line, thread.sparks);
    const lengths = thread.path.getLengths(2000);
    heads = curve(marks.map((m, i) => Math.min(1, lengths[Math.round((m / (pts.length - 1)) * 2000)] / lengths[2000] + (list[i].stay ? 0.01 : 0))));
  }

  /* ---- the way the camera travels ---- */
  let road = null;
  if (story.path) {
    road = add('path', () => makePath(places, list, places.map((p, i) => p.clone().add(V(shots[i][0], 0, shots[i][2]))), kit, story.path, story.path.color ?? pal.accent));
    if (road) scene.add(road.object);
  }
  const gaze = V();

  /* ---- words ---- */
  const letters = list.map((b, k) => ({ name: theme.lettering[b.letters] ?? b.letters, chars: calm || (b.letters === 'none' && !b.fill && tip.words === 'bend') ? [] : splitHeading(beats[k].querySelector('h1,h2'), k + 1) }));
  /* pictures and colours inside the letters */
  const fills = [];
  for (const [k, b] of list.entries()) {
    if (!b.fill) continue;
    try {
      const q = fillLetters(beats[k].querySelector('h1,h2'), letters[k].chars, b.fill, url);
      const src = typeof b.fill === 'string' ? b.fill : b.fill.image;
      if (src) { const { image: im } = await kit.texture(src); q.ratio = (im.naturalWidth || im.width) / (im.naturalHeight || im.height); }
      fills[k] = q;
    } catch (err) { failed(`beat ${k}, fill`, err); beats[k].querySelector('h1,h2').classList.remove('sw-filled'); }
  }
  const hover = play && !['bend', 'none'].includes(tip.words) ? makeHover(tip.words, tip.strength, tip.size) : null;
  const cursor = play ? makeCursor(stage, tip.cursor) : null;
  const masks = await makeMasks(list, kit, failed);
  const accent = new T.Color().setStyle(pal.accent, T.LinearSRGBColorSpace);
  const words = makeWords(stage, beats, lens.fin, LAST);
  const free = magnets(o.root);

  /* ---- size: sharp first; smaller only if that really makes it faster ---- */
  const dpr = devicePixelRatio || 1;
  const top = o.film ? dpr : Math.min(dpr, small ? 1.8 : 1.75);
  const low = o.film ? dpr : Math.min(dpr, small ? 1.3 : 1);
  let [res, W, H, tall] = [top, 1, 1, false];
  let boxes = [];
  const size = () => {
    W = stage.clientWidth || innerWidth;
    H = stage.clientHeight || innerHeight;
    gl.setPixelRatio(res);
    gl.setSize(W, H, false);
    cam.aspect = W / H;
    lens.size(W / H);
    lens.fin.uDot.value = fx.dots ? Math.max(2, Math.round((fx.dots === true ? 3 : fx.dots) * res)) : 0;
    lens.fin.uCell.value = finish.kind === 'poster' ? (finish.size ?? 5) : Math.max(2, (finish.size ?? { print: 6, ink: 5, scan: 3 }[finish.kind] ?? 6) * res);
    tall = W / H < 0.85;
    words.size(W, H, res);
    fills.forEach((q) => q?.lay());
    hover?.dirty();
    boxes = beats.map((b) => { const kids = [...b.children]; const l = Math.min(...kids.map((q) => q.offsetLeft)); const r = Math.max(...kids.map((q) => q.offsetLeft + q.offsetWidth)); return [(b.offsetLeft + (l + r) / 2) / W, 1 - (b.offsetTop + b.offsetHeight / 2) / H, (r - l) / 2 / W, b.offsetHeight / 2 / H]; });
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(stage);

  /* ---- where the story is, and the hand ---- */
  const want = () => {
    const r = track.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - H)) * LAST;
    return calm ? Math.round(p) : dwell(p, linger);
  };
  let [s, vel, t, raf, dead, fps, visible, away, opened] = [want(), 0, 0, 0, false, 60, true, false, 0];
  let was = s;
  let last = performance.now();
  const caster = new T.Raycaster();
  const hand = { on: false, ray: caster.ray, vx: 0, vy: 0, sx: 0, sy: 0, x: 0, y: 0, k: 0, how: tip.particles, force: tip.strength, reach: tip.size };
  const from = { x: 0, y: 0 };
  const burst = [0, 0, 1, 0];
  const stirs = [makeStir(), makeStir()];
  const at = V();
  const off = new AbortController();
  const listen = (el, type, f) => el.addEventListener(type, f, { passive: true, signal: off.signal });
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    hand.x = ((e.clientX - r.left) / W) * 2 - 1;
    hand.y = 1 - ((e.clientY - r.top) / H) * 2;
    if (!hand.on) { from.x = hand.x; from.y = hand.y; }
    hand.on = Math.abs(hand.y) <= 1.05 && Math.abs(hand.x) <= 1.05;
    hand.over = !!e.target.closest?.('a,button');
  };
  const lift = (e) => { if (e.pointerType !== 'mouse') hand.on = false; };
  /** The nearest prop under the pointer that does something when pressed. */
  const under = () => {
    let best = null;
    let far = 1e9;
    for (const q of props) {
      if (!q.g.visible || !(q.p.href || q.p.onPress)) continue;
      q.g.getWorldPosition(at);
      const d = caster.ray.distanceToPoint(at);
      const z = at.distanceTo(cam.position);
      if (d < q.made.r && z < far) { best = q; far = z; }
    }
    return best;
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) { dead = true; o.onDead?.(new Error('the graphics card took the picture away')); } }, { signal: off.signal });
  listen(window, 'pointermove', move);
  listen(window, 'pointerdown', (e) => { move(e); if (hand.on) burst.splice(0, 4, (hand.x + 1) / 2, (hand.y + 1) / 2, 0.14, 1.1); });
  listen(window, 'pointerup', lift);
  listen(window, 'pointercancel', lift);
  listen(document, 'pointerleave', () => { hand.on = false; });
  listen(stage, 'click', (e) => {
    if (e.target.closest('a,button,input')) return;
    const q = under();
    if (q?.p.onPress) try { q.p.onPress(world_); } catch (err) { failed(`beat ${q.k}, onPress`, err); }
    else if (q?.p.href && !/^\s*javascript:/i.test(q.p.href)) location.href = q.p.href;
  });
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; });
  io.observe(stage);

  const grounded = world.map((w, k) => !!(w.ground || (list[k].stay && k && world[k - 1].ground)));
  const UP = V(0, 1, 0);
  const [pos, look, P, P2, A, B] = [V(), V(), V(), V(), V(), V()];
  const [Q, E] = [new T.Quaternion(), new T.Euler()];
  const nd = new T.Vector2();
  const headAt = { x: 0.5, y: 0.5 };
  const project = (p) => { P2.copy(p).project(cam); return { x: (P2.x + 1) / 2, y: (P2.y + 1) / 2, front: P2.z < 1 }; };
  const clear = (v) => { if (tall) return 1; const q = project(v); const x = q.x; const [l, r] = [frameAt(s, 2), frameAt(s, 3)]; const band = ss(0.1, 0.24, q.y) * ss(0.9, 0.76, q.y); return 1 - 0.9 * band * Math.max(l * ss(0.48, 0.36, x), r * ss(0.52, 0.64, x)); };

  /** 0 behind the words, 1 away from them. */
  const onWords = (v) => { const a = wordsAt(Math.round(s), s, LAST).a; const q = a && project(v); if (!a || !q.front) return 1; const b = boxes[Math.round(s)]; return 1 - a * ss(0.13, 0.05, Math.hypot(Math.max(0, Math.abs(q.x - b[0]) - b[2]), Math.max(0, Math.abs(q.y - b[1]) - b[3]))); };

  function placeProps(dt) {
    for (const q of props) {
      const { p, k, hero, poses, made: m } = q;
      const end = hero ? LAST : k + poses.length - 1;
      const d = s - k;
      const show = hero || (s > k - 1.05 && s < end + 0.98);
      q.g.visible = show;
      if (!show) { if (q.label) q.label.style.visibility = 'hidden'; continue; }
      const late = (p.delay ?? (q.n > 1 ? (q.i / (q.n - 1)) * 0.5 : 0)) * 0.3;
      /* the first beat plays by itself when the page opens; everything after follows the scroll */
      const enter = calm ? (Math.abs(d) < 0.5 || d > 0 ? 1 : 0) : k === 0 ? ss(late, late + 0.7, opened) : ss(-0.8 + late, -0.18 + late * 0.4, d);
      const exit = calm ? 0 : end === LAST ? 0 : ss(0.2, 0.62, s - end);
      const from1 = clamp(Math.floor(d), 0, poses.length - 1);
      const f = d <= 0 ? 0 : ss(0.12, 0.88, d - from1);
      const a = poses[from1];
      const b = poses[Math.min(from1 + 1, poses.length - 1)];
      A.set(...a.at);
      B.set(...b.at);
      P.lerpVectors(A, B, f);
      if (hero) { P.x += lookAt(s, 0); P.y += lookAt(s, 1); P.z += lookAt(s, 2); } else P.add(places[k]);
      if (tall) { const c = hero ? look : places[Math.min(LAST, Math.max(0, k))]; P.x = c.x + (P.x - c.x) * 0.62; }
      let grow = mix(a.size, b.size, f);
      /* a narrow screen: nothing wider than the screen */
      if (!tall && o.film && q.wide) grow *= Math.min(1, (story.beats[k]?.side === 'center' ? 5 : 2.75) / (q.wide * grow));
      if (tall && q.wide) grow *= Math.min(1, Math.max(1.6, (o.film ? 2.8 : 4) - Math.abs(P.x - places[k].x) * 1.6) / (q.wide * grow));
      E.set(mix(a.turn[0], b.turn[0], f), mix(a.turn[1], b.turn[1], f), mix(a.turn[2], b.turn[2], f));
      const spin = p.spin ?? 0;
      if (spin && !calm) E.y += t * spin;
      if (!calm && p.float !== 0) { const w = p.float ?? 1; P.y += Math.sin(t * 0.8 + q.ph) * 0.06 * w; E.z += Math.sin(t * 0.6 + q.ph * 2) * 0.022 * w; E.x += Math.sin(t * 0.7 + q.ph) * 0.02 * w; }
      const r = 1 - enter;
      if (!m.still && r > 0.0005 && p.enter !== 'grow') grow *= ss(0, 0.3, enter);
      if (!m.still && r > 0.0005) {
        const how = p.enter ?? 'rise';
        if (how === 'rise') { P.y -= r * r * 3; E.x -= r * 0.7; }
        else if (how === 'drop') { P.y += r * r * 5.4; E.z += r * 0.8; }
        else if (how === 'left' || how === 'right') { P.x += (how === 'left' ? -1 : 1) * r * r * 7; E.y += (how === 'left' ? -1 : 1) * r * 1.4; }
        else if (how === 'far') { P.z -= r * 13; E.y += r * 1.2; }
        else if (how === 'near') { P.z += r * r * 6; P.x += r * 3.4; E.y -= r * 1.6; }
        else if (how === 'turn') { E.y -= r * 3.2; grow *= mix(0.2, 1, enter); }
        else if (how === 'grow') { const c = enter - 1; grow *= Math.max(0, 1 + 2.2 * c * c * c + 1.2 * c * c); }
      }
      if (exit > 0.0005 && !m.still) {
        const how = p.exit ?? 'part';
        const cx = P.x - look.x;
        const cy = P.y - look.y;
        if (how === 'part') { const l = Math.hypot(cx, cy); const [ux, uy] = l > 0.35 ? [cx / l, cy / l] : [q.i % 2 ? 0.8 : -0.8, 0.6]; P.x += ux * exit * 6.5; P.y += uy * exit * 4.4; E.y += ux * exit * 1.3; E.x -= uy * exit; }
        else if (how === 'rise') P.y += exit * exit * 7;
        else if (how === 'sink') P.y -= exit * exit * 7;
        else if (how === 'shrink') grow *= 1 - exit;
      }
      if (p.face !== 0 && facing && !small && !calm && hand.on && !m.still) { E.y += hand.sx * 0.16 * facing * (p.face ?? 1); E.x -= hand.sy * 0.11 * facing * (p.face ?? 1); }
      if (q.body) gravity.step(q.body, P);
      q.g.position.copy(P);
      q.g.quaternion.setFromEuler(E);
      if (q.body?.awake) q.g.quaternion.premultiply(q.body.q);
      /* swarms and dots leave by being passed through: thin them out */
      const thin = m.still ? 1 - exit : 1;
      q.g.scale.setScalar(Math.max(1e-4, grow * (tall ? 0.86 : 1)));
      const pose = {};
      for (const n of NUM) if (a[n] !== undefined || b[n] !== undefined) pose[n] = mix(a[n] ?? 0, b[n] ?? a[n] ?? 0, f);
      try { m.step?.({ d, s, t, dt, enter: enter * thin, exit, pose, from: from1, f, hand: hand.on ? hand : { ...hand, on: false }, calm }); } catch (err) { failed(`beat ${k}, prop ${q.i} (${p.kind ?? 'build'}), step`, err); m.step = null; }
      if (q.label) {
        const on = ss(-0.16, -0.04, d) * (hero ? 1 : 1 - ss(0.1, 0.22, s - end)) * (k === 0 ? ss(0.8, 1, opened) : 1);
        P.y -= (m.r || 0.7) * grow + 0.28;
        const c = project(P);
        q.label.style.cssText = `opacity:${on.toFixed(3)};visibility:${on < 0.01 || !c.front ? 'hidden' : 'visible'};transform:translate3d(${(c.x * W).toFixed(1)}px,${((1 - c.y) * H).toFixed(1)}px,0) translate(-50%,-50%)`;
      }
    }
  }

  let closer = 1;
  function frame(dt) {
    if (!calm) t += dt;
    lit += ((light ? 1 : 0) - lit) * ease(dt, 7);
    vel += ((s - was) / Math.max(dt, 0.004) - vel) * ease(dt, 8);
    was = s;
    /* camera */
    hand.sx += ((hand.on ? hand.x : 0) - hand.sx) * ease(dt, 3);
    hand.sy += ((hand.on ? hand.y : 0) - hand.sy) * ease(dt, 3);
    const c0 = clamp(Math.floor(s), 0, Math.max(0, LAST - 1));
    const c1 = Math.min(LAST, c0 + 1);
    const cf = clamp(s - c0);
    const way = calm ? {} : typeof list[c1].move === 'function' ? ask(list[c1].move, `beat ${c1}, camera move`, cf) : list[c1].move;
    /* how far into the move: nothing at both ends */
    const go = calm ? 0 : typeof list[c1].move === 'function' ? ss(0, 0.1, cf) * ss(1, 0.9, cf) : Math.sin(cf * Math.PI) ** 2;
    const cs = calm || !way.snap ? s : s <= 0 || s >= LAST ? s : c0 + mix(cf, ss(0.24, 0.76, cf), way.snap);
    const whole = way.turn && way.turn % 360 === 0;
    look.set(lookAt(s, 0), lookAt(s, 1), lookAt(s, 2));
    const h0 = calm ? {} : held(list[c0].hold);
    const h1 = calm ? {} : held(list[c1].hold);
    const by = (n) => (calm ? 0 : mix(h0[n], h1[n], ss(0.2, 0.8, cf)));
    const plus = (n) => (way[n] ?? 0) * go;
    pos.set(shot(cs, 0) * (tall ? 0.45 : 1) + plus('right') * (tall ? 0.5 : 1) + by('right'), 0, (shot(cs, 2) + plus('back')) * (tall ? (o.film ? 1.2 : 1.42) : 1) * closer + by('back'));
    const turn = ((whole ? way.turn * ss(0, 1, cf) : plus('turn')) + by('turn')) * (Math.PI / 180);
    if (turn) pos.applyAxisAngle(UP, turn);
    /* never closer than arm's length, and never under the ground */
    const flat = Math.hypot(pos.x, pos.z);
    if (flat > 1e-3 && flat < 2 && Math.abs(shot(cs, 1)) < 3) pos.multiplyScalar(2 / flat);
    pos.y = shot(cs, 1) + plus('up') + by('up');
    if ((grounded[c0] || grounded[c1]) && pos.y < -1.3) pos.y = Math.max(pos.y, Math.min(-1.3, shot(cs, 1)));
    pos.add(look);
    gaze.copy(look);
    /* between two places the camera comes down to the way and travels along it. Not when it would have to look behind itself */
    let riding = 0;
    let bank = 0;
    if (road && !calm && !list[c1].stay && LAST) {
      const q = road.ride(s);
      const [ax, az, bx, bz] = [look.x - pos.x, look.z - pos.z, q.to.x - q.eye.x, q.to.z - q.eye.z];
      const same = (ax * bx + az * bz) / Math.max(1e-3, Math.hypot(ax, az) * Math.hypot(bx, bz));
      /* on a steep climb or descent it stays closer to its own shot, or everything would be seen from above */
      const step = P2.copy(places[c1]).sub(places[c0]);
      const level = Math.hypot(step.x, step.z) / Math.max(step.length(), 1e-3);
      riding = mix(0.35, 1, ss(0.4, 0.85, level)) * ss(0.06, 0.4, cf) * ss(0.94, 0.62, cf) * q.amount * ss(-0.1, 0.6, same) * (whole ? 0 : 1);
      pos.lerp(q.eye, riding);
      /* the next thing comes into view on the way there, on a narrow screen as well */
      gaze.lerp(q.to.lerp(places[c1], ss(0.3, 0.85, cf) * (tall ? 0.85 : 0.55)), riding);
      bank = -q.bend * 7 * riding;
    }
    if (!small && !calm) { pos.x += hand.sx * 0.42 * camera.follow; pos.y += hand.sy * 0.24 * camera.follow; }
    cam.position.copy(pos);
    const lensNow = shot(cs, 3) + plus('lens');
    cam.fov = clamp(lensNow * (tall ? (o.film ? 1.24 : 1.42) : 1) + (calm ? 0 : Math.min(5, Math.abs(vel) * 2.2) * camera.kick), 8, 115);
    cam.up.set(calm ? 0 : Math.sin(clamp(vel, -2, 2) * 0.025) * camera.kick, 1, 0);
    cam.setViewOffset(W, H, tall ? 0 : -W * frameAt(s, 0) * (1 - riding * 0.8), tall ? -H * (o.film?.lower ?? 0.17) * (1 - riding * 0.5) : H * frameAt(s, 1) * (1 - riding * 0.8), W, H);
    cam.lookAt(gaze);
    const roll = calm ? 0 : shot(cs, 4) + plus('roll') + by('roll') + bank;
    if (roll) cam.rotateZ((roll * Math.PI) / 180);
    cam.updateMatrixWorld();
    /* colours of the air */
    const i = Math.min(Math.max(0, LAST - 1), Math.floor(s));
    const j = Math.min(LAST, i + 1);
    const f = ss(0.25, 0.75, s - i);
    for (const k of ['base', 'a', 'b', 'key']) { col[k].copy(moods[0][i][k]).lerp(moods[0][j][k], f); col[k].lerp(tmp.copy(moods[1][i][k]).lerp(moods[1][j][k], f), lit); }
    const back = lens.back;
    back.uBase.value.copy(col.base);
    back.uA.value.copy(col.a);
    back.uB.value.copy(col.b);
    AIR.forEach((n, k) => { back[`u${n[0].toUpperCase()}${n.slice(1)}`].value = air(s, k); });
    back.uDrift.value.set(pos.x * 0.03 - 0.15, pos.y * 0.03 + Math.sin(pos.z * 0.11) * 0.12);
    back.uSunP.value.set(tall ? 0.74 : 0.5 + frameAt(s, 0) * 0.95 - (pos.x - look.x) * 0.02, tall ? 0.6 : 0.44 - (pos.y - look.y) * 0.05);
    key.intensity = mix(2.7, 2.5, lit) * light_.power;
    key.color.copy(col.key);
    rimA.color.copy(col.a).lerp(white, 0.25);
    rimB.color.copy(col.b).lerp(white, 0.25);
    rimA.intensity = rimB.intensity = mix(5.5, 1.4, lit) * light_.rim;
    for (const l of [key, rimA, rimB]) l.target.position.copy(look);
    key.position.copy(look).add(P.set(...light_.from));
    rimA.position.copy(look).add(P.set(-6, 1.5, -3.5));
    rimB.position.copy(look).add(P.set(6, 2.5, -3.5));
    hemi.intensity = mix(0.55, 1.5, lit) * light_.fill;
    scene.environmentIntensity = mix(0.45, 0.55, lit) * light_.shine;
    /* the hand */
    nd.set(hand.x, hand.y);
    caster.setFromCamera(nd, cam);
    const speed = (a, b) => (hand.on ? clamp((a - b) / Math.max(dt, 0.008), -6, 6) : 0);
    hand.vx = speed(hand.x, from.x);
    hand.vy = speed(hand.y, from.y);
    const [asp, S0, S1] = [W / H, stirs[0], stirs[1]];
    Object.assign(S0, { ax: (from.x + 1) / 2, ay: (from.y + 1) / 2, bx: (hand.x + 1) / 2, by: (hand.y + 1) / 2, vx: hand.vx * 0.4 * asp, vy: hand.vy * 0.4, r: small ? 0.075 : 0.055 });
    S0.k = hand.on && !calm ? clamp(Math.hypot(S0.vx, S0.vy) * 3) * 0.85 : 0;
    from.x = hand.x;
    from.y = hand.y;
    hand.k += ((hand.on && play ? 1 : 0) - hand.k) * ease(dt, 5);
    lens.shared.uHand.value.set(((hand.x + 1) / 2) * asp, (hand.y + 1) / 2, hand.k * tip.strength, { flow: 0, part: 1, pull: 2, swirl: 3, none: -1 }[tip.particles]);

    if (loose) gravity.begin(cam, hand, dt, hand.on && Math.hypot(hand.vx, hand.vy) > 0.02);
    placeProps(dt);
    for (const { k, g } of own) { const end = k + spanOf(k); const enter = k ? ss(-0.8, -0.18, s - k) : opened; const exit = end === LAST ? 0 : ss(0.2, 0.62, s - end); g.visible = enter > 0 && (list[k].step ? exit < 1 || s < end + 0.9 : exit < 1); if (!g.visible) continue; try { list[k].step?.({ ...kit, group: g, d: s - k, s, t, dt, calm, hand, enter, exit }); } catch (err) { failed(`beat ${k}, step`, err); list[k].step = null; } }
    for (const g of land) { const { sharp } = g; const amount = (g.k ? ss(-0.8, -0.1, s - g.k) : 1) * (g.k + spanOf(g.k) === LAST ? 1 : 1 - ss(sharp ? 0.2 : 0.6, sharp ? 0.5 : 0.92, s - g.k - spanOf(g.k))); g.set(amount); if (g.step && amount > 0.004) try { g.step({ d: s - g.k, s, t, dt, calm, hand, enter: amount, exit: 0 }); } catch (err) { failed(`beat ${g.k}, world step`, err); g.step = null; } }
    for (const c of clouds) { c.set(c.amount * ss(-0.95, -0.5, s - c.k) * (1 - ss(0.75, 1.1, s - c.k - spanOf(c.k)))); c.u.uSun.value.copy(col.b).lerp(white, 0.45); c.u.uShadow.value.copy(col.a).lerp(col.base, 0.35); }
    for (const q of drifts) q.step(t, dt, pos, look, hand, q.amount(s), clear);
    dust.u.uCam.value.copy(pos);

    /* light that things give off, and the wake they leave in the liquid */
    const G = lens.shared.uGlow.value;
    G[0].set(0, 0, 0, 0);
    G[1].set(0, 0, 0, 0);
    S1.k = 0;
    if (road) road.step(t, s, pos, mix(tall ? 7 : 4.6, 0.5, riding), boxes[Math.round(s)], wordsAt(Math.round(s), s, LAST).a * 0.94, onWords);
    if (thread) {
      const h = heads(s);
      thread.u.uHead.value = h;
      thread.u.uFrom.value = tall ? 11 : mix(6.8, 1.2, ss(0.12, 0.34, Math.abs(s - Math.round(s))));
      thread.step(t, calm ? 0 : 0.35 + Math.min(0.65, Math.abs(vel)));
      thread.path.getPointAt(clamp(h), P);
      const q = project(P);
      const ok = q.front && q.x > -0.05 && q.x < 1.05 && q.y > -0.05 && q.y < 1.05;
      const cap = (x) => clamp(x, -2, 2) * 0.5;
      Object.assign(S1, { ax: headAt.x, ay: headAt.y, bx: q.x, by: q.y, vx: cap(((q.x - headAt.x) * asp) / dt), vy: cap((q.y - headAt.y) / dt), r: 0.035, k: ok && !calm && Math.hypot(q.x - headAt.x, q.y - headAt.y) < 0.25 ? clamp(Math.abs(vel)) * 0.5 : 0 });
      headAt.x = q.x;
      headAt.y = q.y;
      G[0].set(q.x, q.y, ok ? 0.45 : 0, 0);
    }
    for (const q of props) {
      const g = q.g.visible ? (q.p.lamp ?? q.made.glow?.({ pose: { on: mix(q.poses[clamp(Math.floor(s - q.k), 0, q.poses.length - 1)].on ?? 1, q.poses[clamp(Math.floor(s - q.k) + 1, 0, q.poses.length - 1)].on ?? 1, clamp(s - q.k - Math.floor(s - q.k))) } }) ?? 0) : 0;
      if (g > G[1].z) { const c = project(q.g.position); G[1].set(c.x, c.y, g * 0.9 * ss(1, 0.4, Math.abs(clamp(s - q.k, -1, 1))), 0); }
    }

    lens.shared.uT.value = t;
    lens.stir(dt, asp, stirs, burst);
    const F = lens.fin;
    /* pose the letters first: the bent copy is measured from where they are */
    letters.forEach((l, k) => { if (Math.abs(s - k) < 0.6) if (l.chars.length) try { poseLetters(l.chars, l.name, k === 0 && s < 0 ? 0 : (k === LAST && s > LAST) ? 0 : s - k, k === 0 ? clamp(opened * 1.2) : 1); } catch (err) { l.name = 'rise'; failed(`beat ${k}, letters`, err); } });
    o.onWords(s);
    const now = Math.round(s);
    if (raf) words.step(s, dt, stirs, burst, fx.words && !calm && opened >= 1 && tip.words === 'bend' && !fills[now]);
    if (hover) { const still = Math.abs(s - now) < 0.02 && opened >= 1; const r = still && hand.on ? canvas.getBoundingClientRect() : null; hover.step(still ? letters[now].chars : null, r && { x: r.left + ((hand.x + 1) / 2) * W, y: r.top + ((1 - hand.y) / 2) * H }, dt, t); }
    fills[now]?.slide(clamp((s - now) * 1.4 + (calm ? 0 : Math.sin(t * 0.35) * 0.5), -1, 1));
    burst[3] = 0;
    F.uBg.value.copy(grounds[0]).lerp(grounds[1], lit);
    if (masks.has) masks.step(F, s, opened, { aspect: asp, tall, ground: F.uBg.value, accent, ink: inks[light ? 1 : 0] });
    if (tip.reveal !== 'none') { F.uTorch.value.set((hand.x + 1) / 2, (hand.y + 1) / 2, 0.34 * tip.size, hand.k * Math.min(1, tip.strength)); F.uTorchHow.value = tip.reveal === 'color' ? 2 : 1; }
    colorInk(F.uWInk.value);
    F.uShade.value.set(...(tall ? [0, 0, 1, 0] : [frameAt(s, 2), frameAt(s, 3), 0, frameAt(s, 4)]));
    { /* the shade behind the words takes the colour of the air */
      /* the darker of the two colours: a mix of both would be mud when they are opposites */
      const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
      const w = ss(-0.08, 0.08, lum(col.a) - lum(col.b));
      const q = F.uTint.value.copy(col.a).lerp(col.b, w).lerp(col.base, 0.25);
      const k = 0.045 / Math.max(0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b, 1e-4);
      q.setRGB(Math.min(1, q.r * k) ** 0.4545, Math.min(1, q.g * k) ** 0.4545, Math.min(1, q.b * k) ** 0.4545);
    }
    F.uText.value.set(...boxes[Math.round(s)]);
    F.uTextA.value = wordsAt(Math.round(s), s, LAST).a;
    F.uFocus.value = pos.distanceTo(look) - 0.35;
    F.uBlur.value = (tall ? 0.42 : calm ? 0.5 : 0.75) * fx.focus;
    F.uVel.value = calm ? 0 : Math.abs(vel) * 0.9 * camera.kick;
    F.uDirt.value = fx.glass * mix(1, 0.5, lit);
    F.uGlowAmt.value = fx.glow;
    F.uGrain.value = 0.034 * fx.grain;
    lens.draw(scene, cam);
  }
  /* until words are bent, the dither still needs to know the ink */
  const inks = [pal.dark.fg, pal.light.fg].map((c) => new T.Color().setStyle(c, T.LinearSRGBColorSpace));
  const colorInk = (to) => { if (!lens.fin.uWOn.value) to.copy(inks[0]).lerp(inks[1], lit); };

  /* ---- warm every shader and picture up before the first scroll, or the first scroll stutters ---- */
  for (const p of pictures.values()) await p.then((q) => gl.initTexture(q)).catch(() => 0);
  scene.traverse((q) => { q.visible = true; });
  await gl.compileAsync(scene, cam).catch(() => 0);
  o.onLoad(0.92);
  const keep = s;
  opened = 1;
  for (let k = 0; k <= LAST && o.alive(); k++) { s = was = k; frame(0.016); if (k % 3 === 2) await new Promise((r) => setTimeout(r)); }
  s = was = keep;
  vel = 0;
  t = 0;
  opened = calm || keep > 0.3 ? 1 : 0;
  frame(0.016);
  o.onLoad(1);

  let [n, sum, good, ups, limit, test] = [0, 0, 0, 0, small ? 0.024 : 0.0215, null];
  /** Too slow: try fewer pixels. Keep that only if it helped, because sometimes pixels are not the problem. */
  const pace = (raw) => {
    if (raw >= 0.2 || ++n <= 0) return;
    sum += raw;
    if (n < 45) return;
    const av = sum / n;
    sum = 0;
    n = 0;
    const set = (v) => { res = clamp(v, low, top); n = -8; size(); };
    if (test) { if (av > test.av * 0.88) { limit = av * 1.3; set(test.res); } test = null; }
    else if (av > limit) { good = 0; if (res > low) { test = { av, res }; set(res * 0.84); } }
    else if (++good > 10 && res < top && ups < 2) { good = 0; ups++; set(res * 1.12); }
  };
  let hold = false;
  const loop = (now) => {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    if (!visible) { away = true; return; }
    if (away) { away = false; s = was = want(); }
    const dt = clamp(raw, 0.001, 0.05);
    fps += (1 / Math.max(raw, 0.001) - fps) * 0.05;
    if (opened < 1) opened = Math.min(1, opened + dt / 1.5);
    const w = want();
    if (!hold) s += (w - s) * ease(dt, calm ? 60 : camera.weight);
    if (Math.abs(w - s) < 1e-4) s = w;
    const hot = hand.on && !small ? under() : null;
    stage.style.cursor = hot ? 'pointer' : '';
    cursor?.step(hand.on, ((hand.x + 1) / 2) * W, ((1 - hand.y) / 2) * H, hot?.p.hint || !!hot || hand.over, dt);
    try { frame(dt); } catch (err) { dead = true; o.onDead?.(err); return; }
    pace(raw);
  };
  last = performance.now();
  raf = requestAnimationFrame(loop);
  const topOf = (v) => { const r = track.getBoundingClientRect(); return r.top + scrollY + (clamp(v, 0, LAST) / Math.max(1, LAST)) * (r.height - H); };

  const world_ = {
    last: LAST, kit, props, problems, camera: cam,
    /** Go there at once. For testing: engine.jump(2.5) shows the middle of a move. */
    jump(v) { scrollTo({ top: topOf(v >= LAST ? LAST : undwell(v, linger)), behavior: 'instant' }); s = was = clamp(v, 0, LAST); vel = 0; opened = 1; },
    /** Scroll there. */
    go(v) { scrollTo({ top: topOf(v), behavior: calm ? 'auto' : 'smooth' }); },
    light(on) { if (light === on) return; light = on; setLight(); words.dirty(); },
    get s() { return s; },
    fps: () => fps,
    res: () => res,
    /**
     * For films (scripts/film.mjs): stops the clock and gives back a function that draws one exact frame.
     * place: where the story is, 0 to last. time: seconds. open: 0 to 1, how far the first beat has come in. near: 0 to 1, a slow step closer.
     */
    film() {
      cancelAnimationFrame(raf);
      raf = 0;
      hand.on = false;
      return (place, time, open = 1, near = 0) => {
        const step = time - t;
        if (step <= 0 || step > 0.1) { was = place; vel = 0; t = time - 0.016; }
        s = place;
        opened = open;
        closer = 1 - 0.09 * near;
        frame(Math.max(0.001, time - t));
      };
    },
    /** Numbers about the picture, for models and scripts that cannot look at it. See scripts/check.mjs. */
    /** Where the camera is and what it looks at, at story position v (tests/run.mjs). */
    at(v) { s = was = v; frame(0.0001); return { eye: cam.position.toArray(), to: gaze.toArray() }; },
    probe() {
      frame(0.0001);
      const c = document.createElement('canvas');
      [c.width, c.height] = [64, Math.max(8, Math.round((64 * H) / W))];
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(canvas, 0, 0, c.width, c.height);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const lum = Array.from({ length: c.width * c.height }, (_, i) => (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255);
      const mean = lum.reduce((a, b) => a + b) / lum.length;
      const sd = Math.sqrt(lum.reduce((a, b) => a + (b - mean) ** 2, 0) / lum.length);
      const k = Math.round(s);
      const st = stage.getBoundingClientRect();
      const boxOf = (els) => { const r = els.flatMap((e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; }).filter((q) => q.width); return r.length ? { l: Math.min(...r.map((q) => q.left)) - st.left, t: Math.min(...r.map((q) => q.top)) - st.top, r: Math.max(...r.map((q) => q.right)) - st.left, b: Math.max(...r.map((q) => q.bottom)) - st.top } : null; };
      const text = boxOf([...beats[k].children]);
      /* worst-case contrast of the words against what is behind them */
      let worst = null;
      if (text && Math.abs(s - k) < 0.05) {
        const ink = light ? pal.light.dim : pal.dark.dim;
        const m = ink.match(/\w\w/g).map((v) => parseInt(v, 16) / 255);
        const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        const Li = 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
        const all = [];
        for (let y = Math.max(0, Math.floor((text.t / H) * c.height)); y < Math.min(c.height, Math.ceil((text.b / H) * c.height)); y++) for (let x = Math.max(0, Math.floor((text.l / W) * c.width)); x < Math.min(c.width, Math.ceil((text.r / W) * c.width)); x++) { const q = (y * c.width + x) * 4; const L = 0.2126 * lin(px[q] / 255) + 0.7152 * lin(px[q + 1] / 255) + 0.0722 * lin(px[q + 2] / 255); all.push((Math.max(L, Li) + 0.05) / (Math.min(L, Li) + 0.05)); }
        all.sort((a, b) => a - b);
        worst = all[Math.floor(all.length * 0.05)] ?? null;
      }
      const seen = [];
      const [b3, q3, m4] = [new T.Box3(), V(), new T.Matrix4()];
      for (const q of props) {
        if (!q.g.visible || Math.abs(clamp(s, q.k, q.k + q.poses.length - 1) - s) > 0.3) continue;
        q.g.traverse((m) => { if (m.isInstancedMesh) m.boundingBox = null; });
        q.g.updateWorldMatrix(true, true);
        b3.setFromObject(q.g);
        if (b3.isEmpty()) continue;
        const r = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
        const put = () => { q3.project(cam); const [x, y] = [((q3.x + 1) / 2) * W, ((1 - q3.y) / 2) * H]; r.l = Math.min(r.l, x); r.r = Math.max(r.r, x); r.t = Math.min(r.t, y); r.b = Math.max(r.b, y); };
        /* the real outline from real points; a box round a turned thing reaches much further than the thing */
        q.g.traverseVisible((m) => {
          if (m.isInstancedMesh) for (let i = 0, by = Math.max(1, Math.floor(m.count / 200)); i < m.count; i += by) { m.getMatrixAt(i, m4); q3.setFromMatrixPosition(m4).applyMatrix4(m.matrixWorld); put(); }
          else if ((m.isMesh || m.isPoints) && m.geometry.attributes.position) { const at = m.geometry.attributes.position; for (let i = 0, by = Math.max(1, Math.floor(at.count / 400)); i < at.count; i += by) { q3.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); put(); } }
        });
        if (r.r < r.l) continue;
        seen.push({ kind: q.p.kind ?? 'build', hero: !!q.hero, still: !!q.made.still, box: r });
      }
      return { problems, s, beat: k, W, H, mean, sd, small: lum.map((v) => Math.round(v * 255)), text, contrast: worst, props: seen, broken: props.filter((q) => ![...q.g.position, ...q.g.quaternion, ...q.g.scale].every(Number.isFinite)).map((q) => q.p.kind ?? 'build'), fps, res, calls: gl.info.render.calls, triangles: gl.info.render.triangles };
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      off.abort();
      ro.disconnect();
      io.disconnect();
      free();
      cursor?.dispose();
      hover?.dirty();
      masks.dispose();
      words.dispose();
      const seen = new Set();
      scene.traverse((q) => { q.geometry?.dispose(); [].concat(q.material ?? []).forEach((m) => { if (!seen.has(m)) { seen.add(m); m.dispose(); } }); if (q.isInstancedMesh) q.dispose(); });
      trash.forEach((x) => x.dispose());
      envs.forEach((e) => e.dispose());
      lens.dispose();
      gl.dispose();
      o.tags.textContent = '';
    },
  };
  return world_;
}
