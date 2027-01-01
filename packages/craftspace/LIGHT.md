# Light: magnets as street lamps

CraftSpace can light its things the way Bill Atkinson saw the street lamps below him in 1985, each
casting a pool of light with darkness before the next
([As above, so below](../../characters/bill-atkinson/polaroids/vision/README.md)). None of this is
built yet.

## Magnets as lamps

A magnet floats above the things it pulls, and can shine down on them like a street lamp. Turn the
ambient light down and everything darkens, except what a magnet lights: each magnet's things in its
pool, with darkness between the pools. A magnet's brightness and the reach of its pool are two more
numbers in a setup, so ECG can blend them with the rest ([BLENDING.md](BLENDING.md)).

## Presentation mode: light follows attention

In presentation mode, the light follows the person showing the space. A light goes where the
pointer is, lighting what they're looking at. The things they hop between light up, then dim slowly,
so a trail of light stays along the path they took, brightest where they are now.

Someone watching sees where the presenter's attention is and where it has been. Recorded as a
journal, the trail plays back with the talk, the same way the cues in
[VISION.yml](../../characters/bill-atkinson/polaroids/vision/VISION.yml) play to Bill's voice.

## Steps

1. An ambient light level, and things drawn darker as it falls.
2. Magnets that light their things, with a brightness and a reach.
3. A pointer light, and a trail that fades along the things hopped between.
4. Light in setups, blended, and in journals, played back.

The other designs for CraftSpace are listed in [README.md](README.md#designs-for-what-comes-next).
