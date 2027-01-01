# BlendSpace

BlendSpace is a CraftSpace collection about blending: Tom Ngo's
[Embedded Constraint Graphics](https://hyperties.org/read/ecg/embedded-constraint-graphics/) (ECG),
and the demos built on it. In ECG you draw a few examples, then push the picture, and the blend
between the examples follows your hand.

[Tom Ngo](../../characters/tom-ngo/) developed ECG at Interval Research in 1996.

## What is in it now

[BLENDSPACE.yml](BLENDSPACE.yml) has each chapter of the ECG course as its own thing, pictured by
its live demo, with the overview and one item for all of it on one page,
["Toward a blend you can push"](https://hyperties.org/read/ecg/toward-a-blend-you-can-push/).
The room is at [/machine/applications/blendspace/](https://hyperties.org/machine/applications/blendspace/).

## Demos to add

Each of these would be a thing of its own, with a picture, a page where it runs, and magnets by
kind (2D, 3D, character, music, interface) and by how simple or complex it is.

### Character animation

Simple rigs first: a face, a hand, a walk cycle. Then complex ones: a whole body with many poses
glued into a complex, a performance recorded and played back on two characters.

### VitaMoo

VitaMoo's characters should be pushed the way ECG pushes a face. Mooshow's rigs
(MicropolisCore/packages/mooshow) already crossfade animations and steer toward what you want;
grabbing a Sim's hand and dragging it, with the blend of animations following, is the ECG
integration still to do.

### 2D

Shapes, colors and layouts: the paint blob, window arrangements, a map's styles, a page's
typography blended between examples.

### Music

The music engine and the Infinite Jukebox (a panel in Micropolis and VitaMooSpace, MicropolisCore/packages/jukebox) both have settings
worth blending: push a mix between examples of instruments, tempos and moods, or blend the
jukebox's jump settings as the song plays.

### CraftSpace itself

Blending between CraftSpace magnet setups, to music, over a navigable complex of configurations
of any shape ([BLENDING.md](../../packages/craftspace/BLENDING.md)).
