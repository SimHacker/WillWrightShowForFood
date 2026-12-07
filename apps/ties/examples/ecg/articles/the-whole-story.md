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

That face is **ECG**, Tom Ngo's module from Interval Research (1996). The letters are his. The patent, [US5933150](https://patents.google.com/patent/US5933150), expired on 6 August 2016. He is glad it expired. He wants people to use it, and to write it again in Unity, Godot, Blender, or C#.

What you just did is a push. The face was a blend of drawings you can name. Your hand moved that blend toward the drawing whose lip is where you put it. **Toward** is the word for that push. **Ways** are the directions you can push along: a smile, a brighter vowel, faster, deeper, calmer, funkier.

Researchers call the push direct manipulation. This page says toward.

Under the big demos, the file names are the pieces of the data. They open beside this page. The code does too. The TypeScript copy of the module is [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg). The words for the pieces, and the plan for the band and the body, are in [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md).

Each step below adds one idea. Play with the drawing. The panel beside it shows the blend, the map of the rooms, and the shape of the matrix the push solves. Then open the file that computes that piece.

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

Inside the triangle the push lands on the cursor. Those weights are [barycentric2D](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/barycentric.ts). Past an edge, [tug](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walls.ts) pins a weight at zero and the state slides along the wall.

## More targets than the point can name

```transclude
article: "More Examples Than You Need"
```

Four targets, one point on a flat screen. Several blends put the point in one place. [tugOnce](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/tug.ts) picks the blend that changes the weights the least. What is left over is wiggle room.

## More handles than one blend can satisfy

```transclude
article: "More Handles Than You Can Satisfy"
```

Hold the brows and pull the mouth. The push splits the difference. You get a sly face. It is a blend of the four targets, and it matches none of them.

## Rooms and doors

```transclude
article: "Gluing Triangles Together"
```

A frown and a smile in one room is mush, so a room stays small and rooms share doors. A crossing keeps the blend of the shared targets and starts the new one at zero. That function is [viaPoint](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/complex.ts). The face stays continuous.

## Which room, when several doors fit

```transclude
article: "A Fork in the Complex"
```

## A phrase that keeps going

```transclude
article: "Walking"
```

One edge carries a step forward. Walk it backwards and the step undoes. That function is [register](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/transforms.ts). One time around the loop is one bar, once a body and a band share the loop.

## A roll, and the chord of a turn

```transclude
article: "Tumbling"
```

## How the push feels

```transclude
article: "Feel"
```

The patent says what the blend is. [feel.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/feel.ts) is how the push feels in your hand. The presets are rubber, clay, and puppet.

## Ways that are not points

```transclude
article: "Color"
```

Color uses the same blend as the shape. [mixColors](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/color.ts) averages it in OKLab, so the middle stays as light as the ends. A way such as "deeper" or "funkier" is the same kind of number.

## One part, two bodies

```transclude
article: "Motion, Skeleton, Skin"
```

Tom splits a performance into the **part** (the blend over time), the **body** (one character's targets), and the **drawing**. [record](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/paste.ts) keeps only the blend. The cat plays the person's part because the targets have the same names.

## The same push, other numbers

A target is a list of numbers, all the same length. A handle is a few of those numbers, or a straight-line function of them. A point on the screen is two numbers. A point through a fixed camera is a straight-line function of three. A rig's mesh is a straight-line function of its coefficients. A bar of music is a handful of ways. [loadModel](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/model.ts) does not know which of these it was given.

## A head

```transclude
article: "Turning a Head"
```

## Coefficients out of a pull

```transclude
article: "Blendshapes"
```

## A body, and VitaMoo

A pose is a target. Joint angles do not blend as freely as points. Halfway between 350° and 10° is not 180°. So a body blends poses that sit near each other, and hands the result to the skin. Ken Perlin's Improv drove actors this way. Don Hopkins built the character animation for The Sims 1 from that idea.

The ladder for a body:

1. Two poses: stand, and a step. Push a hand. The rest of the body comes along, because it moved with the hand in the poses you drew. A pose you keep is a skill plus a time into that skill. Pick the skill, then the moment. The simple demos hold that pose. They do not play the skill.
2. A phrase: a few poses in a loop, one time around to a bar. An edge can carry the step forward, the way the inchworm does.
3. Rooms. A sit and a dance do not belong in one blend. Put a door between them.
4. Loops on one bar. Two skills play, and the blend crossfades between them while they stay in time. The Sims does this. It is also how a dance crossfades. The arms can be one loop and the rest of the body another. The head can be its own poses. The Sims turned the head with quaternion blending, on a path of its own beside the animation engine.
5. [VitaMoo](https://vitamoo.space) is the body that can play the part. It reads The Sims 1 skeletons, meshes, and animations, and draws them in the browser. The source is in [MicropolisCore `packages/vitamoo`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo) for now. The stick figures here stand in for it. The weights are what VitaMoo would play.

Heinz at the PDP-7 is the character this is for. The pen tip is the handle. A recorded demo is a path for the tip. The part fills in the arm, the lean, and the face. The portrait is [PORTRAIT.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/PORTRAIT.md#ecg-drives-the-body).

Several blends put the pen in one place. Drift slowly among them and the body moves while the pen stays put. That is his breath.

## A screen

```transclude
article: "Arranging Views"
```

## The band

The music engine on the [PDP-7](/machine/unix/) is this one. It plays while that machine runs. Its state is a configuration: skew, shift, gate, echo, octave, which instrument, loudness, tempo. An example on this page is one of those configurations. Edit the numbers. What you hear is what you wrote.

On the machine, the front panel reaches a configuration through a hash. [`twist`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/src/dance.ts#L713-L729) folds a switch word into one setting. Flip one bit and every field jumps. Here the numbers themselves are the example. A hash only copies a setting in, once. After that you edit the numbers.

Five heights, left to right: skew, shift, echo, loudness, tempo. **Plain** is the dance with the twist fields at rest and a quiet level. **Brighter** is a configuration typed by hand: a little skew, a later shift, a longer echo, louder. Drag any tip. The other four follow, because one blend owns all five. Both targets use the same horizontal positions, so those stay put.

**Play** reads those heights as the engine's own fields and starts the dance. It stays stopped until you press it. **Stop** silences it. Drag while it plays and the band follows the blend.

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

Each knob is one axis. The mathematical name is a [dimension](https://en.wikipedia.org/wiki/Dimension). Take one number from each axis. The set of every such combination is the [Cartesian product](https://en.wikipedia.org/wiki/Cartesian_product).

"Product" also means a thing you sell. It also means the [dot product](https://en.wikipedia.org/wiki/Dot_product), which multiplies numbers and then adds them. Those are different words.

One combination from the Cartesian product is a configuration. Keep a configuration and you have a target. The weights between targets are the blend. The patch they may mix in is a [simplex](https://en.wikipedia.org/wiki/Simplex). This page calls that patch a room. The names, and where each one comes from, are in [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md#the-shape-in-the-words-it-arrived-in).

The line you drag has one dimension: how far you are from plain toward brighter. Each end carries a configuration with more knobs than that line has directions. Move along the line and the knobs mix. The move does not add a knob.

## Same shape of blend, much larger

An attention head turns scores into weights. The weights are positive and they sum to 1, and the head outputs their weighted sum. That is a blend. Its targets are the tokens' values. A mixture of experts picks a small room out of many and blends inside it. Mouther does this when it picks a room and blends three mouths out of twenty-two.

Word embeddings did arithmetic early. In word2vec (Mikolov and colleagues, 2013), *king − man + woman* lands near *queen*. Later work treats a direction through a model as a feature you can push. Clamp one feature and the model's answers lean that way.

You can already drag this at the size of the person and the cat. Surprise is one blend. The person plays it with brows. The cat plays it with ears. A way is one direction. Two bodies give it two drawings.

ECG's targets are a dozen a person chose. The map fits on the page, which is a size where you can feel the push.

## Write it where you work

[drive](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) plays a blend. Godot's `AnimationNodeBlendSpace2D`, Blender's shape keys, a game's animation clips, and a screen of saved layouts already do that half. The other half is the push. [walk](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts) turns "the hand goes here" back into the blend.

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

The module is [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg). It is TypeScript, MIT licensed, with no runtime dependencies, and a test for each idea on this page. Copy it, or write the same functions in the tool you use. The numbers in the big demos are the files linked under them. [mouther.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/mouther.py) and [worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py) write those files. Change a number and run the script.

## Where it comes from

Tom Ngo and Bruce Donald patented ECG at Interval Research. They filed in 1996. The SIGGRAPH 2000 paper, [*Accessible Animation and Customizable Graphics via Simplicial Configuration Modeling*](https://doi.org/10.1145/344779.344964), is by Ngo, Cutrell, Dana, Donald, Loeb, and Zhu. Golan Levin built Mouther with it, with Malcolm Slaney and Tom Ngo. Ken Perlin's **Improv**, with Athomas Goldberg, drove actors from blended poses ([SIGGRAPH 96](https://mrl.nyu.edu/projects/improv/)). J.P. Lewis and Ken Anjyo brought the push to production blendshapes (*Direct Manipulation Blendshapes*, 2010). More papers are in [REFERENCES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/REFERENCES.md).

Tom, after the patent expired: gluing simplices along their faces is as general for blending as gluing polygons has been for 3D models.

The history: [Tom Ngo's ECG at Interval](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/don-hopkins/tom-ngo-embedded-constraint-graphics-at-interval.md).
