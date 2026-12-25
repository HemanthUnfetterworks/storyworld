#!/usr/bin/env node
/**
 * Everything after a change, in one command: lint, write the words into the page, serve it, look at it, stop the server.
 *   node go.mjs <folder> [--quick] [--beats 2,3] [--theme dark|light|both] [--out folder]
 * For an ordinary page (index.html beside story.js). In Next, Vite and others: lint.mjs, then check.mjs with the address of the dev server.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const folder = args.find((a, i) => !a.startsWith('--') && (!args[i - 1]?.startsWith('--') || args[i - 1] === '--quick'));
if (!folder) { console.error('Say where: node go.mjs <folder> [--quick]'); process.exit(2); }
const dir = resolve(folder);
const more = args.filter((a) => a !== folder);
if (!more.includes('--out')) more.push('--out', join(tmpdir(), `storyworld-${basename(dir)}`));
const run = (file, ...x) => new Promise((ok) => spawn(process.execPath, [join(here, file), ...x], { stdio: 'inherit' }).on('exit', (code) => ok(code ?? 1)));

if (await run('lint.mjs', dir)) { console.log('Fix what is WRONG first.'); process.exit(1); }
if (!existsSync(join(dir, 'index.html'))) { console.log('No index.html here. Start the dev server of the project and run: node check.mjs <its address>'); process.exit(0); }
if (await run('new.mjs', dir, '--words')) process.exit(1);
const server = spawn(process.execPath, [join(here, 'serve.mjs'), dir, '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
process.on('exit', () => server.kill());
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const url = await new Promise((ok) => { let all = ''; server.stdout.on('data', (d) => { all += d; const m = all.match(/http:\/\/\S+/); if (m) ok(m[0]); }); server.on('exit', () => ok(null)); });
if (!url) { console.error('The server did not start.'); process.exit(1); }
const code = await run('check.mjs', url, ...more);
console.log(`To look at it yourself: node "${join(here, 'serve.mjs')}" "${dir}"`);
process.exit(code);
