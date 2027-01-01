# As above, so below: Bill Atkinson's vision, performed in AtkinsonSpace

In his guest lecture at Carnegie Mellon on 4 February 2019, a student asked
[Bill Atkinson](../../README.md) what the impetus for HyperCard was. He answered by telling of a
night in 1985 on a park bench in Los Gatos, when he saw knowledge as pools of light separated by
darkness, and HyperCard as a way to connect them
([the story, at 1:03:43](https://www.youtube.com/watch?v=tjjyTjIU5QQ&t=3823s)).

This is a plan to perform that story inside [AtkinsonSpace](https://hyperties.org/machine/applications/lisa-polaroids/)
as a tribute to him. His voice plays, and the space acts out what he describes, using the things in
it that are about the very idea: his polaroids, his talk, HyperCard's own stacks, and the stacks from
[HyperSpace](../../../../catalogs/hyperspace/README.md).

## The score

[VISION.yml](VISION.yml) is the cue sheet: each moment in his words, and what the space does then.
It starts dark and scattered, with the things far apart like stars. When he lowers his gaze to the
street lamps, magnets light up as pools of knowledge with darkness between. When he comes to the
how and why connections, lines appear, first inside the pools and then between them.

Then the things slither between magnets along those lines, and the HyperCard stacks rise to the
center and pour in from the edges. It ends pulled back, with everything connected, on "it worked
for me."

## What it needs

Some of this CraftSpace does now: magnets on and off, their strength, the camera's eased moves, and
the Fizz effect. The rest is to build:

- **Cues played to audio.** A player that reads VISION.yml and runs each cue at its time in the
  audio, the way Machine Room journals replay inputs into a machine.
- **Light.** The ambient light down, and magnets lighting their things like street lamps
  ([LIGHT.md](../../../../packages/craftspace/LIGHT.md)).
- **Lines between things.** CraftSpace draws a line from the pointer to a magnet; it needs lines
  between related things, and between magnets.
- **Blends between magnet setups.** Fading one set of magnets out and another in, and moving
  between setups smoothly, is the ECG work in
  [packages/craftspace/BLENDING.md](../../../../packages/craftspace/BLENDING.md).
- **Stacks that run in the space.** HyperSpace's stacks opening in HC-Web from inside AtkinsonSpace.

Once it runs, it can be recorded as a video and as the cue sheet together, like any Machine Room
demo, and anyone can stop it and take the controls.
