# story.js: every option

One file, one `export default { … }`. How it looks lives beside it in `theme.js` (`themes.md`). Anything not listed here does nothing, and `lint.mjs` will say so.

## The story

| Key | Values | Default |
|---|---|---|
| `title`, `description` | browser tab, search engines | |
| `lang` | `'en'`, `'de'`… | `'en'` |
| `theme` | `import theme from './theme.js'`, then `theme`: style, camera and worlds, see `themes.md` | |
| `mode` | `'dark'`, `'light'`, `'auto'` (follows `data-theme`, a `.dark`/`.light` class on `<html>`, or the system) | the theme's |
| `camera`, `worlds` | change parts of the theme's for this story, same keys | |
| `palette` | `{ accent: '#hex', colors: ['#hex', …3 to 5] }`, optional `dark` and `light`: `{ bg, fg, dim }` | |
| `fonts` | `{ heading: 'Inter, sans-serif', body: '…' }`. Load the font in the page yourself. `var(--x)` works. | system |
| `world` | the default place, see Worlds | `'studio'` |
| `letters` | how titles arrive, see Letters | `'rise'` |
| `thread` | `{}` or `{ color: '#hex', width: 1 }`: a strand of yarn that links the beats and lights the way. Leave it out if nothing in the story connects. | off |
| `drift` | small things in the air everywhere: `'paper'` or `{ kind, count, color, colors, amount }` | |
| `hero` | one prop that stays for the whole story, with one pose per beat: `{ kind, …, stops: [{}, { at, turn, size }, …] }` | |
| `effects` | `{ fluid: 0.75, glow: 1, grain: 1, glass: 0.6, focus: 1, dots: 0, words: true, gravity: true }`. `dots: 3` draws everything in ordered dither, 3 pixels a cell. | as shown |
| `embedded` | `true` when it sits inside another page | `false` |
| `rail` | `false` hides the dots on the right | |
| `sound` | `{ src: 'calm.mp3', volume: 0.35 }`: adds a Sound button. Never plays by itself. | |

## A beat

```js
{
  id: 'sorted',                 // for links and buttons
  title: 'Until someone sorts it.',
  text: 'One or two short sentences.',
  side: 'right',                // where the words are: 'left' (default), 'right', 'center' (at the bottom)
  world: 'deep', shot: 'low', tint: '#2f6bff', letters: 'blur',
  move: 'crane', hold: 'breathe',   // how the camera comes here, and what it does while people read
  props: [ … ],
  stay: true,                   // the camera stays at the place of the beat before
  actions: [{ label: 'Get it', href: '/download' }, { label: 'Again', go: 0 }],   // go: beat number or id
}
```

Also: `kicker` (a small line above the title), `html` (extra trusted HTML under the text), `ground`, `scenery`, `drift`, `clouds`, `smoke`, `rays`, `sun`, `stars`, `aurora`, `wash`, `paper`, `grid`, `halo`, `bands` (change one value of the world), `mood` / `lightMood` (`{ base, a, b, key }`, all four light colours by hand), `build` and `step` (your own scene, `go-further.md`).

**Tint** is one colour or two. Without it, beats go through `palette.colors`. Set it on purpose: it is the feeling of the beat.

**Worlds**

| | |
|---|---|
| `studio` | clouds of colour in the dark, soft rays. Works for anything. |
| `sky` | real clouds and a low sun: relief, arrival, flight |
| `meadow` | grass that bends under the pointer: home, growth, calm |
| `deep` | under water, rays, bubbles: too much, focus, unknown |
| `frost` | ice crystals and splinters: stuck, kept, waiting |
| `space` | stars and rocks: alone, scale, networks |
| `dunes` | sand and sun: long way, emptiness, patience |
| `aurora` | curtains of light over water: wonder, the turn |
| `lake` | dark reflecting water: night, quiet, thinking |
| `peaks` | a mountain range under stars: effort, distance |
| `gallery` | polished floor and pillars, clean light: one thing, looked at closely |
| `city` | towers in haze: many people, scale, work |
| `forest` | pines and light between them: search, calm, getting lost |
| `page` | flat paper: drawing, print, thinking |
| `before`, `crowd`, `turn`, `after` | the four parts of a story. Each theme has its own places for them. Prefer these: the story can then change its theme. |

`ground`, `scenery` and `drift` with all their options, and places of your own: `themes.md`.

**Shots:** `front`, `left`, `right`, `low` (looks up, feels big), `high`, `top`, `over` (over the shoulder), `close`, `wide`, `hero` (low and near, strong), `long` (far away, flat, calm), `fish` (very near, huge), `tilt` (leaning). Or `[right, up, back, lens, roll]`, like `[0.5, -1, 6, 40, 0]`. Leave it out and the theme's shots follow each other.

**Moves:** `glide`, `crane`, `dive`, `under`, `pull`, `push`, `swing`, `orbit`, `whip`, `roll`, `zoom`. **Holds:** `drift`, `still`, `sway`, `breathe`, `float`, `hand`. Your own: `themes.md`. Give the turn a move no other beat has.

**Letters:** `rise`, `scatter`, `blur`, `flip`, `wave`, `wide`, `drop`, `type`, `slide`, `none`.

## A prop

```js
{ kind: 'key', size: 2.4, at: [0, 0.3, 0], turn: [0, -0.4, 0], enter: 'near', exit: 'rise' }
```

| Key | |
|---|---|
| `at` | `[right, up, towards you]`. The visible room is about 5 wide and 4 high. Several props without `at` spread out by themselves. |
| `turn` | `[x, y, z]` in radians |
| `size` | height or width in the world: 1 small, 2.4 normal, 3.4 large |
| `enter` | `rise`, `drop`, `left`, `right`, `far`, `near`, `turn`, `grow` |
| `exit` | `part` (moves out of the way), `rise`, `sink`, `shrink`, `none` |
| `delay` | 0 to 1, later than the others |
| `then` | later poses, one for each following beat with `stay: true`. Only say what changes. |
| `spin`, `float` | turns a second; how much it bobs (`0` = still) |
| `label` | `'Name'` or `['Name', 'small line']`, a tag under it |
| `href`, `onPress(world)` | makes it something to press |
| `heavy`, `reach`, `face` | how the pointer moves it: 0 to 1; how far away it feels it; how much it turns to look (`0` = not) |
| `lamp` | 0 to 1: gives off light |

**Change during the story:** this is what makes it more than slides.

```js
{ title: 'All mixed up.', props: [{ kind: 'swarm', shape: 'card', form: 'pile', then: [{ form: 'grid' }] }] },
{ title: 'All in place.', stay: true },
```

### Pictures, words, devices

| kind | options |
|---|---|
| `picture` | `image: 'logo.png'` or a drawing. `thick: 0.2` makes a see-through PNG or SVG solid. Pose value `scan` 0 to 1 runs a line of light over it. |
| `print` | the same, as a photo with a white border |
| `word` | `text`, `color`, `thick`: solid 3D letters in the heading font. `size` is the height of the letters. |
| `phone`, `laptop` | `screen: 'shot.png'` or `screen: { draw: 'window', … }`. Laptop pose value `open` 0 to 1. |

**Drawings**, for projects without pictures. Use them as a `kind`, or as `draw` in `picture`, `print` and `screen`. Put real words from the project in.

| | |
|---|---|
| `terminal` | `title`, `lines: ['$ command', '> good', '! warning', '- bad', 'plain']` |
| `code` | `title`, `lines: ['const a = 1']`, `mark: [2]` lights up a line |
| `window` | `title`, `rows: [['Name', 'value', '#dot']]`, `button`, `dark` |
| `chat` | `messages: [['Maya', 'text'], ['me', 'text']]` |
| `receipt` | `title`, `rows: [['Coffee', '3.50']]`, `total: ['Total', '12.40']`, `foot` |
| `ticket` | `title`, `big: 'LIS → OSL'`, `rows: [['Gate', '12']]`, `stub`, `color`, `ink` |
| `note` | `text`, `color` |
| `chart` | `title`, `values`, `labels`, `type: 'bar'` or `'line'`, `big`, `mark`, `dark`. Real numbers only. |
| `card` | `title`, `text`, `color`, `ink` |

### Things

`paperplane`, `parcel`, `server`, `key`, `lock` (pose value `open`), `gear` (turns with the scroll, `dir: -1`), `bulb` (pose value `on`), `book`, `house`, `tree`. Options: `color`, `trim` (second colour: parcel, house), `look` (server, key, lock, gear, book).

`ball`, `cube`, `slab`, `pill`, `coin`, `disc`, `ring`, `knot`, `gem`, `shard`, `cone`, `card`, `paper`, `drop`. Options: `look`, `color`.

`look`: `plastic`, `candy`, `rubber`, `clay`, `paper`, `velvet`, `stone`, `gold`, `steel`, `chrome`, `holo`, `glow`, `glass`.

`card` as a kind is the drawing. For the plain shape write `{ kind: 'shape', shape: 'card' }`.

### Special

| kind | options |
|---|---|
| `swarm` | many of one thing: `shape`, `count` (up to about 250), `form`, `colors`, `look`, `itemSize`, `image` |
| `dots` | thousands of points: `text: 'hello'`, `image: 'logo.png'` or `form`, and another one in `then`. `count`, `colors`, `dot` |
| `rope` | a tangle; pose value `tidy` 0 to 1 pulls it straight |
| `ice` | `inside: { kind: 'key' }`; pose value `melt` 0 to 1 |
| `planet` | `color` (sea), `land` |
| `model` | `src: 'thing.glb'`, `clip: true` plays its animation with the scroll. Check the licence of the file. |

`form`: `scatter`, `grid`, `sphere`, `ring`, `orbit`, `wave`, `stack`, `pile`, `line`, `helix`, `arrow`.

Pose values (`tidy`, `melt`, `open`, `on`, `scan`) go on the prop and in `then`, like `at` and `size`.

Paths of pictures start at the page. Copy pictures next to `story.js`; keep each under about 400 KB.
