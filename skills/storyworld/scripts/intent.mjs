/**
 * Is this a story, or a list of features with pictures? Used by lint.mjs and film.mjs.
 * judge(story, { strict, no, hm }) reports. aloud(story) gives the story back as sentences.
 */
import { FILM, INTENT, JOBS } from '../assets/engine/names.js';

const words = (t) => String(t ?? '').trim().split(/\s+/).filter(Boolean);
const flat = (t) => words(t).map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => w.length > 2);
const same = (a, b) => { const [x, y] = [new Set(flat(a)), new Set(flat(b))]; if (!x.size || !y.size) return false; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(x.size, y.size) > 0.7; };
const VERBS = /^(add|allow|automate|block|browse|build|capture|check|choose|collaborate|connect|control|create|customi[sz]e|discover|earn|enable|enjoy|explore|export|focus|get|import|invite|join|keep|launch|learn|make|manage|monitor|organi[sz]e|pay|plan|save|scan|schedule|search|see|send|set|share|split|start|stay|sync|track|try|turn|use|view|watch|work)\b/i;

/** Which beats each prop is in. */
const spans = (story) => story.beats.flatMap((b, k) => (b.props ?? []).map((p) => ({ p, from: k, to: k + (p.then?.length ?? 0) })));
/** What a prop is, without where it stands: two of these that are equal are the same picture again. */
const what = (p) => p.kind ?? 'build';

export function judge(story, { strict, no, hm }) {
  const say = strict ? no : hm;
  const { beats, intent } = story;
  if (!intent) { say('intent is missing: who, wants, blocked, turn, after, feel, next. Without it these are pictures, not a story. See references/story.md.'); if (!strict) return; }
  for (const k of Object.keys(intent ?? {})) if (!(k in INTENT)) no(`intent: "${k}" does nothing. Use: ${Object.keys(INTENT).join(', ')}.`);
  for (const [k, about] of Object.entries(intent ? INTENT : {})) {
    const n = words(intent[k]).length;
    if (!n) say(`intent.${k} is empty: ${about}.`);
    else if (!['feel', 'next'].includes(k) && n < 5) say(`intent.${k}: "${intent[k]}" is too short to mean something. Write ${about}, so that somebody else could film it.`);
  }
  const at = (job) => beats.findIndex((b) => b.job === job);
  beats.forEach((b, i) => {
    const where = `beat ${i}`;
    if (!b.job) say(`${where}: job is missing. What is this beat for? ${Object.keys(JOBS).join(', ')}.`);
    else if (!(b.job in JOBS)) no(`${where}: there is no job "${b.job}". Use one of: ${Object.keys(JOBS).join(', ')}.`);
    if (!b.means) say(`${where}: means is missing. What does the viewer know or feel now, that they did not before this picture?`);
    else if (words(b.means).length < 4) say(`${where}: means "${b.means}" says too little. One full sentence, from the viewer's side.`);
    else if (same(b.means, b.title)) say(`${where}: means only repeats the title. Say what it does to the viewer, or cut the beat.`);
    if (i && !['but', 'so'].includes(b.link)) say(`${where}: link is missing: 'but' (something gets in the way) or 'so' (this happens because of the beat before). If only "and then" fits, the beat does not belong here.`);
    if (b.say && same(b.say, `${b.title} ${b.text ?? ''}`)) hm(`${where}: the voice reads the words on the screen. Let it say what the picture cannot show.`);
  });
  if (beats.every((b) => b.job)) {
    const turns = beats.filter((b) => b.job === 'turn').length;
    const t = at('turn');
    if (turns !== 1) say(`${turns} beats have the job "turn". A story has exactly one: the moment this project changes what happens.`);
    else {
      if (!beats.slice(0, t).some((b) => ['trouble', 'worse', 'want'].includes(b.job))) say('nobody wants or lacks anything before the turn. Show the trouble first, in a moment from somebody\'s day.');
      if (!beats.slice(t + 1).some((b) => ['after', 'proof'].includes(b.job))) say('nothing comes of the turn. Show what is different after it: a moment, not a feature.');
      if (t > beats.length - 2) say('the turn is the last beat. The viewer needs to see what it changed.');
      const [b, a] = [beats[t], beats[t - 1] ?? {}];
      const moves = spans(story).some(({ p, from }) => p.then && t > from && Object.keys(p.then[t - from - 1] ?? {}).some((k) => !['at', 'turn'].includes(k)));
      if (!moves && !b.build && !(b.world && b.world !== a.world) && !(b.tint && JSON.stringify(b.tint) !== JSON.stringify(a.tint) && (b.move || b.shot))) say(`beat ${t}, the turn, looks like the beat before it. Give it another world and light, or let the thing itself change there with "then".`);
    }
  }
  /* one thing that goes through it all */
  const all = spans(story);
  const kept = new Set();
  for (const { p, from, to } of all) if (p.traveller) for (let k = from; k <= to; k++) kept.add(k);
  beats.forEach((b, k) => { if (b.traveller) kept.add(k); });
  if (story.hero?.traveller || story.hero) beats.forEach((_, k) => kept.add(k));
  if (kept.size < Math.min(3, beats.length - 1)) say(`the traveller is in ${kept.size} beats. Choose one thing that is there from trouble to after and changes on the way, and write traveller: true on it wherever it is.`);
  /* does anything ever change, or is it a slide show? */
  if (!all.some(({ p }) => p.then) && !beats.some((b) => b.build || b.step) && !story.hero) say('nothing changes: no prop has "then". Let one thing change while people watch: then: [{ … }] on it, and stay: true on the next beat.');
  let run = 1;
  let worst = [1, 0];
  for (let i = 1; i < beats.length; i++) {
    const [x, y] = [beats[i - 1].props, beats[i].props];
    run = x?.length && y?.length && what(x[0]) === what(y[0]) && !x[0].then && !y[0].then ? run + 1 : 1;
    if (run > worst[0]) worst = [run, i];
  }
  if (worst[0] > 2) { const k = what(beats[worst[1]].props[0]); say(`beats ${worst[1] - worst[0] + 1} to ${worst[1]} each bring another "${k}": that is a slide show. Use one ${k} that stays${/phone|laptop/.test(k) ? " and let its screen change: then: [{ screen: 'next.png', mark: […] }]" : ' and changes with "then"'}, or show what the person sees when they look up from it.`); }
  const doing = beats.filter((b) => VERBS.test(b.title ?? ''));
  if (doing.length > beats.length / 3 && doing.length > 2) hm(`${doing.length} of ${beats.length} titles tell the viewer what to do ("${doing[0].title}"). That is a list of features. Say what happens to the person instead.`);
  /* a whole screenshot on a small screen is only texture */
  for (const { p, from } of all) if (/^(phone|laptop)$/.test(p.kind) && typeof p.screen === 'string' && ![p, ...(p.then ?? [])].some((q) => q.mark || q.focus || q.tap)) hm(`beat ${from}: the ${p.kind} shows a whole screenshot and points at nothing. What on it matters here? mark: [x, y, width, height], focus: [x, y, zoom] or tap: [x, y].`);
  if (story.film) for (const k of Object.keys(story.film)) if (!FILM.includes(k)) no(`film: "${k}" does nothing. Use: ${FILM.join(', ')}.`);
}

/** The story without its pictures, the way somebody would tell it. */
export function aloud(story) {
  return story.beats.map((b, i) => `${String(i).padStart(3)} ${(b.job ?? '?').padEnd(8)}${i ? `${(b.link ?? '???').toUpperCase()} ` : ''}${b.title}${b.means ? `\n             (${b.means})` : ''}`).join('\n');
}
