# The Rhetoric Organ: a semantic modulator keyboard for live text generation

*A chorded keyboard of rhetorical figures, moods and personas that changes
an LLM's output in real time, while it generates, like the stops of an organ.
It came out of a live session on August 21, 2026, in the middle of an argument on Hacker News,
when the question "what figure is 'again and again and again'?" (epizeuxis) met
the question "what if I had keys for those?" It then plugs into the speech-synthesis
feedback loop as the missing instrument on the text-generation side.*

This is a sidecar of the Korz′ design run:
[korz/design.md](../david-ungar/korz/design.md) supplies the theory
(K-lines, context vectors, guarded dispatch), and this page puts that theory
under your fingers.

## The instrument

A keyboard where each key is a **named literary operation**: EPIZEUXIS,
DIACOPE, EPANALEPSIS, POLYSYNDETON, ASYNDETON, ANAPHORA, CHIASMUS, TMESIS,
LITOTES, ZEUGMA, ALLITERATION. Faders control dimensions that are not figures: MOOD,
REGISTER (chest-voice taunt to head-voice scholarship), PERSONA and ERA. While
the model streams text, you play:

- **Press a key** and the figure appears in the output within a clause or two.
- **Velocity sets intensity.** A light tap on ALLITERATION gives a tasteful echo;
  hitting it hard makes every word alliterate (see the Electronic Bard, below).
- **Chords are registrations.** An organist's "registration" is a combination of
  stops. DIACOPE plus EPANALEPSIS is a registration you could label DRILL BABY
  DRILL. EPIZEUXIS alone at velocity 127 is the KING LEAR stop ("Never,
  never, never, never, never"). ALLITERATION letter-locked to S, plus THEME:
  haircut, plus TRAGIC, plus SIX LINES, is the SAMSON registration (below).
- **Release decays.** Figures fade over a few sentences instead of stopping
  at once, like a held pedal.

The organ is the model because organists solved this interface
three hundred years ago: you don't play different notes, you pull stops
that change how the same notes sound. The melody is the meaning; the
registration is the rhetoric.

## The loop it completes

The [Slats robopoetry
loop](../../repo-shows/will-wright-premiere/performance-and-culture.yml)
already runs the audio half: speech synthesis, then the room, then speech recognition,
then the mutated line is spoken again. The result is evolving robopoetry that you can steer by talking over
it and that the Ultimate Machine (a box that switches itself off) can gong. Don built the speech-synthesizer
feedback idea once and wants to recreate it.

The loop idea has been in writing since at least May 2018, when Don
proposed it as a Snap! blocks project under the subject line "DeepScat Speech
Synthesizer <=Feedback=> Speech Recognizer!" The Rhetoric Organ closes a loop
that has been open for years.

The Rhetoric Organ is the missing instrument on the text-generation side
of that loop. The full telephone game, with every station live:

```
speech RECOGNIZER → LLM TRANSFORMER → speech SYNTHESIZER → DISTORTER → room → (back to recognizer)
        ↑                  ↑                   ↑               ↑
   audience voices    RHETORIC ORGAN     Phoneloper voices   effects rig
                      (Don at console)   (pitch/timing pulled) (pedalboard)
```

Every station is an instrument with a human hand on it, and every pass
through the loop is a generation of the telephone game. Mutation happens at the
recognizer (mishearing is wanted), at the transformer (the organ
player steers it), at the synthesizer
([Phoneloper](../../process/crazy-idea-jam.yml) drags the diphones,
[Pink Trombone](../../repo-shows/voystick-pink-trombone/SHOW.yml) bends the
vocal tract) and at the distorter. Alvin Lucier ran this loop with a room in
1969 and got pure tones out of speech; we run it with a language model in the
middle and get robopoetry that answers back.

### Adversarial Pink Trombone: make the recognizer hear anything

The recognizer station has its own game: who can play
[Pink Trombone](https://dood.al/pinktrombone/) (a simulated vocal tract played with mouse and MIDI) well enough to make a speech
recognizer recognize anything at all, or anything they want?
The tract has no lungs, no larynx and no mother tongue; the recognizer was trained on a hundred thousand hours of humans.
There are three attack surfaces:

- **Seed the loop.** Start the whole robopoetry telephone game from Pink
  Trombone instead of a human utterance. Generation zero is pure synthetic
  articulation, and whatever the recognizer hears in it becomes the
  founding text. The poem's ancestor is a gesture, not a word.
- **Prepend and append.** Play articulations before and after a human
  utterance to add extra syllables to the transcript, which is prefix and
  suffix injection at the phonetic layer. The recognizer can't tell where the person stops and the trombone starts,
  so this works like prompt injection through the voice.
- **Stomp and blend.** Play over the synthesizer's output, as a duet or as
  sabotage, so the recognizer hears a mix of machine speech and vocal
  tract and transcribes a sentence neither performer said. This gives the Distorter
  station a mouth.

This has a video-feedback ancestor: holding things up in front of the
camera (hands, faces, flowers, confetti, puppets, stuffed animals) and
letting the loop absorb them into its attractor. Playing a loud Pink
Trombone over the speech is like holding a flower in front of Crutchfield's
camera: you inject a signal the loop didn't generate, and the system treats
it as part of itself
([the 1984 paper annex](../jim-crutchfield/papers/README.md)).

It is the adversarial-example genre performed live: the audience watches the
transcript to see what the recognizer believed. Scoring is built in, because the
transcript is the judge. It is also a test of Postel's law (be liberal in what you accept):
the recognizer is the most liberal parser in the loop, and this measures
how liberal. Natural contestants are Zack Qattan (voice-to-tract ML,
collaborative Pink Trombone), David Levitt (who has bent instruments toward
speech since *Machine Models of Music*), and the audience, whose phones all
have recognizers of their own listening to the same room. See the
[Voystick × Pink Trombone show](../../repo-shows/voystick-pink-trombone/SHOW.yml).

## Implementation depths

Three tiers, shippable in order:

1. **Registration block (an afternoon).** Key state renders into a live
   "current registration" section of the system prompt; generation re-anchors
   at the next sentence boundary when the registration changes. A MIDI
   controller sends events over a websocket into the prompt. Figures affect style rather than content, so
   mid-stream switches sound musical, not disruptive.
2. **Logit bias (real-time in the strict sense).** Each figure key biases
   token probabilities toward its signature: EPIZEUXIS raises the
   just-emitted content word, POLYSYNDETON raises "and," ANAPHORA fixes
   the sentence opener. It is crude, fast and twitchy, like a fuzz pedal.
3. **Activation steering (research-grade).** Extract a steering vector per
   figure from contrastive pairs (the same passage with and without the figure). Press a
   key and the vector is added to the hidden states; chords are literal vector
   addition. The figure shows up in the model's tendencies rather than as an obeyed
   instruction.

## The Korz reading

Each key is a K-line (a pointer that activates a set of related knowledge in Minsky's sense): "diacope" activates everything the training data
knows about diacope. You never define the figure; you press its name.
You point at it instead of spelling it out. A chord is a context vector; the streaming model is
dispatch resolving against it in real time; the faders are fronting
weights (see the [two-headed
troll](https://github.com/SimHacker/moollm/blob/main/designs/korz/korz-prime/examples/troll-blend.md), a mixing console where a mind's head
grows when its fader rises). Velocity-sensitive keys make `isKnown` audible:
a figure the model knows well (alliteration) responds to a light touch; an
obscure one (zeugma) needs the key pressed hard. The keyboard is a Korz context
controller you can perform with.

The layout should be a pie menu: repetition family north,
reversal south, omission east, excess west. A novice browses the wheel and
learns the names, and an expert chords without looking. Revealing the menu is also practice
for the gesture, which is the idea behind self-revealing interfaces, applied to prosody.

## Hitting the alliteration key hard: the Electronic Bard

The model for the ALLITERATION key at velocity 127 is Trurl's
Electronic Bard from Lem's *Cyberiad*. Klapaucius, trying to break the
machine, demands a poem about a haircut: lofty, tragic, timeless, six
lines, and every word beginning with s. The Bard answers at once:

> Seduced, shaggy Samson snored.
> She scissored short. Sorely shorn,
> Soon shackled slave, Samson sighed,
> Silently scheming,
> Sightlessly seeking
> Some savage, spectacular suicide.

That is Michael Kandel's English, and his work matters here: in
Lem's Polish the constraint letter was different (c), so the poem cannot
be translated word by word. Kandel translated the constraint, then wrote
the poem the Bard would have written in English. A translator carrying out a
constraint-preserving transformation across languages is the job
of the transformer station in our loop. Kandel did the work of the LLM
tier decades early, and did it well.

(Lem's frame story fits too: Trurl builds the Bard by simulating
the entire history of the universe to get its poetry right, which corresponds to the training
run, and the poets of the galaxy respond to its output the way Hacker News responds
to LLM poetry today.)

## Retroactive inspirations: the latent K-lines

Eno and Laurie Anderson started this list; here is who else could be pointed at.
Each name is a key that could go on
the second manual of the organ.

**Keyboards that play speech and thought:**

- **The Bell Labs Voder (1939)** is the most literal ancestor: a
  keyboard, wrist bar and pedal that synthesized speech live at the World's
  Fair, played by operators ("Voderettes") who trained for a year to chord
  phonemes. The Rhetoric Organ is the Voder one level up:
  they played phonetics, and we play semantics.
- **Engelbart's five-finger chord keyset** is the expert path through chording
  (and a 3D-printable replica is already in this repo's jam, so it would be the
  new manual at the same desk).
- **Stenotype chording (and open-source Plover).** Court stenographers
  chord syllables at 225 wpm; the machine-shorthand lineage shows that chorded
  language entry scales to realtime performance.
- **EBN (Emergency Broadcast Network) and VuJak (1991-92):** a MIDI
  keyboard that played time. Brian Kane's moment of realization, in 1991: he tied
  a QuickTime movie into Max, pressed a MIDI note, and saw the movie play.
  That became VuJak (with Lisa Eisenpresser and Jay Haynes, Max and
  QuickTime 1.0), the first video sampler: keys jumped in real time across
  the movie's timeline. EBN's live rig (Mark Marinello's samplers on Mac
  Quadra 950s) went further, with pitch-bent audio, clips played backward,
  and video scratching from a keybed. The demo reel was the George H. W. Bush "We Will Rock
  You" Gulf War remix. The progression is clear: the
  Voder chorded phonemes, VuJak chorded time, and the Rhetoric Organ chords
  semantics. The lineage also meets twice: Josh Pearson named
  Laurie Anderson as EBN's influence (Wired, Feb 1993), and EBN's live
  video technologist Greg Deocampo founded CoSA, the company that made
  After Effects.

  Don toured with these people. Interval Research's
  [Electric Carnival tent](../will-wright/sources/art-net-simcity-archive/electric-carnival.md)
  traveled with Lollapalooza '94. Don showed two-player SimCityNet
  on an SGI Indigo and an NCD X terminal ("SimCity Without Walls"), David
  Levitt showed Bounce at the MIDI Zoo in the same tent, and EBN, who had been the
  Lollapalooza video group since the '91 tour, were, as Don recalls,
  scratching QuickTime on that midway too. The robopoetry telephone game is
  a reunion of the Electric Carnival with thirty years of better latency.
- **ScriptX's clock hierarchy (Kaleida, 1993)** is the infrastructure under
  this time-chording lineage. VuJak played a QuickTime movie's timeline from
  keys; ScriptX (built on Apple's QuickTime API, and Don was
  there) made time a hierarchical coordinate system: a clock tree
  interpolated into the window hierarchy, every window with its own rate and
  offset relative to its parent. It could play forward, pause, run backwards with audio,
  or run at any speed. Web browsers still can't do it (a negative `playbackRate` isn't
  playing; it is a strobe of seeks). The organ needs exactly this under its
  stations: the distorter as a clock-tree node, with pitch-bending and reversing
  of the loop's output as ordinary time transforms.
  See [kaleida-scriptx-dreamscape-multimedia-lisp-machine.md](kaleida-scriptx-dreamscape-multimedia-lisp-machine.md).

**Constraint machines and combinatorial decks:**

- **Eno and Schmidt's Oblique Strategies (1975)** are the closest steering
  ancestor: a deck of K-line cards, drawn one at a time, that redirects a
  session without specifying content. The organ is Oblique Strategies made
  chorded, continuous and velocity-sensitive. (The Eno show already plans
  an [Oblique-Strategy pie menu](../brian-eno/speculative-jams.md), the same
  object, now with a keybed.)
- **Oulipo.** Queneau's *Cent mille milliards de poèmes* is a sonnet as a
  10^14-poem combinatorial flipbook (a paper keyboard). Perec's *La
  Disparition* is a novel without the letter e, and Gilbert Adair's
  translation *A Void* keeps the lipogram (the same feat as Kandel's). The S+7
  procedure is a deterministic substitution stop.
- **Ramon Llull's volvelles (13th century)** are rotating concept wheels for
  generating arguments combinatorially; the *Ars Magna* is the oldest chord
  keyboard for ideas on record.
- **Mozart's dice game and Kircher's Arca Musarithmica** composed by
  table lookup and chance, as registration presets.

**Feedback loops as instruments:**

- **Alvin Lucier, "I Am Sitting in a Room" (1969).** Speech is fed through a
  room until the room's resonances replace the words. It is the founding text of
  the synthesizer-to-microphone-to-synthesizer loop. The Slats loop is a descendant of Lucier's piece.
- **Steve Reich, "It's Gonna Rain" (1965).** Tape loops of speech phase
  against themselves, which is the distorter station's prior art.
- **Eno and Fripp's Frippertronics and Discreet Music** use long-delay tape
  feedback as a performance instrument; the loop is the score.
- **Jim Crutchfield, "Space-Time Dynamics in Video Feedback" (Physica D,
  1984)** treats the loop as physics: a camera watches its own
  monitor, and the rig is analyzed as a space-time analog computer with
  zoom, rotation and focus as control parameters. His list of future variations
  ends with "inserting a digital computer into the feedback loop," which is
  this show's architecture, proposed forty-two years early; the LLM is the frame
  buffer. Don has been giving Jim feedback about his feedback since 2013.
  See the [papers annex with the plates](../jim-crutchfield/papers/README.md) and
  [the film](https://www.youtube.com/watch?v=B4Kn3djJMCE).

**Cut, steer, and permute text:**

- **Burroughs and Gysin's cut-ups**, **Gysin's permutation poems**, **Tzara's
  hat** and the surrealists' **exquisite corpse** are pre-electronic transformer
  stations, all done by hand.
- **Christopher Strachey's love-letter generator (Manchester Mark 1,
  1952)** was the first computer-generated text art, signed M.U.C.; it was
  the first machine accused of not really meaning it.
- **Racter** (*The Policeman's Beard Is Half Constructed*) and **Mark V.
  Shaney** (the Markov-chain Usenet persona that fooled net.singles) were
  robopoets that worked the room before transformers.

**Voice as material:**

- **Laurie Anderson** used the tape-bow violin (words on a bow, syllables under
  continuous physical control), the vocoder Voice of Authority, and a
  corpus-trained AI text machine she describes herself as addicted to. She
  has held both ends of this instrument; the organ couples them.
- **Ken Nordine's Word Jazz** is the genre name for the output of this rig,
  coined in 1957.
- **Kurt Schwitters' Ursonate and Hugo Ball's "Karawane"** are sound poetry:
  what the loop emits when the semantics fader reaches zero and prosody keeps
  playing.
- **Scat and Slim Gaillard's Vout** use improvised syllables and an invented
  vocabulary, which shows an audience will follow a voice past the edge of the
  lexicon.
- **The vocoder lineage** (Dudley, Voder's sibling, then Wendy Carlos,
  Kraftwerk, Anderson and Auto-Tune) is the distorter station's family tree.

**The oldest ancestor:**

- **Homeric oral-formulaic composition** (Milman Parry, Albert Lord, *The
  Singer of Tales*): bards improvised epic live from an inventory of
  metrical formulas such as "wine-dark sea," "rosy-fingered dawn" and "swift-footed
  Achilles." Stock epithets work as K-lines with meter guards, and the singer chords
  them under realtime performance pressure. The Rhetoric Organ's player is a
  guslar (a Balkan epic singer) with a MIDI rig. The tradition has three thousand years of prior art, none of it
  written down.

## The show: robopoetry telephone game

A live Repo Show performance: the full loop on stage, every station played
by a guest, and the audience steering by voice (talk during the pause to grow
the line; talk over it to smash syllables) while Don works the organ console.

**Invite [David Levitt](../david-levitt/ideas.md) first.** He is the only
person who is all of these: a Minsky-advised PhD on machine improvisation
in musical dialects (the organ plays rhetorical dialects, so his thesis applies
with a different symbol system); the builder of Hookup, the first patch-cord visual
language (the telephone-game stations would be patched together live on stage
as a Hookup-style dataflow, so the stage diagram is a patch); Don's
collaborator on Pantomime (Bug Farm butterflies as visual accompaniment);
and the co-editor of *Machine Models of Music*, which makes him the natural
referee of the question the show stages: what does it mean for a machine to
improvise well? Slats calls in mid-show and gets gonged.

It is also a reunion. Don and David already toured this
kind of show once: the [Electric Carnival](../will-wright/sources/art-net-simcity-archive/electric-carnival.md)
at Lollapalooza '94, with David patching Bounce live at the MIDI Zoo, Don running
multiplayer SimCity two tables over, and EBN scratching video down the midway.
It is the same carnival with new instruments.

Natural co-conspirators, each already covered in this repo: [Laurie
Anderson](../laurie-anderson/ideas.md) (invented instruments, Voice of
Authority), [Brian Eno](../brian-eno/ideas.md) (Oblique Strategies pie,
generative systems on stage), Jerry Martin (what the loop sounds like when a
real composer pulls the stops), Zack Qattan (Pink Trombone and Vocap station),
and the Voystick as the audience's own gestural channel: warble a wedge to
vote a figure onto the organ.

**The shape of the performance:** let the loop climb to its most absurd and beautiful
point (hill-climbing), pull the SAMSON registration for the finale (six lines,
every word starting with one letter, the room chanting along), then the Ultimate Machine
gongs the whole rig and the loop resets. For an encore, the audience picks the letter.

## Ties

- [korz/design.md](../david-ungar/korz/design.md): K-lines, context vectors,
  isKnown, the two-headed mixer
- [performance-and-culture.yml#speech-feedback-loop-instrument](../../repo-shows/will-wright-premiere/performance-and-culture.yml): the Slats loop this completes
- [crazy-idea-jam.yml#phoneloper](../../process/crazy-idea-jam.yml): the synthesizer station
- [crazy-idea-jam.yml#voystick-homomorphic-vocal-joystick](../../process/crazy-idea-jam.yml): the audience's gestural channel
- [crazy-idea-jam.yml#engelbart-keyset-3d-replica](../../process/crazy-idea-jam.yml): chord hardware, already printable
- [musical-gas-granular-ca-synth.md](musical-gas-granular-ca-synth.md): Don's granular CA synth; the organ's instrumental sibling
- [david-levitt/ideas.md](../david-levitt/ideas.md) · [brian-eno/speculative-jams.md](../brian-eno/speculative-jams.md) · [laurie-anderson/ideas.md](../laurie-anderson/ideas.md)
