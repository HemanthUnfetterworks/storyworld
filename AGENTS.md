# For AI coding tools

To **use** Storyworld on a project, read `skills/storyworld/SKILL.md` and follow it from step 1. Paths in it start at `skills/storyworld/`.

To **change** Storyworld itself:

- The engine is `skills/storyworld/assets/engine/`. Copies in `examples/` are updated with `node skills/storyworld/scripts/new.mjs examples/self --engine`; never edit them by hand.
- A new prop, world, material or option also needs its line in `references/story-file.md`, or no model will find it.
- Run `lint.mjs` and `check.mjs` on `examples/self` before and after, and open the pictures.
- Keep `SKILL.md` short. Details go to `references/`.
