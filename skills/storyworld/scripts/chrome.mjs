/** Chrome for the scripts that look at a page. Needs Chrome, Edge or Chromium, and puppeteer-core. */
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

let puppeteer;
for (const from of [process.cwd() + '/', import.meta.url, join(homedir(), '.cache/storyworld/')]) { try { puppeteer = (await import(pathToFileURL(createRequire(from).resolve('puppeteer-core')).href)).default; break; } catch { /* next */ } }
if (!puppeteer) { console.error('puppeteer-core is missing. Run this once, it stays out of your project:\n  npm i --prefix ~/.cache/storyworld puppeteer-core'); process.exit(2); }
const { env, platform } = process;
const chrome = [env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', `${env['PROGRAMFILES']}\\Google\\Chrome\\Application\\chrome.exe`, `${env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`].find((p) => p && existsSync(p));
if (!chrome) { console.error('No Chrome found. Set CHROME_PATH.'); process.exit(2); }
const gpu = platform === 'darwin' ? ['--use-angle=metal'] : platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-angle=gl-egl', '--enable-unsafe-swiftshader'];
export const open = (more = []) => puppeteer.launch({ executablePath: chrome, headless: 'new', protocolTimeout: 240_000, args: [...gpu, '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', ...more] });
