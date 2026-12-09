# ECG: a blend you can push, and a C# port

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## Play with it first

[Toward a blend you can push](https://hyperties.org/read/ecg/toward-a-blend-you-can-push/) is a
cartoon face you can grab and pull. Drag a lip and it works out how much of each of its drawings to
mix so the lip ends up where you dragged it. Type something and it talks; talk to it and it moves its
mouth with your voice. The page then builds the same dragging up one idea at a time: a head you turn
by the nose, a body, a screen of windows, and a band you drag from plain toward brighter.

That's **ECG**, Embedded Constraint Graphics, Tom Ngo's module from Interval Research (1996). The
patent expired in 2016, and Tom wants people to use it and write it again in Unity, Godot, Blender
or C#.

## How it works

You make a few examples, called targets: mouth shapes, poses, faces, music settings, anything you can
describe as a list of numbers. A blend is a mix of targets. Playing a blend is the half every engine
already has: Unity's blend trees, blendshapes on a skinned mesh. ECG adds the other half, the push:
grab any part of the result and drag it, and ECG solves for the blend that puts that part where your
hand is, changing the weights as little as possible. Targets sit at the corners of small rooms
(triangles, tetrahedra) glued together along shared faces, so a frown and a smile don't turn to mush,
and crossing between rooms doesn't jump.

## Where it fits Goodies

- **Character animation.** Push a Goodie's hand and the rest of the body comes along, because it
  moved with the hand in the poses you made. Loops blend while staying in time, which is what The
  Sims 1 did; I built its character animation off Ken Perlin's Improv, which drove actors from
  blended poses.
- **Personality in motion.** A trait could be a way to push: the same walk, pushed toward
  "bouncier" for a playful Goodie or "heavier" for a tired one. That's the
  [personality layers](ANIMATION-HELP-VITAMOO-AND-PERSONALITY-LAYERS.md) idea with a handle on it.
- **Faces and talking.** Expressions as targets, a mood as a blend, lip sync from text or voice, as
  Mouther does.
- **Music.** The band on the page is a handful of numbers, skew, shift, echo, loudness and tempo,
  blended between configurations. A Goodie's mood or the time of day could push Goodhaven's music
  toward calmer or brighter.
- **Create-a-Goodie and user-created content.** Players drag a face or a body to the look they
  want, and get a blend of designed targets, never a broken mesh. A modder adds a target and every
  blend can reach it. The same goes for houses, colors (blended in OKLab so the middle stays bright),
  and layouts.
- **Genetics.** A child as a blend of the parents' targets, pushed a little by chance, would carry
  both families' features in a form you can still drag.

## A C# version

The reference is [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg):
TypeScript, MIT licensed, no runtime dependencies, one file per idea, and a test for each. The
[course](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/COURSE.md) climbs
from blending two pictures to dragging a face through glued rooms. A C# port can go one file and one
test at a time, and the tests say when it matches. In Unity the targets would be blendshape weights,
bone poses or animation clips, and the push would drive them from a handle in the scene.

You'd be the first to write it in C#, which is exactly what Tom hoped for. I'd love to help, and
it would make a good episode: port one lesson on camera, then drag a Goodie.

## Questions for Alexander

- Does Goodies use blendshapes or bone-driven faces now?
- Which first: faces, bodies, Create-a-Goodie, or music?

More: [Tom Ngo's ECG at Interval](../don-hopkins/tom-ngo-embedded-constraint-graphics-at-interval.md) ·
[Tom Ngo](../tom-ngo/README.md) · [the papers](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/REFERENCES.md)

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
