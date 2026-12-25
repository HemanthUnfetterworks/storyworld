/** Colour maths without three.js, so the light part of the page can use it too. */
import { resolve } from './resolve.js';

const hex = (c) => {
  let s = String(c).trim().replace('#', '');
  if (s.length === 3 || s.length === 4) s = [...s].map((q) => q + q).join('');
  if (!/^[0-9a-f]{6}/i.test(s)) { console.error(`[storyworld] "${c}" is not a hex colour like #3b82f6. Grey is used instead.`); return [128, 128, 128]; }
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const toHex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const blend = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
/** Darker for negative k, lighter for positive. */
export const shade = (c, k) => blend(c, k < 0 ? '#000000' : '#ffffff', Math.abs(k));
export const luminance = (c) => { const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** Fills in what the story leaves out. Give { accent, colors } from the project; the rest follows. */
export function palette(from) {
  const story = resolve(from);
  const p = story.palette ?? {};
  const air = story.theme.air ?? {};
  const accent = p.accent ?? '#5b8cff';
  const colors = p.colors?.length ? p.colors : [accent, '#ffb454', '#ff6b8b', '#4fd1a5'];
  const dark = { bg: blend('#05070c', accent, 0.05), fg: '#f7f8fb', dim: '#c9d0dc', ...p.dark };
  const light = { bg: blend('#f3f5f8', accent, 0.05), fg: '#10141c', dim: '#414b5a', ...p.light };
  const onAccent = contrast(accent, '#ffffff') > contrast(accent, '#0b0e14') ? '#ffffff' : '#0b0e14';
  const fonts = { heading: 'system-ui, sans-serif', body: 'system-ui, sans-serif', ...story.fonts };
  /** The four colours of a beat's light. `tint` is one colour or two; or give { base, a, b, key } yourself. */
  const mood = (beat, i, isLight) => {
    const t = Array.isArray(beat.tint) ? beat.tint : beat.tint ? [beat.tint, blend(beat.tint, colors[(i + 1) % colors.length], 0.6)] : [colors[i % colors.length], blend(colors[i % colors.length], colors[(i + 1) % colors.length], 0.72)];
    const [a, b] = [t[0], t[1] ?? t[0]];
    const own = isLight ? beat.lightMood : beat.mood;
    /* `air` of a theme: base is the colour with no light on it, tint how much of the beat's colour gets into it, key the main lamp */
    const { base, tint = 1, key } = air[isLight ? 'light' : 'dark'] ?? {};
    const lamp = key ? { key } : {};
    return isLight
      ? { base: blend(base ?? '#eef1f6', a, 0.16 * tint), a: blend(base ?? '#ffffff', a, 0.62 * tint), b: blend(base ?? '#ffffff', b, 0.58 * tint), key: blend('#ffffff', b, 0.1), ...lamp, ...own }
      : { base: blend(base ?? '#060810', a, 0.13 * tint), a: blend(base ?? '#060810', shade(a, -0.24), Math.min(1, tint)), b: blend(base ?? '#060810', shade(b, -0.16), Math.min(1, tint)), key: blend('#ffffff', b, 0.1), ...lamp, ...own };
  };
  const { type, ui } = story.theme;
  const px = (v) => (typeof v === 'number' ? `${v}px` : v);
  const look = Object.fromEntries(Object.entries({
    '--sw-heading-weight': type.weight, '--sw-heading-spacing': type.spacing, '--sw-heading-line': type.line, '--sw-heading-size': type.size, '--sw-heading-style': type.style,
    '--sw-heading-case': { upper: 'uppercase', lower: 'lowercase' }[type.case] ?? type.case, '--sw-text-size': type.text, '--sw-radius': px(ui.radius),
  }).filter(([, v]) => v !== undefined));
  return {
    accent, colors, dark, light, onAccent, fonts, mood,
    css: (isLight) => { const c = isLight ? light : dark; return { '--sw-bg': c.bg, '--sw-fg': c.fg, '--sw-dim': c.dim, '--sw-accent': accent, '--sw-on-accent': onAccent, '--sw-heading': fonts.heading, '--sw-body': fonts.body, ...look }; },
  };
}
