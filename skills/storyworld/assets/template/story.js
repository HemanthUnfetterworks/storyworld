/**
 * The whole site is this file. Run `node scripts/new.mjs <folder> --words` after changing any words.
 * Everything it can hold: references/story-file.md
 *
 * This starter tells a tiny made-up story, so that you can see how the parts fit. Replace all of it.
 */
export default {
  title: 'Starter: letters that find their way',
  description: 'A starter story.',
  theme: 'dark', // 'dark', 'light', or 'auto' to follow the page
  world: 'studio',
  letters: 'rise',
  palette: { accent: '#ff7a45', colors: ['#2f6bff', '#ff7a45', '#7a4dff', '#23b88f'] },
  fonts: { heading: 'ui-rounded, "Avenir Next", system-ui, sans-serif', body: 'system-ui, sans-serif' },
  thread: {},
  drift: { kind: 'paper', count: 40 },
  beats: [
    {
      id: 'start', title: 'A letter with no address.', text: 'Every day some mail has nowhere to go.', shot: 'front', world: 'sky',
      props: [{ kind: 'paperplane', size: 2.9, turn: [0.5, 0.9, -0.2], enter: 'far' }],
    },
    {
      id: 'pile', title: 'It ends up in a pile.', text: 'Nobody opens it. Nobody sends it back.', shot: 'low',
      props: [{ kind: 'swarm', shape: 'paper', look: 'paper', colors: ['#f7f1e3', '#ffd9b8', '#cfe0ff'], count: 90, itemSize: 0.55, form: 'pile', then: [{ form: 'grid' }] }],
    },
    { id: 'sorted', stay: true, title: 'Until someone sorts it.', text: 'The same letters, one for each door.', shot: 'over', side: 'right' },
    {
      id: 'home', title: 'And it gets home.', text: 'One letter, one door, one light on.', world: 'meadow', shot: 'high', side: 'center',
      props: [{ kind: 'house', size: 2.6, at: [0, -0.3, 0], turn: [0, -0.4, 0], enter: 'grow', lamp: 0.6 }],
      actions: [{ label: 'Start again', go: 0 }],
    },
  ],
};
