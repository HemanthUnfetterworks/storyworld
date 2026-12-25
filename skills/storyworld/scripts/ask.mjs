#!/usr/bin/env node
/**
 * The question that comes before anything is built. Prints a message for the person, ready to send once its <…> are filled in.
 *   node ask.mjs [project folder]            for a site
 *   node ask.mjs [project folder] --video    for a video
 *   … --known story,style,colours            leave out what they already said: story, include, style, colours, textures, world, camera, words, pointer, film, voice
 * Send it, end your turn, and wait. What each answer becomes in story.js and theme.js: references/ask.md
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { rank, themes } from './theme.mjs';

const args = process.argv.slice(2);
const video = args.includes('--video');
const known = new Set((args[args.indexOf('--known') + 1] ?? '').split(/[,\s]+/).filter(() => args.includes('--known')));
const LINES = ['story', 'include', 'style', 'colours', 'textures', 'world', 'camera', 'words', 'pointer', 'film', 'voice'];
for (const k of known) if (!LINES.includes(k)) { console.error(`--known: there is no line "${k}". Use some of: ${LINES.join(', ')}.`); process.exit(1); }
const project = resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--known') ?? '.');
if (!existsSync(project) || !statSync(project).isDirectory()) { console.error(`${project} is not a folder.`); process.exit(1); }

/* three styles that fit what the project says about itself; the rest of the ten when it says nothing */
const about = readdirSync(project).filter((f) => /^(readme|package\.json|index\.html)/i.test(f)).map((f) => { try { return readFileSync(join(project, f), 'utf8').slice(0, 20000); } catch { return ''; } }).join(' ');
const ranked = rank(await themes(), about);
const pick = (ranked[0].hits.length ? ranked : ['cinema', 'press', 'toybox'].map((n) => ranked.find((q) => q.name === n))).slice(0, 3);
const styles = pick.map((q) => `${q.name} (${q.theme.about.split(/[.:]/)[0].trim().replace(/^./, (c) => c.toLowerCase())})`).join(', ');

const list = [
  ['story', 'Story', 'A) <one line: a person, what is in the way, what changes, from this project>  B) <another one>  C) <another one>  Or your own'],
  ['include', 'Must be in it, or must not', 'a feature, a screenshot, your logo, a sentence'],
  ['style', 'Style', `${styles}, or describe one, or send a link to something you like`],
  ['colours', 'Colours', '<the colours found in the project>, or others. Dark or light'],
  ['textures', 'Textures', 'smooth, soft like clay and felt, rich like stone and velvet, shiny, hand-drawn, flat like a poster, or photos of your own material'],
  ['world', 'Where it happens', '<two places that fit the story>, or your idea'],
  ['camera', 'Camera', 'calm, lively or dramatic. With or without a path it travels along from one moment to the next: lines of light, a silk ribbon, a stream of dots, or floating steps made of something from the story'],
  ['words', 'Words and masks', 'titles that rise, come out of fog, type themselves or fall into place; a photo or colours inside the letters; new places that open through a circle, torn ink, big letters or your logo'],
  !video && ['pointer', 'Mouse', 'cursor: normal, ring, dot or glow. Particles flow along, step aside, gather or swirl. Letters lift, spread, grow, glow or bend. Things float away, get pushed or turn. A dark picture the mouse lights up. Or keep it calm'],
  video && ['film', 'Format', 'upright for phones or wide, how many seconds, and music: yours, or one I make'],
].filter((q) => q && !known.has(q[0]));

console.log(`Your whole reply is the text between the lines, in their language. It is a form: copy it, and write only in the places marked <…>. Keep the first line first and keep all ${list.length} numbered lines with every choice in them, because people cannot choose what they do not see. Shorter is not better here. No introduction, no word about this skill. You may mark one story as your pick.
-----------------------------------------------------------------
Before I build anything: shall I take care of everything, or would you like to choose some of it?

Say "you decide" and I start. Or answer any of these; whatever you skip, I decide.

${list.map(([, name, text], i) => `${i + 1}. **${name}:** ${text}`).join('\n')}
${video && !known.has('voice') ? '\nOne thing I need from you either way: **do you want a voiceover?** No, a generated voice (which language, what kind of voice), or your own recording. Music plays in every case and gets quieter under the voice.\n' : ''}-----------------------------------------------------------------
THEN END YOUR TURN AND WAIT. Build nothing meanwhile: no folder, no files, no draft. Reading the project is fine.
Check before sending: ${list.length} numbered lines${video && !known.has('voice') ? ' and the voiceover question' : ''}, no <…> left.
A question tool that lets you go on without an answer is not enough; if yours does, write the message as ordinary text.
When the answer is there: node new.mjs <folder> --asked "<their words>" …   (references/ask.md says what each answer becomes)`);
