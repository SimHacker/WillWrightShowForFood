# Animation help: VitaMoo, and personality layers

*An open topic for Alexander, Don and Irk. Written by Don, 9 December 2026. Answer here, by
message, or on the show. [All topics](README.md#topics-to-talk-about)*

## Where Goodies is

Animation is the part you've said you need the most help with. You're paying a freelance animator and
a 3D artist yourself, much of the simulation isn't animated yet, and the child Leo still uses an
adult model ([shorts](sources/shorts.md), [Q&A](sources/qa-2026-10.md)). You want whole actions
shown, getting the cup and pouring the coffee, and a Goodie's personality visible in how they move.
LazyDuchess suggested layering small animations over the standard ones to give each Goodie
recognizable quirks ([video at 17:52](https://www.youtube.com/watch?v=NOzKa3Gy83Q&t=1072s)).

## What I can bring

I worked on The Sims' character animation system at Maxis, and I've rewritten it in TypeScript as
[VitaMoo](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo), which reads The
Sims 1's skeletons, meshes and animations, and
[VitaMooSpace](https://github.com/SimHacker/MicropolisCore/tree/main/apps/vitamoospace), which puts
them on stage in the browser with WebGPU. The Sims 1 did a lot with a few thousand hand-made
animations, blending and layering them, and those tricks are worth reusing.

[Irk (Eric Hedman)](../eric-hedman/) was one of the original Sims character animators, hand-tuning
walk cycles, idles and gestures, and later designed objects for the expansion packs. He'd be a great
person to ask about animating a whole household on a small budget.

## Questions for Alexander

- How do Goodies' animations attach to interactions now, and how are objects' slots for sitting,
  standing and holding defined?
- Would The Sims 1's approach of short reusable pieces, layered and blended, help Goodies' budget?
- Would you like an animation session with Irk and me on the show?

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
