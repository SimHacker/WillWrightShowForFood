# Sound bites: things you play

A sound bite is a short clip cut from a talk, kept as a thing of its own: a few seconds of someone's
voice, with its picture, where it came from, and the moment in the video. You play it like an
instrument, over a video or a performance. The first steps are built (below).

A sound board is not a special kind of space. It's what you get when a bunch of things that behave
like sound board buttons are together, in any space: a few of Bill's bites beside his polaroids in
AtkinsonSpace, a cluster of them gathered by a magnet, a row of them on a spike.

The first is Bill Atkinson asking a roomful of students, in front of their professor, "How many of
you guys have done a psychedelic?", at 1:03:43 in his
[talk at Carnegie Mellon](../../characters/bill-atkinson/talks/2019-02-04-cmu/transcript.md)
([the moment](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3823s)). Its place in the performance
is in [VISION.yml](../../characters/bill-atkinson/polaroids/vision/VISION.yml).

## Playing a bite

- **Press** to play it. Press again, and again: each press starts another copy, overlapping the
  ones still playing.
- **Randomize** the speed of each copy, so the copies pile up at different pitches, the way voices
  echo and smear on LSD.
- **Or steer it with the pointer** while it plays: up and down for speed, with below the middle
  playing it backwards; left and right for volume. The same pull-out gesture the pie menus use.

## Combining them

A bite is a thing like any other, so bites combine wherever they are: gathered by a magnet, lined up
on a spike ([SPIKES.md](SPIKES.md)), in a ring as a pie menu of sounds, or loose among other things.
Play them over a video, over each other, or over a performance. A
performance plays them to its cues, the way it plays its other moves
([BLENDING.md](BLENDING.md#a-performance-in-stages)).

## A bite can do more than sound

Triggering a bite can also send commands to the simulation, with parameters: dim the lights when
the question is asked, freeze the things during the silence, start a swirl when the laughter comes.
The speed and volume it was played at can be parameters too, so a fast, loud press does more than a
slow, quiet one. It's one more message on CraftSpace's event bus, the same as any other command
([README.md](README.md#what-the-lineage-teaches-craftspace)).

## Where bites come from

Bites are cut from the talks already transcribed, with their in and out points in the video, the
way the [short-form clips](../../characters/will-wright/sources/1996-04-26-winograd-interfacing-to-microworlds/short-form-clips.md)
of Will Wright's 1996 talk are listed. Each keeps its credit: who said it, where, and when.

## Steps

1. A bite: a clip with its in and out points, its source, and its credit. [built]
2. Press to play, overlapping copies, and random speeds. [built]
3. Steering by the pointer: speed up and down, backwards below the middle, volume across.

Built 2 January 2027: the first bite, Bill's question, cut from Carnegie Mellon's recording at
1:03:43.0 for four seconds, in AtkinsonSpace. Pressing it plays another copy, strayed at random by
up to half an octave. Its pie's Sound cockpit has Play, Speed and Spread pull-outs heard as you pull,
Repeat (faster the further you pull, while you hold it), Backwards, Exactly, Defaults and its Page
(`apps/ties/src/lib/craftspace/bite.js`; an item's `bite: { file, rate, spread }`). Speed and pitch
move together, as on a record; pitch alone needs time-stretching, later.
4. Bites together in any space, and bites played to a performance's cues.
5. Bites that send commands, with their speed and volume as parameters.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
