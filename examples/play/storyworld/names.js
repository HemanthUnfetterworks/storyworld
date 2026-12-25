/**
 * Every name a story or theme can use, in one place and without three.js, so the page, the scripts and the scene agree.
 * A theme can add its own shots, moves, holds, worlds, looks and letters: see resolve.js.
 */

/** Camera at a beat, from the thing it looks at: [right, up, back, lens in degrees, roll in degrees]. */
export const SHOTS = {
  front: [0, 0.1, 7.9, 34], left: [-3.4, 0.6, 7.1, 34], right: [3.4, 0.6, 7.1, 34], low: [-0.8, -1.25, 7.2, 37], high: [0.5, 2.7, 7, 36], top: [0, 5.6, 5.4, 35],
  close: [0.3, 0.1, 5.4, 34], wide: [0, 0.6, 10.4, 38], hero: [-1.2, -1.5, 5.3, 50], over: [2.6, 2.6, 6.4, 36],
  /* a long lens far away: flat and calm. A fisheye close by: huge and strange. Tilted: something is wrong. */
  long: [0.4, 0.5, 15.5, 18], fish: [-0.5, -0.7, 3.9, 68], tilt: [-1.8, -0.9, 6.4, 40, 9],
};
export const CYCLE = ['front', 'left', 'low', 'over', 'close', 'high', 'right', 'wide'];

/**
 * How the camera travels from the beat before to this one. Values are the furthest it leaves the straight way, half way there:
 * right, up, back in world units; lens and roll in degrees; turn: degrees around the thing it looks at (360 is a whole circle).
 * snap 0..1: waits, then goes. Every move is nothing at both ends, so it can never miss its mark.
 */
export const MOVES = {
  glide: {}, crane: { up: 2.7, back: 1.4 }, dive: { up: 3.6, back: -1.2, lens: 8 }, under: { up: -1.7, back: 0.6, lens: 5 }, pull: { back: 5.5, up: 0.7 }, push: { back: -2.4, lens: 12 },
  swing: { turn: 58, up: 0.5 }, orbit: { turn: 360, up: 0.9, back: 1.2 }, whip: { turn: -46, roll: 5, snap: 0.85, lens: 7 }, roll: { roll: 24, turn: 18 }, zoom: { back: -3.4, lens: 27 },
};
/** What the camera does while people read. rate: speed. shake: a hand holding it. All of it stops for visitors who ask for less motion. */
export const HOLDS = {
  drift: { right: 0.05, up: 0.04 }, still: {}, sway: { turn: 5, up: 0.08, rate: 0.6 }, breathe: { back: 0.32, up: 0.05, rate: 0.7 }, float: { right: 0.2, up: 0.22, roll: 0.9, rate: 0.8 }, hand: { shake: 1 },
};
/** The way the camera travels along between beats (`path` in the story). None of them is a real road. */
export const PATHS = ['lines', 'ribbon', 'stream', 'steps'];
export const PATH_KEYS = ['kind', 'color', 'color2', 'width', 'bend', 'height', 'y', 'ride', 'speed', 'amount', 'shape', 'look'];
export const TRAVELS = ['into', 'down', 'up', 'across', 'spiral', 'stairs'];

/**
 * Where a beat takes place. The air: smoke (clouds of colour), rays (light from above), sun (a sky with a low sun), stars, aurora,
 * wash (a clean run of two colours), paper (flat, with fibres), grid (drawn lines), halo (one big disc behind the subject), bands (flat strips).
 * ground stands under the props. scenery stands around them. drift hangs in the air. clouds are flown through.
 */
export const WORLDS = {
  studio: { smoke: 1, rays: 0.25 },
  sky: { smoke: 0.6, sun: 0.9, clouds: 1 },
  meadow: { smoke: 0.7, sun: 0.75, ground: 'grass' },
  deep: { smoke: 0.7, rays: 1.5, drift: 'bubble' },
  frost: { smoke: 0.8, rays: 1, ground: 'crystals', drift: 'splinter' },
  space: { smoke: 0.55, stars: 1, drift: 'rock' },
  dunes: { smoke: 0.5, sun: 0.85, ground: 'dunes' },
  aurora: { smoke: 0.5, stars: 0.6, aurora: 1, ground: 'water' },
  lake: { smoke: 0.8, rays: 0.3, ground: 'water' },
  peaks: { smoke: 0.6, stars: 0.5, ground: 'peaks' },
  gallery: { smoke: 0, wash: 1, ground: 'floor', scenery: { kind: 'pillar', layout: 'avenue', count: 10 } },
  city: { smoke: 0.7, ground: 'floor', scenery: { kind: 'block', layout: 'skyline', count: 46 } },
  forest: { smoke: 0.9, rays: 0.9, ground: 'hills', scenery: { kind: 'pine', layout: 'field', count: 46 } },
  page: { smoke: 0, paper: 1 },
  /* four parts every story has. Themes give them their own places, so a story written with these can change its theme freely. */
  before: { from: 'space' }, crowd: { from: 'deep' }, turn: { from: 'studio' }, after: { from: 'meadow' },
};
export const ROLES = ['before', 'crowd', 'turn', 'after'];
export const AIR = ['smoke', 'rays', 'sun', 'stars', 'aurora', 'wash', 'paper', 'grid', 'halo', 'bands'];
export const WORLD_KEYS = [...AIR, 'clouds', 'ground', 'scenery', 'drift'];
export const GROUNDS = ['grass', 'crystals', 'dunes', 'water', 'floor', 'hills', 'peaks', 'steps', 'snow', 'grid', 'contours'];
export const GROUND_KEYS = ['kind', 'color', 'color2', 'height', 'scale', 'gloss', 'lines', 'line', 'density', 'y'];
export const SCENERY = ['pillar', 'block', 'pine', 'stone', 'arch', 'reed', 'plinth', 'monolith', 'dome'];
export const LAYOUTS = ['field', 'avenue', 'skyline', 'ring', 'sky'];
export const SCENERY_KEYS = ['kind', 'layout', 'count', 'look', 'color', 'colors', 'size', 'width', 'seed', 'clear', 'far', 'lean'];

export const OBJECTS = ['paperplane', 'parcel', 'server', 'key', 'lock', 'gear', 'bulb', 'book', 'house', 'tree'];
export const SHAPES = ['ball', 'cube', 'slab', 'pill', 'coin', 'disc', 'ring', 'knot', 'gem', 'shard', 'cone', 'card', 'paper', 'drop'];
export const FORMS = ['scatter', 'grid', 'sphere', 'ring', 'orbit', 'wave', 'stack', 'pile', 'line', 'helix', 'arrow'];
export const LOOKS = ['plastic', 'candy', 'rubber', 'clay', 'paper', 'velvet', 'stone', 'gold', 'steel', 'chrome', 'holo', 'glow', 'glass'];
export const DRIFTS = ['bubble', 'splinter', 'rock', 'paper', 'leaf', 'petal', 'coin', 'pixel', 'bead', 'snow', 'ember'];
export const LETTERS = ['rise', 'scatter', 'blur', 'flip', 'wave', 'wide', 'drop', 'type', 'slide', 'none'];
export const FINISHES = ['film', 'dither', 'print', 'poster', 'ink', 'scan'];
export const LAMPS = ['studio', 'softbox', 'strips', 'dusk', 'bare'];
export const BUTTONS = ['solid', 'line', 'plain'];
export const ENTERS = ['rise', 'drop', 'left', 'right', 'far', 'near', 'turn', 'grow'];
export const EXITS = ['part', 'rise', 'sink', 'shrink', 'none'];

/** What the pointer does. The first of each is what happens without choosing. All of it is off on touch screens, in films, and for visitors who ask for less motion. */
export const POINTER = {
  cursor: ['normal', 'ring', 'dot', 'glow', 'none'],           // the pointer itself
  particles: ['flow', 'part', 'pull', 'swirl', 'none'],         // dots, swarms, dust, drift, grass, the thread
  words: ['bend', 'lift', 'spread', 'grow', 'glow', 'wave', 'none'], // the letters of the title
  things: ['float', 'push', 'turn', 'none'],                    // props
  reveal: ['none', 'light', 'color'],                           // the picture is dark, or grey, except round the pointer
};
/** Settings of a theme for each answer to "what should the surfaces be like?" (theme.mjs --textures). Your own picture: looks: { linen: { from: 'paper', image: './linen.jpg' } } */
export const TEXTURES = {
  smooth: { swap: { stone: 'plastic', clay: 'plastic', velvet: 'plastic' }, finish: { kind: 'film' }, effects: { grain: 0.4 } },
  soft: { swap: { plastic: 'clay', candy: 'velvet', steel: 'clay', stone: 'clay' }, light: { lamps: 'softbox', shadow: 9 }, effects: { grain: 0.8 } },
  rich: { swap: { plastic: 'velvet', candy: 'stone', rubber: 'stone' }, light: { shine: 1.2 }, effects: { grain: 1.2 } },
  shiny: { swap: { plastic: 'candy', clay: 'candy', stone: 'chrome', rubber: 'glass' }, light: { lamps: 'strips', shine: 1.3 }, effects: { glow: 1.1 } },
  drawn: { finish: { kind: 'ink' }, swap: { chrome: 'paper', gold: 'paper' } },
  flat: { finish: { kind: 'poster' }, swap: { chrome: 'plastic', gold: 'plastic', velvet: 'plastic' }, effects: { grain: 0, glow: 0.4 } },
};
/** Shapes a new place opens through (`mask` on a beat). Or the path of a picture: its shape is used. */
export const MASKS = ['circle', 'diamond', 'blinds', 'bars', 'cells', 'ink', 'letters', 'none'];
export const MASK_KEYS = ['shape', 'text', 'color', 'hold', 'size'];
/** Shapes a picture can be cut into (`cut` on picture and print). */
export const CUTS = ['circle', 'arch', 'heart', 'star', 'hexagon', 'drop', 'blob', 'torn', 'ticket'];

/** What a beat is for. A story needs a want or a trouble, then exactly one turn, then what is different. */
export const JOBS = { hook: 'why anyone stops', want: 'what somebody is trying to do', trouble: 'what gets in the way', worse: 'what that costs', turn: 'the one thing that changes everything', proof: 'how we know it is true', after: 'what is different now', ask: 'what to do next' };
export const INTENT = { who: 'one person on one day', wants: 'what they are trying to do', blocked: 'what stands in the way', turn: 'what this project does about it, as an action', after: 'what is different, as a moment you could film', feel: 'from which feeling to which feeling', next: 'what the viewer does when it ends' };
export const FILM = ['size', 'seconds', 'fps', 'voice', 'music', 'captions', 'end', 'bpm', 'mode'];

/** Everything a theme can hold. */
export const THEME = {
  name: 0, why: 0, about: 0, fits: 0, from: 0, extends: 0, mode: 0, letters: 0, drift: 0, world: 0,
  palette: ['accent', 'colors', 'dark', 'light'],
  air: ['dark', 'light'],
  fonts: ['heading', 'body'],
  type: ['weight', 'spacing', 'line', 'size', 'case', 'style', 'text'],
  ui: ['button', 'radius', 'rail'],
  light: ['lamps', 'power', 'from', 'rim', 'fill', 'shine', 'shadow'],
  finish: ['kind', 'size', 'amount', 'exposure', 'contrast', 'saturation', 'warmth', 'vignette', 'duotone', 'fade', 'keep'],
  effects: ['fluid', 'glow', 'grain', 'glass', 'focus', 'dots', 'words', 'gravity'],
  camera: ['travel', 'cycle', 'shots', 'moves', 'move', 'holds', 'hold', 'weight', 'pace', 'linger', 'distance', 'lens', 'roll', 'kick', 'follow'],
  pointer: [...Object.keys(POINTER), 'strength', 'size'], mask: 0,
  worlds: 0, looks: 0, swap: 0, lettering: 0, thread: 0, path: PATH_KEYS,
};
