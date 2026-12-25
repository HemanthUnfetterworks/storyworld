# Ask before you build

The site or the video speaks for somebody else's product. So they get the choice first, in one message, and you build nothing until they answered.

## 1. Send one message

`node scripts/ask.mjs <project>` (add `--video` for a video) prints it. The first line is always the same choice: *shall I take care of everything, or would you like to choose some of it?* Under it is what can be chosen.

- **Read the project first**, quickly: `scan.mjs`, the README, the pictures. A question without their project in it is a form, not a question.
- **Fill in every `<…>`.** The three stories are the most important part. Each is one line with a person, something in the way and a change, and they differ in *whose* story it is, not in wording:
  > A) A waiter closes at midnight and the till is €12 short. B) A regular pays for the same table every Friday. C) The owner opens the books on Sunday, for the first time without dread.
- **Keep all the other lines, word for word**, with every choice in them. Do not shorten, merge or replace them with a plan of yours: people cannot choose what they do not see. The message is the whole reply, without an introduction.
- **Leave out only what they already said:** `--known style,colours`. "A dark noir video, no voice" has answered three lines; asking again shows that you did not listen.
- Send it in their language, as ordinary text, as the last thing in your turn. **Then stop.** No folder, no draft "to save time". A question form that lets you continue without an answer does not count.

## 2. Take the answer

| They answer | You do |
|---|---|
| "you decide", "take care of it", "surprise me", "go" | choose all of it yourself, build, and list your choices in the report |
| some lines ("2: our logo, 4: green") | use those literally, decide the rest, do not ask about the rest |
| "B, but with my mother in it" | their version wins over yours |
| a link to something they like | take distance, light and pace from it, never its things, words or look |
| for a video, nothing about the voice | ask that one thing again in one line. Only this one: a voice speaks for them. "You decide" after that means no voice, and you offer one in the report |
| another question | answer it, and wait again |

They said "you decide" or "don't ask, just do it" in the request itself? That is the answer for a site: start. For a video, ask only about the voice.

Then `new.mjs <folder> --asked "<their words>"`. It writes the words at the top of `brief.md`. **Never write an answer nobody gave.** `--asked nobody` is only for a job that runs without a person (a scheduled task, a test).

**No question is needed** when they want something changed in a story that is already there. Do that.

## 3. What each answer becomes

`theme.mjs <folder> --force --from <theme> …` takes most of it as options; the rest goes into `story.js` and `theme.js`.

| Line | Settings |
|---|---|
| Story | `intent` and the beats, `story.md` |
| Must be in it | its own beat, or the traveller. "Must not" goes into `brief.md`, and you check it at the end |
| Style | `--from <theme>`, then make it theirs, `themes.md` |
| Colours | `--accent`, `--palette`, `--mode dark` or `light` |
| Textures | `--textures smooth`, `soft`, `rich`, `shiny`, `drawn`, `flat`. A photo of their material: `looks: { linen: { from: 'paper', image: './linen.jpg' } }`, then `look: 'linen'` |
| Where it happens | `worlds`, one of them made for this story |
| Camera | calm: `move: 'glide'`, `hold: 'breathe'`, `weight` 3. Lively: `'swing'`, `'float'`, 5. Dramatic: `'crane'` or `'push'`, `'hand'`, 6. The thread: `thread: {}` in `story.js` (the theme alone does not switch it on). A path to travel along: `path: 'lines'`, `'ribbon'`, `'stream'`, or `{ kind: 'steps', shape: 'coin', look: 'gold' }` made of something from the story, instead of the thread |
| Words | `letters` (`rise`, `blur` is fog, `type`, `drop`), `fill` for a photo or colours inside the letters |
| Masks | `mask` on the beat that opens a new place: `'circle'`, `'ink'`, `'letters'`, `'./logo.svg'` |
| Mouse | `--cursor`, `--particles`, `--letters-hover`, `--things`, `--reveal`; "calm" is `--pointer calm` |
| Format, music, voice | `film: { size, seconds, music, voice }`, `film.md` |

They liked many things? Use each where it means something, not all at once: one mask at the turn says more than a mask at every beat.
