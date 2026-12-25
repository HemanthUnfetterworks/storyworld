import theme from './theme.js';

/* The example for everything the pointer can touch, and for pictures inside letters, shapes and masks. The Rialto and Mira are made up. */
export default {
  title: 'The last film at the Rialto',
  description: 'A small cinema closes tonight. Then somebody turns the projector round.',
  theme,
  path: { kind: 'stream', color: '#ffd9a0', color2: '#ff7a4d' },
  pointer: { cursor: 'ring', particles: 'pull', words: 'lift', things: 'push' },
  intent: {
    who: 'Mira, who runs the projector of a street cinema, on its last evening',
    wants: 'to show one more film to a full room',
    blocked: 'nobody comes in any more: four seats are taken',
    turn: 'she turns the projector round and shows the film on the wall outside',
    after: 'the whole street sits down, and the ticket box opens again',
    feel: 'from an empty room to a full street',
    next: 'look at how each of these effects is written',
  },
  beats: [
    {
      job: 'hook', title: 'Tonight is the last film.', text: 'The Rialto closes after this one.', means: 'something loved is about to end',
      mask: { shape: 'letters', text: 'RIALTO', hold: true }, world: 'before', shot: 'close', letters: 'none',
      props: [{ kind: 'picture', image: './film.jpg', size: 4.6, traveller: true, at: [0, 0, 0], turn: [0, 0, 0] }],
    },
    {
      job: 'trouble', link: 'but', title: 'Four seats are taken.', text: 'There are two hundred and ten.', means: 'nobody comes in any more',
      world: 'crowd', shot: 'high', letters: 'blur',
      props: [{ kind: 'swarm', shape: 'slab', form: 'grid', count: 80, look: 'seat', itemSize: 0.34 }, { kind: 'ticket', title: 'Rialto', big: 'ROW 4', rows: [['Tonight', '21:00'], ['Seat', '11']], stub: 'LAST', cut: 'ticket', size: 1.3, at: [0.9, -1, 1.4] }],
    },
    {
      job: 'worse', link: 'so', title: 'The owner takes the sign down.', means: 'it is really over',
      world: 'before', shot: 'low', letters: 'drop',
      props: [{ kind: 'word', text: 'RIALTO', size: 1, look: 'seat', color: '#ffb84d', turn: [0, -0.3, -0.24], enter: 'drop' }],
    },
    {
      job: 'turn', link: 'but', title: 'Then Mira turns the projector round.', means: 'the film goes to the people',
      mask: { shape: 'circle', color: '#0a0608' }, world: 'street', move: 'turnaround', shot: 'wide', fill: './film.jpg',
      props: [{ kind: 'picture', image: './film.jpg', cut: 'torn', size: 2.9, traveller: true, then: [{ at: [0, 0.7, -1.4], size: 0.9 }] }, { kind: 'dots', form: 'scatter', count: 5000, colors: ['#ffd9a0', '#ff8a5c', '#ffffff'], then: [{ form: 'wave' }], at: [0, -0.6, 0.6] }],
    },
    { job: 'proof', link: 'so', stay: true, title: 'The whole street sits down.', text: 'On steps, on crates, on the kerb.', means: 'they always wanted to come', letters: 'wave' },
    {
      job: 'after', link: 'so', title: 'By ten, the box is open.', text: 'The first queue in years.', means: 'the cinema stays, because people came back',
      mask: { shape: 'ink', color: '#ff7a4d' }, world: 'after', letters: 'rise', fill: ['#ffd27a', '#ff7a4d', '#ff5c8a'],
      props: [{ kind: 'picture', image: './film.jpg', cut: { text: 'OPEN' }, thick: 0.3, side: '#ffb84d', size: 0.86, at: [0, 0.2, 0], traveller: true, href: './story.js', hint: 'Read' }],
    },
    {
      job: 'ask', link: 'so', title: 'Take a seat.', text: 'Each effect here is one line in story.js.', means: 'I could make this too', side: 'center',
      mask: 'cells', world: 'after',
      props: [{ kind: 'picture', image: './film.jpg', cut: 'arch', size: 2.7 }],
      actions: [{ label: 'Read the story file', href: './story.js' }, { label: 'Again', go: 0 }],
    },
  ],
  film: { voice: 'no', music: 'warm' },
};
