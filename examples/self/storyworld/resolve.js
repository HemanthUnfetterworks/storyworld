/**
 * One complete story out of three layers: what the engine does by itself < the theme < the story. A beat can still change its own part.
 * No three.js here: the page, the scripts and the scene all use the same answer. Calling it twice changes nothing.
 */
import { CYCLE, HOLDS, MASKS, PATHS, POINTER, MOVES, SHOTS, WORLD_KEYS, WORLDS } from './names.js';

const plain = (o) => o && typeof o === 'object' && !Array.isArray(o);
const DEEP = new Set(['palette', 'air', 'fonts', 'type', 'ui', 'light', 'finish', 'effects', 'camera', 'thread', 'path', 'dark', 'shots', 'moves', 'holds', 'worlds', 'looks', 'swap', 'lettering', 'pointer']);
/** b over a. Groups are merged; lists, single worlds, shots and looks are replaced whole. */
export function over(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) if (v !== undefined) out[k] = DEEP.has(k) && plain(v) && plain(a[k]) ? over(a[k], v) : v;
  return out;
}
/** A theme with everything it extends. */
export function themeOf(t, seen = []) {
  if (!plain(t)) return {};
  if (seen.includes(t)) throw new Error('storyworld: a theme extends itself.');
  if (!t.extends) return t;
  const { extends: base, ...own } = t;
  return [].concat(base).map((b) => themeOf(b, [...seen, t])).concat(own).reduce((a, b) => over(a, b), {});
}

const choices = (all) => Object.keys(all).join(', ');
/** A world by name, with everything it is made from. */
function worldOf(w, all, seen = []) {
  if (typeof w === 'string') {
    /* a theme may redefine a name and still start from the original: { meadow: { from: 'meadow', … } } */
    const own = seen.includes(w) ? WORLDS[w] : all[w];
    if (!own || seen.filter((q) => q === w).length > 1) throw new Error(`storyworld: unknown world "${w}". Use one of: ${choices(all)}.`);
    return worldOf(own, all, [...seen, w]);
  }
  const { from, ...own } = w ?? {};
  return from ? { ...worldOf(from, all, seen), ...own } : own;
}

/** 'circle', './logo.svg' or { shape, text, color, hold, size }, as one kind of thing. */
function maskOf(m, title) {
  if (!m || m === 'none') return null;
  const q = typeof m === 'string' ? { shape: m } : { shape: m.text ? 'letters' : 'circle', ...m };
  if (q.shape === 'none') return null;
  if (!MASKS.includes(q.shape)) { if (!/[./]/.test(q.shape)) throw new Error(`there is no mask "${q.shape}". Use one of: ${MASKS.join(', ')}, or the path of a picture.`); q.image = q.shape; q.shape = 'image'; }
  if (q.shape === 'letters') q.text ??= title;
  return q;
}

const done = new WeakMap();
export function resolve(story) {
  if (story.resolved) return story;
  if (done.has(story)) return done.get(story);
  if (!Array.isArray(story.beats) || !story.beats.length) throw new Error('storyworld: the story needs beats: [ … ].');
  /* a wrong name never stops the page: something close is used instead, and said here (scripts/check.mjs and the console read this) */
  const issues = [];
  const theme = themeOf(story.theme);
  const mode = story.mode ?? (typeof story.theme === 'string' ? story.theme : theme.mode) ?? 'auto';
  const legacy = Object.fromEntries(['travel', 'weight', 'pace'].filter((k) => story[k] !== undefined).map((k) => [k, story[k]]));
  const camera = over(over({ travel: 'into', cycle: CYCLE, move: 'glide', hold: 'drift', weight: 4.6, pace: 1, linger: 0.8, distance: 1, lens: 1, roll: 0, kick: 1, follow: 1 }, theme.camera), { ...story.camera, ...legacy });
  const shots = { ...SHOTS, ...camera.shots };
  const moves = { ...MOVES, ...camera.moves };
  const holds = { ...HOLDS, ...camera.holds };
  const worlds = { ...WORLDS, ...theme.worlds, ...story.worlds };
  const pick = (v, all, what, instead) => {
    if (typeof v !== 'string') return v;
    if (Object.hasOwn(all, v)) return all[v];
    issues.push(`there is no ${what} "${v}". Use one of: ${choices(all)}.`);
    return all[instead];
  };
  const placeAt = (w, where) => { try { return worldOf(w, worlds); } catch (err) { issues.push(`${where}: ${err.message.replace('storyworld: ', '')}`); return worldOf('studio', WORLDS); } };
  const place = story.world ?? theme.world ?? 'studio';
  let air = place;
  const beats = story.beats.map((b, i) => {
    /* a beat that stays keeps the air of the beat before, unless it says otherwise */
    air = b.world ?? (i && b.stay ? air : place);
    const scene = { ...placeAt(air, `beat ${i}`) };
    for (const k of WORLD_KEYS) if (k in b) scene[k] = b[k];
    let mask = null;
    /* a mask of the theme is for new places only: nothing opens between two beats on one place */
    try { mask = maskOf(b.mask ?? (i && !b.stay ? story.mask ?? theme.mask : null), b.title); } catch (err) { issues.push(`beat ${i}: ${err.message}`); }
    const [r = 0, u = 0, k = 7.9, lens = 34, roll = 0] = pick(b.shot ?? camera.cycle[i % camera.cycle.length], shots, 'shot', 'front') ?? [];
    return {
      ...b, scene, mask, fill: b.fill ?? story.fill, letters: b.letters ?? story.letters ?? theme.letters ?? 'rise',
      camera: [r * camera.distance, u * camera.distance, k * camera.distance, Math.min(110, lens * camera.lens), roll + camera.roll * (i % 2 ? -1 : 1)],
      move: pick(b.move ?? camera.move, moves, 'move', 'glide') ?? {}, hold: pick(b.hold ?? camera.hold, holds, 'hold', 'drift') ?? {},
    };
  });
  const pointer = { strength: 1, size: 1, ...over(theme.pointer, story.pointer) };
  for (const [k, all] of Object.entries(POINTER)) { if (pointer[k] !== undefined && !all.includes(pointer[k])) { issues.push(`pointer: there is no ${k} "${pointer[k]}". Use one of: ${all.join(', ')}.`); delete pointer[k]; } pointer[k] ??= all[0]; }
  /* the way the camera travels: 'lines', true, or { kind, … }. Like the thread, the story switches it on and a theme only says how it looks */
  let path = null;
  if (story.path) {
    path = { kind: PATHS[0], ...theme.path, ...(typeof story.path === 'string' ? { kind: story.path } : plain(story.path) ? story.path : {}) };
    if (!PATHS.includes(path.kind)) { issues.push(`there is no path "${path.kind}". Use one of: ${PATHS.join(', ')}.`); path.kind = PATHS[0]; }
  }
  const out = {
    ...story, resolved: true, issues, beats, mode, camera, worlds, theme: { ...theme, light: theme.light ?? {}, finish: theme.finish ?? {}, type: theme.type ?? {}, ui: theme.ui ?? {}, looks: theme.looks ?? {}, swap: theme.swap ?? {}, lettering: theme.lettering ?? {} },
    palette: over(theme.palette, story.palette), fonts: over(theme.fonts, story.fonts), effects: over(theme.effects, story.effects), pointer, drift: story.drift ?? theme.drift,
    thread: story.thread ? { ...theme.thread, ...story.thread } : story.thread, path,
  };
  done.set(story, out);
  return out;
}
/** 'dark' or 'light' for scripts that have no page to ask. */
export const modeOf = (story) => (resolve(story).mode === 'light' ? 'light' : 'dark');
