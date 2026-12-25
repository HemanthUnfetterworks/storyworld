#!/usr/bin/env node
/**
 * Read a story file and say what is wrong with it, before opening a browser: node lint.mjs <folder or story.js>
 * Catches wrong names, options that do nothing, words that are too long, missing pictures and starter text left behind.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import * as N from '../assets/engine/names.js';
import { contrast } from '../assets/engine/palette.js';
import { themeOf } from '../assets/engine/resolve.js';

let file = resolve(process.argv[2] ?? '.');
if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'story.js');
if (!existsSync(file)) { console.error(`No story at ${file}`); process.exit(2); }
let story;
try { ({ default: story } = await import(pathToFileURL(file).href)); } catch (err) {
  console.log(`WRONG  story.js cannot be read: ${err.message}${/Cannot use import|Unexpected token 'export'/.test(err.message) ? ` This is Node ${process.version}; it needs 20.19 or newer.` : ''}`);
  const at = String(err.stack).match(/file:\/\/(\S+?\.js:\d+)/)?.[1]; if (at) console.log(`       ${at}`);
  process.exit(1);
}
const text = readFileSync(file, 'utf8');
const list = (s) => s.trim().split(/\s+/);
const { OBJECTS, SHAPES, FORMS } = N;
const DRAW = { terminal: 'title lines', code: 'title lines mark', window: 'title rows button dark', chat: 'messages', receipt: 'title rows total foot', ticket: 'title big rows stub color ink', note: 'text color shade', chart: 'title values labels type big mark dark', card: 'title text color ink' };
/* the names of the engine, and those the theme of this site adds */
const theme = themeOf(story?.theme);
const own = (k) => Object.keys(theme[k] ?? {});
const cam = { ...theme.camera, ...story?.camera, shots: { ...theme.camera?.shots, ...story?.camera?.shots }, moves: { ...theme.camera?.moves, ...story?.camera?.moves }, holds: { ...theme.camera?.holds, ...story?.camera?.holds } };
const LOOKS = [...N.LOOKS, ...own('looks')];
const WORLDS = [...new Set([...Object.keys(N.WORLDS), ...own('worlds'), ...Object.keys(story?.worlds ?? {})])];
const SHOTS = [...new Set([...Object.keys(N.SHOTS), ...Object.keys(cam.shots)])];
const MOVES = [...new Set([...Object.keys(N.MOVES), ...Object.keys(cam.moves)])];
const HOLDS = [...new Set([...Object.keys(N.HOLDS), ...Object.keys(cam.holds)])];
const LETTERS = [...N.LETTERS, ...own('lettering')];
const DRIFT = [...N.DRIFTS, ...SHAPES];
const PLACE = 'kind at turn size enter exit then spin float delay label href onPress face heavy reach lamp still tilt';
const KIND = {
  picture: 'image draw thick side curl wave glow coat bump scan pixels look', print: 'image draw pixels', word: 'text color font weight thick side look', phone: 'screen color', laptop: 'screen color open',
  shape: 'shape look color', object: 'name look color trim teeth dir seed open on', ice: 'inside color melt', planet: 'color land',
  swarm: 'shape count form colors look itemSize image draw', dots: 'text image form count colors color dot', rope: 'color radius seed path tidy', model: 'src clip',
};
const STORY = 'title description lang theme world letters palette fonts thread drift beats travel hero effects weight pace embedded rail skip sound mode camera worlds';
const BEAT = `id kicker title text html actions side shot move hold world tint mood lightMood letters stay props build step ${N.WORLD_KEYS.join(' ')}`;
let [bad, warn] = [0, 0];
const no = (s) => { bad++; console.log(`WRONG  ${s}`); };
const hm = (s) => { warn++; console.log(`LOOK   ${s}`); };
const near = (w, all) => { const d = (a, b) => { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const q = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = q; } } return m[b.length]; }; const best = [...all].sort((a, b) => d(w, a) - d(w, b))[0]; return best && d(w, best) <= Math.max(2, w.length / 2.5) ? ` Did you mean "${best}"?` : ` Use one of: ${all.join(', ')}.`; };
const keys = (o, ok, where) => { for (const k of Object.keys(o)) if (!ok.includes(k)) no(`${where}: "${k}" does nothing.${near(k, ok)}`); };
const one = (v, all, where, what) => { if (typeof v === 'string' && !all.includes(v)) no(`${where}: there is no ${what} "${v}".${near(v, all)}`); };
const three = (v, where) => { if (v !== undefined && !(Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number'))) no(`${where} must be three numbers: [x, y, z].`); };
const pic = (src, where) => { if (/^(https?:|data:)/.test(src)) return /^http/.test(src) && hm(`${where}: ${src} is on another site. Copy it into the project.`); if (src.startsWith('/')) { let d = dirname(file); for (let i = 0; i < 7; i++, d = dirname(d)) if (existsSync(join(d, 'public', src)) || existsSync(join(d, 'static', src)) || existsSync(join(d, src))) return; no(`${where}: cannot find ${src} in public/ or static/.`); } else if (!existsSync(join(dirname(file), src))) no(`${where}: cannot find ${src} next to story.js.`); };

function drawing(o, where) { if (o.image) pic(o.image, where); else if (typeof o.draw === 'string') one(o.draw, Object.keys(DRAW), where, 'drawing'); else if (!o.draw) no(`${where}: needs image: 'path' or draw: 'name'.`); }
function prop(p, where) {
  if (typeof p.build === 'function') return;
  const kind = KIND[p.kind] ? p.kind : OBJECTS.includes(p.kind) ? 'object' : DRAW[p.kind] ? 'picture' : SHAPES.includes(p.kind) ? 'shape' : null;
  if (!kind) return no(`${where}: there is no prop "${p.kind}".${near(String(p.kind), [...Object.keys(KIND), ...OBJECTS, ...Object.keys(DRAW), ...SHAPES])}`);
  const draw = p.draw ?? (DRAW[p.kind] ? p.kind : null);
  const ok = list(`${PLACE} ${KIND[kind]} ${DRAW[draw] ?? ''}`);
  keys(p, ok, `${where} (${p.kind})`);
  if (kind === 'picture' || kind === 'print') drawing({ ...p, draw }, where);
  if (p.screen) { if (typeof p.screen === 'string') pic(p.screen, where); else { drawing(p.screen, `${where} screen`); keys(p.screen, list(`draw image pixels ${DRAW[p.screen.draw] ?? ''}`), `${where} screen`); } }
  if ((kind === 'phone' || kind === 'laptop') && !p.screen) hm(`${where}: the ${kind} has an empty screen. Give it a screenshot or a drawing with real words.`);
  if (kind === 'object') one(p.name ?? p.kind, OBJECTS, where, 'object');
  if (p.shape) one(p.shape, SHAPES, where, 'shape');
  if (p.look && typeof p.look === 'string') one(p.look, LOOKS, where, 'look');
  if (p.enter) one(p.enter, N.ENTERS, where, 'way to enter');
  if (p.exit) one(p.exit, N.EXITS, where, 'way to leave');
  if (kind === 'swarm' || kind === 'dots') for (const q of [p, ...(p.then ?? [])]) if (q.form) one(q.form, FORMS, where, 'form');
  if (kind === 'ice' && p.inside) prop(p.inside, `${where} inside`);
  for (const [i, q] of [p, ...(p.then ?? [])].entries()) { three(q.at, `${where}${i ? ` then[${i - 1}]` : ''} at`); three(q.turn, `${where} turn`); }
}

/* ---- worlds, camera and theme ---- */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (c, where) => { if (c !== undefined && !HEX.test(c)) no(`${where}: "${c}" must be a hex colour like #3b82f6.`); };
const GROUND = ['kind', ...N.GROUND_KEYS];
function place(w, where) {
  if (w.ground) { const g = typeof w.ground === 'string' ? { kind: w.ground } : w.ground; one(g.kind, N.GROUNDS, `${where} ground`, 'ground'); keys(g, GROUND, `${where} ground`); for (const c of ['color', 'color2', 'line']) isHex(g[c], `${where} ground`); }
  for (const s of [].concat(w.scenery ?? [])) { const q = typeof s === 'string' ? { kind: s } : s; one(q.kind, [...N.SCENERY, ...SHAPES], `${where} scenery`, 'scenery'); one(q.layout, N.LAYOUTS, `${where} scenery`, 'layout'); one(q.look, LOOKS, `${where} scenery`, 'look'); keys(q, N.SCENERY_KEYS, `${where} scenery`); [q.color, ...(q.colors ?? [])].forEach((c) => isHex(c, `${where} scenery`)); if (q.count > 160) hm(`${where}: ${q.count} pieces of scenery. Up to about 80 stays fast on phones.`); }
  for (const d of [].concat(w.drift ?? [])) { one(d.kind ?? d, DRIFT, where, 'drift'); one(d.look, LOOKS, `${where} drift`, 'look'); }
  for (const k of N.AIR) if (w[k] !== undefined && typeof w[k] !== 'number') no(`${where}: ${k} is a number, 0 to about 1.5.`);
}
function worldsOf(all, where) {
  for (const [n, w] of Object.entries(all ?? {})) { if (typeof w === 'string') { one(w, WORLDS, `${where} world "${n}"`, 'world'); continue; } keys(w, ['from', 'build', 'step', ...N.WORLD_KEYS], `${where} world "${n}"`); one(w.from, WORLDS, `${where} world "${n}"`, 'world'); place(w, `${where} world "${n}"`); }
}
const shotOk = (v, where) => { if (typeof v === 'string') one(v, SHOTS, where, 'shot'); else if (v !== undefined && !(Array.isArray(v) && v.length >= 3 && v.length <= 5 && v.every(Number.isFinite))) no(`${where}: a shot is [right, up, back, lens, roll], all numbers. The last two can be left out.`); };
const MOVE = ['right', 'up', 'back', 'lens', 'roll', 'turn', 'snap'];
const HOLD = ['right', 'up', 'back', 'turn', 'roll', 'rate', 'shake'];
const motion = (v, names, ok, where, what) => { if (typeof v === 'string') one(v, names, where, what); else if (v && typeof v === 'object') { keys(v, ok, `${where} ${what}`); for (const [k, q] of Object.entries(v)) if (!Number.isFinite(q)) no(`${where} ${what}: ${k} must be a number.`); } };
function camera(c, where) {
  if (!c) return;
  keys(c, N.THEME.camera, where);
  one(c.travel, N.TRAVELS, where, 'way to travel');
  (c.cycle ?? []).forEach((s) => shotOk(s, `${where} cycle`));
  Object.entries(c.shots ?? {}).forEach(([n, s]) => shotOk(s, `${where} shot "${n}"`));
  for (const [n, m] of Object.entries(c.moves ?? {})) motion(m, MOVES, MOVE, `${where} "${n}"`, 'move');
  for (const [n, m] of Object.entries(c.holds ?? {})) motion(m, HOLDS, HOLD, `${where} "${n}"`, 'hold');
  motion(c.move, MOVES, MOVE, where, 'move');
  motion(c.hold, HOLDS, HOLD, where, 'hold');
}
async function themed() {
  if (typeof story.theme === 'string' && !['dark', 'light', 'auto'].includes(story.theme)) return no(`story: theme "${story.theme}" is a name. Import the theme: import theme from './theme.js', then  theme,`);
  if (typeof story.theme !== 'object' || !story.theme) return hm('no theme of its own. Every site should have one: node theme.mjs <folder> --from <name>');
  for (const [k, v] of Object.entries(theme)) { if (!(k in N.THEME)) no(`theme: "${k}" does nothing.${near(k, Object.keys(N.THEME))}`); else if (Array.isArray(N.THEME[k]) && v && typeof v === 'object') keys(v, N.THEME[k], `theme ${k}`); }
  if (!theme.name) no('theme: name is empty. What would you call this look?');
  if (!theme.why) no('theme: why is empty. One sentence: why does this project look like this, and not like its neighbour?');
  one(theme.mode, list('dark light auto'), 'theme', 'mode');
  one(theme.letters, LETTERS, 'theme', 'letters');
  one(theme.light?.lamps, N.LAMPS, 'theme light', 'lamps');
  one(theme.finish?.kind, N.FINISHES, 'theme finish', 'finish');
  if (theme.finish?.keep && theme.finish.keep !== 'accent') isHex(theme.finish.keep, 'theme finish keep');
  one(theme.ui?.button, N.BUTTONS, 'theme ui', 'button');
  if (theme.ui?.rail !== undefined && ![false, true, 'dots', 'bars', 'squares'].includes(theme.ui.rail)) no("theme ui: rail is 'dots', 'bars', 'squares' or false.");
  for (const side of ['dark', 'light']) {
    const c = theme.palette?.[side];
    if (c) { keys(c, list('bg fg dim'), `theme palette ${side}`); Object.values(c).forEach((q) => isHex(q, `theme palette ${side}`)); for (const k of ['fg', 'dim']) if (c.bg && c[k] && HEX.test(c.bg) && HEX.test(c[k]) && contrast(c.bg, c[k]) < 4.5) no(`theme palette ${side}: ${k} on bg has a contrast of ${contrast(c.bg, c[k]).toFixed(1)}. Text needs 4.5.`); }
    const a = theme.air?.[side];
    if (a) { keys(a, list('base tint key'), `theme air ${side}`); isHex(a.base, `theme air ${side}`); isHex(a.key, `theme air ${side}`); }
  }
  for (const [n, l] of Object.entries(theme.looks ?? {})) one(l.from, LOOKS, `theme look "${n}"`, 'look');
  for (const [a, b] of Object.entries(theme.swap ?? {})) { one(a, LOOKS, 'theme swap', 'look'); one(b, LOOKS, 'theme swap', 'look'); }
  for (const [n, f] of Object.entries(theme.lettering ?? {})) if (typeof f !== 'function') no(`theme lettering "${n}" is a function: (e, dir, random, k) => ({ x, y, r, a, blur }).`);
  if (theme.drift) for (const d of [].concat(theme.drift)) one(d.kind ?? d, DRIFT, 'theme', 'drift');
  one(theme.world, WORLDS, 'theme', 'world');
  camera(theme.camera, 'theme camera');
  worldsOf(theme.worlds, 'theme');
  /* a preset nobody touched is somebody else's look */
  const { themes } = await import('./theme.mjs');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const t of await themes()) if (same(t.palette, { ...theme.palette, ...story.palette })) { hm(`theme: the colours are still those of "${t.name}". Take accent, colors, ground and ink from the project.${same(t.worlds, theme.worlds) && same(t.camera, theme.camera) ? ' Its worlds and camera are untouched too: add one place and one move that only this story needs.' : ''}`); break; }
}
/** brief.md, when it is there: is it filled in, and do the numbers on the page come from it? */
function brief() {
  const at = [join(dirname(file), 'brief.md')].find((f) => existsSync(f));
  if (!at) return;
  const b = readFileSync(at, 'utf8');
  const empty = [...b.matchAll(/^- ([^:\n]+):[ \t]*$/gm)].map((m) => m[1]);
  if (empty.length) no(`brief.md: not filled in: ${empty.join('; ')}.`);
  for (const h of ['Facts', 'Beats']) if (!/^[-|] *\S/m.test(b.split(`## ${h}`)[1]?.split('\n## ')[0] ?? '')) no(`brief.md: "${h}" is empty.`);
  const said = b.replace(/[,\s]/g, '');
  story.beats.forEach((q, i) => { for (const n of `${q.kicker ?? ''} ${q.title ?? ''} ${q.text ?? ''}`.match(/\d[\d.,]*\d%?|\d%/g) ?? []) if (!said.includes(n.replace(/[,\s]/g, '').replace(/\.$/, ''))) hm(`beat ${i}: the number ${n} is not in brief.md. Write there which file it comes from, or take it out.`); });
}

if (!Array.isArray(story?.beats) || !story.beats.length) { no('The story needs beats: [ … ].'); process.exit(1); }
keys(story, list(STORY), 'story');
if (story.mode) one(story.mode, list('dark light auto'), 'story', 'mode');
camera(story.camera, 'story camera');
worldsOf(story.worlds, 'story');
await themed();
brief();
if (story.world) one(story.world, WORLDS, 'story', 'world');
if (story.letters) one(story.letters, LETTERS, 'story', 'letters');
if (story.travel) one(story.travel, N.TRAVELS, 'story', 'way to travel');
for (const c of [story.palette?.accent, ...(story.palette?.colors ?? []), theme.palette?.accent, ...(theme.palette?.colors ?? [])]) if (c && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) no(`palette: "${c}" must be a hex colour like #3b82f6.`);
if (!story.palette?.accent && !theme.palette?.accent) no('palette.accent is missing. Take it from the project.');
if (!story.title || !story.description) hm('title and description are used for the browser tab and search engines. Give both.');
if (story.beats.length < 4 || story.beats.length > 10) hm(`${story.beats.length} beats. Five to eight tell most stories.`);
const SLOGAN = /\b(seamless(ly)?|powerful|effortless(ly)?|unleash|reimagined?|next-level|revolutionary|cutting-edge|game-chang\w+|supercharge\w*|empower\w*|elevate|unlock the|all-in-one|world-class)\b/i;
let run = 0;
const shots = [];
story.beats.forEach((b, i) => {
  const where = `beat ${i}${b.id ? ` "${b.id}"` : ''}`;
  keys(b, list(BEAT), where);
  if (!b.title) no(`${where}: needs a title.`);
  if ((b.title ?? '').length > 46) hm(`${where}: the title has ${b.title.length} letters. Up to about 40 looks good.`);
  if ((b.text ?? '').length > 170) hm(`${where}: the text has ${b.text.length} letters. Up to about 150 can be read in passing.`);
  if (b.world) one(b.world, WORLDS, where, 'world');
  shotOk(b.shot, where);
  motion(b.move, MOVES, MOVE, where, 'move');
  motion(b.hold, HOLDS, HOLD, where, 'hold');
  place(b, where);
  if (SLOGAN.test(`${b.title} ${b.text}`)) hm(`${where}: "${`${b.title} ${b.text}`.match(SLOGAN)[0]}" fits every product. Say what happens instead.`);
  if (b.letters) one(b.letters, LETTERS, where, 'letters');
  if (b.side) one(b.side, list('left right center'), where, 'side');
  (b.props ?? []).forEach((p, k) => prop(p, `${where} prop ${k}`));
  if ((b.props ?? []).length > 5) hm(`${where}: ${b.props.length} props. One or two that mean something are stronger. For many of one thing use a swarm.`);
  if (b.stay) { run++; if (!i) no(`${where}: the first beat cannot stay.`); if (b.props?.length) hm(`${where}: stays where the beat before was, so its own props share that place. To move the earlier props, use "then" on them.`); if (b.world) hm(`${where}: a beat that stays keeps the ground of the beat before.`); } else run = 0;
  const held = story.beats.slice(0, i).some((q, j) => (q.props ?? []).some((p) => j + (p.then?.length ?? 0) >= i));
  if (!b.props?.length && !b.build && !held && !story.hero) no(`${where}: nothing to look at. Add a prop, or let one from the beat before continue with "then".`);
  const own = story.beats.slice(i + 1).findIndex((q) => !q.stay);
  const room = own < 0 ? story.beats.length - 1 - i : own;
  for (const p of b.props ?? []) if ((p.then?.length ?? 0) > room) no(`${where}: a prop has ${p.then.length} later poses, but only ${room} beats after this one stay. Add stay: true to them.`);
  for (const a of b.actions ?? []) { if (!a.label) no(`${where}: a button needs a label.`); if (a.href === '#' || (a.href === undefined && a.go === undefined)) hm(`${where}: the button "${a.label}" goes nowhere.`); }
  shots.push(JSON.stringify(b.shot ?? null));
});
if (story.beats.length > 3 && new Set(shots.filter((s) => s !== 'null')).size === 1 && !shots.includes('null')) hm('every beat has the same shot. Leave shot out and they vary by themselves.');
if (story.hero) prop(Object.fromEntries(Object.entries(story.hero).filter(([k]) => k !== 'stops')), 'hero');
if (!story.beats.at(-1).actions?.length) hm('the last beat has no button. Give the visitor somewhere to go.');
if (/letters that find their way|A letter with no address|Starter:/.test(text)) no('the starter story is still in here. Write the project\'s own.');

console.log(`${bad} wrong, ${warn} to look at. ${story.beats.length} beats.`);
process.exit(bad ? 1 : 0);
