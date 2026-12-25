/**
 * Storyworld's own story, made with storyworld. The brief it came from:
 *
 * Who it is for:       somebody who finished a project last night and now has to write its page
 * What hurts before:   the page says "Fast. Simple. Powerful.", like every other page
 * What turns:          the skill reads the project and finds what only this one can say  (scripts/scan.mjs, references/story.md)
 * What is true after:  a place people walk through, made from their own story            (assets/engine)
 * The traveller:       the README: a page among pages, then dots, then a world
 * Colours:             ink blue for before, warm orange for the turn, green for after
 */
const [INK, ORANGE, GREEN, LILAC] = ['#2b4bd8', '#ff6b35', '#2fa36b', '#8d6bff'];

export default {
  title: 'Storyworld: every project has a story',
  description: 'A skill for AI coding tools. It reads your project, finds the story behind it, and builds a 3D website that tells it.',
  theme: 'dark',
  world: 'studio',
  palette: { accent: ORANGE, colors: [INK, LILAC, ORANGE, GREEN] },
  fonts: { heading: 'ui-rounded, "Avenir Next", "Segoe UI", system-ui, sans-serif', body: 'system-ui, sans-serif' },
  thread: { color: ORANGE },
  beats: [
    {
      id: 'built', title: 'You built the thing.', text: 'It works. Now it needs a page.', world: 'space', shot: 'front', tint: [INK, '#16205c'], letters: 'blur',
      props: [{ kind: 'laptop', size: 3, enter: 'far', screen: { draw: 'terminal', title: 'your-project', lines: ['$ npm test', '> all tests passed', '$ git push', '> main -> main', '$ _'] } }],
    },
    {
      id: 'same', title: 'So the page says this.', text: 'And so does every other page.', world: 'deep', drift: 'paper', shot: 'left', tint: ['#23408f', INK],
      props: [{ kind: 'swarm', shape: 'slab', count: 48, itemSize: 0.62, image: './same.svg', look: 'paper', colors: ['#ffffff'], form: 'grid', then: [{ form: 'scatter' }] }],
    },
    { id: 'behind', stay: true, title: 'Look behind the words.', text: 'Somebody was stuck. Something changed. It is all in there, in the code and the commits.', shot: 'low', tint: [LILAC, INK], letters: 'scatter' },
    {
      id: 'read', title: 'It reads the project.', text: 'What it does, what it says, its colours, its pictures. Then it asks who needed this, and why.', world: 'studio', shot: 'front', side: 'right', tint: [LILAC, ORANGE],
      props: [{ kind: 'dots', text: 'README', size: 0.86, at: [-0.35, 0, 0], count: 14000, dot: 0.5, colors: ['#ffffff', ORANGE, '#ffd0a8'], then: [{ form: 'sphere' }] }],
    },
    { id: 'world', stay: true, title: 'And makes it a world.', text: 'One thread runs through it, from the first problem to the last button.', side: 'right', shot: 'front', tint: [ORANGE, LILAC], letters: 'wave' },
    {
      id: 'touch', title: 'Go on, touch it.', text: 'Things drift and find their way back. The air is a real liquid. Even the words bend.', world: 'sky', shot: 'front', tint: ['#ff8a4c', INK], letters: 'flip',
      props: [
        { kind: 'knot', look: 'glass', size: 1.7, at: [-0.7, 0.7, 0.2], enter: 'turn' }, { kind: 'ball', look: 'gold', size: 0.95, at: [1.25, 1, -0.3] },
        { kind: 'cube', look: 'velvet', color: LILAC, size: 1.05, at: [1.2, -0.85, 0.2] }, { kind: 'ring', look: 'candy', color: ORANGE, size: 1.1, at: [-0.8, -1.15, 0] },
      ],
    },
    {
      id: 'home', title: 'What is yours about?', text: 'Say: “Make a 3D story site for this project.”', world: 'meadow', shot: [0, 0.9, 8.2, 37], side: 'center', tint: [GREEN, '#ffb35c'], letters: 'wide',
      props: [{ kind: 'house', size: 2.3, at: [-0.9, 0.05, 0], lamp: 0.7, enter: 'grow' }, { kind: 'tree', size: 1.9, at: [1.3, -0.05, -0.4], enter: 'grow' }],
      actions: [{ label: 'Read the skill', href: '../../skills/storyworld/SKILL.md' }, { label: 'From the start', go: 'built' }],
    },
  ],
};
