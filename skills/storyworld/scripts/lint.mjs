#!/usr/bin/env node
/**
 * Read a story file and say what is wrong with it, before opening a browser: node lint.mjs <folder or story.js>
 * Catches wrong names, options that do nothing, words that are too long, missing pictures and starter text left behind.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

let file = resolve(process.argv[2] ?? '.');
if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'story.js');
if (!existsSync(file)) { console.error(`No story at ${file}`); process.exit(2); }
const { default: story } = await import(pathToFileURL(file).href);
const text = readFileSync(file, 'utf8');
const list = (s) => s.trim().split(/\s+/);
const OBJECTS = list('paperplane parcel server key lock gear bulb book house tree');
const DRAW = { terminal: 'title lines', code: 'title lines mark', window: 'title rows button dark', chat: 'messages', receipt: 'title rows total foot', ticket: 'title big rows stub color ink', note: 'text color shade', chart: 'title values labels type big mark dark', card: 'title text color ink' };
const SHAPES = list('ball cube slab pill coin disc ring knot gem shard cone card paper drop');
const FORMS = list('scatter grid sphere ring orbit wave stack pile line helix arrow');
const LOOKS = list('plastic candy rubber clay paper velvet stone gold steel chrome holo glow glass');
const WORLDS = list('studio sky meadow deep frost space dunes aurora lake');
const SHOTS = list('front left right low high top close wide hero over');
const LETTERS = list('rise scatter blur flip wave wide none');
const DRIFT = [...list('bubble splinter rock paper leaf petal coin pixel bead'), ...SHAPES];
const PLACE = 'kind at turn size enter exit then spin float delay label href onPress face heavy reach lamp still tilt';
const KIND = {
  picture: 'image draw thick side curl wave glow coat bump scan pixels look', print: 'image draw pixels', word: 'text color font weight thick side look', phone: 'screen color', laptop: 'screen color open',
  shape: 'shape look color', object: 'name look color trim teeth dir seed open on', ice: 'inside color melt', planet: 'color land',
  swarm: 'shape count form colors look itemSize image draw', dots: 'text image form count colors color dot', rope: 'color radius seed path tidy', model: 'src clip',
};
const STORY = 'title description lang theme world letters palette fonts thread drift beats travel hero effects weight pace embedded rail skip sound';
const BEAT = 'id kicker title text html actions side shot world smoke rays sun stars aurora clouds ground drift tint mood lightMood letters stay props build step';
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
  if (kind !== 'object' && p.look && typeof p.look === 'string') one(p.look, LOOKS, where, 'look');
  if (p.enter) one(p.enter, list('rise drop left right far near turn grow'), where, 'way to enter');
  if (p.exit) one(p.exit, list('part rise sink shrink none'), where, 'way to leave');
  if (kind === 'swarm' || kind === 'dots') for (const q of [p, ...(p.then ?? [])]) if (q.form) one(q.form, FORMS, where, 'form');
  if (kind === 'ice' && p.inside) prop(p.inside, `${where} inside`);
  for (const [i, q] of [p, ...(p.then ?? [])].entries()) { three(q.at, `${where}${i ? ` then[${i - 1}]` : ''} at`); three(q.turn, `${where} turn`); }
}

if (!Array.isArray(story?.beats) || !story.beats.length) { no('The story needs beats: [ … ].'); process.exit(1); }
keys(story, list(STORY), 'story');
if (story.world) one(story.world, WORLDS, 'story', 'world');
if (story.letters) one(story.letters, LETTERS, 'story', 'letters');
if (story.travel) one(story.travel, list('into down up across'), 'story', 'way to travel');
for (const c of [story.palette?.accent, ...(story.palette?.colors ?? [])]) if (c && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) no(`palette: "${c}" must be a hex colour like #3b82f6.`);
if (!story.palette?.accent) no('palette.accent is missing. Take it from the project.');
if (!story.title || !story.description) hm('title and description are used for the browser tab and search engines. Give both.');
if (story.beats.length < 4 || story.beats.length > 10) hm(`${story.beats.length} beats. Five to eight tell most stories.`);
let run = 0;
const shots = [];
story.beats.forEach((b, i) => {
  const where = `beat ${i}${b.id ? ` "${b.id}"` : ''}`;
  keys(b, list(BEAT), where);
  if (!b.title) no(`${where}: needs a title.`);
  if ((b.title ?? '').length > 46) hm(`${where}: the title has ${b.title.length} letters. Up to about 40 looks good.`);
  if ((b.text ?? '').length > 170) hm(`${where}: the text has ${b.text.length} letters. Up to about 150 can be read in passing.`);
  if (b.world) one(b.world, WORLDS, where, 'world');
  if (typeof b.shot === 'string') one(b.shot, SHOTS, where, 'shot');
  if (b.letters) one(b.letters, LETTERS, where, 'letters');
  if (b.side) one(b.side, list('left right center'), where, 'side');
  for (const d of [].concat(b.drift ?? [])) one(d.kind ?? d, DRIFT, where, 'drift');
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
