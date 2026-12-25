# Looking at it, and making it better

`check.mjs` (and `go.mjs`, which runs it) writes contact sheets: every beat and every middle of a move, on desktop and phone, dark and light, with a moving pointer, with reduced motion, and without WebGL. Look at all of them. Then judge like a director, not a tester.

## Questions for each beat

1. What is the one thing I look at first? Is it the right thing?
2. Does the object mean something, or does it float there?
3. Is this beat clearly different from the ones beside it: place, distance, height, colour, number of things?
4. Can I read the title in one glance?
5. Would somebody who knows the project smile here?

## Cures

| You see | Do |
|---|---|
| Empty, nothing to hold on to | Bigger prop (`size` 2.4 to 3.4), `shot: 'close'`, or a `ground` |
| Prop looks like a stock icon | Put the project's own words or picture on it: `draw`, `image`, `screen` |
| Flat, like a poster | `turn: [0.15, -0.45, 0]`, a second object further back (`at: [1.6, 0.6, -2]`), a world with ground |
| Two beats look alike | Change the world first, then the shot, then the number of things |
| Words are on top of the prop | `side: 'right'`, or `at: [0.6, 0, 0]`, or smaller |
| Prop cut off at the edge | smaller, or `shot: 'wide'` |
| Cut off on phones only | keep `at` x between -1.2 and 1.2 |
| It could be any site | Not the story, the theme: another camera, other light, one place of its own (`themes.md`) |
| The camera feels the same all the way | `move` on the turn only: `'orbit'`, `'crane'`, `'whip'`; `hold: 'still'` before it |
| It makes you dizzy | `move: 'glide'`, `hold: 'still'`, camera `kick: 0`, `roll: 0` |
| Colours feel random | Set `tint` on each beat: one colour for before, one for the turn, one for after |
| Too loud | `effects: { fluid: 0.4, glow: 0.7 }`, one `drift`, not two |
| Too quiet at the turn | New world, `letters: 'scatter'`, a swarm that changes form, `shot: 'hero'` |
| The mask is not seen | another place with other light behind it, a `color`, or `hold: true`; on phones a circle or ink, not bars |
| A mask at every beat, and none is special | keep the one at the turn |
| A photo in the letters cannot be read | more `veil` (0.6), a heavier `type.weight`, a quieter photo |
| The texture looks stretched or like wallpaper | `repeat` higher or lower, less `relief`, a photo without shadows in it |
| The mouse steals the show | `strength: 0.5`, or `particles: 'part'` and `words: 'none'` |
| The middle of a move is empty | props that enter `'far'` or `'near'`, a `drift`, the `path` or the `thread` |
| The camera goes through something | `exit: 'rise'` on that prop, or a different shot for the next beat |
| Light theme looks washed out | stronger `tint`; dark objects (`look: 'rubber'`, `'steel'`), fewer white ones |
| Under 50 frames a second | fewer glass or ice props in one beat, smaller `count`, `effects: { focus: 0.5 }` |

## Rhythm

Quiet, build, turn, breathe, land. For seven beats: near and still, further away, crowded, **the turn**, wide and calm, close detail, centre with the button. If every beat shouts, none does.

## Before you call it done

- [ ] every contact sheet opened, both sizes, both themes the site uses
- [ ] `check.mjs` without FAIL; every WARN fixed or explained
- [ ] the theme has a name and a reason, and the first picture would not fit another project
- [ ] titles alone tell the story
- [ ] each fact has a source file
- [ ] buttons go to real places
- [ ] tried once by hand: fast scroll, back up, reload in the middle, pointer over the words and the props
