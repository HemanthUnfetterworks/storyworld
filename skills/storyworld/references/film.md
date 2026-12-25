# A video from the story

The same `story.js` becomes a film: every picture is drawn exactly, so nothing stutters. `film.mjs` needs Chrome, `puppeteer-core` and `ffmpeg`. Do not record the screen and do not write another renderer.

```
node film.mjs <folder>            stills: one picture of every beat, with its time (seconds)
node film.mjs <folder> --draft    a small quick video, with sound
node film.mjs <folder> --render   the finished one
```

Work in that order. The stills show whether the story works; no render can save one that does not.

## Decide in `story.js`

```js
film: {
  size: '9:16',                     // Shorts, Reels, TikTok. '4:5' feeds, '16:9' YouTube, websites, talks
  seconds: 25,                      // leave it out and the words (or the voice) decide
  voice: { answer: 'yes, a calm woman, English', files: './voice/' },   // what the person said. Or 'no'
  music: { file: './music.mp3', credit: 'Title by Name, licence, link', volume: 1, start: 0 },   // or 'warm', 'calm', 'bright', 'driving'
  end: 'Shelfmate. Lend the next one.',   // the name and one thing to do, on the last picture
  captions: true, mode: 'dark', fps: 30, bpm: 96,   // all optional
},
```

| For | Size | Length | Beats |
|---|---|---|---|
| an ad, a Reel, a Short | 9:16 | 15 to 30 s | 5 or 6 |
| a post in a feed | 4:5 | 15 to 30 s | 5 or 6 |
| a launch film, a home page | 16:9 | 30 to 60 s | 6 to 9 |

A film is not a scroll page. Nobody can scroll back:

- **The very first picture is the thumb-stopper.** Something already happened: a dead phone at 2 a.m., a bill, an unanswered message. No logo, no "Introducing". The product's name comes at the end.
- **One thought for each beat, 2 to 6 words.** Leave out `text` unless the beat needs it.
- **Two beats on one place** (`stay`, `then`) feel like a cut to a close-up. A new place feels like time has passed. Use the second only when time has passed.
- **Something changes every 3 to 5 seconds.** A beat that stands longer is split: the thing changes, the place stays.
- The turn sits near the middle. After it people need time to feel the difference.
- It must work without sound: most phones are silent. And it must be better with it.
- `time: 3` on a beat fixes its seconds.
- `mask` works in films, and the beat gets a longer move by itself: 2 seconds for `'letters'`, 1.4 for the others. Do not make that beat shorter. The mouse settings do nothing here.

## The voice is their choice

The message from `ask.mjs --video` already asks for it, before anything is built: no voice, a generated one (language, kind of voice), or their own recording. If they answered everything but that, ask it again in one line and wait.

Write the answer in `film.voice`. `--render` stops until it is there. A job without a person: `voice: 'not asked'`, music only, and offer a voice in your report. For their own recording, give them the script with the times (`--script`).

Music plays in every case and gets quieter while somebody speaks.

Say what you will use before you send their words to a paid or online service.

## Write the script

`say: '…'` on the beats that speak. The picture shows it, the title names it, the voice says what neither can: a thought, a reason, the time in between.

| | |
|---|---|
| Title | Now it is August. |
| Bad: reads the title | "Now it is August." |
| Bad: a brochure | "Shelfmate helps you effortlessly manage your books." |
| Good | "You ask. Two friends. Neither of them is sure." |

- About **2.5 words a second**, so 25 seconds is 50 words at most. Leave one beat silent. The best place is right before or on the turn.
- Short sentences, in the way people talk. Read them aloud yourself, in your head, at normal speed.
- One person all through: "you", or a name, or "I". Do not change.
- The last line is not a slogan. It is the after.
- Write in their language, not translated from English.

`film.mjs <folder> --script` writes `film/script.txt` with the times.

## Get the voice

**Generated:** use the speech tool you have (an audio tool or MCP server, a text-to-speech API the person has a key for, a local model). One file for each line, named by the number of its beat: `voice/0.wav`, `voice/1.mp3`. Give the tool a direction and not only words: *"quiet, close, to one friend; a small smile on the last line"*. Same voice and settings for all lines. Check the licence allows publishing. No such tool? Say so plainly, and offer the script for their own voice or a service they choose.

**Never a copy of a real person's voice** without that person's clear yes.

**Their own recording:** one file is fine: `files: './voice.m4a'`. The script cuts it into the lines at the longest pauses. Listen to each piece in `film/voice/`: is it whole? If not, save the lines one by one.

**To test the timing** before there is a voice: `--draft --draft-voice`. That is the computer's own robot. It is for you, not for publishing: `--render` refuses it.

Keep captions on when there is a voice, unless they said no: most phones are silent. The beats stretch to fit the voice, captions come from `say`, and there is an `.srt` file beside the video. With a voice, the small `text` under the titles is not shown.

## Music

Always there, unless the person wants silence (`music: 'none'`). In this order:

1. a track they give you,
2. music you can make with your own tools: hand them `film/music-cues.txt`. It says, second by second, what the story needs,
3. a track whose licence allows this use. `credit` is required: title, name, licence, link,
4. a simple piece the script makes from the story: `'warm'`, `'calm'`, `'bright'` or `'driving'`. It thins out in the trouble and opens on the turn. No licence needed. It is plain; a good track is better.

Never take a song you know because it fits. Videos are taken down for it.

The cuts move onto the beat of the music. Under the voice it steps back about 8 dB by itself and returns in the pauses. The whole is set to -14 LUFS, what the platforms play. `volume: 0.7` makes the music quieter everywhere.

## Look, then listen

Open the sheet the script names. Then:

1. Only the first picture: would you stop for it?
2. All pictures without words: trouble, turn, after?
3. The same one thing before and after the turn?
4. Is there a screen that you could take out? Take it out.
5. Play it, if you can: does the voice breathe, does the music open on the turn? If you cannot listen, say that you did not.

Also written: `film-…-cover.jpg`, `credits.txt` (paste it under the video) and `music-cues.txt`.

**In Next, Vite and others:** start the dev server and add `--url http://localhost:3000/story`.

**Site and video from one story:** the page needs more words, the film fewer. Copy the folder and shorten, or keep `text` for the page; with a voice the film does not show it.
