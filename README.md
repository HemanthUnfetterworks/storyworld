# Storyworld

**Say "make a 3D story site for this project". Get a world you can scroll through.**

Storyworld is a skill for AI coding tools. It reads your project, finds the story behind it, and builds a cinematic website that tells it: one continuous 3D world with a moving camera, clouds, light, real textures, a thread that runs from the first line to the last button, objects without gravity, air that moves like a liquid under the pointer, and words that bend.

![Six moments from the example site](docs/preview.jpg)

These pictures are Storyworld's own site, made with Storyworld: [`examples/self`](examples/self). It is one [data file](examples/self/story.js).

## Install

**Claude Code**, as a plugin:

```
/plugin marketplace add HemanthUnfetterworks/storyworld
/plugin install storyworld@storyworld
```

**Any tool that reads skills** (`SKILL.md`): copy the folder.

```
git clone https://github.com/HemanthUnfetterworks/storyworld
mkdir -p ~/.claude/skills ~/.agents/skills
cp -r storyworld/skills/storyworld ~/.claude/skills/      # Claude Code
cp -r storyworld/skills/storyworld ~/.agents/skills/      # Codex, Gemini CLI, Copilot CLI and others
```

**Any other model:** give it the folder and say "Read `skills/storyworld/SKILL.md` and follow it."

You need Node 20.19 or newer. For the picture check: Chrome, and once `npm i --prefix ~/.cache/storyworld puppeteer-core`.

## Use

One sentence is enough. It reads the rest from your project:

> make it 3D


Or say more. Every word you say about look, camera or place is kept:

> Add a 3D story to our Next.js site at `/story`. Calm, light colours.

> Tell why we built this, in 3D, under the hero of the landing page.

> A calm site for my bakery. *(no project needed)*

> Like a film noir, with a camera that creeps.

It will not touch your existing home page unless you ask it to.

## Every site gets its own theme

![The same story in ten themes](docs/themes.jpg)

These are the ten starting themes, all telling the **same story file**. A theme holds the style, the camera and the world. The skill starts from one of them and makes it into a theme that only your project has: your colours and fonts, one place and one camera move of your own, and a written reason why it looks like that.

| Theme | Feels like | Camera |
|---|---|---|
| **cinema** | night, haze, coloured lamps | slow, forward |
| **press** | screen-printed poster | walks sideways |
| **blueprint** | white lines on blue paper | swings and climbs |
| **noir** | black and white, one colour left | tilted, hand-held |
| **arcade** | pixels and a neon grid | whips round corners |
| **gallery** | white room, one object | walks round it |
| **garden** | clay, felt, tall grass | rises like a bird |
| **summit** | height lines, copper, snow | climbs |
| **toybox** | cartoon with outlines | hops, close to the floor |
| **tide** | glass and pearl under water | sinks and floats |

Scroll through all of them: `node skills/storyworld/scripts/serve.mjs .`, then open <http://localhost:4321/examples/themes/>.

### Change it yourself

You can ask ("use noir, but with our green"), or do it by hand. Every site has two files: `story.js` is what happens, `theme.js` is how it looks and moves. Run these from this folder:

```bash
cd skills/storyworld/scripts
node theme.mjs                                   # see the themes
node theme.mjs --for "calm app for sleep"        # which ones fit
node new.mjs ~/my-site --theme noir              # a new site
node theme.mjs ~/my-site --from tide --force     # another look for the same story (replaces theme.js)

# mix parts of several, with your own colours and font
node theme.mjs ~/my-site --force --from press --camera noir --world garden --letters tide \
  --accent "#0a7a55" --palette "#0a7a55,#ffb000,#1f5fe0" --font "Inter, sans-serif"
```

**Style**, in `theme.js`:

```js
palette: { accent: '#0a7a55', colors: ['#0a7a55', '#ffb000', '#1f5fe0'] },
type:    { weight: 800, case: 'upper', spacing: '-.03em' },
finish:  { kind: 'print', saturation: 1.2 },                       // film, print, poster, ink, dither, scan
looks:   { felt: { from: 'velvet', roughness: 0.98 } },            // a material of your own
swap:    { steel: 'felt' },                                        // and use it instead of steel
```

**Camera movement:**

```js
camera: {
  travel: 'spiral',                                                // into, down, up, across, spiral, stairs, or your own points
  shots: { door: [3.2, -0.6, 6, 32, -5] },                         // right, up, back, lens, roll
  moves: { leap: { up: 3.4, back: 2, lens: 10 } },                 // how far it leaves the straight way, half way there
  holds: { nervous: { shake: 1.4 } },                              // what it does while people read
  cycle: ['front', 'door', 'low'], move: 'leap', hold: 'nervous',
},
```

It always starts and ends exactly on its shots and always looks at the subject, so a wild move cannot lose the story.

**World building:**

```js
worlds: {
  alley: {
    smoke: 0.8, rays: 0.6,                                         // the air
    ground:  { kind: 'floor', gloss: 0.9, color: '#10131c' },      // 11 grounds
    scenery: { kind: 'block', layout: 'avenue', count: 22, size: [4, 8], color: '#1d2233' },
    drift:   { kind: 'ember', count: 60 },
  },
},
```

Then use them in any beat of `story.js`: `world: 'alley', shot: 'door', move: 'leap'`. For more, a world can be [built in code](skills/storyworld/references/go-further.md). After a change, `node go.mjs ~/my-site` checks everything and takes pictures.

**All options:** [`references/themes.md`](skills/storyworld/references/themes.md). **Made a good one?** A theme is a single file. Pull requests with new themes are welcome, the same page says what they need.

## What happens

1. **It reads.** A script gathers what the project says about itself: README, page copy, messages, colours, fonts, pictures.
2. **It writes a brief.** Who this is for, what hurt before, what turned, what is true after. Every fact names the file it came from.
3. **It makes a theme for this project only**, `theme.js`: look, camera and world, with a reason.
4. **It writes the story**, `story.js`: 5 to 8 moments, each with a place, objects and a few words.
5. **It checks.** One script catches wrong names. Another opens the page in Chrome on desktop and phone sizes and makes contact sheets, so the model can look at its own work and improve it.

## Does it work with any model?

The motion, light and textures live in the engine, not in the model. It is designed so that a small model, which only fills in the data file, still gets smooth motion and good light, and the scripts tell it what is wrong in words. A stronger model finds a better story, looks harder at the pictures, and builds scenes of its own with `build` and `step`.

## What is in the box

- **Themes:** ten to start from, and everything in them can be changed or mixed
- **Camera:** 13 shots, 11 moves, 6 ways to rest, 6 ways through the world, and your own
- **Worlds:** 14 places, 11 grounds, 9 kinds of scenery, 6 picture finishes, each blended into the next
- **Objects:** laptops and phones with live screens, terminals, charts, receipts, paper, swarms, dots that form words, a rope, a globe, houses and trees, your logo as a solid object, your own GLB models
- **Materials** with real grain: clay, velvet, brushed metal, glass, ice, paper, gold…
- **Pointer:** a small fluid simulation that pushes the air, the dots and the words; objects drift away and come back
- **Words:** real HTML, readable by search engines and screen readers, in the page before any script runs
- **Hard to break:** a wrong name or a broken scene of your own is left out and reported by name; the rest of the page goes on
- **Care:** light and dark, phones, reduced motion, a readable page without WebGL, lower quality on slow machines
- **No build step.** Plain files, or React, Next.js, Vite, Astro, Vue, Svelte

## Run the example

```
node skills/storyworld/scripts/serve.mjs .
```

Then open <http://localhost:4321/examples/self/>.

## Good to know

- It pins three.js 0.188.0, because it changes shaders of that version.
- A page is about 1 MB of code (engine 220 KB, three.js 830 KB), roughly 290 KB when the host compresses it. The words show before any of it has loaded.
- Look at the result on a real phone and in Safari before you publish. The check uses Chrome only.
- Stories come from what is in your project. Read them before you publish: you know what is true.

## Licence

MIT. three.js is by the three.js authors, also MIT, and its licence is copied next to it in every site.

How it was made, what every file does and why: [`docs/ABOUT.md`](docs/ABOUT.md).
