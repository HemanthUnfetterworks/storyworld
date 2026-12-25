# Storyworld

**Say "make a 3D story site for this project", or "make a launch video". It asks whether to take care of everything or let you choose. Then you get a story, not a list of features.**

Storyworld is a free, open source skill for Claude Code, Codex, Gemini CLI and other AI coding tools. It reads your project, finds the story behind it, and tells it as a website you scroll through, as a video with music and a voice, or as both: one continuous 3D world with a moving camera, clouds, light, real textures, a thread that runs from the first line to the last button, objects without gravity, air that moves like a liquid under the pointer, and words that bend.

**[See it live](https://unfetterworks.com/skills)** · [About Storyworld](https://unfetterworks.com/skills/storyworld) · [Scroll through a theme](https://unfetterworks.com/skills/themes/noir)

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

You need Node 20.19 or newer. For the picture check and for videos: Chrome, and once `npm i --prefix ~/.cache/storyworld puppeteer-core`. For videos also `ffmpeg`.

## Use

One sentence starts it:

> make it 3D

It reads your project, and before it builds anything it asks:

> **Before I build anything: shall I take care of everything, or would you like to choose some of it?**
> Say "you decide" and I start. Or answer any of these; whatever you skip, I decide.
>
> 1. **Story:** three suggestions from your project, or your own
> 2. **Must be in it, or must not**
> 3. **Style:** three that fit, or describe one
> 4. **Colours**
> 5. **Textures:** smooth, soft, rich, shiny, hand-drawn, flat, or photos of your own material
> 6. **Where it happens**
> 7. **Camera:** calm, lively, dramatic, with or without a path it travels along
> 8. **Words and masks**
> 9. **Mouse:** cursor, particles, letters, things
>
> For a video also the format, the music, and whether you want a voiceover.

No folder is made without an answer: the script that makes it asks for your words.


Or say more at once. Every word you say about look, camera or place is kept:

> Add a 3D story to our Next.js site at `/story`. Calm, light colours.

> Tell why we built this, in 3D, under the hero of the landing page.

> A calm site for my bakery. *(no project needed)*

> Like a film noir, with a camera that creeps.

> Make a 25 second launch video for Reels. Calm voice, English.

It will not touch your existing home page unless you ask it to.

## A reason behind every screen

A feature list says "Scan receipts. Split bills." A story says who was stuck. Every story here starts with an `intent` (who, what is in the way, what turns, what is different after), and every moment has a job, a reason, and a **but** or a **so** that ties it to the one before:

```
hook          You lent it in March.      (I have done this, and I know the book I never got back)
trouble  but  Now it is August.          (nobody took it on purpose, and still it is gone)
worse    so   You stop lending.          (the loss is not the book, it is the giving)
turn     but  One tap at the door.       (it costs nothing to remember while the book leaves my hand)
proof    so   Ines has it.               (I never have to ask that awkward question again)
after    so   It came back read.         (a book that has been somewhere is worth more)
```

The scripts check it. Three phones in a row, a missing turn or titles like "Track. Scan. Manage." are sent back before anything is drawn. Under every picture in the contact sheet stands what it should tell people, so the model can see whether it does.

Screens act, too: a finger taps, the screen changes, one row stays bright, the camera comes closer to a number. Seven shapes to start from: `node skills/storyworld/scripts/shapes.mjs`.

## Videos

The same story file becomes a film, drawn frame by frame, so nothing stutters:

```bash
node film.mjs ~/my-story                 # stills of every moment, in seconds
node film.mjs ~/my-story --draft         # a small quick video with sound
node film.mjs ~/my-story --render        # 9:16, 4:5 or 16:9, 30 pictures a second
```

- **Voiceover, if you want one.** It is in the first question: none, a generated voice, or your own recording. It writes the script with the times and cuts one long recording into its lines. Storyworld has no voice of its own: your AI tool needs one, or you record it.
- **Music, with or without the voice.** Your track, one your tool makes from the cue sheet, or a simple piece the script composes from the story: thin in the trouble, open on the turn. The cuts sit on its beat, and it gets quieter while somebody speaks.
- **Captions** in the picture and as `.srt`, a cover picture, credits, and the loudness the platforms expect.

All of it: [`references/film.md`](skills/storyworld/references/film.md).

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

Scroll through one online: [cinema](https://unfetterworks.com/skills/themes/cinema), [noir](https://unfetterworks.com/skills/themes/noir), [garden](https://unfetterworks.com/skills/themes/garden), [arcade](https://unfetterworks.com/skills/themes/arcade). Or all of them on your computer: `node skills/storyworld/scripts/serve.mjs .`, then open <http://localhost:4321/examples/themes/>.

### Change it yourself

You can ask ("use noir, but with our green"), or do it by hand. Every site has two files: `story.js` is what happens, `theme.js` is how it looks and moves. Run these from this folder:

```bash
cd skills/storyworld/scripts
node theme.mjs                                   # see the themes
node theme.mjs --for "calm app for sleep"        # which ones fit
node new.mjs ~/my-site --theme noir --asked "noir, please"   # a new site; --asked is what the person answered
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

It always starts and ends exactly on its shots, so a wild move cannot lose the story.

**A path to travel along**, in `story.js`. Between two moments the camera comes down to it and follows it to the next one:

```js
path: 'lines',                                                     // light, or 'ribbon' (silk), 'stream' (dots)
path: { kind: 'steps', shape: 'coin', look: 'gold' },              // or steps made of something from your story
```

![The four paths: lines, ribbon, stream, steps](docs/path.jpg)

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

### Mouse, masks, letters, textures

[`examples/play`](examples/play) shows all of it in one small story about a cinema's last night.

![Eight moments from the cinema story](docs/play.jpg)

```js
// theme.js: what the mouse does, on computers
pointer: { cursor: 'ring', particles: 'part', words: 'lift', things: 'push', reveal: 'none' },
// your own material, from a photo
looks: { seat: { from: 'velvet', image: './velvet.jpg', repeat: 1.4 } },

// story.js: on a beat
mask: { shape: 'letters', text: 'OPEN', color: '#c2314a' },    // the next place opens through big letters
fill: './crowd.jpg',                                           // a photo inside the title
props: [{ kind: 'print', image: 'film.jpg', cut: 'torn' }],    // a picture, cut into a shape
```

| | |
|---|---|
| **Cursor** | normal, ring, dot, glow, none; it can say a word over a thing |
| **Particles** | flow along, step aside, gather, swirl |
| **Letters** | bend, lift, spread, grow, glow, wave |
| **Things** | float away and come back, get pushed, turn to look |
| **Reveal** | a dark or grey picture that the mouse lights up |
| **Masks** | circle, diamond, blinds, bars, cells, ink, letters, your logo; in videos too |
| **Cuts** | circle, arch, heart, star, hexagon, drop, blob, torn, ticket, letters |
| **Textures** | six ready sets, or your photo on any object |

From the command line: `--textures soft --cursor ring --particles part --letters-hover lift --mask ink`.

## What happens

1. **It reads.** A script gathers what the project says about itself: README, page copy, messages, colours, fonts, pictures.
2. **It finds the story.** Who this is for, what is in the way, what turns, what is different after. Every fact names the file it came from.
3. **It asks**, and waits: take care of everything, or choose?
4. **It makes a theme for this project only**, `theme.js`: look, camera and world, with a reason.
5. **It writes the story**, `story.js`: 5 to 8 moments, each with a reason, a place, objects and a few words.
6. **It checks.** One script catches wrong names. Another opens the page in Chrome on desktop and phone sizes and makes contact sheets, so the model can look at its own work and improve it.

## Does it work with any model?

The motion, light and textures live in the engine, not in the model. It is designed so that a small model, which only fills in the data file, still gets smooth motion and good light, and the scripts tell it what is wrong in words. A stronger model finds a better story, looks harder at the pictures, and builds scenes of its own with `build` and `step`.

## What is in the box

- **Themes:** ten to start from, and everything in them can be changed or mixed
- **Camera:** 13 shots, 11 moves, 6 ways to rest, 6 ways through the world, and your own
- **Worlds:** 14 places, 11 grounds, 9 kinds of scenery, 6 picture finishes, each blended into the next
- **Objects:** laptops and phones with live screens, terminals, charts, receipts, paper, swarms, dots that form words, a rope, a globe, houses and trees, your logo as a solid object, your own GLB models
- **Materials** with real grain: clay, velvet, brushed metal, glass, ice, paper, gold… or a photo of yours
- **Mouse:** a small fluid simulation in the air, five cursors, and what particles, letters and things do when it comes near
- **Masks:** eight ways for a new place to open, filled letters, pictures cut into shapes
- **Words:** real HTML, readable by search engines and screen readers, in the page before any script runs
- **Hard to break:** a wrong name or a broken scene of your own is left out and reported by name; the rest of the page goes on
- **Care:** light and dark, phones, reduced motion, a readable page without WebGL, lower quality on slow machines
- **No build step.** Plain files, or React, Next.js, Vite, Astro, Vue, Svelte

## Run the example

```
node skills/storyworld/scripts/serve.mjs .
```

Then open <http://localhost:4321/examples/self/>, or `/examples/play/` for the mouse and the masks.

Changed something in Storyworld itself? `node tests/run.mjs` checks it.

## Good to know

- It pins three.js 0.188.0, because it changes shaders of that version.
- A page is about 1 MB of code (engine 220 KB, three.js 830 KB), roughly 290 KB when the host compresses it. The words show before any of it has loaded.
- Look at the result on a real phone and in Safari before you publish. The check uses Chrome only.
- Stories come from what is in your project. Read them before you publish: you know what is true.

## Only one model to move?

[Scroll-driven 3D](https://github.com/HemanthUnfetterworks/scroll-driven-3d) is the small one: it makes a single 3D model turn, fly or come apart as people scroll.

## Licence

MIT. three.js is by the three.js authors, also MIT, and its licence is copied next to it in every site.

How it was made, what every file does and why: [`docs/ABOUT.md`](docs/ABOUT.md).
