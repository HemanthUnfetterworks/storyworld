/** The engine inside a site: put it there, and see whether somebody changed it by hand. */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const own = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'engine');
const LIST = 'engine.json';
const sums = (dir) => Object.fromEntries(readdirSync(dir).filter((f) => /\.(js|css)$/.test(f)).sort().map((f) => [f, createHash('sha1').update(readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 12)]));
export function install(site) {
  const to = join(site, 'storyworld');
  cpSync(own, to, { recursive: true, force: true });
  writeFileSync(join(to, LIST), `${JSON.stringify({ about: 'Do not edit these files: story.js and theme.js decide everything. Checked by lint.mjs.', files: sums(own) }, null, 1)}\n`);
}
/** Names of the files that are not as they were installed. Older sites have no list: nothing to compare. */
export function changed(dir) {
  const at = join(dir, LIST);
  if (!existsSync(at)) return [];
  const [was, is] = [JSON.parse(readFileSync(at, 'utf8')).files, sums(dir)];
  return Object.keys(was).filter((f) => was[f] !== is[f]);
}
