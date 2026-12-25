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

You need Node 18 or newer. For the picture check: Chrome, and `npm i puppeteer-core` in any folder.

## Use

Open your project and ask, in your own words:

> Make a 3D story site for this project.

> Add a 3D story to our Next.js site at `/story`. Calm, light colours.

> Tell why we built this, in 3D, under the hero of the landing page.

It will not touch your existing home page unless you ask it to.

## What happens

1. **It reads.** A script gathers what the project says about itself: README, page copy, messages, colours, fonts, pictures.
2. **It writes a brief.** Who this is for, what hurt before, what turned, what is true after. Every fact names the file it came from.
3. **It writes one data file**, `story.js`: 5 to 8 moments, each with a world, a camera shot, objects and a few words.
4. **It checks.** One script catches wrong names. Another opens the page in Chrome on desktop and phone sizes and makes contact sheets, so the model can look at its own work and improve it.

## Does it work with any model?

The motion, light and textures live in the engine, not in the model. It is designed so that a small model, which only fills in the data file, still gets smooth motion and good light, and the scripts tell it what is wrong in words. A stronger model finds a better story, looks harder at the pictures, and builds scenes of its own with `build` and `step`.

## What is in the box

- **Worlds:** studio, sky, meadow, deep water, frost, space, dunes, aurora, lake, each blended into the next
- **Objects:** laptops and phones with live screens, terminals, charts, receipts, paper, swarms, dots that form words, a rope, a globe, houses and trees, your logo as a solid object, your own GLB models
- **Materials** with real grain: clay, velvet, brushed metal, glass, ice, paper, gold…
- **Pointer:** a small fluid simulation that pushes the air, the dots and the words; objects drift away and come back
- **Words:** real HTML, readable by search engines and screen readers, in the page before any script runs
- **Care:** light and dark, phones, reduced motion, a readable page without WebGL, lower quality on slow machines
- **No build step.** Plain files, or React, Next.js, Vite, Astro, Vue, Svelte

## Run the example

```
node skills/storyworld/scripts/serve.mjs .
```

Then open <http://localhost:4321/examples/self/>.

## Good to know

- It pins three.js 0.188.0, because it changes shaders of that version.
- A page is about 1 MB of code (engine 175 KB, three.js 830 KB), roughly 255 KB when the host compresses it. The words show before any of it has loaded.
- Look at the result on a real phone and in Safari before you publish. The check uses Chrome only.
- Stories come from what is in your project. Read them before you publish: you know what is true.

## Licence

MIT. three.js is by the three.js authors, also MIT, and its licence is copied next to it in every site.

How it was made, what every file does and why: [`docs/ABOUT.md`](docs/ABOUT.md).
