# The Infinite Jukebox in the browser, December 2026

Notes for Paul Lamere on a new Infinite Jukebox, built on his 2012 original. It is a panel in
[Micropolis](https://micropolisweb.com/), Don's web edition of SimCity's engine, and in
[VitaMoo](https://vitamoo.space/), where The Sims' characters dance to it. Its code is MIT
licensed, in [SimHacker/MicropolisCore](https://github.com/SimHacker/MicropolisCore), in
[`packages/jukebox`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/jukebox).

The music is Jerry Martin's album *Be Tonal*. Each piece has its analysis kept beside it as a JSON
file, so nothing depends on a service. The Echo Nest's analysis went when Spotify closed its audio
analysis API, and the hosted Infinite Jukebox and Izzy Dahanela's Eternal Jukebox went with it.
This one makes its own analysis and keeps it.

## Two analyzers, one format

**Essentia, offline.**
[`tools/music-analysis/analyze.py`](https://github.com/SimHacker/MicropolisCore/blob/main/tools/music-analysis/analyze.py)
reads a piece and writes its analysis:
- beats from `RhythmExtractor2013` (multifeature), and downbeats;
- curves twice a second: energy, loudness, brightness, onset density and danceability;
- onsets, sections from `SBic`, and the key;
- the jump graph.

**The browser, with no library.**
[`packages/jukebox/src/analyze.ts`](https://github.com/SimHacker/MicropolisCore/blob/main/packages/jukebox/src/analyze.ts)
writes the same format from decoded audio, so a person can infinitize their own files without
anything leaving their machine. A four-minute piece takes about six seconds in Node. It is plain
TypeScript, about 500 lines, with its own FFT, mel filters, MFCCs and chroma.

| | Essentia (`analyze.py`) | The browser (`analyze.ts`) |
|---|---|---|
| Beats | `RhythmExtractor2013`, multifeature | spectral flux over 40 log mel bands, the tempo by autocorrelation weighted toward 120 bpm, beats by dynamic programming (Ellis 2007), then the period re-estimated from the first pass's gaps and the beats tracked again |
| Downbeats | the grouping in fours whose first beats carry the most bass (`BeatsLoudness`) | the same rule, from the FFT's bins under 150 Hz |
| Timbre per beat | `MFCC`, 13 coefficients, the first dropped | the same, over 40 mel bands to 11 kHz |
| Harmony per beat | `HPCP` from spectral peaks, 40 Hz to 5 kHz | a 12-bin chroma, each FFT bin's power to its nearest semitone, 250 Hz to 5 kHz (below 250 a 2048-point bin is wider than a semitone) |
| Sections | `SBic` over MFCC frames | a checkerboard novelty over the MFCCs' self-similarity, peaks two deviations above the mean, at least 20 s apart |
| Key | `KeyExtractor` | the chroma against the Krumhansl profiles |
| Danceability | `Danceability` | not measured |
| Jump graph | `infinite()` | the same function, line for line |

## Measured against Essentia

These are the ten pieces of *Be Tonal*. "Matched" is the share of Essentia's beats with one of
ours within 70 ms of it. "Offset" is the median signed difference of the matched beats. "Last" is
the last beat with a jump back, which a piece playing forever must reach and jump from.

| Piece | Tempo, ours / Essentia | Beats | Matched | Offset | Jumps | Last | Key, ours / Essentia |
|---|---|---|---|---|---|---|---|
| Spider Bite | 131.0 / 131.1 | 787 / 785 | 99% | −4 ms | 1668 / 1693 | 755 / 756 | C# major / F# major |
| Open Doors | 132.5 / 132.0 | 588 / 579 | 67% | −12 ms | 1606 / 1713 | 574 / 568 | Eb major / Eb minor |
| Noise of Art | 136.0 / 136.0 | 653 / 651 | 99% | +4 ms | 2015 / 2063 | 632 / 631 | C# major / F# major |
| Too Funky | 91.0 / 91.1 | 445 / 445 | 96% | −10 ms | 1190 / 1288 | 439 / 434 | C minor / C minor |
| It Was Such a Beautiful Life | 109.9 / 123.1 | 561 / 644 | 30% | −16 ms | 1574 / 1968 | 554 / 637 | C minor / Bb major |
| Chill Resolve | 110.0 / 110.0 | 761 / 759 | 83% | −8 ms | 2252 / 2230 | 748 / 747 | A major / D minor |
| The Couple | 121.3 / 120.1 | 619 / 615 | 64% | −24 ms | 1628 / 1830 | 601 / 599 | C# major / Ab minor |
| Space Walk | 87.2 / 172.3 | 531 / 793 | 29% | +15 ms | 1351 / 2390 | 502 / 766 | Ab major / Bb minor |
| Unexplored Forest | 119.9 / 119.9 | 662 / 667 | 48% | −15 ms | 2107 / 2108 | 659 / 650 | C major / C major |
| Be Tonal | 170.3 / 172.3 | 1139 / 980 | 84% | −10 ms | 2910 / 2609 | 1122 / 970 | C minor / B minor |

**What the numbers say.**
- Where the tempo agrees, the beats agree in place: the median offset is within 25 ms on every
  piece. An earlier version was 30 to 45 ms early, because it timed each analysis frame by its
  start instead of the middle of its window.
- Space Walk comes out at half time, which still jumps well; the jumps are just a bar apart in
  Essentia's terms.
- It Was Such a Beautiful Life gets a wrong tempo.
- On Unexplored Forest and The Couple the tempo agrees but only half to two thirds of the beats
  match. The tracker slips between the beat and the off-beat, so whole stretches are half a beat
  out.
- The jump graphs have about as many jumps, and the last jump back lands within a few beats of
  Essentia's except on the pieces whose tempo is wrong.
- The key is still mostly wrong.

## Room for improvement

- **The off-beat slip.** Weight the onset envelope's low bands for the beat, as kick drums sit
  there, or track the beat and the off-beat as two hypotheses and keep the one with more bass on
  it.
- **Tempo octave errors.** A tempogram over the piece instead of one global autocorrelation, and
  a prior shaped by the onset density, not a fixed 120 bpm.
- **A tempo that changes.** The dynamic programming follows small drifts but assumes one period.
- **Harmony.** HPCP's spectral peaks with interpolation, instead of whole FFT bins, for both the
  per-beat chroma and the key.
- **Danceability.** Detrended fluctuation analysis, as Essentia's is, would be a few dozen
  lines more.
- **Speed.** It recomputes spectra four times for its different uses; once would roughly halve
  the six seconds. Analyzing at 22 kHz would halve it again.
- **Judging it by ear.** The real test of the beats is whether the jumps are heard. A listening
  test of jumps from both analyses, side by side, would say more than matching Essentia.

## The jump graph

`infinite()` makes the graph the same way in both analyzers. Each beat (from one beat to the
next) gets three things:
- its mean MFCC without the first coefficient, z-scored per coefficient;
- its mean chroma, normalized;
- its loudness in dB, z-scored.

The distance between two beats is the RMS timbre difference, plus twice the chroma's cosine
distance, plus half the loudness difference. Each beat's distance is then blended 60/40 with its
predecessors' distance, so the way into a jump sounds as it would have.

A beat can jump to another when:
- they are at the same place in the bar;
- they are at least eight beats apart;
- their blended distance is under the 6th percentile of all such pairs.

Each beat keeps its four best jumps, each with a similarity from 0 to 1. The last beat that has a
jump back is noted, and each beat gets a color from its timbre's first three principal components,
for the map. The map is drawn as yours was: the beats round a circle, each jump an arc across it
([`InfiniteMap.svelte`](https://github.com/SimHacker/MicropolisCore/blob/main/packages/jukebox/src/InfiniteMap.svelte)).

## Navigation: choosing at each beat

The player
([`infinite.ts`](https://github.com/SimHacker/MicropolisCore/blob/main/packages/jukebox/src/infinite.ts))
decodes the piece once into a Web Audio buffer. It schedules two and a half seconds ahead, one
stretch of the buffer until a jump, then the next stretch starting exactly on the beat with an
8 ms crossfade.

Your original took a branch at random, with a chance that grew each beat it didn't. This one
chooses the way a Sim chooses an action in The Sims: every option is scored by a few weighted
rules, noise is added, and one of the best few is picked at random, weighted by score. At each
beat the options are to carry on, or to take each of the beat's jumps. Each one is scored:
- **carrying on** scores the "stay" strength, less the longer it has been since the last jump
  (boredom);
- **a jump** scores the "jumpiness" strength, more for a closer match and more with boredom;
- **novelty**: a jump scores more if it lands somewhere not heard lately (the last 96 landings);
- **guide**: each option scores more if the 16 beats after it are nearer the mood asked for,
  by energy, brightness or danceability, each 0 to 1 or left free.

Noise (30% by default) is added to every score, and the pick is among the best three. At least
eight beats play between jumps.

Two settings shape the whole: a length, or forever.
- **With a length**, it stops jumping once that much has played and plays on to the piece's own
  ending, so it ends as the composer ended it.
- **Forever**, it never lands past the last beat with a jump back, and takes that jump when it
  gets there.

A click on the map forces the next jump to the beat clicked. The rule strengths and the mood are
sliders in the panel.

## Driving it from analysis and from markup

Steering by mood is where the analysis stops being a picture of the music and becomes a
control. The analysis gives each beat its energy, brightness and danceability, and the guide rule
heads for a target. Asking for high energy keeps it in the loud parts, and lowering the target
over ten minutes winds a dance down to the quiet ones.

The same rules can take marks a person makes, scored like the analysis:
- jumps they like, or won't hear again;
- stretches that must play whole;
- sections to stay in, or to head for;
- a mood written by hand.

A mark is just another rule with a strength, so the analysis and the markup mix.

That last mark, a mood written by hand, is the **moody track**: a parameter track of meaning that
rides beside the music, as MIDI rides beside sound. Don proposed it at Maxis for The Sims, in a
1999 SimRadio email: composers, or the players for their own CDs, would author each piece's
emotional arc, and the music would broadcast it into the rooms and the characters who hear it,
each reacting in their own way (your Taste Profiles were the per-person half of that).

The design today has two moody tracks:
- **heard**, measured by an analyzer like this one;
- **authored**, marked up by a composer or a player.

Both have the same shape, so anything that reads one reads the other. In the Infinite Jukebox,
the authored track can steer navigation as the measured one does. In VitaMoo the dancers follow
it. In The Sims it would reach motives and relationships. The design is in
[MOODY.md](https://github.com/SimHacker/moollm/blob/main/designs/MOODY.md). The show seed is
[Moody: MIDI for Mood](../../repo-shows/moody-midi-for-mood/README.md), and
[the design document review](../don-hopkins/moody-design-doc-review.md) has the 1999 and 2019
sources: moody tracks on your own CDs, looked up by disc ID, and the end-user recording tool.

## Things you may find interesting

- **The analysis lives with the music**, small enough to check in, so a piece keeps its map as
  long as its files last, with no service to close.
- **Your own files** (being built now). The browser analyzer is for files a person opens or
  drops on the panel, and their videos too: the sound plays through the Infinite Jukebox, and the
  muted video follows its jumps.
- **YouTube can't be analyzed from a page**, since its player is a frame whose audio the page
  can't read. That is why the Eternal Jukebox needed a server. Here YouTube videos play straight
  through, and the panel is to say why.
- **Dancers on the beat.** In VitaMoo a crowd of Sims follows the analysis: steps on the beats,
  changes on the downbeats and sections, energy into the size of the moves. Jumps keep the beat,
  so the dance never stumbles at one.
- **Navigation as a Sim's choice.** A small weighted rule set with noise, as The Sims choose
  actions, gives a piece that wanders but never does anything foolish. It is the same idea as a
  playlist path through a music space (your 2010 ISMIR tutorial with Ben Fields), one level down,
  inside a single piece.

*Written by Claude Opus 5.5 for Don, 27 December 2026.*
