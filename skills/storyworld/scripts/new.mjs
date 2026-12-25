#!/usr/bin/env node
/**
 * Set up a story.
 *   node new.mjs <folder>             a page that runs from any static server; three.js is copied in, nothing loads from a CDN
 *   … --theme noir                    start from this theme (node theme.mjs lists them). Parts can be mixed: --camera press --world garden --accent "#ff5500"
 *   node new.mjs <folder> --bundler   only the engine and an example story, for Next, Vite, Astro… (npm install three yourself)
 *   node new.mjs <folder> --engine    replace the engine in an existing site with this one
 *   node new.mjs <folder> --words     write the words of story.js into index.html again, after you changed them
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fromFlags } from './theme.mjs';

const THREE = '0.188.0';
const here = dirname(fileURLToPath(import.meta.url));
const assets = join(here, '..', 'assets');
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
const ALONE = ['--bundler', '--engine', '--words'];
const folder = args.find((a, i) => !a.startsWith('--') && (!args[i - 1]?.startsWith('--') || ALONE.includes(args[i - 1])));
if (!folder) { console.error('Say where: node new.mjs <folder> [--theme name] [--bundler]'); process.exit(1); }
const dir = resolve(folder);

async function words() {
  const page = join(dir, 'index.html');
  const { default: story } = await import(`${pathToFileURL(join(dir, 'story.js')).href}?t=${Date.now()}`);
  const { html } = await import(pathToFileURL(join(dir, 'storyworld', 'html.js')).href);
  const { modeOf } = await import(pathToFileURL(join(dir, 'storyworld', 'resolve.js')).href);
  const { palette } = await import(pathToFileURL(join(dir, 'storyworld', 'palette.js')).href);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let t = readFileSync(page, 'utf8');
  const put = (name, body) => { t = t.replace(new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`), (_, a, b) => `${a}${body}${b}`); };
  put('storyworld', html(story));
  put('head', `\n  <title>${esc(story.title ?? story.beats[0].title)}</title>\n  <meta name="description" content="${esc(story.description ?? story.beats[0].text)}">\n  `);
  const bg = palette(story)[modeOf(story)].bg;
  t = t.replace(/(<meta name="theme-color" content=")[^"]*/, `$1${bg}`).replace(/(html,body\{margin:0;background:)[^}]*/, `$1${bg}`).replace(/<html lang="[^"]*"/, `<html lang="${esc(story.lang ?? 'en')}"`);
  writeFileSync(page, t);
  console.log('Wrote the words into index.html');
}

/** Copy three.js and the few add-ons the engine uses, following their imports. */
async function vendor() {
  const base = `https://cdn.jsdelivr.net/npm/three@${THREE}/`;
  const todo = ['build/three.module.min.js', 'examples/jsm/geometries/RoundedBoxGeometry.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/libs/meshopt_decoder.module.js', 'LICENSE'];
  const done = new Set();
  while (todo.length) {
    const f = todo.shift();
    if (done.has(f)) continue;
    done.add(f);
    /* the small version from the net; without a connection, the one in this project's node_modules */
    let t = null;
    try { const r = await fetch(base + f.replace(/(?<!\.min|\.module)\.js$/, '.min.js'), { signal: AbortSignal.timeout(30_000) }); if (r.ok) t = await r.text(); } catch { /* no net */ }
    const own = join(process.cwd(), 'node_modules/three');
    const near = join(own, f.replace('.module.min.js', '.module.js'));
    if (t === null && existsSync(near) && JSON.parse(readFileSync(join(own, 'package.json'))).version === THREE) t = readFileSync(near, 'utf8');
    if (t === null) throw new Error(`Could not get ${base + f}. Check the connection, or run this from a folder where three@${THREE} is installed.`);
    const to = join(dir, 'vendor/three', f);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, t);
    for (const m of t.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+)["']/g)) todo.push(posix.normalize(posix.join(posix.dirname(f), m[1])));
  }
  console.log(`Copied three.js ${THREE} (${done.size} files)`);
}

if (flag('engine')) {
  if (!existsSync(join(dir, 'storyworld'))) { console.error(`No storyworld/ in ${dir}`); process.exit(1); }
  cpSync(join(assets, 'engine'), join(dir, 'storyworld'), { recursive: true, force: true });
  console.log('Updated the engine. Your story.js was not touched.');
} else if (flag('words')) await words();
else {
  let theme;
  try { theme = await fromFlags(opt, 'cinema'); } catch (err) { console.error(err.message); process.exit(1); }
  mkdirSync(dir, { recursive: true });
  for (const f of ['index.html', 'story.js', 'theme.js']) if (existsSync(join(dir, f))) { console.error(`${join(dir, f)} is already there. Choose another folder, or use --words to update the page.`); process.exit(1); }
  cpSync(join(assets, 'engine'), join(dir, 'storyworld'), { recursive: true });
  cpSync(join(assets, 'template/story.js'), join(dir, 'story.js'));
  writeFileSync(join(dir, 'theme.js'), theme);
  cpSync(join(assets, 'template/brief.md'), join(dir, 'brief.md'));
  if (flag('bundler')) {
    cpSync(join(assets, 'react/StoryWorld.jsx'), join(dir, 'StoryWorld.jsx'));
    console.log(`Now: npm install three@${THREE}\nReact and Next: <StoryWorld story={story} /> from StoryWorld.jsx. Others: see references/stacks.md`);
  } else {
    cpSync(join(assets, 'template/index.html'), join(dir, 'index.html'));
    await vendor();
    await words();
    console.log(`Now: fill in brief.md, then story.js and theme.js, then: node "${join(here, 'go.mjs')}" "${dir}"`);
  }
}
