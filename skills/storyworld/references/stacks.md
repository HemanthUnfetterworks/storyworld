# Putting it in a project

The engine is plain ES modules, one stylesheet, and three.js **0.188.0** exactly (it changes shaders of that version; another version may stop with a clear message). Nothing else.

## An ordinary page

`node scripts/new.mjs <folder> --asked "<their words>"` gives `index.html`, `story.js`, `theme.js`, `brief.md`, `storyworld/` and `vendor/three/`. Put the folder on any static host. It needs a server, not `file://`. After changing words: `new.mjs <folder> --words`.

## With a bundler

```
node scripts/new.mjs <folder inside the source> --bundler --asked "<their words>"
npm install three@0.188.0
```

This gives `storyworld/`, `story.js`, `theme.js`, `brief.md` and `StoryWorld.jsx`. If the project already has another version of three, install this one under an alias only if both are needed; otherwise ask before changing it.

**Next.js** (App Router). A new route, or a section of a page:

```jsx
// app/story/StoryPage.jsx
'use client';
import { StoryWorld } from './StoryWorld';
import story from './story';
export default function StoryPage() { return <StoryWorld story={story} />; }

// app/story/page.jsx
import story from './story';
import StoryPage from './StoryPage';
export const metadata = { title: story.title, description: story.description };
export default function Page() { return <StoryPage />; }
```

Keep `import story` inside the client file, as above: a theme can hold functions, and those cannot be passed from a server component.

Client components are rendered on the server too, so the words are in the HTML. The files are plain JavaScript; Next's TypeScript projects accept them because `allowJs` is on by default.

**React with Vite, Remix, Gatsby:** `<StoryWorld story={story} />`. Without server rendering the words arrive with the script; the check will warn. Fine for an app, not for a home page that must be found.

**Astro:**

```astro
---
import story from '../story/story.js';
import { html } from '../story/storyworld/html.js';
import '../story/storyworld/storyworld.css';
---
<main id="story" set:html={html(story)} />
<script>
  import { mount } from '../story/storyworld/mount.js';
  import story from '../story/story.js';
  mount(document.getElementById('story'), story);
</script>
```

**Vue / Nuxt:** `<main ref="el" v-html="html(story)" />`, then `onMounted(() => { world = mount(el.value, story) })` and `onBeforeUnmount(() => world?.dispose())`.

**Svelte:** `<main bind:this={el}>{@html html(story)}</main>`, then `onMount(() => { const w = mount(el, story); return () => w.dispose(); })`.

**Rails, Django, Laravel, PHP, Hugo:** use the ordinary page's three parts: the stylesheet, the import map, the module script. Paste the output of `html(story)` into the template.

Pictures: files in `public/` (or `static/`) are written as `/story/logo.png` in `story.js`.

## A section inside an existing page

`embedded: true` in the story. Then:

- its first title is an `h2`, there is a Skip button, 3D loads after the first move or scroll, and its edges melt into the page
- set `--sw-page` on it to the page's background colour if that is not the story's
- **no parent may have `overflow: hidden`, `auto` or `scroll`**, or it will not stay in place while scrolling. Use `overflow: clip`.
- smooth-scroll libraries (Lenis, GSAP ScrollSmoother, `scroll-behavior: smooth` on `html`) make it feel slow: turn them off for that part

It scrolls by itself. Do not put it behind a button or a "play" door.

## Updating the engine

`node scripts/new.mjs <folder> --engine` replaces `storyworld/` only. `story.js` and `theme.js` are yours and stay. Stories from before themes (`theme: 'dark'`, `travel`, `weight`, `pace` in the story) still work.

## Content security policy

The words carry inline `style` attributes (`style-src 'unsafe-inline'`, or `style-src-attr`). Needs `img-src blob: data:` only if you load GLB files with pictures inside, and `'wasm-unsafe-eval'` for meshopt-compressed GLB. The ordinary page has one inline import map and one inline script: give them a nonce, or move the script to a file.

## When it does not work

| You see | Because |
|---|---|
| Words but no 3D | open the console: a message starting `[storyworld]` says why |
| `Failed to resolve module specifier "three"` | no import map (ordinary page) or three is not installed (bundler) |
| `this three.js has no …` | not version 0.188.0 |
| The check says the scene did not start, on a dev server | open it as `localhost`, not `127.0.0.1`; Next.js only trusts the first |
| Stage scrolls away | a parent has `overflow: hidden` |
| It never loads in an embedded story | it waits for the first scroll or pointer move, on purpose |
| Title is cut or overlaps | the site's own CSS for `h1`/`h2` is more specific than `.sw .sw-beat h1`; reset it for `.sw` |
| `[storyworld] beat 2, prop 0 … was left out` | that one prop failed; the message lists the right names |

## Going live

Deploy only when the person asks. Before that: `check.mjs` on the built version, not only on the dev server; a social picture (a screenshot of the strongest beat, 1200 × 630); real links on the last beat; `brief.md` deleted or left out; no keys, private data or real customers' names in `story.js`, because everyone can read it.
