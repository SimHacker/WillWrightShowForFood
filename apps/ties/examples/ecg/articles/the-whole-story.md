---
title: "Toward"
author: Don Hopkins
email: don@donhopkins.com
date: 2026-11-09
synonyms:
  - the whole story
  - ECG: The Whole Story
  - ecg on one page
  - play
definition: "Tom Ngo's ECG, live. Push a blend toward a smile, a pose, a layout, or a funkier bar. The patent expired in 2016 and Tom wants it used."
---

Grab the face and pull.

```transclude
article: "Mouther"
```

That face is **ECG**, Tom Ngo's module from Interval Research (1996). The letters are his. The patent, [US5933150](https://patents.google.com/patent/US5933150), expired on 6 August 2016. He is glad. He wants people to use it, and to write it again in Unity, Godot, Blender, or C#.

What you just did is a push. The face was a blend of drawings you can name. Your hand moved that blend toward the drawing that has the lip where you put it. **Toward** is the word for the push. **Ways** are the directions: a smile, a brighter vowel, and, once this is a band, faster, deeper, calmer, funkier.

The research name for the push is direct manipulation. The page says toward.

Under the big demos, the file names are the pieces of the data. They open beside this page, and so does the code. The TypeScript is one copy of the module, in [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg). The words for the pieces, and the plan for the band and the body, are in [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md).

Each step below adds one idea. Play with the drawing. The panel beside it is the diagram: the blend, the map of the rooms, the shape of the matrix the push solves. Then open the file that computes that piece.

## Two targets

```transclude
article: "Two Pictures"
```

Two targets, frown and smile. The blend is [mix](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/lerp.ts):

```ts
function lerp(a: number, b: number, t: number): number {
  return (1 - t) * a + t * b;
}
```

## A room of three

```transclude
article: "A Triangle of Pictures"
```

Inside the triangle the push lands exactly. Those weights are [barycentric2D](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/barycentric.ts). Past an edge, [tug](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walls.ts) pins a weight at zero and slides along the wall.

## More targets than the point can name

```transclude
article: "More Examples Than You Need"
```

Four targets, one point on a flat screen. Many blends put it in the same place. [tugOnce](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/tug.ts) picks the one that changes the blend the least. The leftover freedom is wiggle room.

## More handles than one blend can satisfy

```transclude
article: "More Handles Than You Can Satisfy"
```

Hold the brows and pull the mouth. The push splits the difference. The sly face is a blend of the four targets, and it is none of them.

## Rooms and doors

```transclude
article: "Gluing Triangles Together"
```

A frown and a smile in one room is mush. So a room is small, and rooms share doors. Crossing keeps the blend of the shared targets and starts the new one at zero. That is [viaPoint](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/complex.ts). The face does not jump.

## Which room, when several doors fit

```transclude
article: "A Fork in the Complex"
```

## A phrase that keeps going

```transclude
article: "Walking"
```

One edge carries "a step forward." Walking it backwards undoes the step. That is [register](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/transforms.ts). One time around the loop is one bar, once a body and a band share it.

## A roll, and the chord of a turn

```transclude
article: "Tumbling"
```

## How the push feels

```transclude
article: "Feel"
```

The patent says what the blend is. [feel.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/feel.ts) is how the push feels under your hand: rubber, clay, puppet.

## Ways that are not points

```transclude
article: "Color"
```

Color rides the same blend as the shape. [mixColors](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/color.ts) averages it in OKLab, so the middle stays as light as the ends. A way like "deeper" or "funkier" is the same kind of number.

## One part, two bodies

```transclude
article: "Motion, Skeleton, Skin"
```

Tom splits a performance into the **part** (the blend over time), the **body** (one character's targets), and the **drawing**. [record](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/paste.ts) keeps only the blend. The cat plays the person's part because they share the targets' names.

## The same push, other numbers

A target is a list of numbers of one length. A handle is a few of those numbers, or a straight-line function of them. A point on the screen is two. A point through a fixed camera is a straight-line function of three. A rig's mesh is a straight-line function of its coefficients. A bar of music is a handful of ways. [loadModel](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/model.ts) does not know which.

## A head

```transclude
article: "Turning a Head"
```

## Coefficients out of a pull

```transclude
article: "Blendshapes"
```

## A body, and VitaMoo

A pose is a target. Joint angles do not blend as freely as points (halfway between 350° and 10° is not 180°), so a body blends poses that sit near each other, and hands the result to the skin. Ken Perlin's Improv drove actors this way. Improv inspired the character animation Don Hopkins wrote for The Sims 1.

The ladder for a body:

1. Two poses. Stand, and a step. Push a hand. The rest of the body comes along, because it moved with the hand in the poses you drew. A pose you keep is a skill and a time into it: pick the skill, then the moment. The simple demos hold that pose. They do not play the skill.
2. A phrase. A few poses in a loop, one time around to a bar. An edge can carry the step forward, the way the inchworm does.
3. Rooms. A sit and a dance do not belong in one blend. A door between them.
4. Loops on one bar. Two skills play, and the blend crossfades between them while they stay in time. That is what The Sims does, and it is the dancing crossfade. The arms can be one loop and the rest of the body another. The head can be its own poses. The Sims turned the head with quaternion blending, a path of its own beside the animation engine.
5. [VitaMoo](https://vitamoo.space) is the body that can play the part. It reads The Sims 1 skeletons, meshes, and animations, and draws them in the browser. The source is in [MicropolisCore `packages/vitamoo`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo) for now. The stick figures here are a stand-in. The weights are what VitaMoo would play.

Heinz at the PDP-7 is the character this is for. The pen tip is the handle. A recorded demo is a path for the tip. The part fills in the arm, the lean, and the face. The portrait is [PORTRAIT.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/PORTRAIT.md#ecg-drives-the-body).

Wiggle room is how he breathes: many blends put the pen in the same place, and a slow drift among them moves the body while the pen stays put.

## A screen

```transclude
article: "Arranging Views"
```

## The band

The same music engine plays on the [PDP-7](/machine/unix/) while that machine runs. Its state is a configuration: skew, shift, gate, echo, octave, which instrument, loudness, tempo. An example here is one of those configurations. You edit the numbers, and what you hear is what you wrote.

On the machine, the front panel reaches a configuration by a hash. [`twist`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/src/dance.ts#L713-L729) folds a switch word into one setting, and flipping one bit jumps every field. Here the numbers are the example. A hash is only a way to copy a setting in, once, and then edit it.

Five heights, left to right: skew, shift, echo, loudness, tempo. **Plain** is the dance with the twist fields at rest and a quiet level. **Brighter** is a configuration typed by hand: a little skew, a later shift, a longer echo, louder. Drag any tip. The other four come along, because one blend owns all five. The horizontal position is the same in both, so it stays put.

**Play** reads those heights as the engine's own fields and starts the dance. It is stopped until you press it. **Stop** silences it. Drag while it plays and the band follows the blend.

```ecg
title: Plain, and brighter
examples:
  - id: plain
    points:
      skew: [0, 0]
      shift: [20, 0]
      echo: [40, 0]
      loudness: [60, 24]
      tempo: [80, 36]
  - id: brighter
    points:
      skew: [0, 18]
      shift: [20, 32]
      echo: [40, 50]
      loudness: [60, 68]
      tempo: [80, 44]
decor:
  - { line: [-8, 0, 88, 0] }
view: [-14, -18, 112, 104]
ghosts: all
hear:
  riff: sunny
  load: 0.55
  fields:
    skew: { point: skew, mul: 0.025 }
    shift: { point: shift, mul: 0.5 }
    echo: { point: echo, mul: 0.12 }
    loudness: { point: loudness, mul: 0.0125 }
    tempo: { point: tempo, mul: 4, add: -54 }
```

Each knob is one axis, a [dimension](https://en.wikipedia.org/wiki/Dimension). The menu of combinations, one number from each axis, is a [Cartesian product](https://en.wikipedia.org/wiki/Cartesian_product). That is not a product you sell, and it is not a [dot product](https://en.wikipedia.org/wiki/Dot_product), which multiplies numbers and adds them. One combination is a configuration. A configuration you keep is a target. The weights between targets are the blend. The patch they are allowed to mix in is a [simplex](https://en.wikipedia.org/wiki/Simplex), and the page calls it a room. The names, and where each one comes from, are in [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md#the-shape-in-the-words-it-arrived-in).

The line you drag is one dimension: how far you are from plain toward brighter. The configuration those two ends carry has more knobs than that line has directions. Moving along the line mixes the knobs. It does not add a new one.

## Same shape of blend, much larger

An attention head turns scores into weights that are positive and sum to 1, and outputs the weighted sum. That is a blend. Its targets are the tokens' values. A mixture of experts picks a small room out of many and blends inside it, the way Mouther blends three mouths out of twenty-two by choosing a room.

Word embeddings did arithmetic early: in word2vec (Mikolov and colleagues, 2013), *king − man + woman* lands near *queen*. Later work treats a direction through a model as a feature you can push. Clamp one feature and the model's answers lean that way.

The person and the cat already showed this at a size you can drag. Surprise is one blend. The person plays it with brows, the cat with ears. A way is one direction. Two bodies give it two drawings.

ECG's targets are a dozen a person chose. The map fits on the page. That is a good size at which to feel the push.

## Write it where you work

[drive](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) plays a blend. Godot's `AnimationNodeBlendSpace2D`, Blender's shape keys, a game's animation clips, and a screen of saved layouts already do that half. The other half is the push: [walk](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts) turns "the hand goes here" back into the blend.

```js
import { loadModel, startState, walk, pointTargets, configurationOf } from '@wwsff/ecg';

const { model } = loadModel({
  examples: [
    { id: 'frown', points: [[-10, 0], [0, -4], [10, 0]] },
    { id: 'smile', points: [[-10, 0], [0, 4], [10, 0]] }
  ]
});
let state = startState(model);
// push the middle of the mouth to (0, 2)
state = walk(model, state, pointTargets(1, 0, 2)).state;
state.weights;                  // [0.25, 0.75]
configurationOf(model, state);  // [-10, 0, 0, 2, 10, 0]
```

The module is [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg). TypeScript, MIT licensed, no runtime dependencies, a test for each idea on this page. Copy it, or write the same functions in the tool you use. The big demos' numbers are the files linked under them. [mouther.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/mouther.py) and [worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) write those files. Change a number and run the script.

## Where it comes from

Tom Ngo and Bruce Donald patented ECG at Interval Research, filed 1996. The SIGGRAPH 2000 paper, [*Accessible Animation and Customizable Graphics via Simplicial Configuration Modeling*](https://doi.org/10.1145/344779.344964), is by Ngo, Cutrell, Dana, Donald, Loeb, and Zhu. Golan Levin built Mouther with it, with Malcolm Slaney and Tom Ngo. Ken Perlin's **Improv**, with Athomas Goldberg, drove actors from blended poses ([SIGGRAPH 96](https://mrl.nyu.edu/projects/improv/)). J.P. Lewis and Ken Anjyo brought the push to production blendshapes (*Direct Manipulation Blendshapes*, 2010). More papers: [REFERENCES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/REFERENCES.md).

Tom, after the patent expired: gluing simplices along their faces is as general for blending as gluing polygons has been for 3D models.

The history: [Tom Ngo's ECG at Interval](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/don-hopkins/tom-ngo-embedded-constraint-graphics-at-interval.md).
