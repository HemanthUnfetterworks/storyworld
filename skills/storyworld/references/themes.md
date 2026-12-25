# Themes: style, camera and world

`story.js` says what happens. `theme.js` says how it looks, how the camera moves and what the world is made of. Change one without touching the other.

**Every site gets a theme of its own.** Two sites made with this skill should not look like sisters. The ten that come with it are places to start from.

```
node scripts/theme.mjs                                  # see them
node scripts/theme.mjs --for "words about the project"  # a hint, not a decision
node scripts/new.mjs <folder> --theme noir --asked "…"  # a new site, after they answered
node scripts/theme.mjs <folder> --from noir --force     # a new look for an old story
```

| Theme | Feels like | Camera |
|---|---|---|
| `cinema` | night, haze, coloured lamps | slow, forward |
| `press` | screen-printed poster, ink dots, big disc | walks sideways, long lens |
| `blueprint` | white lines on blue paper | swings like a compass, climbs |
| `noir` | black and white, one hard lamp | tilted, hand-held |
| `arcade` | pixels, neon grid | whips round corners, winds down |
| `gallery` | white room, one object | walks round it |
| `garden` | clay, felt, tall grass | rises like a bird |
| `summit` | height lines, copper, snow | climbs |
| `toybox` | cartoon with outlines | hops, close to the floor |
| `tide` | glass and pearl under water | sinks and floats |

## Making it theirs

1. **Start** from the theme whose *camera and light* fit the feeling. Colours are easy to change, movement is what people remember.
2. **Mix**, if parts of two fit better: `--from press --camera noir --world garden --letters tide --light arcade --colours summit`.
3. **Colours and fonts** from the project: `--accent "#0a7a55" --palette "#…,#…,#…" --font "Inter, sans-serif"`, or in the file. Ground and ink too (`palette.dark`, `palette.light`).
   Surfaces and mouse in one word each: `--textures soft` (`smooth`, `rich`, `shiny`, `drawn`, `flat`), `--cursor ring`, `--particles part`, `--letters-hover lift`, `--things push`, `--reveal light`, `--mask ink`, or `--pointer calm` for almost nothing.
4. **One place only this story has.** Add it under `worlds`, and use it in the beat that matters most.
5. **One move only this story has.** Add it under `camera.moves`, and use it at the turn.
6. **`name` and `why`.** If the reason would also fit the neighbour's project, go back to 1.

Reasons that hold: *"Couriers ride at night, so there is one lamp and wet ground."* *"The product is a plan before it is a building, so it is drawn, and turns solid at the end."* Reasons that do not: "modern and clean", "it looks premium".

## The file

```js
export default {
  name: 'Night post', why: 'Couriers ride at night, so there is one lamp and wet ground.',
  mode: 'dark',
  palette: { accent: '#ffb000', colors: ['#2b4c9b', '#ffb000', '#7a3b1d'], dark: { bg: '#07090f', fg: '#f7f5ef', dim: '#c9c6bb' } },
  …
  camera: { travel: 'across', cycle: ['low', 'long', 'door'], move: 'ride', hold: 'hand',
    shots: { door: [3.2, -0.6, 6, 32, -5] },
    moves: { ride: { right: 2.4, back: 1, roll: 6 } } },
  worlds: { before: { … }, crowd: { … }, turn: { … }, after: { … },
    alley: { smoke: 0.8, rays: 0.6, ground: { kind: 'floor', gloss: 0.9, color: '#10131c' }, scenery: { kind: 'block', layout: 'avenue', count: 22, color: '#1d2233', size: [4, 8] } } },
};
```

A story takes it with `import theme from './theme.js'` and `theme,`. In the story, `palette`, `fonts`, `letters`, `effects`, `drift`, `thread`, `path`, `camera`, `worlds` and `mode` change parts of it for that story. A beat changes its own part: `shot`, `move`, `hold`, `letters`, `world`, `ground`, `scenery`.

`extends: other` starts from another theme object (or a list of them) and changes what you write. Groups are merged; a single world, shot or look is replaced whole.

### Style

| Key | |
|---|---|
| `mode` | `'dark'`, `'light'`, `'auto'`. Every ready-made theme is tuned for the mode it is set to. If you change it, look at every beat again. `noir` and `arcade` do not suit light: pale things vanish |
| `palette` | `accent`; `colors` (each beat takes the next one); `dark` and `light`: `{ bg, fg, dim }`. Text needs a contrast of 4.5, `lint.mjs` measures it. |
| `air` | `dark` and `light`: `{ base, tint, key }`. The unlit air, how much of the beat's colour gets into it (0 to 1.3), the colour of the main lamp. |
| `fonts` | `heading`, `body`. Load web fonts in the page. |
| `type` | `weight`, `spacing`, `line`, `size` (1 = normal), `case` (`'upper'`, `'lower'`), `style` (`'italic'`), `text` (size of small text) |
| `ui` | `button`: `'solid'`, `'line'`, `'plain'`. `radius`. `rail`: `'dots'`, `'bars'`, `'squares'`, `false` |
| `letters` | `rise`, `scatter`, `blur`, `flip`, `wave`, `wide`, `drop`, `type`, `slide`, `none` |
| `lettering` | your own: `{ hop: (e, dir, r, k) => ({ y: (1 - e) * dir, a: e }) }`. `e` 0 to 1 arrived, `dir` 1 coming or -1 going, `r` three random numbers, `k` place in the line 0 to 1. Returns `x`, `y` (in letters), `r`, `rx` (degrees), `s`, `a`, `blur`. |
| `light` | `lamps`: `'studio'`, `'softbox'`, `'strips'`, `'dusk'`, `'bare'`. `power`, `rim`, `fill`, `shine` (1 = normal), `shadow` (soft edge), `from: [x, y, z]` |
| `finish` | how the picture is developed. `kind`: `'film'`, `'print'` (ink dots), `'poster'` (few flat colours, outlines), `'ink'` (drawn, hatched), `'dither'` (pixels), `'scan'` (screen lines). `size` of its pattern, `amount`, `exposure`, `contrast`, `saturation`, `warmth` (-1 to 1), `vignette`, `fade`, `keep: 'accent'` or a hex (with low `saturation`: only this colour stays), `duotone: ['#dark', '#light', 1]` |
| `effects` | `fluid`, `glow`, `grain`, `glass`, `focus`, `dots`, `words`, `gravity` |
| `looks` | your own materials: `{ felt: { from: 'velvet', roughness: 0.98, color: '#…', surface: [grain, uneven, dents, brushed] } }`. Other keys go to `MeshPhysicalMaterial`. A photo of a real material: `{ linen: { from: 'paper', image: './linen.jpg', repeat: 1.4, relief: 1 } }`. It is laid on from all sides; the picture should tile, be evenly lit and under 400 KB. Use it with `look: 'linen'` or `swap` |
| `swap` | change a material everywhere: `{ steel: 'clay' }` |
| `pointer` | what the mouse does: `{ cursor, particles, words, things, reveal, strength, size }`, see `story-file.md` |
| `mask` | the shape new places open through, see `story-file.md`. Usually better on one beat |

Small words on props cannot be read with `dither`, and are hard to read with `ink`. Put what matters in the title.

### Camera

It always looks at the beat, so no setting can lose it.

| Key | |
|---|---|
| `travel` | the way through the world: `into`, `down`, `up`, `across`, `spiral`, `stairs`; a list `[[0,0,0], [6,1,-9], …]` with one place for each beat that does not `stay`; or `(n, count) => [x, y, z]`. Keep about 9 or more between places. |
| `cycle` | the shots, in turn, for beats without a `shot` |
| `shots` | your own: `[right, up, back, lens, roll]`. A lens of 18 is far and flat, 34 normal, 68 near and strange. |
| `move`, `moves` | how it goes from beat to beat |
| `hold`, `holds` | what it does while people read |
| `weight` | how heavy the scroll feels: 2.5 slow, 4.6, 8 quick |
| `linger` | 0 to 0.95: how long it rests at a beat |
| `pace` | screens of scrolling per beat |
| `distance`, `lens`, `roll` | for all shots at once: factor, factor, degrees |
| `kick`, `follow` | how much speed is felt; how much it follows the pointer |

**Moves:** `glide` (straight), `crane` (up and over), `dive`, `under`, `pull`, `push`, `swing` (part of a circle), `orbit` (once around), `whip`, `roll`, `zoom` (lens against distance). Your own: how far it leaves the straight way at the middle, `{ right, up, back, lens, roll, turn, snap }`. `turn` in degrees around the subject, `snap` 0 to 1 waits and then goes. It always starts and ends exactly on the shots.

Or a function of the way, 0 to 1: `(k) => ({ up: Math.sin(k * Math.PI) * 3, roll: Math.sin(k * Math.PI * 2) * 8 })`.

**Holds:** `drift`, `still`, `sway`, `breathe`, `float`, `hand`. Your own: `{ right, up, back, turn, roll, rate, shake }`, or a function of the seconds.

Moves and holds are off for visitors who ask for less motion.

### World

`worlds` holds places by name. A beat goes there with `world: 'alley'`. Every theme has the same four, so that stories can change theme: `before`, `crowd`, `turn`, `after`. A place is:

| | |
|---|---|
| `from` | start from another place and change a part |
| air | `smoke` (clouds of colour), `rays`, `sun`, `stars`, `aurora`, `wash` (clean run of colour), `paper`, `grid` (drawn lines), `halo` (big disc), `bands` (flat strips): 0 to about 1.5 |
| `clouds` | real clouds to fly through, 0 to 1 |
| `ground` | a name or `{ kind, color, color2, height, scale, gloss, line, lines, density, y }`. Kinds: `grass`, `crystals`, `dunes`, `water`, `floor`, `hills`, `peaks`, `steps`, `snow`, `grid`, `contours` |
| `scenery` | what stands around: a name, `{ … }` or a list. `kind`: `pillar`, `block`, `pine`, `stone`, `arch`, `reed`, `plinth`, `monolith`, `dome`, or any shape. `layout`: `field`, `avenue`, `skyline`, `ring`, `sky`. `count`, `size: [from, to]`, `width`, `color`, `colors`, `look`, `clear` (room around the subject), `far`, `lean`, `seed` |
| `drift` | in the air: `bubble`, `splinter`, `rock`, `paper`, `leaf`, `petal`, `coin`, `pixel`, `bead`, `snow`, `ember`, any shape, or `{ kind, count, color, colors, look, amount }` |
| `build(kit)`, `step(now)` | a place made by hand, see `go-further.md`. In `step`, `enter` says how much of it is there. |

Set `smoke: 0` when you use `wash`, `paper`, `grid` or `bands`, or the clouds hide them.

## If something in a theme is wrong

The page goes on without it: another shot, no scenery, the plain move. The console says `[storyworld] … was left out`, `check.mjs` reports it as FAIL, and `lint.mjs` finds most of it before that.

## Sharing one

A theme is one file. Copy `theme.js` into another site and give it a new `name` and `why`. To add one to this project: put it in `assets/themes/` with `about` (one line) and `fits` (words people use), and add it to the list in `examples/themes/index.html`. It must have the four places, and pass `check.mjs` there. Use system fonts, no pictures, nothing copied from another site.
