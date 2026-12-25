#!/usr/bin/env node
/**
 * Look at every beat, and measure what can be measured.
 *   node check.mjs http://localhost:4321 [--out folder] [--quick] [--beats 2,3] [--theme dark|light|both]
 * --beats: only these, and the way to and from them. For looking again after a change.
 * Needs Chrome, Edge or Chromium, and puppeteer-core (npm i -D puppeteer-core, or run it from a folder that has it).
 * Prints PASS / WARN / FAIL lines, and writes contact sheets as pictures. --quick: only the desktop beats.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const page0 = args.find((a) => /^https?:/.test(a));
if (!page0) { console.error('Usage: node check.mjs http://localhost:4321'); process.exit(2); }
const out = resolve(opt('out', 'storyworld-check'));
const only = opt('beats')?.split(',').map(Number);
const quick = args.includes('--quick') || !!only;
let themes = { both: ['dark', 'light'], dark: ['dark'], light: ['light'] }[opt('theme', quick ? 'dark' : 'both')];

let puppeteer;
for (const from of [process.cwd() + '/', import.meta.url, join(homedir(), '.cache/storyworld/')]) { try { puppeteer = (await import(pathToFileURL(createRequire(from).resolve('puppeteer-core')).href)).default; break; } catch { /* next */ } }
if (!puppeteer) { console.error('puppeteer-core is missing. Run this once, it stays out of your project:\n  npm i --prefix ~/.cache/storyworld puppeteer-core'); process.exit(2); }
const { env, platform } = process;
const chrome = [env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', `${env['PROGRAMFILES']}\\Google\\Chrome\\Application\\chrome.exe`, `${env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`].find((p) => p && existsSync(p));
if (!chrome) { console.error('No Chrome found. Set CHROME_PATH.'); process.exit(2); }
const gpu = platform === 'darwin' ? ['--use-angle=metal'] : platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=gl-egl', '--enable-unsafe-swiftshader'];
const open = (more = []) => puppeteer.launch({ executablePath: chrome, headless: 'new', protocolTimeout: 240_000, args: [...gpu, '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', ...more] });

await fetch(page0).catch(() => { console.error(`Nothing answers at ${page0}. Start the server first.`); process.exit(2); });
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tally = { PASS: 0, WARN: 0, FAIL: 0 };
const say = (kind, text) => { tally[kind]++; console.log(`${kind}  ${text}`); };
const overlap = (a, b) => (a && b ? Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)) : 0);
/** How much a prop differs from the picture around it: brightness inside its box against a rim outside, and the change inside. */
const stands = (n, c) => {
  const w = 64; const h = n.small.length / w; const [l, r, t, b] = [c.l / n.W * w, c.r / n.W * w, c.t / n.H * h, c.b / n.H * h];
  const [inn, out_] = [[], []];
  n.small.forEach((v, i) => { const [x, y] = [i % w + 0.5, Math.floor(i / w) + 0.5]; if (x > l && x < r && y > t && y < b) inn.push(v / 255); else if (x > l - 4 && x < r + 4 && y > t - 4 && y < b + 4) out_.push(v / 255); });
  if (inn.length < 12 || out_.length < 6) return 1;
  const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length; const m = mean(inn);
  return Math.max(Math.abs(m - mean(out_)), Math.sqrt(mean(inn.map((v) => (v - m) ** 2))));
};
const area = (a) => Math.max(1, (a.r - a.l) * (a.b - a.t));

async function visit(browser, { name, w, h, theme, calm }) {
  const p = await browser.newPage();
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text()); /* the response below names the file */ });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('requestfailed', (r) => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(`could not load ${r.url()}`); });
  p.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) errors.push(`${r.status()} ${r.url()}`); });
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 800, hasTouch: w < 800 });
  await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }, { name: 'prefers-reduced-motion', value: calm ? 'reduce' : 'no-preference' }]);
  const t0 = Date.now();
  await p.goto(page0, { waitUntil: 'load', timeout: 60_000 });
  await p.mouse.move(5, 5);
  await p.evaluate(() => { document.querySelector('.sw')?.scrollIntoView(); scrollBy(0, 1); });
  const ok = await p.waitForFunction(() => document.querySelector('.sw-on,.sw-plain') && window.__storyworld, { timeout: 90_000 }).then(() => true, () => false);
  const took = Date.now() - t0;
  const state = await p.evaluate(() => ({ on: !!document.querySelector('.sw-on'), last: window.__storyworld?.last, mode: window.__storyworld?.mode }));
  /* a story that is always dark, or always light, is looked at once */
  if (['dark', 'light'].includes(state.mode)) themes = [state.mode];
  if (!ok || !state.on) { say('FAIL', `${name}: the scene did not start. ${errors[0] ?? ''}${/127\.0\.0\.1/.test(page0) ? ' Try http://localhost instead of 127.0.0.1: some dev servers (Next.js) only trust localhost.' : ''}`); await p.close(); return null; }
  return { p, errors, took, last: state.last };
}
const shoot = async (p, s, warm = 260) => { await p.evaluate((v) => window.__storyworld.engine.jump(v), s); await wait(warm); return `data:image/jpeg;base64,${await p.screenshot({ type: 'jpeg', quality: 78, encoding: 'base64' })}`; };
async function sheet(browser, file, shots, cols) {
  const p = await browser.newPage();
  await p.setViewport({ width: 1560, height: 200 });
  await p.setContent(`<body style="margin:0;background:#333;font:13px system-ui;color:#fff;display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px">${shots.map((q) => `<figure style="margin:0"><img src="${q.src}" style="width:100%;display:block"><figcaption style="padding:3px">${q.name}</figcaption></figure>`).join('')}`);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0))));
  writeFileSync(join(out, file), await p.screenshot({ type: 'jpeg', quality: 84, fullPage: true }));
  await p.close();
}

const sizes = quick ? [['desktop', 1440, 900]] : [['desktop', 1440, 900], ['phone', 390, 844]];

/** Pictures and numbers of every beat, in one size and one theme. */
async function look(theme, [size, w, h]) {
  const browser = await open();
  const name = `${size}-${theme}`;
  const v = await visit(browser, { name, w, h, theme });
  if (v) {
    const { p, errors, last } = v;
    await wait(1700);
    const shots = [];
    let before = null;
    const told = new Set();
    for (let k = 0; k <= last; k++) {
      if (only && !only.includes(k)) continue;
      if (only && k > 0 && !only.includes(k - 1)) shots.push({ name: `${k - 1} → ${k}`, src: await shoot(p, k - 0.5) });
      const src = await shoot(p, k);
      const n = await p.evaluate(() => window.__storyworld.engine.probe());
      shots.push({ name: `beat ${k}`, src });
      const where = `${name}, beat ${k}`;
      for (const q of n.problems ?? []) if (!told.has(q)) { told.add(q); say('FAIL', `${name}: left out or replaced. ${q}`); }
      if (n.sd < 0.025) say('FAIL', `${where}: the picture is almost one flat colour. Nothing to look at, or the camera is inside something.`);
      if (n.mean < 0.02 && theme === 'dark') say('WARN', `${where}: nearly black.`);
      if (n.text && (n.text.l < -1 || n.text.t < -1 || n.text.r > n.W + 1 || n.text.b > n.H + 1)) say('FAIL', `${where}: the words run off the screen. Shorten the title or text.`);
      if (n.contrast !== null && n.contrast < 4.5) say(n.contrast < 3 ? 'FAIL' : 'WARN', `${where}: words are hard to read (contrast ${n.contrast.toFixed(1)}, want 4.5). Move bright props away from them or use a calmer tint.`);
      const props = n.props.filter((q) => !q.still);
      for (const q of props) {
        const c = { l: Math.max(0, q.box.l), t: Math.max(0, q.box.t), r: Math.min(n.W, q.box.r), b: Math.min(n.H, q.box.b) };
        const inside = c.r > c.l && c.b > c.t ? area(c) / area(q.box) : 0;
        const many = /swarm|dots|rope|build/.test(q.kind);
        if (inside < 0.45) say('WARN', `${where}: "${q.kind}" is mostly off screen (${Math.round(inside * 100)}% visible).`);
        else if (inside < 0.85 && !many) say('WARN', `${where}: "${q.kind}" is cut off at the edge (${Math.round(inside * 100)}% visible). Smaller, or a shot from further away.`);
        else if (area(c) < n.W * n.H * 0.006 && props.length === 1) say('WARN', `${where}: "${q.kind}" is tiny. Make it bigger or bring the camera closer.`);
        if (overlap(c, n.text) > Math.min(area(c), area(n.text)) * (many ? 0.3 : 0.12)) say('WARN', `${where}: "${q.kind}" sits behind the words.`);
        const faint = many ? 1 : stands(n, c);
        if (faint < 0.035) say('WARN', `${where}: "${q.kind}" hardly stands out from what is behind it. Another colour, tint or look, or a lamp.`);
      }
      if (before && size === 'desktop') { const diff = n.small.reduce((a, x, i) => a + Math.abs(x - before[i]), 0) / n.small.length / 255; if (diff < 0.02) say('WARN', `${where}: looks nearly the same as beat ${k - 1}. Change the shot, the props or the tint.`); }
      before = n.small;
      if (k < last && (!quick || only)) shots.push({ name: `${k} → ${k + 1}`, src: await shoot(p, k + 0.5) });
    }
    await sheet(browser, `${name}.jpg`, shots, size === 'phone' ? 8 : 4);
    const list = [...new Set(errors)].filter((e) => !/^\[storyworld\]/.test(e)); // those are in problems already
    if (list.length) list.slice(0, 6).forEach((e) => say('FAIL', `${name}: ${e.slice(0, 400)}`)); else say('PASS', `${name}: no errors`);
  }
  await browser.close();
}

/** Scroll through it the way a person does. Runs with nothing else going on, or the numbers would be wrong. */
async function speed([size, w, h]) {
  const browser = await open();
  const name = `${size}-${themes[0]}`;
  const v = await visit(browser, { name, w, h, theme: themes[0] });
  if (v) {
    const { p } = v;
    await wait(1200);
    const run = await p.evaluate(async () => {
      const e = window.__storyworld.engine; e.jump(0);
      const t0 = performance.now(); let n = 0; let long = 0; let was = t0; const from = scrollY; const track = document.querySelector('.sw-track').getBoundingClientRect(); const to = from + track.height - innerHeight; const ms = Math.min(8000, 1200 * e.last);
      await new Promise((ok) => { const f = (t) => { n++; if (t - was > 50) long++; was = t; const k = Math.min(1, (t - t0) / ms); scrollTo(0, from + (to - from) * k); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
      const fps = (n * 1000) / (performance.now() - t0);
      await new Promise((r) => setTimeout(r, 1500)); return { fps, long, s: e.s, last: e.last, over: document.documentElement.scrollWidth - innerWidth };
    });
    say(run.fps > 50 ? 'PASS' : run.fps > 28 ? 'WARN' : 'FAIL', `${name}: ${run.fps.toFixed(0)} frames a second while scrolling, ${run.long} hitches, ready ${(v.took / 1000).toFixed(1)} s after opening`);
    if (Math.abs(run.s - run.last) > 0.02) say('FAIL', `${name}: scrolling to the end stops at ${run.s.toFixed(2)} of ${run.last}`);
    if (run.over > 0) say('FAIL', `${name}: the page scrolls sideways by ${run.over}px`);
    if (size === 'desktop') {
      await p.evaluate(() => window.__storyworld.engine.jump(0)); await wait(300);
      for (let i = 0; i <= 26; i++) { await p.mouse.move(180 + i * 38, 380 + Math.sin(i / 3) * 120); await wait(12); }
      const a = `data:image/jpeg;base64,${await p.screenshot({ type: 'jpeg', quality: 80, encoding: 'base64' })}`; await wait(500);
      const b = `data:image/jpeg;base64,${await p.screenshot({ type: 'jpeg', quality: 80, encoding: 'base64' })}`;
      const broken = await p.evaluate(() => window.__storyworld.engine.probe().broken);
      if (broken.length) say('FAIL', `after the pointer moved, these props have impossible positions: ${broken.join(', ')}. Look for NaN in build, step, at, turn or size.`);
      await sheet(browser, 'pointer.jpg', [{ name: 'while the pointer moves', src: a }, { name: 'half a second later', src: b }], 2);
      const words = await p.evaluate(() => { const bad = []; document.querySelectorAll('.sw a[href]').forEach((q) => { const h = q.getAttribute('href'); if (!h || h === '#') bad.push(q.textContent); if (h?.startsWith('#') && h.length > 1 && !document.getElementById(h.slice(1))) bad.push(`${q.textContent} (${h} is not on the page)`); }); return { bad, h1: document.querySelectorAll('h1').length, title: document.title }; });
      words.bad.forEach((q) => say('WARN', `link goes nowhere: ${q}`));
      say(words.h1 === 1 ? 'PASS' : 'WARN', `the page has ${words.h1} main heading${words.h1 === 1 ? '' : 's'} (h1), title "${words.title}"`);
    }
  }
  await browser.close();
}

async function still() {
  const browser = await open();
  const c = await visit(browser, { name: 'reduced motion', w: 1440, h: 900, theme: themes[0], calm: true });
  if (c) {
    const snap = await c.p.evaluate(async () => { const t = document.querySelector('.sw-track').getBoundingClientRect(); scrollTo(0, scrollY + t.top + (t.height - innerHeight) * (1.3 / window.__storyworld.last)); await new Promise((r) => setTimeout(r, 700)); return window.__storyworld.engine.s; });
    say(Math.abs(snap - Math.round(snap)) < 0.01 ? 'PASS' : 'FAIL', `reduced motion: rests on whole beats (${snap.toFixed(2)})`);
    const shots = []; for (let k = 0; k <= c.last; k++) shots.push({ name: `beat ${k}`, src: await shoot(c.p, k) });
    await sheet(browser, 'reduced-motion.jpg', shots, 4);
    c.errors.slice(0, 3).forEach((e) => say('FAIL', `reduced motion: ${e.slice(0, 300)}`));
  }
  await browser.close();
}

async function bare() {
  const browser = await open(['--disable-3d-apis']);
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 800 });
  await p.goto(page0, { waitUntil: 'load' });
  await p.mouse.move(20, 20); await p.evaluate(() => scrollBy(0, 2));
  const plain = await p.waitForSelector('.sw-plain', { timeout: 30_000 }).then(() => p.evaluate(() => [...document.querySelectorAll('.sw-beat')].filter((b) => b.getBoundingClientRect().height > 10 && getComputedStyle(b).visibility === 'visible' && +getComputedStyle(b).opacity > 0.9).length), () => -1);
  const n = await p.evaluate(() => document.querySelectorAll('.sw-beat').length);
  say(plain === n ? 'PASS' : 'FAIL', `without WebGL: ${Math.max(0, plain)} of ${n} parts can be read`);
  await p.screenshot({ path: join(out, 'no-webgl.jpg'), type: 'jpeg', quality: 80, fullPage: true });
  await browser.close();
  const sent = /data-beat="1"/.test(await (await fetch(page0)).text());
  say(sent ? 'PASS' : 'WARN', sent ? 'the words are in the HTML the server sends' : 'the words are only added by script. Search engines and slow phones wait for them: see references/stacks.md');
}

/* speed first and alone; then the rest, two browsers at a time */
{ const b = await open(); const v = await visit(b, { name: 'start', w: 1440, h: 900, theme: themes[0] }); await b.close(); if (!v) { console.log('\nNothing to look at until it starts.'); process.exit(1); } } // also tells whether it has one mode or two
if (!only) for (const s of sizes) await speed(s);
const jobs = themes.flatMap((t) => sizes.map((s) => () => look(t, s)));
if (!quick) jobs.push(still, bare);
await Promise.all([0, 1].map(async () => { while (jobs.length) await jobs.shift()(); }));
console.log(`\n${tally.PASS} passed, ${tally.WARN} warnings, ${tally.FAIL} failed. Pictures: ${out}`);
console.log('Now open the pictures. Numbers cannot tell you whether it is good.');
process.exit(tally.FAIL ? 1 : 0);
