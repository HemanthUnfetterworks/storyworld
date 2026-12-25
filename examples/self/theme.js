/**
 * The theme of Storyworld's own site. Everything a theme can hold: skills/storyworld/references/themes.md
 */
export default {
  name: 'Lit thread',
  why: 'The skill follows one thread through a dark project until it finds the story, so one orange line is the only lamp that never goes out.',
  mode: 'dark',
  palette: { accent: '#ff6b35', colors: ['#2b4bd8', '#8d6bff', '#ff6b35', '#2fa36b'] },
  fonts: { heading: 'ui-rounded, "Avenir Next", "Segoe UI", system-ui, sans-serif', body: 'system-ui, sans-serif' },
  /* the camera follows the thread: it swings with it, and circles once where the project turns into a world */
  camera: { move: 'follow', moves: { follow: { turn: 16, up: 0.7, roll: 3 }, around: { turn: 360, up: 1.4, back: 1.6 } } },
};
