# What to call it

Notes from December 2026. ECG stays the module name. The words on the page are plainer.
The live page that uses them is [Toward a blend you can push](../../apps/ties/examples/ecg/articles/toward-a-blend-you-can-push.md).

## The module name

**ECG** is Tom Ngo's name. He built it at Interval Research. The patent is
[US5933150](https://patents.google.com/patent/US5933150), J. Thomas Ngo and Bruce Randall
Donald, filed 6 August 1996, expired 6 August 2016. Tom is glad it is out. He wants it used.

The package stays `@wwsff/ecg`. The letters stay on the import, the patent credit, and the
history. Tom's own expansion, Embedded Constraint Graphics, is the 1996 name, written for
pictures. The mechanism blends any list of numbers, so a face, a pose, a screen of windows,
and a bar of music are the same call. The expansion is a poor label for that, and the
acronym on its own does not say what you do.

The literature calls the act
[direct manipulation](https://en.wikipedia.org/wiki/Direct_manipulation_interface): you act
on the thing itself and it answers (Shneiderman, 1983; Sutherland's Sketchpad; Lewis and
Anjyo's *Direct Manipulation Blendshapes*). It is a poor name to put in front of someone.
It does not say what happens, and "manipulation" sounds like a trick. The page says
**toward**.

## The verb, and the directions

You are already in a blend. A push moves that blend toward a quality.

**Toward** is the verb. Push the face toward a smile. Push the screen toward reading.
Push the band toward funky.

**Ways** are the directions. For music they are adjectives: faster, deeper, calmer,
funkier. A way can be a target of its own ("funky" is a corner), or a number every target
carries, averaged by the blend (every mix has a depth, and the blend's depth is the
weighted mean).

Other verbs that also fit, if "toward" is too quiet:

| Verb | A person says | Where it strains |
|------|----------------|------------------|
| **Lean** | Lean it funkier. | Fits a body and a groove. |
| **Bend** | Bend it deeper. | The bus dance already says a person bends the music. Can sound like a pitch wheel. |
| **Tint** | Tint it calmer. | Fits color and mood. |

The piece names below stay put whichever verb wins.

## The pieces

Tom's words stay in the code (`examples`, `zones`, `drive`, `tug`, `walk`). These are the
words next to the demos.

| In the code | Call it | What it is |
|-------------|---------|------------|
| Example, a corner | **Target** | A place the blend can arrive. For the band, the music engine's own configuration. A pose, a mix, a layout. |
| A direction through the blend | **Way** | An adjective. Faster, deeper, calmer, funkier. |
| Weights | **The blend** | How much of each target you are, right now. |
| Zone | **Room** | The ways allowed to mix together here. A frown mixed with a smile is mush, so they are not in one room. |
| Shared face, the via point | **Door** | Where you leave one room for the next, carrying the blend you arrived with. |
| Complex | **The map** | Rooms joined by doors. A song is a map. |
| Tug, `walk` | **Push** | You push the picture, the body, or the sound. The blend follows. |
| Drive | **Play** | The blend becomes what you see or hear. |
| Clip motion | **The part** | The blend, written down over time. |
| Skeleton | **The body** | What a part plays on. VitaMoo is one. |
| Skin | **The drawing, the sound** | How a body or a band shows the same part. |
| Null space | **Wiggle room** | Weight changes that do not move the point you are holding. A body can breathe while a hand stays put. |
| Feel knobs | **Touch** | How the push feels: rubber, clay, puppet. |

`mix` in [lerp.ts](src/lerp.ts) is the blend of two targets. `drive` in [drive.ts](src/drive.ts)
plays the blend. `walk` in [walk.ts](src/walk.ts) is the push. `viaPoint` in
[complex.ts](src/complex.ts) is the door.

## How the page should feel

Bret Victor's explorable explanations, and the spirit of Chaim Gingold's SimCity reverse
diagrams (the picture of a system, labeled from the source, that you can be inside):

1. How does this work?
2. Let me play with it.
3. That file is the code. That file is the numbers. I can change them.

The big demos keep their data in `apps/ties/examples/ecg/data/`, one piece per file
(a mouth, a pose, a layout), and the article links open those files, and the source, in a
new tab. The running picture and the file are the same numbers.

One scrolling page, or one step at a time with an index and Next. Both read the same
articles. The steps are the tours. The one page transcludes them.

## The band

The music engine's state is a configuration: the fields [`Twist`](../cabinet/src/dance.ts)
already has, and the knobs around them. Skew, phase, gate, echo, ratchet, octave, which
instrument, mirror, loudness, tempo, which tracks are up. An example for ECG is one of those
configurations, written out as numbers. You edit the numbers. What you hear is what you wrote.

Today the emulator reaches that state by hashing bits. The front panel, the Apple's 120 bits
at `$C041`–`$C04F`, and the PDP-10's data switches are folded by
[`switchWord`](../cabinet/src/dance.ts) and [`twist`](../cabinet/src/dance.ts) into one
configuration. The harmony's next phrase is picked by a hash of the code the machine has run.
The mapping is arbitrary. Flip one bit and the whole setting jumps. That hash is an artifact
of storing machine state as bits. It is a useful way to *copy* a configuration: run the hash
once, paste the numbers it produced, and then the numbers are the example. After that the
hash is gone. The configuration is what you blend, push, and save.

A way is an adjective on that configuration: faster, deeper, calmer, funkier. The blend is a
mix of configurations, so the between is a real setting the hash never had to invent. A room
is a few configurations allowed to mix. A door joins rooms. *Paradise by the Dashboard Light*
is the picture: the car, the baseball bridge, and the vow are different rooms. You cross at a
shared downbeat. You do not stir the broadcast into the ballad.

The ladder, each step one idea, the last one the crescendo:

1. **Two configurations.** The plain dance, and one you typed. Push along the line. Hear the between.
2. **Three configurations.** Idle, busy, pen down. A room. Each is the engine's own fields.
3. **Paste a hash, then throw it away.** `twist(word)` fills the numbers once. Edit them. The word is not the example.
4. **A song has rooms.** Verse and bridge, one door.
5. **Crescendo.** Walk from the quiet room through the doors into the full one. Loudness and brightness are fields of the same configuration, so the sound swells as you cross.

### A music card for the Apple ][

The same fields, on a card, with no hash in the path. Slot *n* already speaks in sixteen
soft switches at `$C0n0`–`$C0nF`. Each switch is one parameter. The byte the 6502 stores is
the byte the engine plays, and a read returns that byte.

Forth stores it. Logo deposits it. Both already run here: Don's ProDOS Forth, Apple Logo II,
Terrapin Logo. A word or a procedure sets "funkier" by writing the funky configuration's
bytes, or writes one field and leaves the rest. ECG on the other side of the card blends
those configurations when the program would rather push than poke. The card is the faithful
view of the engine. The hash remains a menu of starting points you can copy in.

### The shape, in the words it arrived in

These are the names in the papers. Each one is an ordinary thing you already know from a
face, a song, or a machine. The page uses the shorter word after the definition.

A [dimension](https://en.wikipedia.org/wiki/Dimension) is one axis you can turn by itself.
Skew is one. Echo is another. Octave, loudness. On a face, the brow is one and the mouth is
another. On a machine, Korz's "who is asking" is one and the address is another.

The [Cartesian product](https://en.wikipedia.org/wiki/Cartesian_product) is every combination
of one number from each axis. A soup, a main, and a dessert. A brow, a mouth, and an eye.
Skew, echo, octave, and loudness. One combination is one point. This is not a product you
sell, and it is not a [dot product](https://en.wikipedia.org/wiki/Dot_product). A dot product
multiplies matching numbers and adds those up. The blend uses that later, as the weighted
sum. The Cartesian product is the menu of combinations the point is chosen from.

A [simplex](https://en.wikipedia.org/wiki/Simplex) is the smallest patch that joins a handful
of those points. Two points make a line. Three make a triangle. Four make a tetrahedron.
Inside the patch, a point is weights that stay positive and add up to one
([barycentric coordinates](https://en.wikipedia.org/wiki/Barycentric_coordinate_system)).
Tom's patent calls that patch a zone.

A [face](https://en.wikipedia.org/wiki/Simplex) is the edge or side two patches share. Tom's
patent calls the landing on it a via point.

A [simplicial complex](https://en.wikipedia.org/wiki/Simplicial_complex) is patches sewn
together at shared faces. The SIGGRAPH paper calls the whole scheme simplicial configuration
modeling (Ngo, Cutrell, Dana, Donald, Loeb, Zhu, 2000).

An adverb, in Rose, Cohen, and Bodenheimer's
[*Verbs and Adverbs*](https://doi.org/10.1109/38.708559) (1998), is a direction through
several axes at once: happier, more upright. Funkier is the same kind of direction. It moves
echo and loudness together and leaves the octave where it is.

[Don't-care](https://en.wikipedia.org/wiki/Don%27t-care_term) is a blank on a form. The rule
matches whatever is written there. Korz (Ungar, Ossher, and Kimelman, Onward! 2014) uses it
for a guard that never mentions some axis. A patch that never changes octave is the same
blank.

A [guard](../cabinet/KORZ-DISPATCH.md), in Korz, is the region where one behavior answers.
The most specific guard that contains the point wins. A simplex is that idea with the
interior filled in: the region where a mix of the corners is legal.

### The words on the page

| The paper's word | The page says | The ordinary thing |
|---|---|---|
| A point in the Cartesian product | **Configuration** | One choice of every axis |
| A point someone picked as a corner | **Target** | A place the blend can arrive |
| An adverb, a direction through several axes | **Way** | Funkier, calmer, a smile |
| Barycentric weights | **Blend** | How much of each target you are |
| Simplex, Tom's zone | **Room** | The patch those targets are allowed to mix in |
| Face, Tom's via point | **Door** | The shared edge, the coordinates the two rooms already agree on |
| Simplicial complex | **Map** | Rooms joined by doors |
| Don't-care | the axis the room leaves alone | A blank. The blend does not move it |

A configuration is one number for skew, one for echo, one for octave, one for loudness. A
target is a configuration someone chose. A blend is a point between targets, inside a room.
A way is a direction: funkier moves several numbers together. A door is the edge two rooms
share. An axis a room leaves alone stays put, in the blend and in a Korz guard.

The hash had folded every axis into one integer, so a guard could not name echo and a push
could not move echo while the octave stayed. Restoring the fields restores the axes. The
card's byte is the integer the 6502 can store. The engine's number is what that integer
stands for. Korz answers from the byte. The blend moves the number.

## Where the code lives

For now, the existing repos. ECG is `@wwsff/ecg` and the music engine is the `./dance` export
of `@wwsff/cabinet`, both in this workspace. VitaMoo is in MicropolisCore. The blend is the
seam: ECG produces weights and a configuration, the dance reads the configuration, VitaMoo
reads pose weights. The page is where they meet. [vitamoo.space](https://vitamoo.space) is the
body.

The plan, on hold, is in [packages/README.md](../README.md). A new monorepo for the
MIT-licensed reusable modules, packages and apps of every language together, and a separate
repo for an app that is big enough to want one. The GPL Micropolis code stays in
MicropolisCore. VitaMoo is Don's, so it can take a less restrictive license and move with the
other reusable work. Until that repo exists, nothing moves.

## The body, then one beat

The character ladder ends at [VitaMoo](https://vitamoo.space), Don's renderer for The Sims 1
skeletons, meshes, and animations (CMX, SKN, CFP), open source in
[MicropolisCore `packages/vitamoo`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo).

1. **Two poses.** Stand, and a step. Push a hand. A pose is a **skill** and a **time** into it: pick the skill, then scrub to the moment. That sample is the target. The simple demos do not play the skill. They hold the pose you picked.
2. **A phrase.** A few poses in a loop, one time around the loop to a bar. An edge can carry the step forward, as the inchworm does.
3. **Rooms.** A sit and a dance do not blend into mush. A door between them.
4. **Loops in time.** Two skills playing together, each a loop, the blends crossfading while both stay on the same bar. That is what The Sims does with skills, and it is the dancing crossfade. It can show up before the later rungs. Partial body is the same blend on a part: the arms are one loop, the rest of the body another, overlaid. The head can be its own poses, sampled from head motion and interpolated, which is the head-fake prototype.
5. **VitaMoo is the body.** The part is weights over time. VitaMoo plays that part on a real skeleton. The stick figures on this page are a stand-in skin.

The Sims' head look was procedural quaternion blending, a separate path from the animation engine that crossfades skills. At Maxis in the late 1990s Don drove a dancing demo from a Microsoft joystick with many buttons and knobs, in the spirit of SimShow, and it was never shipped. The machine is lost. There may be a video of it dancing to electrofunk. It was a looper and a crossfader, with partial-body overlay and that head interpolation. The joystick is the push. The loops and the crossfade are the blend.

Then the body and the band share a blend, on one bar. Push the hand and the band leans with it. The crescendo walks the rooms and both swell. That is the combined demo.

The same module is meant to be written again: Unity, Godot, Blender, C#. The TypeScript is one copy, with a test per idea, so a port has something to check against.
