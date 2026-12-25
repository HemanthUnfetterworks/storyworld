#!/usr/bin/env node
/**
 * The bones of a story. Every shape has a trouble, one turn, one thing that goes through it all and changes, and places to fill in.
 *   node shapes.mjs              what there is, and when each one fits
 *   node new.mjs <folder> --shape knot
 * lint.mjs refuses a story that still says TODO.
 */
import { pathToFileURL } from 'node:url';

const T = (s) => `'TODO: ${s.replace(/'/g, "\\'")}'`;
const beat = (job, link, title, means, rest) => `    {
      job: '${job}',${link ? ` link: '${link}',` : ''}
      title: ${T(title)},
      text: ${T('one fact the picture cannot show, or delete this line')},
      means: ${T(means)},
      ${rest.trim().replace(/\n/g, '\n  ')}
    },`;

/** name: [when it fits, the traveller, the beats] */
export const SHAPES = {
  person: ['An app or service, and somebody with a problem on an ordinary day. The one to take when you are not sure.', 'the thing in their hand: a bill, a message, a note, an alarm', [
    beat('hook', '', 'the moment, as they would say it. "Dinner was €184."', 'what the viewer recognises from their own life', `world: 'before',
    /* a thing from that person's life, NOT the app. note, receipt, chat, ticket, card, print */
    props: [{ traveller: true, kind: 'note', text: ${T('what is really written on it')}, size: 2.4, enter: 'near' }],`),
    beat('trouble', 'but', 'what gets in the way. "Two of us only had drinks."', 'why this is unfair, late, lost or lonely', `world: 'crowd', side: 'right', move: 'push',
    props: [{ traveller: true, kind: 'chat', messages: [[${T('a name')}, ${T('what they really write')}], ['me', ${T('the answer')}]], size: 2.8 }],`),
    beat('worse', 'so', 'what it costs them if nothing changes', 'the small shame, loss or tiredness that follows', `world: 'crowd', shot: 'low',
    props: [{ traveller: true, kind: 'swarm', shape: 'paper', look: 'paper', count: 70, itemSize: 0.5, form: 'pile' }],`),
    beat('turn', 'but', 'what they do now. One action, not a feature', 'the relief of seeing that there is another way', `world: 'turn', move: 'crane', letters: 'blur',
    /* ONE phone. It stays, and its screen changes because a finger pressed it. Screenshots: 'name.png' beside this file */
    props: [{ kind: 'phone', size: 3.2, enter: 'rise',
      screen: { draw: 'app', title: ${T('the screen before they press')}, rows: [[${T('a real row')}, ${T('its value')}]], button: ${T('what they press')} },
      tap: 'button',
      then: [{ screen: { draw: 'app', title: ${T('the screen after')}, rows: [[${T('what changed')}, ${T('its new value')}]] }, mark: 'row 1' }] }],`),
    beat('proof', 'so', 'what the screen now says about their problem', 'that the trouble from beat 1 is really gone, and why it can be trusted', `stay: true,`),
    beat('after', 'so', 'where they are now, with the phone put away', 'the feeling they get back', `world: 'after', side: 'center', shot: 'wide',
    /* the thing from the first beat again, changed */
    props: [{ traveller: true, kind: 'note', text: ${T('the same note, and what it says now')}, size: 2.2, lamp: 0.4 }],
    actions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  journey: ['Something goes in at one end and comes out at the other: delivery, payments, build tools, publishing.', 'the thing that is sent', [
    beat('hook', '', 'the thing, alone, with somewhere to be', 'what is at stake for whoever sent it', `world: 'before',\nprops: [{ traveller: true, kind: 'paperplane', size: 2.8, enter: 'far' }],`),
    beat('trouble', 'but', 'where it gets stuck', 'how easily it is lost', `world: 'crowd', side: 'right', shot: 'low',\nprops: [{ traveller: true, kind: 'swarm', shape: 'paper', look: 'paper', count: 90, itemSize: 0.5, form: 'scatter', then: [{ form: 'line' }] }],`),
    beat('turn', 'but', 'what takes it by the hand', 'that somebody, or something, looks after it now', `stay: true, side: 'right', shot: 'over', move: 'swing',`),
    beat('proof', 'so', 'the sign that it is on its way: a real message or status', 'that it can be followed', `world: 'turn', shot: 'close',\nprops: [{ kind: 'terminal', title: ${T('where this is seen')}, lines: [${T('a real line')}, ${T('the line that says it worked')}], size: 2.6 }],`),
    beat('after', 'so', 'it arrives, at somebody', 'why it mattered', `world: 'after', side: 'center', move: 'crane',\nprops: [{ traveller: true, kind: 'parcel', size: 1.5, at: [0.9, -0.5, 0.6] }, { kind: 'house', size: 2.5, lamp: 0.6, at: [-0.7, -0.2, 0], enter: 'grow' }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  order: ['Too much of something, everywhere: search, databases, inboxes, planners, notes.', 'one of the many, always the brightest', [
    beat('hook', '', 'one of them, seen closely', 'that it matters to somebody', `world: 'before', shot: 'close',\nprops: [{ traveller: true, kind: 'note', text: ${T('one real entry, message or file name')}, size: 2.2, enter: 'near' }],`),
    beat('trouble', 'but', 'how many there are now', 'the tiredness of looking', `world: 'crowd', side: 'right', shot: 'wide',\nprops: [{ traveller: true, kind: 'swarm', shape: 'card', look: 'paper', count: 130, itemSize: 0.45, form: 'pile', then: [{ form: 'scatter' }, { form: 'grid' }] }],`),
    beat('worse', 'so', 'what goes missing in there', 'the one that was needed, and when', `stay: true, side: 'right', shot: 'low', hold: 'hand',`),
    beat('turn', 'but', 'what puts them in their place', 'that nobody had to do it by hand', `stay: true, side: 'right', shot: 'over', move: 'crane', tint: ${T('a hex colour: the light of the turn')},`),
    beat('after', 'so', 'the one they needed, found', 'the quiet afterwards', `world: 'after', side: 'center',\nprops: [{ traveller: true, kind: 'note', text: ${T('the same note as in the first beat')}, size: 2.2, lamp: 0.5 }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  knot: ['Everything hangs on everything: debts, dependencies, schedules, contracts, cables.', 'the rope', [
    beat('hook', '', 'how it began: small and friendly', 'that nobody meant it to get like this', `world: 'before',\nprops: [{ traveller: true, kind: 'receipt', title: ${T('from where')}, rows: [[${T('what')}, ${T('how much')}]], size: 2.5 }],`),
    beat('trouble', 'but', 'what it is by now', 'that pulling one end makes it worse', `world: 'crowd', side: 'right',\nprops: [{ traveller: true, kind: 'rope', size: 3, tidy: 0, then: [{ tidy: 0.12 }, { tidy: 1 }] }],`),
    beat('worse', 'so', 'who is not talking about it', 'what it does to people', `stay: true, side: 'right', shot: 'close', hold: 'hand',`),
    beat('turn', 'but', 'what pulls it straight', 'how little is left when it is worked out', `stay: true, side: 'right', shot: 'front', move: 'orbit',`),
    beat('after', 'so', 'what is possible again', 'lightness', `world: 'after', side: 'center',\nprops: [{ traveller: true, kind: 'ticket', title: ${T('what it is for')}, big: ${T('the next thing they do together')}, size: 2 }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  locked: ['It is yours, but you cannot get at it: privacy, export, ownership, access, old files.', 'the thing in the ice', [
    beat('hook', '', 'what is theirs', 'why it belongs to them', `world: 'before',\nprops: [{ traveller: true, kind: 'key', size: 2.2 }],`),
    beat('trouble', 'but', 'who really holds it', 'the cold feeling of asking for your own things', `world: 'frost', side: 'right',\nprops: [{ traveller: true, kind: 'ice', inside: { kind: 'key' }, size: 2.6, melt: 0, then: [{ melt: 1 }] }],`),
    beat('turn', 'but', 'what they do to get it back', 'that it was possible all along', `stay: true, side: 'right', shot: 'close', move: 'push', tint: ${T('a hex colour: warm')},`),
    beat('proof', 'so', 'the real screen, file or command that shows it is theirs', 'that this is not a promise', `world: 'turn',\nprops: [{ kind: 'terminal', title: ${T('where')}, lines: [${T('a real command')}, ${T('its real answer')}], size: 2.6 }],`),
    beat('after', 'so', 'it is home', 'safety', `world: 'after', side: 'center',\nprops: [{ kind: 'house', size: 2.4, lamp: 0.7, at: [-0.5, -0.2, 0], enter: 'grow' }, { traveller: true, kind: 'key', size: 1.1, at: [1.3, -0.4, 0.6] }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  spread: ['A small act reaches many: open source, publishing, learning, communities, giving.', 'the first one', [
    beat('hook', '', 'one person, one small thing', 'how small it was', `world: 'before', shot: 'wide',\nprops: [{ traveller: true, kind: 'bulb', size: 1.6, on: 1 }],`),
    beat('trouble', 'but', 'nobody sees it', 'the loneliness of making something', `world: 'crowd', side: 'right', shot: 'long',\nprops: [{ traveller: true, kind: 'dots', form: 'scatter', size: 1, count: 9000, then: [{ form: 'sphere' }] }],`),
    beat('turn', 'but', 'how it reaches the next person', 'that one is enough to start', `stay: true, side: 'right', shot: 'front', move: 'pull',`),
    beat('proof', 'so', 'what came back: a real message, number or change', 'that it was worth it', `world: 'turn',\nprops: [{ kind: 'chat', messages: [[${T('who')}, ${T('what they wrote')}]], size: 2.6 }],`),
    beat('after', 'so', 'where it is now', 'wonder', `world: 'after', side: 'center', move: 'crane',\nprops: [{ traveller: true, kind: 'planet', size: 2.6 }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
  closer: ['One object or one screen that rewards a close look: hardware, a single tool, a craft.', 'the object itself', [
    beat('hook', '', 'the object, far away and ordinary', 'that they have seen a hundred like it', `world: 'before', shot: 'long',\nprops: [{ traveller: true, kind: 'phone', size: 3.2, screen: { draw: 'app', title: ${T('what everyone sees')}, rows: [[${T('a row')}, ${T('a value')}]] }, then: [{ focus: 'row 1' }, { screen: { draw: 'app', title: ${T('what is behind it')}, rows: [[${T('a row')}, ${T('a value')}]] }, mark: 'row 1' }] }],`),
    beat('trouble', 'but', 'what is wrong with the usual ones, right there', 'that they had stopped noticing', `stay: true, shot: 'close', move: 'push',`),
    beat('turn', 'but', 'what this one does there instead', 'the detail that was decided for them', `stay: true, shot: 'right', move: 'orbit',`),
    beat('after', 'so', 'where it is when it is not needed', 'calm', `world: 'after', side: 'center', shot: 'wide',\nprops: [{ traveller: true, kind: 'phone', size: 2, turn: [-1.2, 0, 0.2], at: [0, -0.6, 0], screen: { draw: 'note', text: ${T('one line')} } }],\nactions: [{ label: ${T('the real next step')}, href: ${T('its address')} }],`),
  ]],
};

export function shape(name) {
  const s = SHAPES[name];
  if (!s) throw new Error(`There is no shape "${name}". Use one of: ${Object.keys(SHAPES).join(', ')}.`);
  return `/**
 * What happens. How it looks is theme.js. Every option: references/story-file.md
 * Shape "${name}": ${s[0]}
 * The traveller here: ${s[1]}.
 *
 * Replace every TODO, starting with intent. Then change anything: beats, objects, worlds. Keep the trouble, the one turn, and the
 * thing that goes through it all (traveller: true). lint.mjs says what is missing.
 */
import theme from './theme.js';

export default {
  title: ${T('for the browser tab: the name, and what is different because of it')},
  description: ${T('one sentence for search engines')},
  theme,
  /* what leads from one moment to the next: a thread of yarn, or, instead, a way the camera travels along: path: 'lines' ('ribbon', 'stream', 'steps') */
  thread: {},
  /* the reason this exists. Nobody sees it; every picture has to serve it */
  intent: {
    who: ${T('one person on one day. "Lina, who paid for six people on Friday"')},
    wants: ${T('what they are trying to do')},
    blocked: ${T('what stands in the way, as a moment, not a category')},
    turn: ${T('what this project does about it, as an action')},
    after: ${T('what is different: something you could film')},
    feel: ${T('from which feeling to which feeling')},
    next: ${T('what the viewer does when it ends')},
  },
  beats: [
${s[2].join('\n')}
  ],
};
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) for (const [n, [when, what]] of Object.entries(SHAPES)) console.log(`${n.padEnd(9)}${when}\n         goes through it all: ${what}\n`);
