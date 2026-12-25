/**
 * The story of the site is this file, its look is theme.js. After changing words: node scripts/new.mjs <folder> --words
 * Everything a story can hold: references/story-file.md
 *
 * This starter tells a tiny made-up story, so that you can see how the parts fit. Replace all of it.
 */
import theme from './theme.js';

export default {
  title: 'Starter: letters that find their way',
  description: 'A starter story.',
  theme,
  thread: {},
  beats: [
    {
      /* before, crowd, turn and after are places every theme has */
      id: 'start', title: 'A letter with no address.', text: 'Every day some mail has nowhere to go.', world: 'before',
      props: [{ kind: 'paperplane', size: 2.9, turn: [0.5, 0.9, -0.2], enter: 'far' }],
    },
    {
      id: 'pile', title: 'It ends up in a pile.', text: 'Nobody opens it. Nobody sends it back.', world: 'crowd', side: 'right',
      props: [{ kind: 'swarm', shape: 'paper', look: 'paper', count: 90, itemSize: 0.55, form: 'pile', then: [{ form: 'grid' }] }],
    },
    { id: 'sorted', stay: true, title: 'Until someone sorts it.', text: 'The same letters, one for each door.', side: 'right' },
    {
      id: 'home', title: 'And it gets home.', text: 'One letter, one door, one light on.', world: 'after', side: 'center', move: 'crane',
      props: [{ kind: 'house', size: 2.6, at: [0, -0.3, 0], turn: [0, -0.4, 0], enter: 'grow', lamp: 0.6 }],
      actions: [{ label: 'Start again', go: 0 }],
    },
  ],
};
