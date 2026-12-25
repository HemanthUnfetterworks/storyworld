#!/usr/bin/env node
/**
 * Set up a story, after the person has been asked (ask.mjs).
 *   node new.mjs <folder> --asked "you decide"   what they answered, in their words. It goes into brief.md. A page that runs from any static server; three.js is copied in, nothing loads from a CDN
 *   … --asked nobody                  only when this runs by itself and nobody can answer
 *   … --shape person                  the bones of the story: which beat is the trouble, which is the turn, and one thing that changes.
 *                                     person, journey, order, knot, locked, spread, closer. node shapes.mjs explains them. Without it: person
 *   … --theme noir                    start from this theme (node theme.mjs lists them). Parts can be mixed: --camera press --world garden --accent "#ff5500"
 *   node new.mjs <folder> --bundler   only the engine and an example story, for Next, Vite, Astro… (npm install three yourself)
 *   node new.mjs <folder> --engine    replace the engine in an existing site with this one
 *   node new.mjs <folder> --words     write the words of story.js into index.html again, after you changed them
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fromFlags } from './theme.mjs';
import { install } from './engine.mjs';
import { SHAPES, shape } from './shapes.mjs';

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

/** three.js and the few add-ons the engine uses come with the skill, so this works without a connection. */
const vendor = () => cpSync(join(assets, 'three'), join(dir, 'vendor/three'), { recursive: true, force: true });

if (flag('engine')) {
  if (!existsSync(join(dir, 'storyworld'))) { console.error(`No storyworld/ in ${dir}`); process.exit(1); }
  install(dir);
  console.log('Updated the engine. Your story.js was not touched.');
} else if (flag('words')) await words();
else {
  let theme;
  let bones;
  try { bones = shape(opt('shape') ?? 'person'); theme = await fromFlags(opt, 'cinema'); } catch (err) { console.error(err.message); process.exit(1); }
  const asked = opt('asked')?.trim();
  if (!asked || asked.startsWith('--')) {
    console.error(`
STOP. Nobody has been asked yet, so there is nothing to build.
  1. node "${join(here, 'ask.mjs')}" <project>        add --video for a video. It prints the question.
  2. Send it to the person, end your turn, and wait.
  3. Run this again with their answer:  --asked "their words"
They already said "you decide", "surprise me" or everything you need? Then those words are the answer.
Only when this runs by itself, with nobody there who could answer:  --asked nobody`);
    process.exit(1);
  }
  mkdirSync(dir, { recursive: true });
  for (const f of ['index.html', 'story.js', 'theme.js']) if (existsSync(join(dir, f))) { console.error(`${join(dir, f)} is already there. Choose another folder, or use --words to update the page.`); process.exit(1); }
  install(dir);
  writeFileSync(join(dir, 'story.js'), bones);
  writeFileSync(join(dir, 'theme.js'), theme);
  const none = /^nobody$/i.test(asked);
  writeFileSync(join(dir, 'brief.md'), readFileSync(join(assets, 'template/brief.md'), 'utf8').replace('{{asked}}', () => (none ? 'nobody was there to ask. Everything was decided from the project; the report must say so' : asked.replace(/\s*\n\s*/g, ' / '))));
  if (flag('bundler')) {
    cpSync(join(assets, 'react/StoryWorld.jsx'), join(dir, 'StoryWorld.jsx'));
    console.log(`Now: npm install three@${THREE}\nReact and Next: <StoryWorld story={story} /> from StoryWorld.jsx. Others: see references/stacks.md`);
  } else {
    cpSync(join(assets, 'template/index.html'), join(dir, 'index.html'));
    vendor();
    await words();
    console.log(`
Next, in this order:
  1. ${join(dir, 'brief.md')}: what was asked, the facts${none ? '' : ', and what you decided where they left it open'}
  2. ${join(dir, 'story.js')}: replace every TODO. Start with intent. The shape is "${opt('shape') ?? 'person'}"${opt('shape') ? '' : ` (others: ${Object.keys(SHAPES).filter((q) => q !== 'person').join(', ')})`}
  3. ${join(dir, 'theme.js')}: its name and why
  4. a site:  node "${join(here, 'go.mjs')}" "${dir}"
     a video: node "${join(here, 'film.mjs')}" "${dir}"`);
  }
}
