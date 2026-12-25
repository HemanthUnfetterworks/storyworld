/** Storyworld's own story, made with storyworld. Why it exists is in `intent`. */
import theme from './theme.js';

const [INK, ORANGE, GREEN, LILAC] = ['#2b4bd8', '#ff6b35', '#2fa36b', '#8d6bff'];

export default {
  title: 'Storyworld: every project has a story',
  description: 'A skill for AI coding tools. It reads your project, finds the story behind it, and builds a 3D website that tells it.',
  theme,
  intent: {
    who: 'somebody who finished a project last night and now has to write its page',
    wants: 'people to feel why they built it, in the ten seconds they give it',
    blocked: 'every page says "Fast. Simple. Powerful.", and theirs now says it too',
    turn: 'the README is read for what only this project can say',
    after: 'a place people walk through, made out of their own story',
    feel: 'alone at night, then wonder, then home',
    next: 'ask their own AI tool for a story',
  },
  thread: { color: ORANGE },
  beats: [
    {
      id: 'built', job: 'hook', means: 'I know this night: it works, and nobody knows it yet', title: 'You built the thing.', text: 'It works. Now it needs a page.', world: 'space', shot: 'front', tint: [INK, '#16205c'], letters: 'blur',
      props: [{ traveller: true, kind: 'laptop', size: 3, enter: 'far', screen: { draw: 'terminal', title: 'your-project', lines: ['$ npm test', '> all tests passed', '$ git push', '> main -> main', '$ _'] } }],
    },
    {
      id: 'same', job: 'trouble', link: 'but', means: 'my page looks like all the others, so nobody will stop', title: 'So the page says this.', text: 'And so does every other page.', world: 'deep', drift: 'paper', shot: 'left', tint: ['#23408f', INK],
      props: [{ traveller: true, kind: 'swarm', shape: 'slab', count: 48, itemSize: 0.62, image: './same.svg', look: 'paper', colors: ['#ffffff'], form: 'grid', then: [{ form: 'scatter' }] }],
    },
    { id: 'behind', job: 'worse', link: 'but', means: 'the words are not wrong, they only hide the person who needed this', stay: true, title: 'Look behind the words.', text: 'Somebody was stuck. Something changed. It is all in there, in the code and the commits.', shot: 'low', tint: [LILAC, INK], letters: 'scatter' },
    {
      id: 'read', job: 'turn', link: 'so', means: 'it is not going to invent anything, it reads what is already there', title: 'It reads the project.', text: 'What it does, what it says, its colours, its pictures. Then it asks who needed this, and why.', world: 'studio', shot: 'front', side: 'right', tint: [LILAC, ORANGE],
      props: [{ traveller: true, kind: 'dots', text: 'README', size: 0.86, at: [-0.35, 0, 0], count: 14000, dot: 0.5, colors: ['#ffffff', ORANGE, '#ffd0a8'], then: [{ form: 'sphere' }] }],
    },
    { id: 'world', job: 'proof', link: 'so', means: 'the same words are now a place, and I can walk around in it', stay: true, title: 'And makes it a world.', text: 'One thread runs through it, from the first problem to the last button.', side: 'right', shot: 'front', tint: [ORANGE, LILAC], letters: 'wave', move: 'around' },
    {
      id: 'touch', job: 'proof', link: 'so', means: 'this is alive, somebody cared about how it feels', title: 'Go on, touch it.', text: 'Things drift and find their way back. The air is a real liquid. Even the words bend.', world: 'sky', shot: 'front', tint: ['#ff8a4c', INK], letters: 'flip',
      props: [
        { kind: 'knot', look: 'glass', size: 1.7, at: [-0.7, 0.7, 0.2], enter: 'turn' }, { kind: 'ball', look: 'gold', size: 0.95, at: [1.25, 1, -0.3] },
        { kind: 'cube', look: 'velvet', color: LILAC, size: 1.05, at: [1.2, -0.85, 0.2] }, { kind: 'ring', look: 'candy', color: ORANGE, size: 1.1, at: [-0.8, -1.15, 0] },
      ],
    },
    {
      id: 'home', job: 'after', link: 'so', means: 'mine could look like this tonight', title: 'What is yours about?', text: 'Say: “Make a 3D story site for this project.”', world: 'meadow', shot: [0, 0.9, 8.2, 37], side: 'center', tint: [GREEN, '#ffb35c'], letters: 'wide',
      props: [{ kind: 'house', size: 2.3, at: [-0.9, 0.05, 0], lamp: 0.7, enter: 'grow' }, { kind: 'tree', size: 1.9, at: [1.3, -0.05, -0.4], enter: 'grow' }],
      actions: [{ label: 'Read the skill', href: '../../skills/storyworld/SKILL.md' }, { label: 'From the start', go: 'built' }],
    },
  ],
};
