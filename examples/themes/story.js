/**
 * One small story for every theme. It only uses the four parts that all themes have (before, crowd, turn, after) and leaves the camera to
 * the theme, so nothing in here changes when the theme does.
 */
export default {
  title: 'Storyworld themes',
  description: 'The same story in ten themes.',
  thread: {},
  beats: [
    { id: 'lost', title: 'A letter without a door.', text: 'Somebody wrote it. Nobody knows where it goes.', world: 'before', props: [{ kind: 'note', text: 'Please bring this to the blue house by the bridge.', size: 2.3, turn: [0.05, -0.35, 0.06], enter: 'far' }] },
    { id: 'pile', title: 'It is not the only one.', text: 'Every evening there are more.', world: 'crowd', side: 'right', props: [{ kind: 'swarm', shape: 'card', look: 'paper', count: 80, itemSize: 0.5, form: 'pile', then: [{ form: 'grid' }] }] },
    { id: 'sort', stay: true, title: 'Then somebody sorts them.', text: 'The same letters, each in its place.', side: 'right' },
    { id: 'key', title: 'One key, one door.', text: 'It turns, and that is all it takes.', world: 'turn', props: [{ kind: 'key', size: 2.6, turn: [0, -0.5, 0.35], enter: 'near' }] },
    { id: 'home', title: 'Somebody is home.', text: 'And the light is on.', world: 'after', side: 'center', props: [{ kind: 'house', size: 2.5, at: [0, -0.2, 0], turn: [0, -0.45, 0], lamp: 0.6, enter: 'grow' }], actions: [{ label: 'Read it again', go: 0 }] },
  ],
};
