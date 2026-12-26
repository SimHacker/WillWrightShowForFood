# Machine Listening: from The Echo Nest to dancing Sims

> What a computer can hear in a piece of music (its beats, its bars, its energy, where it changes, how
> it feels), written down as tracks that characters dance to and a music engine plays along with.

| Field | Value |
|-------|-------|
| **Status** | seed |
| **Type** | panel, with the thing running |
| **Host** | Don Hopkins |
| **Proposed** | Paul Lamere (The Echo Nest, The Infinite Jukebox), David Levitt (AI music under Minsky, VPL, Interval), Jerry Martin (his album, analysed) |
| **Consent** | not yet asked of anyone; Paul's and David's invitation drafts mention it |

## What is on the table

Jerry Martin's album *Be Tonal* (2024), which he gave us permission to use, analysed with
[Essentia](https://essentia.upf.edu/), the Music Technology Group's library in Barcelona, which does
what The Echo Nest's analysis did before Spotify bought it: every beat and the tempo, the bars, an
energy curve, brightness, note attacks, sections, danceability, key, and with its trained models,
mood. The audio stays off GitHub; the analysis is checked in, one file per piece:

- the tool: [`tools/music-analysis/`](https://github.com/SimHacker/MicropolisCore/tree/main/tools/music-analysis)
- the analysis: [`content/music/jerry-martin/be-tonal/analysis/`](https://github.com/SimHacker/MicropolisCore/tree/main/content/music/jerry-martin/be-tonal/analysis)
- the Jukebox that plays it and reads it at any moment: [`packages/jukebox/`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/jukebox)
- the dancers following it: VitaMoo's Follow the music, the show's beat locked to the piece's own
  beats, energy setting how fast everyone dances, each new section a new formation
  ([vitamoo.space](https://vitamoo.space/), [design](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/vitamoo-production-numbers.md))

## Notes

- [ISMIR 2010, Utrecht: Don's notes](ismir-2010-notes.md): the people and work Don noted there, from
  Paul Lamere and Ben Fields to Carol Krumhansl and Islands of Music.

## Questions for the panel

- What did The Echo Nest learn about which numbers people can feel (energy, danceability, valence),
  and which only look good in a spreadsheet?
- The Infinite Jukebox branched a song through its own similar beats so it never ended. What does
  a crowd of dancers do with that graph: a dance that never repeats exactly?
- David worked on computers improvising jazz with Minsky. Can a music engine listen to a recorded
  piece and play along, as a sideman would, bending to the game's state as well as the music?
- Jerry: what would you want a listening machine to know about *Be Tonal* that it does not?
- The moody track (the [Moody episode](../moody-midi-for-mood/README.md)) is meaning authored by
  hand. Machine listening is meaning heard. Where does one hand off to the other?

## Related

- [Moody: MIDI for Mood](../moody-midi-for-mood/README.md): the 1999 idea of media that carries a
  track of its own meaning
- [Paul Lamere](../../characters/paul-lamere/README.md) · [David Levitt](../../characters/david-levitt/README.md) · [Jerry Martin](../../characters/jerry-martin/README.md)
- [Dave Tristram](../dave-tristram/README.md): Raster Masters played graphics live to the Grateful Dead
- The music design: [MUSIC.md](https://github.com/SimHacker/MicropolisCore/blob/main/documentation/designs/micropolis-machine-room/MUSIC.md)

↑ [`../README.md`](../README.md) · [`../INDEX.yml`](../INDEX.yml)
