#!/usr/bin/env node
/**
 * A video from the same story: every picture drawn exactly, with music, and with a voice if the person wants one.
 *   node film.mjs <folder>                 STILLS: one picture of every beat, with its time. Fast. Always look at these first
 *   node film.mjs <folder> --draft         a small, quick video to feel the pace
 *   node film.mjs <folder> --render        the finished video
 *   … --size 9:16|4:5|16:9                 phones (Shorts, Reels, TikTok), feeds, wide screens. Also in story.js: film: { size }
 *   … --seconds 30                         how long, when no voice decides it
 *   … --beats 2,3                          stills of these beats only
 *   … --draft-voice                        a robot voice of this computer reads the script. Only to test the timing
 *   … --script                             only write the script for the voice, with times
 *   … --url http://localhost:3000/story    a page of a running dev server (Next, Vite…) instead of the folder's own index.html
 * Everything is written to <folder>/film. Needs Chrome, puppeteer-core and ffmpeg.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { compose, cutVoice, ff, length, loudness, mixdown, moodBpm, moods, needFfmpeg, speech, tempo } from './sound.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
const VALUE = ['--size', '--seconds', '--beats', '--url'];
const folder = args.find((a, i) => !a.startsWith('--') && !VALUE.includes(args[i - 1]));
const me = `node "${join(here, 'film.mjs')}" "${folder}"`;
const stop = (text, code = 1) => { console.error(text); process.exit(code); };
if (!folder) stop('Say where: node film.mjs <folder> [--draft | --render]', 2);
const dir = resolve(folder);
const out = join(dir, 'film');
const run = (file, ...x) => new Promise((ok) => spawn(process.execPath, [join(here, file), ...x], { stdio: 'inherit' }).on('exit', (code) => ok(code ?? 1)));
const [final, draft] = [flag('render'), flag('draft')];
needFfmpeg();

if (await run('lint.mjs', dir)) stop('Fix what is WRONG first. A film of a story that does not work yet only costs time.');
const { default: story } = await import(pathToFileURL(join(dir, 'story.js')).href);
const film = story.film ?? {};
const beats = story.beats;

/* ---- the two questions a person has to answer ---- */
const { voice } = film;
const spoken = beats.map((b, k) => ({ k, say: b.say?.trim() })).filter((q) => q.say);
const wants = voice && typeof voice === 'object';
if (final && voice === undefined) stop(`
STOP. Nobody has decided about the voice yet. Ask the person, in their language, and wait for the answer:

  "Do you want a voiceover in this video?
   1. No: music, and the words on the screen.
   2. Yes, a generated voice. In which language, and what kind of voice?
   3. Yes, your own voice: I give you the script with the times, you send me one recording.
   Music plays with it in every case, and gets quieter while somebody speaks. Do you have a track you want?"

Then write the answer in story.js, inside export default { … }:
   film: { voice: 'no' }                                         for 1
   film: { voice: { answer: 'their words', files: './voice/' } }     for 2 and 3, and a line  say: '…'  on the beats that speak
   film: { voice: 'not asked' }                                  only if nobody is there to answer. The video has no voice then: offer one in your report
Do not choose for them.`);
if (voice !== undefined && !wants && !['no', 'not asked'].includes(voice)) stop("film.voice is 'no', 'not asked', or { answer: 'their words', files: './voice/' }.");
if (wants && !spoken.length) stop('There is a voice, but no beat has a line: say: \'…\'. Write what the picture cannot show, one or two short sentences a beat. Do not read the title aloud. See references/film.md');

const SIZE = { '9:16': [432, 768, 2.5], '4:5': [432, 540, 2.5], '16:9': [1280, 720, 1.5] };
const size = opt('size') ?? film.size ?? '9:16';
if (!SIZE[size]) stop(`There is no size "${size}". Use one of: ${Object.keys(SIZE).join(', ')}. For a square place use 4:5.`);
const [W, H, sharp] = SIZE[size];
const tall = W / H < 0.85;
const name = `film-${size.replace(':', 'x')}`;
mkdirSync(out, { recursive: true });

/* ---- voice ---- */
const lines = [];
const reads = (s) => s.split(/\s+/).length / 2.5; // seconds, before there is a recording
let robot = false;
if (flag('draft-voice') && spoken.length) {
  const tool = process.platform === 'darwin' ? 'say' : ['espeak-ng', 'espeak'].find((c) => spawnSync(c, ['--version']).status === 0);
  if (!tool) stop('This computer has no robot voice to test with (say, espeak-ng). Stills and drafts work without one.');
  mkdirSync(join(out, 'draft-voice'), { recursive: true });
  for (const { k, say } of spoken) { const f = join(out, 'draft-voice', `${k}.wav`); const r = tool === 'say' ? spawnSync('say', ['-o', f, '--data-format=LEI16@22050', say]) : spawnSync(tool, ['-w', f, say]); if (r.status !== 0) stop(`${tool} could not speak line ${k}.`); lines[k] = f; }
  robot = true;
  console.log('Draft voice: the robot of this computer. For timing only. Its licence may not allow publishing it.');
} else if (wants) {
  const at = resolve(dir, voice.files ?? './voice/');
  const SOUND = /\.(wav|mp3|m4a|aac|ogg|opus|flac|aiff?)$/i;
  if (existsSync(at) && SOUND.test(at)) { const cut = await cutVoice(at, spoken.length, (mkdirSync(join(out, 'voice'), { recursive: true }), join(out, 'voice'))).catch((e) => stop(e.message)); spoken.forEach(({ k }, i) => { lines[k] = cut[i]; }); console.log(`Cut ${relative(dir, at)} into ${cut.length} lines at its longest pauses: ${relative(dir, join(out, 'voice'))}. Listen whether each one is whole.`); }
  else for (const f of existsSync(at) ? readdirSync(at) : []) { const m = f.match(/^(\d+)\D/); if (m && SOUND.test(f)) lines[+m[1]] = join(at, f); }
}
const missing = spoken.filter(({ k }) => !lines[k]);
const cutOf = {};
await Promise.all(lines.map(async (f, k) => { if (f) cutOf[k] = await speech(f); }));

/* ---- how long each beat is ---- */
const words = (b) => `${b.title ?? ''} ${wants || robot ? '' : b.text ?? ''}`.trim().split(/\s+/).length;
const [LEAD, TAIL] = [0.35, 0.4];
const { resolve: whole } = await import('../assets/engine/resolve.js');
const maskAt = whole(story).beats.map((b) => b.mask);
/* a mask needs time to be seen: shutting, and flying through letters */
const move = beats.map((b, k) => (k ? Math.max(b.job === 'turn' ? 1.3 : 1, !maskAt[k] ? 0 : /letters|image/.test(maskAt[k].shape) ? 2 : 1.4) : 0));
const least = beats.map((b, k) => {
  const heard = lines[k] ? cutOf[k][1] - cutOf[k][0] : wants && b.say ? reads(b.say) : 0;
  return Math.max(1.9, heard ? heard + LEAD + TAIL + (k ? 0.25 : 0) : 0);
});
const calm = beats.map((b, k) => 0.9 + words(b) * 0.3 + (b.job === 'turn' ? 0.6 : 0) + (k === beats.length - 1 ? 1.2 : 0));
let long = beats.map((b, k) => Math.max(least[k], b.time ?? calm[k]));
const target = Number(opt('seconds') ?? film.seconds) || 0;
const sum = (a) => a.reduce((x, y) => x + y, 0);
if (target) {
  const free = beats.map((b, k) => (b.time ? 0 : long[k] - least[k]));
  const extra = target - sum(long);
  if (extra > 0) { const open = beats.map((b, k) => (b.time ? 0 : long[k])); const all = sum(open) || 1; long = long.map((v, k) => v + (extra * open[k]) / all); }
  else if (sum(free) > 0) long = long.map((v, k) => v + Math.max(-1, extra / sum(free)) * free[k]);
  if (sum(long) > target + 0.6) console.log(`LOOK   it needs ${sum(long).toFixed(1)} s, not ${target}. ${spoken.length && (wants || robot) ? 'The voice needs that long' : 'People need that long to read it'}: shorten the lines, or take out a beat.`);
}

/* ---- music, and cuts on its beat ---- */
let music = null;
let beatAt = null;
const M = typeof film.music === 'string' ? (moods.includes(film.music) || film.music === 'none' ? { make: film.music } : { file: film.music }) : film.music;
if (M?.make && M.make !== 'none' && !moods.includes(M.make)) stop(`music: there is no mood "${M.make}". Use one of: ${moods.join(', ')}.`);
if (M?.file) {
  const at = resolve(dir, M.file);
  if (!existsSync(at)) stop(`music: cannot find ${M.file}.`);
  if (!M.credit) stop(`music: say where ${M.file} is from: credit: 'Title by Name, licence, link'. For your own or generated music: credit: 'made for this film with …'. Music without a licence gets videos taken down.`);
  const t = film.bpm ? { bpm: film.bpm, first: 0, sure: 1 } : await tempo(at);
  music = { file: at, start: M.start ?? 0, volume: M.volume };
  if (t.sure > 0.3) { const step = 60 / t.bpm; beatAt = { step, first: (((t.first - music.start) % step) + step) % step }; }
  console.log(t.sure > 0.3 ? `Music: about ${t.bpm.toFixed(0)} beats a minute. The cuts sit on them.` : 'Music: no clear beat, so the cuts follow the words. If you know it: film: { bpm: 96 }.');
} else if (M?.make && M.make !== 'none') beatAt = { step: 60 / moodBpm(M.make), first: 0 };
const from = [0];
for (let k = 0; k < beats.length; k++) { let e = from[k] + long[k]; if (beatAt && k < beats.length - 1) e = beatAt.first + Math.ceil((e - beatAt.first) / beatAt.step - 0.08) * beatAt.step; from.push(e); }
const seconds = from.at(-1);
const clock = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const parts = beats.map((b, k) => ({ k, job: b.job, from: from[k], to: from[k + 1] }));
if (M?.make && M.make !== 'none') { const f = join(out, 'music.wav'); compose(M.make, parts, seconds, f); music = { file: f, volume: M.volume }; }

/* ---- what is said when: captions, script, cue sheet ---- */
const voiced = !!((wants || robot) && spoken.length);
const captions = [];
if (voiced && film.captions !== false) for (const { k, say } of spoken) {
  const a = from[k] + LEAD + (k ? 0.25 : 0);
  const b = a + (lines[k] ? cutOf[k][1] - cutOf[k][0] : reads(say));
  const max = tall ? 34 : 46;
  /* sentences first; a long one in pieces of about the same length, so that no word is left alone */
  const bits = [];
  for (const line of say.match(/[^.!?…]+[.!?…]+["'”’»]*|[^.!?…]+$/g) ?? [say]) {
    const t = line.trim();
    const n = Math.ceil(t.length / max);
    const room = t.length / n;
    let [piece, left] = ['', n];
    for (const w of t.split(/\s+/)) { if (piece && left > 1 && (`${piece} ${w}`.length > room + 5 || (/[,:;–—]$/.test(piece) && piece.length > room * 0.55))) { bits.push(piece); piece = w; left--; } else piece = piece ? `${piece} ${w}` : w; }
    if (piece) bits.push(piece);
  }
  const weight = bits.map((t) => t.length + (/[.!?…:;]$/.test(t) ? 7 : /,$/.test(t) ? 3 : 0));
  let t = a;
  bits.forEach((text, i) => { const e = t + ((b - a) * weight[i]) / sum(weight); captions.push({ a: t, b: i === bits.length - 1 ? Math.min(e + 0.25, from[k + 1]) : e, text }); t = e; });
}
const stamp = (t) => { const ms = Math.round(t * 1000); const p = (v, n = 2) => String(v).padStart(n, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
if (captions.length) writeFileSync(join(out, `${name}.srt`), captions.map((c, i) => `${i + 1}\n${stamp(c.a)} --> ${stamp(c.b)}\n${c.text}\n`).join('\n'));
if (spoken.length) writeFileSync(join(out, 'script.txt'), `Script for the voice, ${seconds.toFixed(0)} seconds in all. Speak as to one person who sits beside you. Leave a second of silence after every line.\nOne recording of everything, or one file for each line, named by its number: ${spoken.slice(0, 2).map((q) => `${q.k}.wav`).join(', ')}…\n\n${spoken.map(({ k, say }) => `${k}  ${clock(from[k] + LEAD)}  up to ${(from[k + 1] - from[k] - LEAD - TAIL).toFixed(1)} s   (${beats[k].means ?? ''})\n   ${say}\n`).join('\n')}`);
const SOUNDS = { hook: 'one clear sound, then room. Quiet.', want: 'steady, small', trouble: 'thinner, lower, unresolved', worse: 'almost nothing: one held note', turn: 'EVERYTHING OPENS HERE: full chord, pulse begins', proof: 'full and steady', after: 'warm, wider, less pulse', ask: 'one last chord that rings out' };
const cue = `Music for "${story.title}": ${seconds.toFixed(1)} seconds, no singing. Feeling: ${story.intent?.feel ?? ''}.\n${beatAt ? `${(60 / beatAt.step).toFixed(0)} beats a minute.\n` : ''}${parts.map((p) => `${clock(p.from)} to ${clock(p.to)}  ${String(p.job ?? '').padEnd(8)} ${SOUNDS[p.job] ?? ''}`).join('\n')}\n`;
writeFileSync(join(out, 'music-cues.txt'), cue);

console.log(`\n${name}: ${seconds.toFixed(1)} seconds, ${beats.length} beats${voiced ? `, voice on ${spoken.length}` : ''}`);
parts.forEach((p) => console.log(`  ${clock(p.from)}  ${(p.job ?? '').padEnd(8)}${beats[p.k].title}${voiced && beats[p.k].say ? `\n                  voice: ${beats[p.k].say}` : ''}`));
if (parts[1] && parts[1].to - parts[1].from > 0 && parts[0].to > 4.2 && tall) console.log('LOOK   the first beat is longer than 4 seconds. On a phone people decide in two. Shorten its words.');
const t1 = parts.find((p) => p.job === 'turn');
if (t1 && t1.from > seconds * 0.62) console.log(`LOOK   the turn comes at ${clock(t1.from)}, late. Around the middle, there is time left to feel what changed.`);
if (flag('script')) { console.log(`\nWritten: ${join(out, 'script.txt')} and music-cues.txt`); process.exit(0); }

if (final && wants && missing.length && !robot) stop(`\nNo recording yet for beat ${missing.map((q) => q.k).join(', ')}.
The script, with times: ${join(out, 'script.txt')}
  Generated voice: use the speech tool you have, one file for each line, saved as ${join(relative(process.cwd(), resolve(dir, voice.files ?? './voice/')) || '.', `${missing[0].k}.wav`)} (or .mp3, .m4a). No tool? Say so, and give the person the script.
  Their own voice: give them the script. One recording of all lines is fine: files: './voice.m4a'
To feel the timing meanwhile: ${me} --draft --draft-voice`);
if (final && robot) stop('--draft-voice is for --draft. The finished film needs a voice that may be published.');
if (final && !M) stop(`
There is no music yet. In this order:
  1. a track the person gave you
  2. music you can make with your own tools. What it needs, second by second: ${join(out, 'music-cues.txt')}
  3. a track with a licence that allows this use (say which one it is)
  4. a simple piece made from this story by this script: film: { music: 'warm' }   also: ${moods.filter((m) => m !== 'warm').join(', ')}
Write it in story.js:  film: { music: { file: './music.mp3', credit: 'Title by Name, licence, link' } }
Only if the person wants silence: music: 'none'.`);

/* ---- where the story is at every moment ---- */
const last = beats.length - 1;
const soft = (x) => x * x * x * (x * (x * 6 - 15) + 10);
const DRIFT = 0.02; // never quite still while people read
const place = (t) => {
  let k = 0;
  while (k < last && t >= from[k + 1]) k++;
  const half = (j) => (j > 0 && j <= last ? Math.min(move[j] / 2, (from[j] - from[j - 1]) * 0.4, (from[j + 1] - from[j]) * 0.4) : 0);
  const [a, b] = [half(k), half(k + 1)];
  const [lo, hi] = [k ? k - DRIFT : 0, k < last ? k + DRIFT : last];
  if (k && t < from[k] + a) return (k - 1 + DRIFT) + (lo - (k - 1 + DRIFT)) * soft((t - from[k] + a) / (2 * a));
  if (k < last && t > from[k + 1] - b) return hi + (k + 1 - DRIFT - hi) * soft((t - from[k + 1] + b) / (2 * b));
  return lo + ((hi - lo) * (t - from[k] - a)) / Math.max(0.01, from[k + 1] - from[k] - a - b);
};
/** The camera comes a little closer while people read, and lets go on the way to the next beat. */
const closer = (t) => { const p = place(t); const k = Math.max(0, parts.findLastIndex((q) => t >= q.from)); const f = (t - from[k]) / (from[k + 1] - from[k]); const off = Math.min(1, Math.abs(p - Math.round(p)) / 0.5); return (0.25 + 0.75 * Math.sin(Math.min(1, f) * Math.PI / 2)) * (1 - soft(off)); };
const opened = (t) => Math.min(1, 0.86 + t * 0.2); // the first picture is whole: it is also what people see before the video plays

/* ---- draw ---- */
const { open } = await import('./chrome.mjs');
let url = opt('url');
let server;
if (!url) {
  if (!existsSync(join(dir, 'index.html'))) stop(`There is no index.html in ${dir}. Start the dev server and give its address: ${me} --url http://localhost:3000/…`);
  if (await run('new.mjs', dir, '--words')) process.exit(1);
  server = spawn(process.execPath, [join(here, 'serve.mjs'), dir, '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
  process.on('exit', () => server.kill());
  url = await new Promise((ok) => { let all = ''; server.stdout.on('data', (d) => { all += d; const m = all.match(/http:\/\/\S+/); if (m) ok(m[0]); }); server.on('exit', () => ok(null)); });
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const scale = draft ? sharp / 2 : sharp;
const fps = draft ? 15 : film.fps ?? 30;
const mode = film.mode ?? 'dark';

/** A page with the film in it, ready to be asked for frames. */
async function stage() {
  const browser = await open(['--disable-frame-rate-limit', '--disable-gpu-vsync']);
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await p.setViewport({ width: W, height: H, deviceScaleFactor: scale });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: mode }]);
  await p.evaluateOnNewDocument((f) => { window.__storyworldFilm = f; }, { lower: tall ? (captions.length ? 0.035 : 0.12) : 0.17 });
  await p.goto(url, { waitUntil: 'load', timeout: 60_000 }).catch((e) => stop(`Nothing answers at ${url}: ${e.message}`));
  await p.mouse.move(5, 5);
  await p.evaluate(() => { document.querySelector('.sw')?.scrollIntoView(); scrollBy(0, 1); });
  const ok = await p.waitForFunction(() => document.querySelector('.sw-on,.sw-plain') && window.__storyworld, { timeout: 90_000 }).then(() => p.evaluate(() => !!window.__storyworld?.engine?.film), () => false);
  if (!ok) stop(`The scene did not start as a film. ${errors[0] ?? `The engine in ${dir} may be old: node "${join(here, 'new.mjs')}" "${dir}" --engine`}`);
  await p.evaluate((end, quiet) => {
    const root = document.querySelector('.sw');
    root.classList.toggle('sw-voiced', quiet);
    if (end) { const q = document.createElement('p'); q.className = 'sw-end'; q.textContent = end; [...document.querySelectorAll('.sw-beat')].at(-1).append(q); }
    const c = document.createElement('div'); c.className = 'sw-caption'; root.querySelector('.sw-stage').append(c);
    dispatchEvent(new Event('resize'));
    window.scrollTo({ top: root.querySelector('.sw-track').getBoundingClientRect().top + scrollY, behavior: 'instant' });
  }, film.end ?? '', captions.length > 0);
  await new Promise((r) => setTimeout(r, 300));
  await p.evaluate(() => { const draw = window.__storyworld.engine.film(); window.__draw = (s, t, o, text, near) => new Promise((ok) => requestAnimationFrame(() => { draw(s, t, o, near); const c = document.querySelector('.sw-caption'); if (c.textContent !== text) c.textContent = text; requestAnimationFrame(() => ok(window.__storyworld.engine.problems)); })); });
  const cdp = await p.createCDPSession();
  const show = (t) => p.evaluate((...x) => window.__draw(...x), place(t), t, opened(t), captions.find((c) => t >= c.a && t < c.b)?.text ?? '', closer(t));
  const shot = async (quality = 94) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, optimizeForSpeed: true })).data, 'base64');
  return { browser, p, errors, show, shot, last: await p.evaluate(() => window.__storyworld.last) };
}

const s = await stage();
if (s.last !== last) stop('The page tells another story than story.js in this folder.');
const mid = (k) => { const t = from[k + 1] - Math.min(0.75, (from[k + 1] - from[k]) * 0.3); return Math.max(from[k] + 0.6, t); };

/** Look for the usual accidents in the picture that is shown now, in the film's own size and with the words where they will be. */
const measured = new Set();
async function measure(k) {
  if (measured.has(k)) return;
  measured.add(k);
  const n = await s.p.evaluate(() => { const box = (q) => { const z = q?.getBoundingClientRect(); return z?.width ? { l: z.left, r: z.right, t: z.top, b: z.bottom } : null; }; return { ...window.__storyworld.engine.probe(), cap: box(document.querySelector('.sw-caption')), end: box(document.querySelector('.sw-end')) }; });
  const hits = (a, b, x, y) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > x && Math.min(a.b, b.b) - Math.max(a.t, b.t) > y;
  if (n.contrast !== null && n.contrast < 3) console.log(`FAIL   beat ${k}: the words are hard to read (contrast ${n.contrast.toFixed(1)}).`);
  if (n.text && (n.text.r > W * (tall ? 0.9 : 0.97) || n.text.b > H * (tall ? 0.45 : 0.98))) console.log(`WARN   beat ${k}: too many words for this size. Shorten the title or the text.`);
  if (hits(n.cap, n.text, 8, 4) || (k === last && hits(n.cap, n.end, 8, 4))) console.log(`WARN   beat ${k}: the caption lies on the words. Shorten the title, or another side: 'left' or 'right'.`);
  for (const b of n.props.filter((v) => !v.still && !/swarm|dots|rope/.test(v.kind))) {
    const [w, h] = [b.box.r - b.box.l, b.box.b - b.box.t];
    if (hits(b.box, n.text, 30, 14)) console.log(`WARN   beat ${k}: "${b.kind}" is behind the words. Smaller, or ${tall ? 'lower: at: [0, -0.4, 0]' : `further away from them: at: [${beats[k].side === 'right' ? -0.6 : 0.6}, 0, 0]`}.`);
    const seen = (Math.min(W, b.box.r) - Math.max(0, b.box.l)) / Math.max(1, w);
    if (seen < 0.88) console.log(`WARN   beat ${k}: "${b.kind}" is cut off at the side (${Math.round(seen * 100)}% visible). Smaller, or shot: 'front'.`);
    if (captions.length && tall && b.box.b > H * 0.775) console.log(`WARN   beat ${k}: the captions cover the bottom of "${b.kind}". A little smaller, or higher: at: [0, 0.3, 0].`);
    if (w * h < W * H * 0.02) console.log(`WARN   beat ${k}: "${b.kind}" is tiny on this screen.`);
  }
}

if (!final && !draft) {
  const only = opt('beats')?.split(',').map(Number);
  const want = beats.flatMap((b, k) => (only && !only.includes(k) ? [] : [...(k === 0 ? [{ t: 0.03, label: 'the very first picture: would you stop for it?' }] : []), { t: mid(k), k }]));
  const pics = [];
  for (const q of want) { for (let i = 8; i >= 0; i--) await s.show(Math.max(0.01, q.t - i / 30)); pics.push({ ...q, src: `data:image/jpeg;base64,${(await s.shot(80)).toString('base64')}` }); if (q.k !== undefined) await measure(q.k); }
  const page = await s.browser.newPage();
  const cols = tall ? 5 : 3;
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  await page.setViewport({ width: 1600, height: 200 });
  await page.setContent(`<body style="margin:0;background:#26282d;font:15px/1.35 system-ui;color:#fff;display:grid;grid-template-columns:repeat(${cols},1fr);gap:12px;padding:12px">${pics.map((q) => { const b = beats[q.k] ?? {}; return `<figure style="margin:0"><img src="${q.src}" style="width:100%;display:block"><figcaption style="padding:6px 2px">${q.label ? `<b>0:00</b> ${q.label}` : `<b>${clock(from[q.k])} ${esc(b.job)}</b><br><span style="color:#ffc46b">should say: ${esc(b.means)}</span>${voiced && b.say ? `<br>voice: ${esc(b.say)}` : ''}`}</figcaption></figure>`; }).join('')}`);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0))));
  const file = join(out, `stills-${size.replace(':', 'x')}.jpg`);
  writeFileSync(file, await page.screenshot({ type: 'jpeg', quality: 85, fullPage: true }));
  await s.browser.close();
  [...new Set(s.errors)].slice(0, 5).forEach((e) => console.log(`FAIL   ${e.slice(0, 300)}`));
  console.log(`
OPEN THIS PICTURE NOW: ${file}
For every beat: cover the title. Does the picture alone say the line under it? Where not, change the object, not the words.
Then: is one thing the same from trouble to after? Can you see the turn from across the room?
Next: ${me} --draft          (pace, with sound)${voice === undefined ? '\nAsk the person whether they want a voiceover before --render (references/film.md has the question).' : ''}`);
  process.exit(s.errors.length ? 1 : 0);
}

/* ---- sound and picture together ---- */
const file = join(out, draft ? `${name}-draft.mp4` : `${name}.mp4`);
const sound = (async () => {
  const voices = lines.map((f, k) => f && { file: f, at: from[k] + LEAD + (k ? 0.25 : 0), from: cutOf[k][0], to: cutOf[k][1] }).filter(Boolean);
  if (!voices.length && !music) return null;
  const wav = join(out, '.sound.wav');
  const r = await mixdown({ voices, music, seconds, out: wav });
  rmSync(r.raw, { force: true });
  return wav;
})();
sound.catch(() => 0);
const frames = Math.round(seconds * fps);
const silent = join(out, '.picture.mp4');
const enc = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', `${fps}`, '-i', '-', '-vf', `scale=${Math.round((W * scale) / 2) * 2}:${Math.round((H * scale) / 2) * 2}:out_range=tv:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'medium', '-crf', draft ? '26' : '17', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, no) => { enc.on('exit', (c) => (c ? no(new Error('ffmpeg could not write the picture')) : ok())); enc.on('error', no); });
const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  await s.show((i + 0.5) / fps);
  if (!enc.stdin.write(await s.shot(draft ? 82 : 95))) await new Promise((r) => enc.stdin.once('drain', r));
  const now = parts.find((q) => Math.round(mid(q.k) * fps) === i);
  if (now) await measure(now.k);
  if (i === 40) console.log(`Drawing ${frames} pictures: about ${Math.ceil(((Date.now() - t0) / 41) * frames / 1000)} seconds.`);
}
enc.stdin.end();
await done;
const problems = await s.p.evaluate(() => window.__storyworld.engine.problems);
await s.browser.close();
problems.forEach((q) => console.log(`FAIL   left out: ${q}`));
const wav = await sound;
await ff(['-y', '-v', 'error', '-i', silent, ...(wav ? ['-i', wav, '-c:a', 'aac', '-b:a', '192k'] : []), '-c:v', 'copy', '-t', seconds.toFixed(3), '-movflags', '+faststart', file]);
rmSync(silent, { force: true });
if (wav) rmSync(wav, { force: true });
const every = Math.max(0.5, seconds / (tall ? 27 : 20));
const strip = join(out, `${name}${draft ? '-draft' : ''}-sheet.jpg`);
await ff(['-y', '-v', 'error', '-i', file, '-vf', `fps=1/${every.toFixed(3)},scale=${tall ? 220 : 480}:-2,tile=${tall ? '9x3' : '5x4'}:padding=4`, '-frames:v', '1', '-q:v', '3', strip]);
await ff(['-y', '-v', 'error', '-ss', `${mid(0)}`, '-i', file, '-frames:v', '1', '-q:v', '2', join(out, `${name}-cover.jpg`)]);
if (!draft) writeFileSync(join(out, 'credits.txt'), `${M?.credit ? `Music: ${M.credit}` : M?.make && M.make !== 'none' ? `Music: made from this story by Storyworld ("${M.make}")` : 'No music'}\n${wants ? `Voice: ${voice.credit ?? voice.answer ?? 'recorded for this film'}\n` : ''}`);
console.log(`\n${file}\n${(await length(file)).toFixed(1)} s, ${Math.round(W * scale)}x${Math.round(H * scale)}, ${fps} pictures a second${wav ? `, ${(await loudness(file)).lufs} LUFS` : ', silent'}. Drawn in ${Math.round((Date.now() - t0) / 1000)} s.`);
console.log(`OPEN THIS PICTURE: ${strip}\nOne frame every ${every.toFixed(1)} s, left to right. Anything empty, cut off, covered by the caption, or the same for more than five seconds? Fix that first.`);
parts.filter((p) => p.to - p.from > 5.5).forEach((p) => console.log(`LOOK   beat ${p.k} stands for ${(p.to - p.from).toFixed(1)} s. Cut its words, or split it in two and let the thing change.`));
if (draft) console.log(`Watch it once without sound and once with. Then: ${me} --render`);
else console.log(`Also in ${out}: cover, credits${captions.length ? ', captions (.srt)' : ''}, music cues.${voice === 'not asked' ? '\nTell the person: this has no voiceover because nobody could be asked. Offer one.' : ''}`);
process.exit(problems.length ? 1 : 0);
