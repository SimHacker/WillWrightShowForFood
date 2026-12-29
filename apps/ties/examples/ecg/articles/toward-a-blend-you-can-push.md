---
title: "Toward a blend you can push"
author: Don Hopkins
email: don@donhopkins.com
date: 2026-11-09
synonyms:
  - Toward
  - the whole story
  - ECG: The Whole Story
  - ecg on one page
  - play
definition: "A cartoon face you can grab and pull, and the same dragging on a head, a screen of windows, and a band. Tom Ngo's ECG, live."
---

This is a cartoon face you can grab and pull. It has ten drawings of mouth shapes and twelve of expressions, and when you drag a lip it works out how much of each drawing to mix so the lip ends up where you dragged it. Type something and press Say and it talks, or press Listen and talk to it and it moves its mouth along with your voice.

The same dragging works on anything you can describe with numbers. The rest of the page builds it up one idea at a time, starting from a mouth with two drawings, through a head you turn by the nose and a screen of windows that rearranges itself when you drag one window's corner, to a band you drag from plain toward brighter.

```transclude
article: "Mouther"
```

The face runs on ECG, Embedded Constraint Graphics, which Tom Ngo made at Interval Research in 1996. Its patent, [US5933150](https://patents.google.com/patent/US5933150), expired on 6 August 2016. Tom is glad it did: he wants people to use ECG, and to write it again in Unity, Godot, Blender or C#.

Each drawing is a **target**, and how much of each one is mixed in is the **blend**. Ordinary blending runs one way: you set the weights, and the drawing follows. ECG also runs the other way, the way inverse kinematics does for a jointed arm: you put the hand where you want it, and the solver finds the joint angles that put it there. Here you drag the lip where you want it, and ECG finds the weights that put it there. The research papers call this direct manipulation.

The title is a play on words. Papers that open a new subject are often called "Toward a theory of..." or "Toward a science of...", and pulling the lip pushes the blend toward some targets and away from others. So this page calls the push **toward**, and calls the directions you can push in (a smile, a brighter vowel, faster, deeper, calmer, funkier) **ways**. A blend you can push is a blend you work by moving the drawing, not the weights.

Beside each big demo is a diagram of what it computes: the blend, the map of its rooms, the shape of the matrix the push solves. Under it are the names of its data files and of the code that does each step; click one to open it beside the page. The code is the TypeScript module [packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg), and the words it uses, with the plan for the band and the body, are in [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md).

## Two targets

```transclude
article: "Two Pictures"
```

With two targets, a frown and a smile, the blend is one number, how far you are from the frown to the smile, and the drawing is a straight mix of the two. That is `lerp` in [lerp.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/lerp.ts):

```ts
function lerp(a: number, b: number, t: number): number {
  return (1 - t) * a + t * b;
}
```

## A room of three

```transclude
article: "A Triangle of Pictures"
```

With three targets, a point inside the triangle can go exactly where you drag it. Its weights are barycentric coordinates, computed by `barycentric2D` in [barycentric.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/barycentric.ts). Drag past an edge and `tug` in [walls.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walls.ts) holds that target's weight at zero, so the point slides along the edge instead of leaving the triangle.

## More targets than the point can name

```transclude
article: "More Examples Than You Need"
```

With four targets and one point on a flat screen, many different blends put the point in the same place. `tugOnce` in [tug.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/tug.ts) picks the one that changes the weights least. The blends it could have picked instead are the **wiggle room**.

## More handles than one blend can satisfy

```transclude
article: "More Handles Than You Can Satisfy"
```

Hold the brows still and pull the mouth. No blend does both exactly, so the push gets as close to both as it can, and you get a sly face that mixes all four targets and matches none of them.

## Rooms and doors

```transclude
article: "Gluing Triangles Together"
```

A blend of a frown and a smile is mush, so a **room** holds only a few targets that mix well, and next to it is another room that shares some of its targets. The shared targets are the **door**. Crossing a door keeps the weights of the shared targets and starts the new room's other targets at zero, so the face doesn't jump. That is `viaPoint` in [complex.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/complex.ts).

## Which room, when several doors fit

```transclude
article: "A Fork in the Complex"
```

## A phrase that keeps going

```transclude
article: "Walking"
```

The targets here make a loop, and one edge of the loop carries a step forward, so each time around the figure moves along. Going around backwards takes the step back. That is `register` in [transforms.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/transforms.ts). When a body and a band share the loop, once around is one bar of music.

## A roll, and the chord of a turn

```transclude
article: "Tumbling"
```

## How the push feels

```transclude
article: "Feel"
```

The patent describes the blend, not how dragging it should feel. [feel.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/feel.ts) adds that, in three kinds: rubber snaps back with a wobble, clay stays where you leave it, and a puppet keeps going when you flick it.

## Ways that are not points

```transclude
article: "Color"
```

Color blends along with the shape. `mixColors` in [color.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/color.ts) mixes in OKLab, so a color halfway between two others is as light as they are. "Deeper" or "funkier" can be numbers too, and they blend the same way.

## One part, two bodies

```transclude
article: "Motion, Skeleton, Skin"
```

Tom splits a performance into three layers: the **part** (the blend over time), the **body** (one character's targets) and the **drawing**. `record` in [paste.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/paste.ts) saves only the blend, so the cat can play the person's part: their targets have the same names.

## The same push, other numbers

A target is a list of numbers, all the same length. A handle is some of those numbers, or a linear function of them: a point on the screen is two of them, a point seen through a fixed camera is a linear function of three, a rig's mesh is a linear function of its coefficients, and a bar of music is a few ways. `loadModel` in [model.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/model.ts) works the same whichever it is given.

## A head

```transclude
article: "Turning a Head"
```

## Coefficients out of a pull

```transclude
article: "Blendshapes"
```

## A body, and VitaMoo

A pose is a target, but joint angles don't blend as freely as points (halfway between 350° and 10° is not 180°), so a body blends only poses that are close to each other, and hands the result to the skin. Ken Perlin's Improv drove actors this way, and I built the character animation of The Sims 1 on the same idea.

A body, step by step:

1. Two poses, a stand and a step. Push a hand and the rest of the body comes along, because it moved with the hand in the poses you drew. A pose you keep is a skill and a time in that skill: pick the skill, then the moment. The simple demos hold the pose; they don't play the skill.
2. A phrase: a few poses in a loop, once around to a bar, with an edge that carries the step forward the way the walking demo does.
3. Rooms. A sit and a dance don't belong in one blend, so they go in rooms with a door between them.
4. Loops on one bar. Two skills play at once, and the blend crossfades between them while they stay in time, as The Sims does and as a DJ crossfades two records. The arms can be one loop and the rest of the body another. The head can have poses of its own: The Sims turned heads with quaternion blending, separately from the animation engine.
5. [VitaMoo](https://vitamoo.space) is the body that plays the part. It reads The Sims 1's skeletons, meshes and animations, and draws them in the browser. Its source is in [MicropolisCore `packages/vitamoo`](https://github.com/SimHacker/MicropolisCore/tree/main/packages/vitamoo). The stick figures on this page stand in for it, and their weights are what VitaMoo would play.

The first body this is meant to drive is Heinz Lemke sitting at the PDP-7, in the Machine Room's portrait ([PORTRAIT.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/PORTRAIT.md#ecg-drives-the-body)). The tip of his light pen is the handle, a recorded demo is a path for the tip, and the blend fills in his arm, his lean and his face. Wiggle room keeps him alive: many blends put the pen in the same place, so drifting slowly among them moves his body while the pen stays still.

## A screen

```transclude
article: "Arranging Views"
```

## The band

The music engine on the [PDP-7](/machine/unix/) is this one, and it plays while that machine runs. Its state is a configuration: skew, shift, gate, echo, octave, instrument, loudness and tempo. Each target in the demo below is one of those configurations, and when you edit its numbers you hear the change.

On the PDP-7 you pick a configuration with the front panel's switches. [`twist`](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/cabinet/src/dance.ts#L713-L729) hashes the switch word into the settings, so flipping one switch changes every setting at once. Here you edit the settings themselves; a hash is only good for copying one in to start from.

The five points are, left to right, skew, shift, echo, loudness and tempo, each as a height. **Plain** is the dance's settings at rest, played quietly. **Brighter** is typed in by hand: a little skew, a later shift, a longer echo, louder. Drag any point up or down and the other four follow, because one blend sets all five. Their horizontal positions are the same in both targets, so they stay put.

**Play** reads the five heights as the engine's settings and starts the dance; nothing plays until you press it. **Stop** silences it. Drag while it plays and you hear the band change.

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

Each knob is a [dimension](https://en.wikipedia.org/wiki/Dimension), and a setting of every knob is a configuration. A configuration you keep is a target, the weights of the targets are the blend, and a set of targets allowed to mix is a [simplex](https://en.wikipedia.org/wiki/Simplex), which this page calls a room. [NAMES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/NAMES.md#the-shape-in-the-words-it-arrived-in) lists these words and where each comes from.

The band's blend has one dimension: how far you are from plain toward brighter. Moving along it changes all five knobs together, in step. To move one knob on its own you would need another target.

## The same blend in neural networks

An attention head in a transformer turns scores into weights that are positive and add up to 1, and outputs the weighted sum of the tokens' values: a blend, with the values as its targets. A mixture of experts picks a few experts out of many and blends only those, the way Mouther picks a room of three mouths out of its twenty-two drawings and blends inside it.

In word2vec (Mikolov and colleagues, 2013), *king − man + woman* lands near *queen*, so a direction in the space can stand for a meaning. Later work finds such directions inside large models and pushes along one to make the model's answers lean that way.

What ECG adds is a size you can work by hand: a dozen targets a person drew, and a map small enough to see and drag.

## Use it in your own code

`drive` in [drive.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/drive.ts) goes from a blend to a drawing: given the weights, it mixes the targets. Godot's `AnimationNodeBlendSpace2D`, Blender's shape keys and a game engine's animation blending already do that. `walk` in [walk.ts](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/src/walk.ts) is the inverse, the part those tools don't have: from where you want a point to the blend that puts it there. Here it pushes the middle of a two-target mouth to (0, 2):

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

[packages/ecg](https://github.com/SimHacker/WillWrightShowForFood/tree/main/packages/ecg) is TypeScript, MIT licensed, with no runtime dependencies and a test for each idea on this page. Copy it, or write the same functions in the tool you use. The big demos' data are the files linked under them, written by [mouther.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/mouther.py) and [worlds.py](https://github.com/SimHacker/WillWrightShowForFood/blob/main/apps/ties/examples/ecg/tools/worlds.py): change a number in a script and run it to make them again.

## Where it comes from

Tom Ngo and Bruce Donald patented ECG at Interval Research, filed 1996. The SIGGRAPH 2000 paper, [*Accessible Animation and Customizable Graphics via Simplicial Configuration Modeling*](https://doi.org/10.1145/344779.344964), is by Ngo, Cutrell, Dana, Donald, Loeb and Zhu. Golan Levin built Mouther with it, with Malcolm Slaney and Tom Ngo. Ken Perlin's **Improv**, with Athomas Goldberg, drove actors from blended poses ([SIGGRAPH 96](https://mrl.nyu.edu/projects/improv/)). J.P. Lewis and Ken Anjyo brought the push to production blendshapes (*Direct Manipulation Blendshapes*, 2010). More papers are in [REFERENCES.md](https://github.com/SimHacker/WillWrightShowForFood/blob/main/packages/ecg/REFERENCES.md).

When the patent expired, Tom wrote that gluing simplices along their faces is as general a way to build blends as gluing polygons together has been for 3D models. That comment, and the longer story, are in [Tom Ngo's ECG at Interval](https://github.com/SimHacker/WillWrightShowForFood/blob/main/characters/don-hopkins/tom-ngo-embedded-constraint-graphics-at-interval.md).
