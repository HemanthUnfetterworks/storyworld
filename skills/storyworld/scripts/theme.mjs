#!/usr/bin/env node
/**
 * Themes: how a site looks, how its camera moves and what its world is made of.
 *   node theme.mjs                                   list the ten starting themes
 *   node theme.mjs --for "a calm app for sleep"      which ones fit these words
 *   node theme.mjs <folder> --from noir              write <folder>/theme.js, ready to be made your own
 *   … --camera press --world garden --letters tide --light arcade --colours summit      take one part from another theme
 *   … --accent "#ff5500" --palette "#111111,#ff5500,#ffd0a0" --font "Inter, sans-serif" --body "Inter, sans-serif" --mode light
 *   … --textures smooth|soft|rich|shiny|drawn|flat          what surfaces are like
 *   … --cursor ring --particles pull --letters-hover lift --things push --reveal light      what the pointer does; --pointer calm turns all of it off
 *   … --mask ink                                             how a new place opens: circle diamond blinds bars cells ink letters
 *   … --name "Night post" --why "Couriers work at night"      or write both in the file yourself
 */
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MASKS, POINTER, TEXTURES } from '../assets/engine/names.js';
import { over } from '../assets/engine/resolve.js';

const home = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'themes');
/** What belongs together when themes are mixed. */
export const PARTS = {
  colours: ['mode', 'palette', 'air'],
  letters: ['fonts', 'type', 'ui', 'letters', 'lettering'],
  light: ['light', 'finish', 'effects', 'looks', 'swap'],
  camera: ['camera'],
  world: ['worlds', 'world', 'drift', 'thread', 'path'],
};
export const themes = async () => Promise.all(readdirSync(home).filter((f) => f.endsWith('.js')).sort().map(async (f) => (await import(pathToFileURL(join(home, f)).href)).default));

const stem = (w) => w.replace(/(ings?|ers?|ies|es|s|y|e)$/, '');
/** Themes ordered by how many words they share with a text. The words only suggest; the story decides. */
export function rank(all, text) {
  const said = new Set((String(text).toLowerCase().match(/[a-z0-9-]{3,}/g) ?? []).map(stem));
  return all.map((t) => { const hits = t.fits.split(' ').filter((w) => said.has(stem(w))); return { name: t.name, theme: t, hits }; }).sort((a, b) => b.hits.length - a.hits.length);
}

const bare = (k) => (/^[a-z_$][\w$]*$/i.test(k) ? k : `'${k}'`);
/** An object as tidy source code: short things on one line. */
export function write(v, pad = '  ') {
  if (typeof v === 'function') return v.toString();
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  if (v === null || typeof v !== 'object') return String(v);
  const list = Array.isArray(v);
  const parts = list ? v.map((q) => write(q, `${pad}  `)) : Object.entries(v).filter(([, q]) => q !== undefined).map(([k, q]) => `${bare(k)}: ${write(q, `${pad}  `)}`);
  const line = list ? `[${parts.join(', ')}]` : parts.length ? `{ ${parts.join(', ')} }` : '{}';
  if (line.length < 170 && !line.includes('\n')) return line;
  return `${list ? '[' : '{'}\n${parts.map((p) => `${pad}  ${p},`).join('\n')}\n${pad}${list ? ']' : '}'}`;
}

/** One theme out of parts of several. */
export function mix(all, from, parts = {}) {
  const get = (n) => { const t = all.find((q) => q.name === n); if (!t) throw new Error(`There is no theme "${n}". Use one of: ${all.map((q) => q.name).join(', ')}.`); return t; };
  const base = get(from);
  const out = { ...base };
  const taken = [from];
  for (const [part, name] of Object.entries(parts)) {
    const t = get(name);
    for (const k of PARTS[part]) { if (t[k] === undefined) delete out[k]; else out[k] = t[k]; }
    if (part === 'world' && t.looks) out.looks = { ...t.looks, ...out.looks }; // its scenery may be made of its own materials
    taken.push(`${part} of ${name}`);
  }
  return { ...out, from: taken.join(', ') };
}

const NOTES = {
  mode: "'dark', 'light', or 'auto' to follow the page and the system",
  palette: 'accent: buttons and the thread. colors: each beat takes the next one as its light. dark / light: ground and ink',
  air: 'the air before any light falls on it, and how strongly the colour of a beat gets into it (tint)',
  fonts: 'load web fonts in the page yourself. The first one a visitor has is used',
  type: "how titles look. case: 'upper' or 'lower'",
  letters: "how titles arrive. Your own: lettering: { hop: (e, dir) => ({ y: (1 - e) * dir, a: e }) }, then letters: 'hop'",
  light: 'the lamps, and what they do to things',
  finish: "how the picture is developed: 'film', 'print', 'poster', 'ink', 'dither' or 'scan'",
  camera: 'travel: the way through the world. cycle: the shots, in turn. move: between beats. hold: while people read. Add your own shots, moves and holds here',
  pointer: `what the pointer does, on computers. ${Object.entries(POINTER).map(([k, v]) => `${k}: ${v.join(' ')}`).join('. ')}`,
  mask: `how every new place opens: ${MASKS.join(' ')}. A beat can have its own`,
  worlds: 'the places. before, crowd, turn and after are the four parts of every story. Add places of your own beside them',
};
/** The file a site gets. */
export function source(theme, { name = '', why = '' } = {}) {
  const { name: _n, about, fits: _f, from, why: _w, ...rest } = theme;
  const lines = Object.entries(rest).map(([k, v]) => `${NOTES[k] ? `\n  /* ${NOTES[k]} */\n` : ''}  ${k}: ${write(v)},`);
  return `/**
 * The theme of this site and of no other. It started from: ${from}. ${about ?? ''}
 * Everything it can hold: references/themes.md of the storyworld skill. The story (story.js) can still change any of it for one beat.
 */
export default {
  name: ${write(name)}, // what you would call this look
  why: ${write(why)}, // one sentence: why this project looks like this, and not like its neighbour
  from: ${write(from)},
${lines.join('\n')}
};
`;
}

/** Reads the flags that choose and change a theme. Used by new.mjs too. */
export async function fromFlags(opt, fallback) {
  const all = await themes();
  const parts = Object.fromEntries(Object.keys(PARTS).map((p) => [p, opt(p) ?? (p === 'colours' ? opt('colors') : undefined)]).filter(([, v]) => v));
  const theme = mix(all, opt('from') ?? opt('theme') ?? fallback, parts);
  const hex = (c) => { if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) throw new Error(`"${c}" is not a hex colour like #3b82f6. Put quotes around it.`); return c; };
  if (opt('accent') || opt('palette')) theme.palette = { ...theme.palette, ...(opt('accent') && { accent: hex(opt('accent')) }), ...(opt('palette') && { colors: opt('palette').split(',').map((c) => hex(c.trim())) }) };
  if (opt('font') || opt('body')) theme.fonts = { ...theme.fonts, ...(opt('font') && { heading: opt('font') }), ...(opt('body') && { body: opt('body') }) };
  if (opt('mode')) { if (!['dark', 'light', 'auto'].includes(opt('mode'))) throw new Error('--mode is dark, light or auto.'); theme.mode = opt('mode'); }
  const choose = (flag, all, what) => { const v = opt(flag); if (v !== undefined && !all.includes(v)) throw new Error(`--${flag}: there is no ${what} "${v}". Use one of: ${all.join(', ')}.`); return v; };
  const texture = choose('textures', Object.keys(TEXTURES), 'kind of texture');
  if (texture) { const t = TEXTURES[texture]; if (theme.finish?.kind === 'dither' || t.finish) delete theme.finish; Object.assign(theme, over(theme, t)); }
  const calm = choose('pointer', ['calm'], 'way') && { cursor: 'normal', particles: 'none', words: 'none', things: 'none', reveal: 'none' };
  const tip = Object.fromEntries(Object.entries({ cursor: 'cursor', particles: 'particles', 'letters-hover': 'words', things: 'things', reveal: 'reveal' }).map(([f, k]) => [k, choose(f, POINTER[k], k)]).filter(([, v]) => v));
  if (calm || Object.keys(tip).length) { theme.pointer = { ...theme.pointer, ...calm, ...tip }; if (calm) theme.effects = { ...theme.effects, gravity: false, fluid: 0, words: false }; }
  const mask = choose('mask', MASKS, 'mask');
  if (mask) theme.mask = mask;
  return source(theme, { name: opt('name'), why: opt('why') });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
  const folder = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
  try {
    if (folder) {
      if (!opt('from')) throw new Error('Say where to start: --from <theme>. Run without anything to see them.');
      const dir = resolve(folder);
      if (existsSync(dir) && !statSync(dir).isDirectory()) throw new Error(`${dir} is not a folder.`);
      const file = join(dir, 'theme.js');
      if (existsSync(file) && !args.includes('--force')) throw new Error(`${file} is already there. Edit it, or add --force to replace it.`);
      const text = await fromFlags(opt);
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, text);
      console.log(`Wrote ${file}\nIn story.js: import theme from './theme.js' and put  theme,  in the story.${opt('name') && opt('why') ? '' : '\nNow fill in name and why, and make it yours: the colours and fonts of the project, one world and one camera move of its own.'}`);
    } else {
      const words = opt('for');
      const all = await themes();
      const list = words ? rank(all, words) : all.map((theme) => ({ name: theme.name, theme, hits: [] }));
      if (words && !list[0].hits.length) console.log('No theme shares a word with that. Choose by feeling, or mix parts of several:\n');
      for (const { name, theme, hits } of list) console.log(`${name.padEnd(10)} ${theme.mode.padEnd(6)} ${theme.about}${hits.length ? `\n${' '.repeat(18)}fits: ${hits.join(', ')}` : ''}`);
      console.log('\nThese are places to start from. Every site gets a theme of its own: node theme.mjs <folder> --from <name>');
    }
  } catch (err) { console.error(err.message); process.exit(1); }
}
