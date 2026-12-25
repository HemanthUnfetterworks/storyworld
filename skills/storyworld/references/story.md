# Finding the story

**A story is: somebody wants something, BUT something is in the way, SO it gets worse, BUT one thing changes, SO life is different.** Between two beats there must be a "but" or a "so". If only "and then" fits, cut the beat. A project never tells you this. It tells you what it does. You find who was stuck.

Answer these four first. Nothing about the product in 1, 2 and 4:

1. **Who, on which day?** "Lina, Friday night, paid for six" and not "users who share expenses".
2. **What is in the way?** Something you could film without a computer in the picture. "She waits three days before she asks for it."
3. **What do they do now?** One action. This is the turn, and the only place where the product is the hero.
4. **What is different after?** Also something you could film. "Monday, nobody owes anybody lunch."

Write them in `story.js` as `intent`. Every picture serves it. Then each beat gets a `job`, and `means`: one sentence from inside the viewer's head. *"I have done that too."* *"Wait, it knew that by itself?"* If you cannot write that sentence, the beat has no reason to exist.

## From a feature to a scene

| The project says | A list would show | The story shows |
|---|---|---|
| "Block distracting apps" | a phone with a list of blocked apps | 02:14 on a lock screen. One message. Then it is 03:40. |
| "Offline first" | an icon with a crossed-out cloud | a tunnel; everybody's screen stops, hers does not |
| "End-to-end encrypted" | a padlock | a letter that is still closed when it arrives |
| "Automated backups" | a server with an arrow | a coffee, tipping, over a laptop. And she keeps laughing. |
| "Real-time collaboration" | three cursors | "Are you still up?" "I'm in it. Look at line 12." |
| "Loved by 10,000 teams" | the number, large | one of them, by name, if a file says so. Otherwise nothing. |

The right column is always a moment, with a time, a place or a person in it. Make it from `alert`, `chat`, `receipt`, `note`, `ticket`, the project's own screens, and things.

## A screen with a reason

Before you show a screenshot, finish this sentence: *"She looks at it because ___, and what she sees is ___."* The first half decides where in the story it belongs. The second half is what you `mark` or `focus`. A screen that answers no question is left out, however good it looks.

Let the finger cause the change (`tap`), keep the phone in place (`stay`, `then`), and put the phone away before the end. The last picture is what they got back, not the app.

## Where to look

| Look in | For |
|---|---|
| README, first screen | what the makers think matters |
| README, "why" or "motivation", old issues, CHANGELOG 0.1 | what hurt enough to start it |
| Landing page, store listing, FAQ | words real people already understand |
| The main data model or types | the real nouns: what a thing is called, what belongs to what |
| The one function everything passes through | the real verb: match, merge, send, settle, compile |
| Error messages and edge cases | what goes wrong in life, in detail |
| Test fixtures, seed data, demos | believable names, amounts, commands |
| Pictures and logo | shapes and colours that are already theirs |

## From mechanism to scene

1. Write the project as one sentence with a real verb: *"It takes X and does Y so that Z."*
2. Ask what X looks like in somebody's hand. That is your **traveller**. A request becomes a paper plane. A debt becomes a receipt. A commit becomes a card. A log line becomes a drop in a flood.
3. Ask what state X is in before and after: torn / whole, tangled / straight, frozen / free, many / one, dark / lit, lost / home. That change is the turn, and it is what the scroll drives.
4. Choose the place that carries the feeling: under water for too much, a clear sky for release, ice for stuck, night for alone, a meadow for home, a studio for "look at this closely".

## Shapes that work

| Shape | Good for |
|---|---|
| **The journey of one thing.** Follow it from start to end. | tools with a pipeline: compilers, delivery, payments, CI |
| **Chaos into order.** Many scattered things find their place. | search, databases, planners, inboxes |
| **The knot.** Something tangled is pulled straight. | debts, dependencies, scheduling, legal |
| **The locked thing.** Yours, but out of reach, then set free. | privacy, self-hosting, export, access |
| **One becomes many.** A small act spreads. | open source, publishing, networks |
| **Through the machine.** Closer and closer to one object. | hardware, a single app, a library's core |

`new.mjs --shape` writes these out, with the turn and the changing object in place (`shapes.mjs` lists them). `person` fits most apps.

## Two worked briefs

**A command-line tool that finds unused translations** (`README`, `src/scan.ts`, no pictures)

```
Who it is for:      the developer who has to send strings to a translator on Friday
What hurts before:  2,140 lines go out and get paid for; nobody knows which are still on screen   (README "Why")
What turns:         it reads the code and marks each string: used, or not used                    (src/scan.ts)
What is true after: only the living ones travel
The traveller:      one slip of paper with one sentence on it
Its journey:        alone → in a pile of thousands → scanned → in the small neat grid → flies off as a paper plane
World:              studio → deep (too many) → studio, bright → sky
Beats:
0 "One sentence on a slip."      a note with a real string from the fixtures          studio, front
1 "Then two thousand more."      swarm of paper, form pile                            deep, low
2 "Which ones still matter?"     the same swarm, pulled into a grid (stay)            over
3 "Ask the code."                terminal with the real command and real output       studio, close
4 "Only those travel."           paperplane, clouds, first strong colour              sky, wide
5 "Send less. Say more."         plane over a meadow, button: install                 meadow, center
```

**A booking app for a small sauna** (landing page, logo, five photos)

```
Who it is for:      the one who has the group chat and wants six people warm on Saturday
What hurts before:  eleven messages, no time that works                                          (home page copy)
What turns:         one link, everyone taps the hour they can                                     (app/slots)
What is true after: the door closes, it is quiet
The traveller:      the key to the cabin
Its journey:        frozen in ice → melting as names arrive → in the lock → warm light
World:              frost → frost → lake at night → meadow with the house, window lit
Beats:              0 key in ice | 1 chat with real slot names | 2 the same key, the ice melts | 3 lock opens | 4 house, lamp on, button: choose an hour
```

In both, nothing would make sense for another project. That is the goal.

## Writing the words

- Titles say what happens, in the reader's words: "It retries until it lands", not "Reliable delivery".
- The text adds the one fact the picture cannot show.
- Short sentences. No adjectives in threes. No "seamless, powerful, effortless, unleash, reimagine, next-level".
- Read only the titles from top to bottom. They should tell the story alone.
- What the voice says (`say`) is a third thing: not the title, not the text. It is what a friend would tell you while you look at the picture. See `film.md`.
- Use the project's language if its own copy is not in English, and set `lang`.
