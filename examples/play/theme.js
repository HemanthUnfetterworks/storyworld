/**
 * The theme of this site and of no other. It started from: cinema. Night, haze and coloured lamps. A slow film camera, warm glow, a little dirt on the glass.
 * Everything it can hold: references/themes.md of the storyworld skill. The story (story.js) can still change any of it for one beat.
 */
export default {
  name: 'Last reel', // what you would call this look
  why: 'A cinema that is dark on purpose, with one lamp and red cloth, so that every change of light is an event', // one sentence: why this project looks like this, and not like its neighbour
  from: 'cinema',

  /* 'dark', 'light', or 'auto' to follow the page and the system */
  mode: 'dark',

  /* accent: buttons and the thread. colors: each beat takes the next one as its light. dark / light: ground and ink */
  palette: { accent: '#ff7a4d', colors: ['#c2314a', '#ff7a4d', '#ffb84d', '#7a4bff'], dark: { bg: '#0b0709', fg: '#fff3e4', dim: '#e2d0c5' } },

  /* load web fonts in the page yourself. The first one a visitor has is used */
  fonts: { heading: '"Avenir Next", "Segoe UI Variable Display", system-ui, sans-serif', body: '"Avenir Next", "Segoe UI", system-ui, sans-serif' },

  /* how titles look. case: 'upper' or 'lower' */
  type: { weight: 700, spacing: '-.03em' },

  /* how titles arrive. Your own: lettering: { hop: (e, dir) => ({ y: (1 - e) * dir, a: e }) }, then letters: 'hop' */
  letters: 'blur',

  /* the lamps, and what they do to things */
  light: { lamps: 'studio' },

  /* the seats of the Rialto: a photo of the cloth, laid on from all sides */
  looks: { seat: { from: 'velvet', image: './velvet.jpg', repeat: 1.4 } },

  /* how the picture is developed: 'film', 'print', 'poster', 'ink', 'dither' or 'scan' */
  finish: { kind: 'film', contrast: 1.06, warmth: 0.12 },
  thread: {},

  /* travel: the way through the world. cycle: the shots, in turn. move: between beats. hold: while people read. Add your own shots, moves and holds here */
  camera: {
    travel: 'into',
    cycle: ['front', 'low', 'left', 'over', 'close', 'high', 'right'],
    move: 'glide',
    hold: 'drift',
    weight: 4.2,
    moves: { reveal: { back: 3.4, up: 1.4, lens: 6 }, turnaround: { turn: 24, back: 2.4, roll: 2 } },
  },

  /* the places. before, crowd, turn and after are the four parts of every story. Add places of your own beside them */
  worlds: {
    before: { from: 'space', smoke: 0.7 },
    crowd: { from: 'deep', drift: { kind: 'paper', count: 34 } },
    turn: { from: 'studio', smoke: 1, rays: 0.8 },
    after: { from: 'meadow' },
    street: { from: 'studio', smoke: 1.1, rays: 0.5, halo: 0.4, ground: { kind: 'floor', gloss: 0.7 } },
  },

  /* what the pointer does, on computers. cursor: normal ring dot glow none. particles: flow part pull swirl none. words: bend lift spread grow glow wave none. things: float push turn none. reveal: none light color */
  pointer: { cursor: 'ring', particles: 'pull', words: 'lift', things: 'push' },
};
