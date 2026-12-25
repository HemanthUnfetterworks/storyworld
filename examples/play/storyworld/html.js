/**
 * The story as plain HTML. No browser and no three.js needed, so a server or a build step can call it. That way the words are
 * there for search engines, screen readers, slow phones and browsers without WebGL. The scene only moves them.
 */
import { resolve } from './resolve.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const attrs = (o = {}) => Object.entries(o).map(([k, v]) => (v === true ? ` ${esc(k)}` : v == null || v === false ? '' : ` ${esc(k)}="${esc(v)}"`)).join('');
const safe = (href) => (/^\s*javascript:/i.test(href) ? '#' : href);

const action = (a, i) => {
  const cls = `sw-pill${(a.quiet ?? i > 0) ? ' sw-quiet' : ''}`;
  const label = `<span class="sw-roll"><span data-t="${esc(a.label)}">${esc(a.label)}</span></span>`;
  return a.href
    ? `<a class="${cls}" href="${esc(safe(a.href))}"${attrs(a.attrs)}>${label}</a>`
    : `<button type="button" class="${cls}" data-go="${esc(a.go ?? 0)}"${attrs(a.attrs)}>${label}</button>`;
};

export function html(from) {
  const story = resolve(from);
  const { button, rail: marks } = story.theme.ui;
  const last = story.beats.length - 1;
  const beats = story.beats.map((b, i) => {
    const h = i === 0 && !story.embedded ? 'h1' : 'h2';
    return `<section class="sw-beat sw-${esc(b.side ?? 'left')}" data-beat="${i}"${b.id ? ` id="${esc(b.id)}"` : ''}>${b.kicker ? `<p class="sw-kicker">${esc(b.kicker)}</p>` : ''}<${h}>${esc(b.title)}</${h}>${b.text ? `<p class="sw-text">${esc(b.text)}</p>` : ''}${b.html ?? ''}${b.actions?.length ? `<div class="sw-row">${b.actions.map(action).join('')}</div>` : ''}</section>`;
  });
  const rail = (story.rail ?? marks) === false ? '' : `<nav class="sw-rail" aria-label="Parts of the story">${story.beats.map((b, i) => `<button type="button" data-go="${i}" aria-label="${esc(b.title)}"></button>`).join('')}</nav>`;
  const skip = story.embedded ? `<button type="button" class="sw-pill sw-quiet sw-skip" data-skip>${esc(story.skip ?? 'Skip')}</button>` : '';
  const sound = story.sound?.src ? `<button type="button" class="sw-pill sw-quiet sw-sound" data-sound aria-pressed="false">Sound</button>` : '';
  return `<div class="sw-track${button && button !== 'solid' ? ` sw-b-${esc(button)}` : ''}${typeof marks === 'string' ? ` sw-r-${esc(marks)}` : ''}" style="--n:${last};--pace:${Number(story.camera.pace) || 1}"><div class="sw-stage"><canvas aria-hidden="true"></canvas><div class="sw-shade" aria-hidden="true"></div>${beats.join('')}<div class="sw-tags" aria-hidden="true"></div>${rail}${skip}${sound}<div class="sw-load" role="status" aria-label="Loading the scene"><i></i></div></div></div>`;
}
