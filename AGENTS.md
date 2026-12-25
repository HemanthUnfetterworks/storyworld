# For AI coding tools

To **use** Storyworld on a project, read `skills/storyworld/SKILL.md` and follow it from step 1. Paths in it start at `skills/storyworld/`.

To **change** Storyworld itself:

- The engine is `skills/storyworld/assets/engine/`. Copies in `examples/` are updated with `node skills/storyworld/scripts/new.mjs examples/self --engine`, and the same for `examples/play`; never edit them by hand.
- A new prop, world, material or option also needs its name in `assets/engine/names.js` (the linter reads it) and its line in `references/story-file.md` or `references/themes.md`, or no model will find it.
- A new theme: see the end of `references/themes.md`. It must look different from the others with the colours taken away.
- `resolve.js` puts engine, theme, story and beat together. It must stay free of three.js: the page and the scripts use it too.
- One broken part must never stop the page: catch it, leave it out, name it in `problems`.
- **Run `node tests/run.mjs`** after every change (half a minute; `--fast` leaves the browser out). A new option gets a line in it.
- The question before building stays: `new.mjs` refuses without `--asked`. Do not make a way around it.
- Run `lint.mjs` and `check.mjs` (or `go.mjs`, which runs both) on `examples/self` before and after, look at `examples/themes/`, and open the pictures.
- What counts as a story is checked in `scripts/intent.mjs`, videos are made by `scripts/film.mjs` and `scripts/sound.mjs`. After a change to the engine also run `film.mjs` on a story in all three sizes and open the pictures.
- Keep `SKILL.md` short. Details go to `references/`.
