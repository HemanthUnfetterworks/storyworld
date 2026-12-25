# Reading a short request

People write one line. Work out five things from it and from the project. They decide what you still ask (`ask.md`): never ask what the line already says.

1. **What about?** The project in this folder. A name or link they gave. Or only the idea in the sentence.
2. **Where?** A new page, a section, or a change to a story that is there.
3. **What did they fix?** Every word about look, mood, colour, camera or content is a decision they made. Keep all of them, literally.
4. **What did they leave open?** Offer it in the message. What they skip is yours: decide it from the project, never from habit.
5. **What does "done" look like to them?** After their answer: something to open and scroll, not another plan.

## What was said, and what it means

| They say | Build | Still to decide, by them or by you |
|---|---|---|
| "make a 3D site for this", "make it 3D" | a story of 5 to 8 beats on a new page | everything, from the project |
| "make our landing page 3D", "like Apple" | a new route beside the old page; name the way to switch | what one object the whole page is about |
| "add a 3D story under the hero" | `embedded: true`, 4 to 6 beats, at that exact place | edges melt into the page colour, no button to start it |
| one feeling: "calm", "dark", "crazy", "expensive" | the feeling goes into camera, light and pace before colours | which theme parts carry it, see below |
| "like a game", "like a film noir", "like a comic" | `theme.mjs --from` the nearest, then make it theirs | which project colours survive in that style |
| only an idea: "a site for my bakery" | see *Only an idea* | the story; no invented facts |
| "for launch", "for investors", "for hiring" | same project, another reader: change "who it is for" and the last button | which facts that reader needs |
| "change the style", "different camera", "other world" | only `theme.js`, the story stays word for word | see `themes.md` |
| "a video", "an ad", "for Reels / Shorts / TikTok", "a trailer" | `film.mjs`, 9:16, 15 to 35 seconds; for YouTube or a home page 16:9 | `ask.mjs --video`: the voiceover is always theirs to choose, see `film.md` |
| "make it better", "I don't like it" | look at every sheet first, name the three weakest things, change those | if nothing was named, change the weakest first and the theme second |
| "too much", "too busy", "makes me dizzy" | one drift, `move: 'glide'`, `hold: 'still'`, lower `effects` | keep the story |
| a picture or a site they like | its technique: distance, light, pace, how things move | never its models, words, code or look |
| a long text or a script | their words are the beats; cut, do not rewrite | what is seen while each line is read |

## A feeling, in settings

| | Camera | Light and finish | Words |
|---|---|---|---|
| calm | `weight` 2.6 to 3.4, `hold: 'breathe'`, `move: 'glide'` or `'crane'`, long lens | `softbox`, low `contrast`, `fluid` under 0.5 | light weight, `blur` or `rise` |
| urgent | `weight` 6 to 8, `move: 'whip'` or `'push'`, `linger` 0.6 | `strips`, `kick` 1.5 | heavy, `slide` |
| serious | `hold: 'still'`, `long` and `front` shots | `bare` or `dusk`, saturation 0.6 | serif or mono, `wide` or `type` |
| playful | `move: 'swing'`, `hold: 'float'`, `fish` and `low` | `poster` or `print`, saturation 1.3 | round and heavy, `scatter` or `drop` |
| expensive | one object, `close` and `long`, `hold: 'sway'` | one lamp, high `shine`, little colour | thin, large, much room |
| uneasy | `tilt`, `hold: 'hand'`, `roll` | `bare`, contrast 1.3, saturation 0.2 | `wide` |
| full of wonder | `move: 'crane'` or `'orbit'`, `wide` after `close` | aurora, sun, high `glow` | `blur` |

## Only an idea

"A site for my bakery" has no files. Then:

- Take every noun and verb they wrote. Those are the only facts: no prices, years, awards, addresses or quotes.
- Ask what happens there that happens nowhere else, and choose the most ordinary true answer. A bakery: somebody is awake at three so that others have bread at seven.
- The traveller is a thing from that sentence: a loaf, a key, a light in a window.
- Make props from what the thing is about: a `ticket`, `receipt`, `note` or `chat` with believable but clearly general words. A name nobody gave stays "your bakery".
- The last button goes nowhere yet: use `go: 0`, and say in the report which link is missing.

## When to ask

Once, before anything is built: one message, `ask.md`. After the answer you decide the rest and build to the end. No second round, no approval of the brief; say in the report what you chose, one line each, so that it is easy to change.

Ask again only if work cannot go on: the voice of a video has no answer, or two of their wishes exclude each other.
