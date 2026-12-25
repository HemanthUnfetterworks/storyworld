# About Storyworld

What it is, how it was made, what each part does, why it is there, and which licences apply.

## 1. In short

Storyworld lets an AI coding tool tell the story of any project, as a cinematic 3D website or as a video. You say "make a 3D story site for this project". The AI reads the project, asks whether it should take care of everything or whether you want to choose some of it, and then builds a page where scrolling moves you through a 3D world. Say "make a launch video" and the same story becomes a film with music and, if you want, a voice.

It is **both a skill and a plugin**:

| | What it is | Where |
|---|---|---|
| **Skill** | The product itself: instructions for the AI, plus the 3D engine and scripts it uses. Works with any AI tool that can read files and run commands. | `skills/storyworld/` |
| **Plugin** | A thin wrapper so Claude Code users can install the skill with two commands. It adds no features. | `.claude-plugin/` |
| **Marketplace file** | A small list that tells Claude Code which plugins this repo offers. Here: one. | `.claude-plugin/marketplace.json` |

If you only remember one thing: **the skill is the thing, the plugin is the box it ships in.**

## 2. How it was made

1. Several scroll-driven 3D websites were built by hand first. They showed what works: one moving camera, a thread that links the scenes, weightless objects, liquid air, words that bend.
2. The good parts of that code were taken out, cleaned, and rewritten as one general engine, without names, pictures or text from those sites.
3. Everything a story can change was moved into one data file, `story.js`. An AI only has to fill in that file.
4. The lessons were written down as instructions: how to find a story, what looks good, what usually goes wrong.
5. Scripts were added, so the AI can check its own work instead of guessing.
6. It was tested by following its own instructions on an open source project (hyperfine, inside Next.js) and on itself (`examples/self`). Problems found on the way were fixed.

Built with Claude Code. Other websites were studied for technique only. No models, code, text or design were copied from them.

## 3. How it works when someone uses it

| Step | What happens | Why |
|---|---|---|
| 1. Read | `scan.mjs` collects the README, page text, messages, colours, fonts and pictures | the story must come from the real project |
| 2. Ask | `ask.mjs` prints one message: take care of everything, or choose? With story, style, colours, textures, place, camera, words, mouse, and the voice for videos. The AI sends it and waits | it speaks for their product, so they get the choice first |
| 3. Story | The AI writes the `intent`: who, what is in the way, what turns, what is different after. Every fact names its file. | without this step the result is a list of features with pictures |
| 4. Set up | `new.mjs` copies the engine, three.js, a page, a starting theme and one of seven story shapes. It refuses without the person's answer | nothing to install or configure, and nothing built unasked |
| 5. Theme | `theme.js` gets the project's colours and fonts, one place and one camera move of its own, a name and a reason | two sites should not look like sisters |
| 6. Write | The AI fills in `story.js`: 5 to 8 scenes ("beats"), each with a job, a reason, and a "but" or "so" to the one before | one simple file is hard to get wrong |
| 7. Lint | `lint.mjs` finds wrong names, missing pictures, unfinished text, and stories that are only slide shows | catches mistakes before opening the page |
| 8. Look | `check.mjs` opens Chrome, measures speed and takes pictures on desktop and phone sizes | the AI can see its own result |
| 9. Sound (video only) | Music, and the voice they chose. The finished video is not made without that answer | a voice speaks for their product |
| 10. Improve | The two weakest scenes are fixed, at least twice | the first version is never the best |

**Weak and strong AI models.** The motion, light and textures are in the engine, so a small model only fills in the data file. A strong model can also write its own 3D scenes with `build` and `step`. This is the design. Besides Claude it was tested with one other model, GPT in Codex, on one made-up project: it asked first, waited, used the answers, and made a site and a video.

## 4. What is in the folder

```
storyworld/
  README.md               for visitors: what it is, how to install and use it
  LICENSE                 MIT
  AGENTS.md               a pointer for other AI tools, and rules for changing the engine
  .claude-plugin/         plugin.json, marketplace.json, icon.png
  docs/                   this file and the preview picture
  examples/self/          Storyworld's own website, made with Storyworld
  examples/themes/        one story in all ten themes
  examples/play/          a small story that shows the mouse, masks, letters and textures
  tests/run.mjs           checks everything the skill promises
  skills/storyworld/      the skill
    SKILL.md              the instructions the AI reads first
    LICENSE               a copy, so the folder can travel alone
    references/           details, read only when needed
    scripts/              the helper programs
    assets/engine/        the 3D engine
    assets/themes/        ten starting themes
    assets/template/      the starter page
    assets/three/         three.js 0.188.0 with its licence
    assets/react/         a ready component for React and Next.js
```

### The instructions

| File | What it teaches | Why it is separate |
|---|---|---|
| `SKILL.md` | the 12 steps, what a story is, common mistakes | kept short, because the AI reads all of it every time |
| `references/request.md` | what a one-line request means | most people write one sentence |
| `references/ask.md` | the question before building, how to read the answer, what each answer becomes | nothing is built unasked |
| `references/themes.md` | style, camera and world: every option, mixing, sharing | for people who want their own look |
| `references/story.md` | how to find the story in a project | the most important part for quality |
| `references/film.md` | videos: length, sizes, the voice question, scripts, music | only for videos |
| `references/story-file.md` | every option of `story.js` | a list to look things up in |
| `references/look.md` | how to judge the pictures and cure weak scenes | needed only after the first version |
| `references/go-further.md` | own 3D scenes, own shaders, the engine's functions | for strong models and developers |
| `references/stacks.md` | Next.js, React, Vite, Astro, Vue, Svelte, embedding, security rules | each project needs only one of them |

### The scripts

| File | What it does |
|---|---|
| `scan.mjs` | Reads a project and prints what a story needs. Only reads. Skips files that look like secrets. |
| `ask.mjs` | Prints the question for the person, with styles that fit the project |
| `new.mjs` | Makes a new site once the person answered, writes the words into the page, or updates the engine of an old site |
| `theme.mjs` | Lists the themes, suggests some for a few words, mixes them, and writes `theme.js` for a site |
| `go.mjs` | Everything after a change in one command: lint, words, pictures |
| `serve.mjs` | Shows the site on your own computer only |
| `lint.mjs` | Checks `story.js`, `theme.js` and `brief.md` for mistakes and suggests the right name |
| `shapes.mjs` | Seven story shapes to start from, with the turn already in place |
| `intent.mjs` | Decides whether it is a story: one turn, a cause between scenes, something that changes, no slide show |
| `film.mjs` | Makes the video: stills, draft, finished film, captions, script, cue sheet |
| `sound.mjs` | Music from the story, voice cutting, mixing, loudness |
| `chrome.mjs`, `engine.mjs` | Helpers: start Chrome; notice when engine files were changed by hand |
| `check.mjs` | Checks speed, errors, contrast, phones, reduced motion and no-3D mode, and makes contact sheets |

### The engine

| File | What it does | Why it is there |
|---|---|---|
| `mount.js` | puts a story on the page, loads 3D only when needed | the words show at once |
| `html.js` | writes the words as normal HTML | search engines and screen readers can read them |
| `engine.js` | camera, scrolling, light, scene changes, speed control | the heart: scroll position decides the picture, so scrolling back plays it backwards |
| `names.js` | every name a story or theme can use | the page, the scripts and the scene agree |
| `resolve.js` | puts engine, theme, story and beat together | any layer can change any part |
| `worlds.js` | the places, with clouds, grass, sand, water, crystals, stars | each scene gets its own mood |
| `props.js` | everything that can stand in a scene: devices, pictures, swarms, dots, rope, ice, planet, 3D models | the things that tell the story |
| `objects.js` | small built-in things: key, lock, house, tree, parcel, server… | no downloads needed |
| `draws.js` | drawn screens: terminal, chat, receipt, chart, ticket… | for projects without pictures |
| `materials.js` | textures: clay, velvet, gold, steel, glass, stone… | surfaces with grain look real, plain colour looks cheap |
| `forms.js` | shapes for many things at once: pile, grid, sphere, arrow… | "a mess becomes order" in one move |
| `path.js` | the way the camera travels along: lines, ribbon, stream, steps | makes the move between two places part of the story |
| `thread.js` | the strand of yarn through the story | links the scenes and leads the eye |
| `fluid.js` | a small liquid simulation under the pointer | the air reacts to the visitor |
| `lens.js`, `glsl.js` | glow, focus, glass, grain, and the shade that keeps words readable | the film look |
| `gravity.js` | objects drift away from the pointer and come back, get pushed, or turn to it | makes things feel alive |
| `masks.js` | a new place opens through a shape, letters or a logo | the change becomes an event |
| `cut.js` | cuts a picture into a shape or into letters | pictures stop being rectangles |
| `text.js` | how the letters of a title arrive and leave, what they do under the mouse, and what is inside them | words belong to the scene |
| `words.js` | titles bend when the pointer stirs the glass | the same, for touch and mouse |
| `cursor.js` | the cursor: ring, dot, glow, with a word in it; buttons lean towards it | a small, quiet effect |
| `palette.js` | turns the project's colours into light and dark moods | the site looks like the project |
| `util.js`, `storyworld.css` | small helpers, and the page styles | |

## 5. What it uses from others, and why

| Used | Why | Licence | Shipped in the repo? |
|---|---|---|---|
| **three.js 0.188.0** | the standard library for 3D in the browser. Fixed to one version, because the engine changes parts of that version. | MIT | yes; copied into every site that is made |
| **meshoptimizer decoder** (comes with three.js) | opens compressed 3D models, which load much faster | MIT | yes, same place |
| **puppeteer-core** | lets `check.mjs` control Chrome to take pictures | Apache 2.0 | no, each person installs it |
| **ffmpeg** | writes and mixes the videos | LGPL or GPL, depends on the build | no, each person installs it |
| **Chrome, Node.js** | run the check and the scripts | their own | no |

There are no fonts, music, voices, photos or downloaded 3D models in the repo. The simple music is calculated by `sound.mjs` for each story. The objects are built by the code. The pictures in the examples are simple drawings made for them.

The finished websites send nothing to anybody: no tracking, no account, no key.

## 6. Licensing

**Storyworld is under the MIT licence.** The full text is in [`LICENSE`](../LICENSE).

| Anyone may | They must | They cannot |
|---|---|---|
| use it for free, also for paid work | keep the copyright and licence text in copies of the code | hold the authors responsible if something breaks |
| change it | | |
| share or sell it, also inside closed products | | |

**Why MIT.**
- The engine is copied into every website that is made. Under a stricter licence like the AGPL, people would have to worry about publishing the code of their own site. Many would not use it.
- three.js is also MIT, so the two fit together.
- It is short, and well known to companies.

**What MIT gives away.** Somebody may take it, build a paid product on it, and share nothing back. That is the price of easy use. Versions already published under MIT stay MIT for the people who have them, even if the licence is changed later.

**Where the code came from.** Parts were adapted from the owner's own earlier websites. One of those projects is under the AGPL. The owner of code may publish it under a second licence, and has agreed to MIT for the parts used here. That project itself stays AGPL. This only works for code the owner wrote or holds the rights to.

**Websites and videos made with it** belong to the people who make them: their story, words, pictures and films are theirs. Only the engine files inside stay under MIT, and three.js keeps its own licence file next to it.

**Things people add themselves**, such as 3D models, music, fonts and photos, have their own licences. They need to check those.

This part explains the choice. It is not legal advice.

## 7. Limits

- Not yet tested: small AI models, real phones, Safari, and the Astro, Vue and Svelte instructions.
- Tested in Chrome on a Mac, at desktop and phone sizes: about 60 frames a second.
- About 1 MB of code for each site, roughly 290 KB when the host compresses it.
- The AI can still write something untrue or dull. A person should read the story before it goes live.
