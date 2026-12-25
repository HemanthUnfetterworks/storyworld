/** Colour maths without three.js, so the light part of the page can use it too. */
const hex = (c) => {
  let s = String(c).trim().replace('#', '');
  if (s.length === 3 || s.length === 4) s = [...s].map((q) => q + q).join('');
  if (!/^[0-9a-f]{6}/i.test(s)) throw new Error(`storyworld: "${c}" is not a hex colour like #3b82f6.`);
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
};
const toHex = (a) => '#' + a.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
export const blend = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
/** Darker for negative k, lighter for positive. */
export const shade = (c, k) => blend(c, k < 0 ? '#000000' : '#ffffff', Math.abs(k));
export const luminance = (c) => { const [r, g, b] = hex(c).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/** Fills in what the story leaves out. Give { accent, colors } from the project; the rest follows. */
export function palette(story) {
  const p = story.palette ?? {};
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
    return isLight
      ? { base: blend('#eef1f6', a, 0.16), a: blend('#ffffff', a, 0.62), b: blend('#ffffff', b, 0.58), key: blend('#ffffff', b, 0.1), ...own }
      : { base: blend('#060810', a, 0.13), a: shade(a, -0.24), b: shade(b, -0.16), key: blend('#ffffff', b, 0.1), ...own };
  };
  return {
    accent, colors, dark, light, onAccent, fonts, mood,
    css: (isLight) => { const c = isLight ? light : dark; return { '--sw-bg': c.bg, '--sw-fg': c.fg, '--sw-dim': c.dim, '--sw-accent': accent, '--sw-on-accent': onAccent, '--sw-heading': fonts.heading, '--sw-body': fonts.body }; },
  };
}
