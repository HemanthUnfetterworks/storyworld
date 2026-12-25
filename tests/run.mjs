#!/usr/bin/env node
/**
 * Everything the skill promises, checked: node tests/run.mjs [--fast]
 * Needs Chrome and puppeteer-core (in this folder, or npm install --prefix ~/.cache/storyworld puppeteer-core). --fast leaves the browser out.
 */
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const S = join(root, 'skills/storyworld/scripts');
const N = await import(pathToFileURL(join(root, 'skills/storyworld/assets/engine/names.js')).href);
const tmp = mkdtempSync(join(tmpdir(), 'storyworld-test-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
let [good, bad] = [0, 0];
const ok = (what, yes, why = '') => { if (yes) good++; else { bad++; console.log(`FAIL  ${what}${why ? `\n      ${String(why).trim().slice(0, 600)}` : ''}`); } };
const node = (file, ...x) => { const r = spawnSync(process.execPath, [join(S, file), ...x], { encoding: 'utf8', timeout: 60_000 }); return { code: r.status, text: r.stdout + r.stderr }; };

/* ---- nothing is built before the person was asked ---- */
{
  const at = join(tmp, 'gate');
  const r = node('new.mjs', at);
  ok('new.mjs refuses without an answer', r.code === 1 && /STOP/.test(r.text) && !existsSync(at), r.text);
  ok('… and with an empty one', node('new.mjs', at, '--asked', '--theme').code === 1 && !existsSync(at));
  const yes = node('new.mjs', at, '--asked', 'you decide "all" of $it');
  ok('… and works with one', yes.code === 0 && readFileSync(join(at, 'brief.md'), 'utf8').includes('choose: you decide "all" of $it'), yes.text);
  ok('three.js comes along, whole', ['build/three.module.min.js', 'build/three.core.js', 'examples/jsm/loaders/GLTFLoader.js'].every((f) => existsSync(join(at, 'vendor/three', f))) || existsSync(join(at, 'vendor/three/build/three.core.min.js')));
  ok('nothing is loaded from the net', !/fetch\(|cdn\./.test(readFileSync(join(S, 'new.mjs'), 'utf8')));
  const site = node('ask.mjs', root);
  const film = node('ask.mjs', root, '--video', '--known', 'style,colours');
  ok('the first question is: everything, or choose?', /take care of everything, or would you like to choose/.test(site.text) && /END YOUR TURN/.test(site.text));
  ok('a site is asked about the mouse, a video about the voice', /Mouse/.test(site.text) && !/voiceover/.test(site.text) && /voiceover/.test(film.text) && !/\*\*Mouse/.test(film.text));
  ok('what is known is not asked again', !/\*\*(Style|Colours)/.test(film.text));
}

/* ---- every shape and theme choice gives files that can be read ---- */
const { SHAPES } = await import(pathToFileURL(join(S, 'shapes.mjs')).href);
for (const s of Object.keys(SHAPES)) {
  const at = join(tmp, `shape-${s}`);
  const r = node('new.mjs', at, '--asked', 'test', '--shape', s);
  const wrong = node('lint.mjs', at).text.split('\n').filter((l) => /^WRONG/.test(l) && !/TODO|brief\.md|name is empty|why is empty/.test(l));
  ok(`shape ${s}`, r.code === 0 && !wrong.length, r.code ? r.text : wrong.join('\n'));
}
for (const t of Object.keys(N.TEXTURES)) {
  const at = join(tmp, `tex-${t}`);
  const r = node('theme.mjs', at, '--from', 'noir', '--textures', t, '--mask', 'bars', '--cursor', 'dot', '--name', 'a', '--why', 'b');
  const { default: theme } = r.code ? { default: {} } : await import(pathToFileURL(join(at, 'theme.js')).href);
  ok(`textures ${t}`, theme.mask === 'bars' && theme.pointer?.cursor === 'dot' && Object.entries(N.TEXTURES[t].swap ?? {}).every(([a, b]) => theme.swap[a] === b), r.text);
}
ok('every path is in the guide', N.PATHS.every((k) => readFileSync(join(root, 'skills/storyworld/references/story-file.md'), 'utf8').includes(`| \`${k}\` |`)));
ok('a wrong name is explained', /Use one of/.test(node('theme.mjs', join(tmp, 'x'), '--from', 'noir', '--mask', 'heart').text));

/* ---- the examples are in order and use this engine ---- */
for (const e of ['self', 'play']) {
  const r = node('lint.mjs', join(root, 'examples', e));
  ok(`examples/${e} has nothing wrong`, r.code === 0, r.text);
  const cmp = spawnSync('diff', ['-rq', '-x', 'engine.json', join(root, 'skills/storyworld/assets/engine'), join(root, 'examples', e, 'storyworld')], { encoding: 'utf8' });
  ok(`examples/${e} has the newest engine`, cmp.status === 0, cmp.stdout);
}

/* ---- in a browser: every mask, cut, pointer and look ---- */
if (!process.argv.includes('--fast')) {
  const lab = join(tmp, 'lab');
  node('new.mjs', lab, '--asked', 'test', '--theme', 'cinema');
  for (const f of ['film.jpg', 'velvet.jpg']) copyFileSync(join(root, 'examples/play', f), join(lab, f));
  copyFileSync(join(root, 'examples/self/same.svg'), join(lab, 'same.svg'));
  const masks = [...N.MASKS.filter((m) => m !== 'none'), './same.svg'];
  appendFileSync(join(lab, 'theme.js'), '');
  writeFileSync(join(lab, 'story.js'), `import base from './theme.js';
const q = typeof location === 'undefined' ? {} : JSON.parse(decodeURIComponent(location.hash.slice(1)) || '{}');
const masks = ${JSON.stringify(masks)}, cuts = ${JSON.stringify(N.CUTS)};
const theme = { ...base, looks: { cloth: { from: 'velvet', image: './velvet.jpg', repeat: 1.5 } } };
const M = masks.flatMap((m, i) => [{ title: 'Open ' + i, mask: { shape: m, text: m === 'letters' ? 'OPEN' : undefined, hold: i % 2 === 1, color: '#ff5500' }, props: [{ kind: 'ball', look: i % 2 ? 'cloth' : 'gold' }] }]);
const C = [...cuts, { text: 'CUT' }].map((cut) => ({ title: 'Cut', fill: './film.jpg', world: 'page', props: [{ kind: 'picture', image: './film.jpg', cut, size: 2.4, float: 0, face: 0 }] }));
export default { title: 'lab', theme, pointer: q.pointer, path: q.path, camera: { hold: 'still', ...(q.travel ? { travel: q.travel } : {}) }, beats: q.show === 'cuts' ? C : q.show === 'dots' ? [{ title: 'Every letter moves', world: 'page', props: [{ kind: 'dots', form: 'grid', count: 6000, float: 0 }] }, { title: 'b', props: [{ kind: 'swarm', shape: 'cube', form: 'grid', count: 80 }] }, { title: 'c', props: [{ kind: 'cube', size: 2 }] }] : M };
`);
  const { open } = await import(pathToFileURL(join(S, 'chrome.mjs')).href);
  const srv = spawn(process.execPath, [join(S, 'serve.mjs'), lab, '0']);
  process.on('exit', () => srv.kill());
  const url = await new Promise((yes) => { let a = ''; srv.stdout.on('data', (d) => { a += d; const m = a.match(/http:\/\/\S+/); if (m) yes(m[0]); }); });
  const browser = await open();
  const page = async (q, { touch = false, calm = false } = {}) => {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await p.setViewport({ width: touch ? 390 : 1000, height: touch ? 780 : 600, hasTouch: touch, isMobile: touch });
    if (calm) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await p.goto(`${url}#${encodeURIComponent(JSON.stringify(q))}`, { waitUntil: 'load' });
    const on = await p.waitForFunction(() => document.querySelector('.sw-on,.sw-plain'), { timeout: 40_000 }).then(() => p.evaluate(() => !!document.querySelector('.sw-on')), () => false);
    return { p, errors, on, done: () => ctx.close() };
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const jump = async (p, s) => { await p.evaluate((v) => window.__storyworld.engine.jump(v), s); await wait(60); };
  /** Mean brightness, and how much of the middle row is the plate colour, from the page itself. */
  const plate = (p) => p.evaluate(() => { window.__storyworld.engine.probe(); const c = document.createElement('canvas'); [c.width, c.height] = [80, 48]; const g = c.getContext('2d'); window.__storyworld.engine.camera; const v = document.querySelector('.sw canvas'); window.__storyworld.engine.probe(); g.drawImage(v, 0, 0, 80, 48); const d = g.getImageData(0, 0, 80, 48).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 60 && d[i + 1] < 115 && d[i + 2] < 45) n++; return n / 3840; });

  await Promise.all([
    (async () => { /* masks: shut in the middle, open at the beat (or a window that stays), on both screens */
      for (const touch of [false, true]) {
        const { p, errors, on, done } = await page({}, { touch });
        ok(`masks start${touch ? ' on a phone' : ''}`, on, errors.join(' '));
        for (let k = 1; on && k < masks.length; k++) {
          await jump(p, k - 0.5); const shut = await plate(p);
          await jump(p, k); const there = await plate(p);
          const held = k % 2 === 1;
          ok(`mask ${masks[k]}${touch ? ' on a phone' : ''}: shut on the way`, shut > 0.93, shut);
          ok(`mask ${masks[k]}${touch ? ' on a phone' : ''}: ${held ? 'stays a window' : 'open when there'}`, held ? there > 0.1 && there < 0.95 : there < 0.02, there);
        }
        ok('masks: nothing left out', !errors.length && !(await p.evaluate(() => window.__storyworld.engine.problems.length)), errors.join(' '));
        await done();
      }
    })(),
    (async () => { /* the path: same shots at the beats, another way between them, no jumps, nothing broken */
      const walk = (p) => p.evaluate(() => Array.from({ length: 81 }, (_, i) => window.__storyworld.engine.at(i / 40)));
      const gap = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
      const { p: q, done: bye } = await page({ show: 'dots' });
      const plain = await walk(q);
      await bye();
      for (const [i, kind] of N.PATHS.entries()) {
        const { p, errors, on, done } = await page({ show: 'dots', path: { kind, ...(kind === 'steps' ? { shape: 'coin', look: 'gold' } : {}) } }, { touch: false });
        const way = on ? await walk(p) : [];
        ok(`path ${kind}: no errors`, on && !errors.length && !(await p.evaluate(() => window.__storyworld.engine.problems.length)), errors.join(' '));
        ok(`path ${kind}: the shots stay the same`, [0, 40, 80].every((k) => gap(way[k].eye, plain[k].eye) < 0.02));
        ok(`path ${kind}: the camera leaves for it`, gap(way[20].eye, plain[20].eye) > 0.3, gap(way[20].eye, plain[20].eye));
        ok(`path ${kind}: no jumps`, Math.max(...way.slice(1).map((v, k) => gap(v.eye, way[k].eye))) < 2.2, Math.max(...way.slice(1).map((v, k) => gap(v.eye, way[k].eye))));
        await done();
        const t = ['down', 'up', 'spiral', 'stairs'][i];
        const r = await page({ show: 'dots', path: kind, travel: t }, { touch: i % 2 === 0, calm: i === 3 });
        ok(`path ${kind} on ${t}: no errors`, r.on && !r.errors.length && (await walk(r.p)).every((v) => v.eye.every(Number.isFinite)), r.errors.join(' '));
        await r.done();
      }
    })(),
    (async () => { /* cuts: something of each is seen, and its corners are gone */
      const { p, errors, done } = await page({ show: 'cuts' });
      const n = N.CUTS.length + 1;
      for (let k = 0; k < n; k++) { await jump(p, k); const seen = await p.evaluate(() => window.__storyworld.engine.probe().props.length); ok(`cut ${N.CUTS[k] ?? 'text'}`, seen === 1); }
      ok('a picture inside the letters', await p.evaluate(() => { const c = [...document.querySelectorAll('.sw-filled .sw-ch')]; return c.length > 0 && c.every((q) => /url\(/.test(q.style.backgroundImage) && getComputedStyle(q).webkitBackgroundClip === 'text'); }));
      ok('cuts: no errors', !errors.length, errors.join(' '));
      await done();
    })(),
    (async () => { /* pointer: each answer does something, and it all comes to rest */
      const letters = (p) => p.evaluate(() => [...document.querySelectorAll('.sw-beat .sw-ch')].slice(0, 17).filter((q) => q.style.translate || q.style.scale || q.style.color).length);
      const overTitle = async (p) => { const r = await p.evaluate(() => { const b = document.querySelector('.sw-beat .sw-ch').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); for (let i = 0; i < 12; i++) { await p.mouse.move(r[0] + i, r[1]); await wait(25); } };
      for (const words of N.POINTER.words) {
        const { p, errors, done } = await page({ show: 'dots', pointer: { words, cursor: N.POINTER.cursor[N.POINTER.words.indexOf(words) % 5] } });
        await wait(1700);
        await overTitle(p);
        const n = await letters(p);
        const moves = !['bend', 'none'].includes(words);
        ok(`letters ${words}: ${moves ? 'answer' : 'stay'}`, moves ? n > 0 : n === 0, `${n} letters`);
        await p.mouse.move(990, 590); await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerleave'))); await wait(1100);
        ok(`letters ${words}: come to rest`, (await letters(p)) === 0);
        ok(`pointer ${words}: no errors`, !errors.length, errors.join(' '));
        await done();
      }
    })(),
    (async () => { /* what a pointer does to dots and swarms */
      const pushed = {};
      for (const particles of N.POINTER.particles) {
        const { p, errors, done } = await page({ show: 'dots', pointer: { particles, words: 'none', things: 'none' } });
        await wait(1700);
        for (let i = 0; i < 25; i++) { await p.mouse.move(690 + (i % 2), 300); await wait(20); }
        await wait(300);
        pushed[particles] = await p.evaluate(() => { const c = document.createElement('canvas'); [c.width, c.height] = [100, 60]; const g = c.getContext('2d'); window.__storyworld.engine.probe(); g.drawImage(document.querySelector('.sw canvas'), 0, 0, 100, 60); return [...g.getImageData(0, 0, 100, 60).data].filter((_, i) => i % 4 === 0); });
        ok(`particles ${particles}: no errors`, !errors.length, errors.join(' '));
        await done();
      }
      const far = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
      for (const m of ['part', 'pull', 'swirl']) ok(`particles ${m} changes the picture`, far(pushed[m], pushed.none) > 0.6, far(pushed[m], pushed.none).toFixed(2));
    })(),
    (async () => { /* nothing of it for touch and less motion */
      for (const o of [{ touch: true }, { calm: true }]) {
        const { p, errors, on, done } = await page({ show: 'dots', pointer: { words: 'grow', cursor: 'ring', reveal: 'light', particles: 'pull', things: 'push' } }, o);
        await wait(800);
        const r = await p.evaluate(() => ({ cursor: !!document.querySelector('.sw-cursor'), hidden: !!document.querySelector('.sw-hide-cursor') }));
        ok(`${o.touch ? 'touch' : 'less motion'}: no cursor effects`, on && !r.cursor && !r.hidden && !errors.length, errors.join(' '));
        await done();
      }
    })(),
  ]);
  await browser.close();
  srv.kill();
}
console.log(`${good} right, ${bad} wrong.`);
process.exit(bad ? 1 : 0);
