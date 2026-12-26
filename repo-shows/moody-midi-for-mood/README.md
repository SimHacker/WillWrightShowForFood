# Moody: MIDI for Mood

> The moody track: a parameter track of time-varying emotional meaning that rides alongside music and video, broadcasting heat into rooms and characters that feel…

| Field | Value |
|-------|-------|
| **Status** | seed |
| **Type** | panel |
| **Host** | Don Hopkins |
| **Consent** | {'ellpeck': 'not yet asked. IMPORTANT: Ellpeck Games has a public, principled stance against AI-generated content in games. The invitation must lead with the 1999 design and the composer angle — hand-authored moody tracks are artisanal annotation, the OPPOSITE of generated content — and make zero asks about LLMs or adopting anything. Their stance is a feature for the panel: the best critic of the deep end should be in the room, and the moody track schema works with no AI anywhere near it.', 'leiss-hoffman': 'not yet asked; natural channel is via Ell after Ell accepts. The concrete pitch: annotate your own OST with the meaning you already composed into it.', 'jamal-green': "not yet asked; via Ell. The 'emotion sting artist' credit is the show's favorite job title — say so.", 'jerry-martin': 'warm via music-and-theory seed; trio/panel not yet proposed', 'david-levitt': 'warm; panel not yet proposed', 'will-wright': 'warm; panel not yet proposed'} |

## Topic

The moody track: a parameter track of time-varying emotional meaning that rides alongside music and video, broadcasting heat into rooms and characters that feel it. Proposed for The Sims in the February 1999 SimRadio email; explained by the composers who could author it today.


## What runs now (December 2026)

The 1999 idea, that music should change how the game plays instead of the game choosing the music,
now runs in the browser, with a track heard by machine where the design had one authored by hand:

- **The track beside the music.** Each piece of Jerry Martin's *Be Tonal* has an analysis file
  beside it: every beat, the bars, sections, and curves of energy, brightness, note attacks,
  loudness and danceability over time
  ([the analysis](https://github.com/SimHacker/MicropolisCore/tree/main/content/music/jerry-martin/be-tonal/analysis)).
  The design's lookup by a CD's ID is the analysis found by the piece's own file.
- **Music changing the play.** VitaMoo's dancers follow it: the beat sets the show's beat, energy
  how fast they dance, each new section a new formation, and any value of the music can be wired
  to any value of the show, faded in and out, layered, kept per song
  ([vitamoo.space](https://vitamoo.space/)).
- **Steering by mood.** The Infinite Jukebox plays a piece forever by jumping between beats that
  sound alike, and can be asked for a mood (more energy, brighter, more danceable): it heads for
  the parts of the piece that fit, and stays there while the mood holds.
- **Your own music, not the game's loops.** The Jukebox plays our albums, YouTube and Bandcamp.

Still to build, from the design:

- **Authored moody tracks**: emotional meaning written by a composer or a player, beside the heard
  one, with the end-user tool the 2019 note asks for.
- **Broadcasting into the Sims.** Moods that reach a room's characters' motives, skills and
  relationships, different people differently.
- **Percussion events**: a moment in the music that sets off an event in the game.
- **SimRadio**: a station the Sims and the player both hear, with requests and call-in contests.

## Related

- [Machine Listening](../machine-listening/README.md): meaning heard, not authored. Essentia's analysis of Jerry Martin's *Be Tonal*, checked in, played by the Jukebox and danced to by VitaMoo

- [simradio-moody-1999-maxis-email.md](../../characters/don-hopkins/simradio-moody-1999-maxis-email.md)
- [moody-design-doc-review.md](../../characters/don-hopkins/moody-design-doc-review.md)
- [simradio-radio-on-internet.md](../../characters/don-hopkins/simradio-radio-on-internet.md)
- [paul-lamere](../../characters/paul-lamere)
- [daan-van-west](../../characters/daan-van-west)
- [https://github.com/SimHacker/moollm/blob/main/designs/MOODY.md](https://github.com/SimHacker/moollm/blob/main/designs/MOODY.md)
- [https://github.com/SimHacker/moollm/blob/main/designs/GAME-PIECES.md](https://github.com/SimHacker/moollm/blob/main/designs/GAME-PIECES.md)
- [music-and-theory.yml](repo-shows/music-and-theory.yml)
- [brian-eno](../brian-eno)
- [ideas.md](../../characters/brian-eno/ideas.md)
- [david-levitt](../../characters/david-levitt)
- [2006-06-26-long-now-playing-with-time-eno-wright](../../characters/will-wright/sources/2006-06-26-long-now-playing-with-time-eno-wright)

## In this directory

- [`moody-midi-for-mood.yml`](moody-midi-for-mood.yml) — machine reading (seed spec)
- `SHOW.yml` — *not yet*; add when ready to run the show (lazy prototype promotion)

↑ [`../README.md`](../README.md) · [`../INDEX.yml`](../INDEX.yml)
